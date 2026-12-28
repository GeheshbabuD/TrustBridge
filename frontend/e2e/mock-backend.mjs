// In-memory stand-in for the TrustBridge API, for browser tests only. It reproduces the rules that
// matter to the frontend: single-use refresh tokens with family revocation, access tokens that die
// when their session rotates, and enabling MFA invalidating a password-only session.
// Passing against this proves the frontend follows the contract, NOT that the real backend does.
import { createServer } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'

const TOTP = '123456'
const opaque = () => randomBytes(32).toString('base64url')

const createState = () => ({
  users: new Map(),
  sessions: new Map(), // refreshToken -> session
  access: new Map(), // accessToken -> refreshToken
  challenges: new Map(),
  grants: new Set(),
  stats: { refreshCalls: 0, reuseDetected: 0, logins: 0, requests: [], timeline: [] },
  refreshFailure: null,
  sequence: 0,
})

let state = createState()

const success = (data, message = 'OK') => ({ success: true, message, data })
const failure = (code) => ({ success: false, message: 'Request failed', data: null, error: { code }, requestId: 'mock-request' })

const publicUser = (user) => ({
  id: user.id,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
  profile: { displayName: user.displayName, preferences: user.preferences, notificationPreferences: user.notificationPreferences },
})

const openSession = (user, assurance, family = randomUUID()) => {
  const refreshToken = opaque()
  const accessToken = `access.${opaque()}`
  state.sequence += 1
  state.sessions.set(refreshToken, { id: state.sequence, userId: user.id, family, assurance, revoked: false, rotated: false })
  state.access.set(accessToken, refreshToken)
  return { accessToken, refreshToken, tokenType: 'Bearer' }
}

const authenticate = (request) => {
  const accessToken = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1]
  const refreshToken = state.access.get(accessToken)
  const session = state.sessions.get(refreshToken)
  if (!session || session.revoked) return null
  const user = [...state.users.values()].find((candidate) => candidate.id === session.userId)
  if (!user || user.status !== 'ACTIVE') return null
  if (user.mfaEnabled && session.assurance === 'PASSWORD_ONLY') return null
  return { user, session, refreshToken }
}

const revokeAll = (userId) => {
  for (const session of state.sessions.values()) if (session.userId === userId) session.revoked = true
}

const consumeGrant = (user, purpose) => {
  if (!user.mfaEnabled) return true
  return state.grants.delete(`${user.id}:${purpose}`)
}

const routes = {
  'POST /auth/register': ({ body }) => {
    if (state.users.has(body.email)) return [409, failure('REGISTRATION_CONFLICT')]
    const user = {
      id: randomUUID(), email: body.email, password: body.password, role: 'USER', status: 'ACTIVE', createdAt: new Date().toISOString(),
      displayName: body.displayName ?? null, preferences: {}, notificationPreferences: {}, mfaEnabled: false, pendingMfa: false, recoveryCodes: [],
    }
    state.users.set(body.email, user)
    return [201, success({ user: publicUser(user) })]
  },
  'POST /auth/login': ({ body }) => {
    state.stats.logins += 1
    const user = state.users.get(body.email)
    if (!user || user.password !== body.password || user.status !== 'ACTIVE') return [401, failure('INVALID_CREDENTIALS')]
    if (user.mfaEnabled) {
      const challengeToken = opaque()
      state.challenges.set(challengeToken, user)
      return [202, success({ mfaRequired: true, challengeToken, expiresAt: new Date(Date.now() + 300_000).toISOString() })]
    }
    return [200, success({ user: { id: user.id, email: user.email, createdAt: user.createdAt, profile: { displayName: user.displayName } }, ...openSession(user, 'PASSWORD_ONLY') })]
  },
  'POST /auth/mfa/challenge/verify': ({ body }) => {
    const user = state.challenges.get(body.challengeToken)
    const recovery = user?.recoveryCodes.indexOf(body.code) ?? -1
    if (!user || (body.code !== TOTP && recovery === -1)) return [401, failure('INVALID_MFA_CHALLENGE')]
    if (recovery !== -1) user.recoveryCodes.splice(recovery, 1)
    state.challenges.delete(body.challengeToken)
    return [200, success(openSession(user, body.code === TOTP ? 'TOTP_VERIFIED' : 'RECOVERY_CODE_VERIFIED'))]
  },
  'POST /auth/refresh': ({ body }) => {
    state.stats.refreshCalls += 1
    if (state.refreshFailure) return [state.refreshFailure.status, failure(state.refreshFailure.code), state.refreshFailure.headers]
    const session = state.sessions.get(body.refreshToken)
    if (session?.rotated) {
      state.stats.reuseDetected += 1
      for (const other of state.sessions.values()) if (other.family === session.family) other.revoked = true
      return [401, failure('INVALID_REFRESH_TOKEN')]
    }
    if (!session || session.revoked) return [401, failure('INVALID_REFRESH_TOKEN')]
    const user = [...state.users.values()].find((candidate) => candidate.id === session.userId)
    if (user.mfaEnabled && session.assurance === 'PASSWORD_ONLY') return [401, failure('INVALID_REFRESH_TOKEN')]
    session.revoked = true
    session.rotated = true
    return [200, success(openSession(user, session.assurance, session.family))]
  },
  'POST /auth/logout': ({ body }) => {
    const session = state.sessions.get(body.refreshToken)
    if (session) session.revoked = true
    return [200, success({ loggedOut: true })]
  },
  'GET /users/me': ({ auth }) => [200, success({ user: publicUser(auth.user) })],
  'PATCH /users/me': ({ auth, body }) => {
    if ('displayName' in body) auth.user.displayName = body.displayName
    Object.assign(auth.user.preferences, body.preferences)
    Object.assign(auth.user.notificationPreferences, body.notificationPreferences)
    return [200, success({ user: publicUser(auth.user) })]
  },
  'GET /auth/mfa/status': ({ auth }) => [200, success({
    enabled: auth.user.mfaEnabled, enrollmentPending: auth.user.pendingMfa, requiredByPolicy: auth.user.role === 'ADMIN', unusedRecoveryCodes: auth.user.recoveryCodes.length,
  })],
  'POST /auth/mfa/enroll': ({ auth }) => {
    if (auth.user.mfaEnabled) return [409, failure('MFA_ALREADY_ENABLED')]
    if (auth.user.pendingMfa) return [409, failure('MFA_ENROLLMENT_PENDING')]
    auth.user.pendingMfa = true
    const secret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
    return [201, success({
      enrollmentId: randomUUID(), expiresAt: new Date(Date.now() + 600_000).toISOString(), secret,
      provisioningUri: `otpauth://totp/TrustBridge:${encodeURIComponent(auth.user.email)}?secret=${secret}&issuer=TrustBridge&algorithm=SHA1&digits=6&period=30`,
    })]
  },
  'POST /auth/mfa/verify': ({ auth, body }) => {
    if (body.code !== TOTP) return [400, failure('MFA_VERIFICATION_FAILED')]
    auth.user.mfaEnabled = true
    auth.user.pendingMfa = false
    auth.user.recoveryCodes = Array.from({ length: 10 }, () => randomBytes(16).toString('hex').toUpperCase())
    return [200, success({ enabled: true, recoveryCodes: auth.user.recoveryCodes })]
  },
  'POST /auth/mfa/step-up/challenge': ({ auth, body }) => {
    if (auth.session.assurance !== 'TOTP_VERIFIED') return [403, failure('MFA_STEP_UP_REQUIRED')]
    const challengeToken = opaque()
    state.challenges.set(challengeToken, { ...auth.user, purpose: body.purpose })
    return [201, success({ challengeToken, purpose: body.purpose, resourceType: 'USER', resourceId: body.resourceId, expiresAt: new Date(Date.now() + 300_000).toISOString() })]
  },
  'POST /auth/mfa/step-up/verify': ({ auth, body }) => {
    const challenge = state.challenges.get(body.challengeToken)
    if (!challenge || body.code !== TOTP) return [401, failure('INVALID_MFA_CHALLENGE')]
    state.challenges.delete(body.challengeToken)
    state.grants.add(`${auth.user.id}:${challenge.purpose}`)
    return [200, success({ purpose: challenge.purpose, resourceType: 'USER', resourceId: auth.user.id, verifiedAt: new Date().toISOString() })]
  },
  'POST /users/me/password': ({ auth, body }) => {
    if (auth.user.password !== body.currentPassword) return [403, failure('CURRENT_PASSWORD_INVALID')]
    if (!consumeGrant(auth.user, 'USER_PASSWORD_CHANGE')) return [403, failure('MFA_ASSURANCE_REQUIRED')]
    auth.user.password = body.newPassword
    revokeAll(auth.user.id)
    return [200, success({ changed: true, sessionsInvalidated: true })]
  },
  'POST /users/me/deactivate': ({ auth, body }) => {
    if (auth.user.password !== body.currentPassword) return [403, failure('CURRENT_PASSWORD_INVALID')]
    if (!consumeGrant(auth.user, 'USER_ACCOUNT_DEACTIVATE')) return [403, failure('MFA_ASSURANCE_REQUIRED')]
    auth.user.status = 'DEACTIVATED'
    revokeAll(auth.user.id)
    return [200, success({ deactivated: true, sessionsInvalidated: true })]
  },
}

const PUBLIC_ROUTES = new Set(['POST /auth/register', 'POST /auth/login', 'POST /auth/mfa/challenge/verify', 'POST /auth/refresh', 'POST /auth/logout'])

const readBody = (request) =>
  new Promise((resolve) => {
    let text = ''
    request.on('data', (chunk) => (text += chunk))
    request.on('end', () => {
      try {
        resolve(text ? JSON.parse(text) : {})
      } catch {
        resolve({})
      }
    })
  })

const reply = (response, status, body, headers = {}) => {
  response.writeHead(status, { 'content-type': 'application/json', ...headers })
  response.end(JSON.stringify(body))
}

export const startMockBackend = ({ port = 3000 } = {}) =>
  new Promise((resolve) => {
    const server = createServer(async (request, response) => {
      const body = await readBody(request)
      const route = `${request.method} ${request.url.replace(/^\/api\/v1/, '').split('?')[0]}`
      state.stats.requests.push(route)
      const handler = routes[route]
      if (!handler) return reply(response, 404, failure('NOT_FOUND'))
      const auth = PUBLIC_ROUTES.has(route) ? null : authenticate(request)
      if (!PUBLIC_ROUTES.has(route) && !auth) return reply(response, 401, failure('AUTHENTICATION_REQUIRED'))
      const known = state.sessions.get(body.refreshToken)
      const [status, payload, headers] = handler({ body, auth })
      // Sequence numbers only: this timeline is printed by diagnostics, and tokens must never be.
      state.stats.timeline.push({ at: Date.now(), route, status, token: known?.id ?? null, code: payload?.error?.code ?? null })
      return reply(response, status, payload, headers)
    })
    server.listen(port, '127.0.0.1', () =>
      resolve({
        close: () => new Promise((done) => server.close(done)),
        stats: () => state.stats,
        reset: () => {
          state = createState()
        },
        /** Simulates every access token reaching its 15-minute expiry. */
        expireAccessTokens: () => state.access.clear(),
        revokeSessions: () => state.sessions.forEach((session) => (session.revoked = true)),
        failRefresh: (failureSpec) => {
          state.refreshFailure = failureSpec
        },
        countRequests: (route) => state.stats.requests.filter((entry) => entry === route).length,
        /** Reduces a token to facts that are safe to log. */
        describeToken: (token) => {
          if (!token) return null
          const session = state.sessions.get(token)
          return session ? { id: session.id, rotated: session.rotated, revoked: session.revoked } : { unknown: true }
        },
      }),
    )
  })
