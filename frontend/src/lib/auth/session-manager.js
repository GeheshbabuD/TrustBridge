import { ApiError, toApiError } from '@/lib/api/errors'
import { unwrap } from '@/lib/api/http'
import { fingerprint } from './fingerprint'

export const SESSION_STATUS = Object.freeze({
  /** No stored session. */
  ANONYMOUS: 'anonymous',
  /** A refresh token is stored but has not been used yet: public pages never spend a refresh. */
  DORMANT: 'dormant',
  RESTORING: 'restoring',
  AUTHENTICATED: 'authenticated',
  /** Stored session kept, but it could not be confirmed (rate limit or outage). Not a sign-out. */
  UNAVAILABLE: 'unavailable',
})

export const SESSION_END = Object.freeze({
  SIGNED_OUT: 'signed-out',
  EXPIRED: 'expired',
  MFA_ENABLED: 'mfa-enabled',
  MFA_DISABLED: 'mfa-disabled',
  PASSWORD_CHANGED: 'password-changed',
  DEACTIVATED: 'deactivated',
})

// Every lone-tab reload waits this long, so it stays short. Peers usually answer within 50 ms; on a
// loaded machine a reply can take 350 ms, and missing it costs one refresh, not a session.
const PEER_REPLY_MS = 200
const PEER_ROTATION_MS = 300
// Only when the lock manager says a peer already spent this tab's token: its broadcast is on the way.
const SPENT_TOKEN_WAIT_MS = 2000
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 60_000
const TRANSIENT_FAILURE_COOLDOWN_MS = 5_000

const sessionExpired = () => new ApiError({ status: 401, code: 'SESSION_EXPIRED', message: 'Your session has ended' })
const sessionBusy = () => new ApiError({ code: 'REFRESH_LOCK_UNAVAILABLE', message: 'A peer rotated the session; its token has not arrived yet' })
const randomId = () => Math.random().toString(36).slice(2)

export { fingerprint }

/**
 * Owns every credential and the rules for using them. It has no React or router dependency, so its
 * concurrency can be tested directly. Each tab has one; see README.md for the full design.
 *
 * Why refresh is this careful: refresh tokens are single-use and reuse revokes the whole session
 * family, and rotating also kills the previous access token immediately. So each rotation happens
 * under a cross-tab lock using the token read inside that lock, and the new access token is handed
 * to the other tabs. If each tab rotated for itself they would invalidate one another endlessly.
 */
export const createSessionManager = ({
  http,
  storage,
  channel,
  withLock,
  now = Date.now,
  peerReplyMs = PEER_REPLY_MS,
  peerRotationMs = PEER_ROTATION_MS,
  spentTokenWaitMs = SPENT_TOKEN_WAIT_MS,
}) => {
  let accessToken = null
  let refreshing = null
  let restoring = null
  let loggingOut = null
  let refreshBlockedUntil = 0
  let refreshBlockedError = null
  // Bumped whenever the session this tab knows ends or is replaced. Work that started earlier (a
  // refresh in flight, a restore, a sign-in loading its user) checks it before touching anything.
  let epoch = 0
  // The refresh token this tab's own last rotation produced, until a peer supersedes it. If a peer
  // signs out without knowing about it, this tab is the only one that can revoke it.
  let issued = null
  // Fingerprints of refresh tokens whose session this tab saw signed out. A peer's rotation of one
  // of them is refused, so a late broadcast cannot sign this tab back in. Kept short.
  const signedOut = []
  const rememberSignedOut = (print) => {
    if (!print || signedOut.includes(print)) return
    signedOut.push(print)
    if (signedOut.length > 8) signedOut.shift()
  }
  let state = Object.freeze({
    status: storage.read() ? SESSION_STATUS.DORMANT : SESSION_STATUS.ANONYMOUS,
    user: null,
    endedReason: null,
    pendingChallenge: null,
    recoveryCodes: null,
    failure: null,
  })

  const listeners = new Set()
  const tokenRequests = new Map()
  const rotationWaiters = new Set()

  const update = (patch) => {
    state = Object.freeze({ ...state, ...patch })
    listeners.forEach((listener) => listener())
  }

  const abandonInFlightWork = () => {
    epoch += 1
  }

  const clearLocal = (reason) => {
    abandonInFlightWork()
    accessToken = null
    refreshBlockedUntil = 0
    refreshBlockedError = null
    // recoveryCodes survive on purpose: a session ending must never lose codes shown only once.
    update({ status: SESSION_STATUS.ANONYMOUS, user: null, endedReason: reason, pendingChallenge: null, failure: null })
  }

  /** Best effort. Resolves true only when the server answered that it logged the token out. */
  const revoke = (refreshToken) =>
    http.post('/auth/logout', { refreshToken }).then(
      (response) => unwrap(response)?.loggedOut === true,
      () => false,
    )

  const endSession = (reason = SESSION_END.EXPIRED) => {
    storage.clear()
    issued = null
    clearLocal(reason)
    channel.post({ type: 'ended', reason })
  }

  /** `spent`: fingerprint of the refresh token the peer's rotation consumed (none for a sign-in). */
  const adoptToken = (token, user, spent = null) => {
    // A peer's rotation that finished after this tab began signing out must not sign it back in.
    // A signed-out tab only joins a session through a fresh sign-in, which spends no token.
    if (loggingOut) return
    if (spent && (state.status === SESSION_STATUS.ANONYMOUS || signedOut.includes(spent))) return
    accessToken = token
    issued = null // The peer rotated or signed in, so this tab's own token is no longer the newest.
    rotationWaiters.forEach((resolve) => resolve(token))
    rotationWaiters.clear()
    const knownUser = user ?? state.user
    if (knownUser) update({ status: SESSION_STATUS.AUTHENTICATED, user: knownUser, endedReason: null, failure: null })
  }

  /**
   * A peer ended the session. If this tab rotated the token more recently than that peer could see
   * (its rotation landed in storage just after the peer cleared it), the peer revoked an older
   * token and this tab holds the only live one: it removes it from storage and revokes it.
   */
  const onPeerEnded = ({ reason = SESSION_END.EXPIRED, revoking = null }) => {
    abandonInFlightWork()
    rememberSignedOut(revoking)
    const mine = issued
    issued = null
    if (mine && storage.read() === mine) storage.clear()
    if (mine && reason === SESSION_END.SIGNED_OUT && revoking !== fingerprint(mine)) {
      rememberSignedOut(fingerprint(mine))
      revoke(mine)
      channel.post({ type: 'ended', reason, revoking: fingerprint(mine) })
    }
    if (state.status !== SESSION_STATUS.ANONYMOUS) clearLocal(reason)
  }

  channel.subscribe((message) => {
    switch (message?.type) {
      case 'tokens':
        if (typeof message.accessToken === 'string') adoptToken(message.accessToken, message.user, message.spent)
        break
      case 'ended':
        onPeerEnded(message)
        break
      case 'token-request':
        if (accessToken && state.status === SESSION_STATUS.AUTHENTICATED) {
          channel.post({ type: 'token-response', requestId: message.requestId, accessToken, user: state.user })
        }
        break
      case 'token-response':
        tokenRequests.get(message.requestId)?.(message)
        break
      case 'user':
        if (state.status === SESSION_STATUS.AUTHENTICATED && message.user?.id === state.user?.id) update({ user: message.user })
        break
      default:
    }
  })

  // Fallback for browsers without BroadcastChannel: another tab removed or replaced the token.
  storage.subscribe((token) => {
    if (token === null) {
      abandonInFlightWork()
      issued = null
      if (state.status !== SESSION_STATUS.ANONYMOUS) clearLocal(SESSION_END.SIGNED_OUT)
      return
    }
    if (token !== issued) issued = null
    if (state.status === SESSION_STATUS.ANONYMOUS && !loggingOut) update({ status: SESSION_STATUS.DORMANT, endedReason: null })
  })

  const askPeersForToken = () => {
    if (!channel.available) return Promise.resolve(null)
    return new Promise((resolve) => {
      const requestId = randomId()
      const finish = (reply) => {
        clearTimeout(timer)
        tokenRequests.delete(requestId)
        resolve(reply)
      }
      const timer = setTimeout(() => finish(null), peerReplyMs)
      tokenRequests.set(requestId, finish)
      channel.post({ type: 'token-request', requestId })
    })
  }

  const waitForPeerRotation = (ms = peerRotationMs) =>
    new Promise((resolve) => {
      const done = (token) => {
        clearTimeout(timer)
        rotationWaiters.delete(done)
        resolve(token)
      }
      const timer = setTimeout(() => done(null), ms)
      rotationWaiters.add(done)
    })

  const blockRefresh = (error, cooldownMs) => {
    refreshBlockedUntil = now() + cooldownMs
    refreshBlockedError = error
  }

  /**
   * A refresh came back after the session it belonged to ended or was replaced. Its new token was
   * never stored: revoke it, so it is not left valid on the server.
   */
  const discardRotation = (tokens, startEpoch) => {
    revoke(tokens.refreshToken)
    if (epoch === startEpoch) {
      // Storage changed under this tab with no notice yet: a peer signed out, or signed in afresh.
      if (storage.read()) {
        // Possibly another account: forget this user, and restore whatever is stored now.
        accessToken = null
        update({ status: SESSION_STATUS.DORMANT, user: null, endedReason: null })
      } else {
        clearLocal(SESSION_END.SIGNED_OUT)
      }
    }
    return sessionExpired()
  }

  const rotate = async (failedToken, tokenWhenQueued) => {
    const startEpoch = epoch
    // Runs inside the lock, so no other tab is refreshing. Storage can still lag behind the last
    // holder's rotation; the spent-token check below covers that.
    if (!storage.read()) {
      clearLocal(state.endedReason ?? SESSION_END.EXPIRED)
      throw sessionExpired()
    }
    if (accessToken && accessToken !== failedToken) return accessToken

    if (tokenWhenQueued && storage.read() !== tokenWhenQueued) {
      // A peer rotated while this tab queued. Prefer its access token over rotating again.
      const adopted = accessToken && accessToken !== failedToken ? accessToken : await waitForPeerRotation()
      if (adopted) return adopted
    }

    const refreshToken = storage.read()
    if (!refreshToken) {
      clearLocal(state.endedReason ?? SESSION_END.EXPIRED)
      throw sessionExpired()
    }

    // The lock can arrive before the previous holder's new token and broadcast do (see
    // refresh-lock.js). If a peer already spent this token, spending it again would revoke the
    // whole session: take the peer's token instead, or give up for now and keep the session.
    if (await withLock.wasSpent?.(refreshToken)) {
      const adopted = accessToken && accessToken !== failedToken ? accessToken : await waitForPeerRotation(spentTokenWaitMs)
      if (epoch !== startEpoch) throw sessionExpired()
      if (adopted) return adopted
      throw sessionBusy()
    }
    // The session ended while this tab waited for a peer: never spend a token after that.
    if (epoch !== startEpoch) throw sessionExpired()

    await withLock.markSpent?.(refreshToken)
    issued = null // Being spent now.
    let tokens
    try {
      tokens = unwrap(await http.post('/auth/refresh', { refreshToken }))
    } catch (cause) {
      const error = toApiError(cause)
      // The session ended while the request was out: that, not this failure, decides what happens.
      if (epoch !== startEpoch) throw sessionExpired()
      if (error.status === 401) {
        // A peer that removed the token meanwhile signed out; its notice is on the way.
        if (storage.read() !== refreshToken) clearLocal(SESSION_END.SIGNED_OUT)
        else endSession(SESSION_END.EXPIRED)
        throw sessionExpired()
      }
      // Never a sign-out, and never an immediate retry: a limit or outage says nothing about the
      // session, and hammering would only extend the rate limit.
      if (error.isRateLimited) {
        blockRefresh(error, (error.retryAfterSeconds ?? 0) * 1000 || DEFAULT_RATE_LIMIT_COOLDOWN_MS)
      } else {
        blockRefresh(error, TRANSIENT_FAILURE_COOLDOWN_MS)
      }
      throw error
    }

    // Signed out, or replaced by a new sign-in, while the request was out: the new token must
    // never reach storage, where it would bring the ended session back on the next page load.
    if (epoch !== startEpoch || storage.read() !== refreshToken) throw discardRotation(tokens, startEpoch)

    refreshBlockedUntil = 0
    refreshBlockedError = null
    storage.write(tokens.refreshToken)
    issued = tokens.refreshToken
    accessToken = tokens.accessToken
    channel.post({ type: 'tokens', accessToken, user: state.user, spent: fingerprint(refreshToken) })
    return tokens.accessToken
  }

  /**
   * Returns a usable access token, rotating at most once per tab and once across tabs. `failedToken`
   * is the token a request was rejected with: if that is no longer current, a rotation already
   * happened and the current token is simply returned.
   */
  const refreshAccessToken = (failedToken = accessToken) => {
    if (loggingOut) return Promise.reject(sessionExpired())
    if (accessToken && failedToken && accessToken !== failedToken) return Promise.resolve(accessToken)
    if (refreshing) return refreshing
    if (now() < refreshBlockedUntil) return Promise.reject(refreshBlockedError)
    const tokenWhenQueued = storage.read()
    refreshing = withLock(() => rotate(failedToken, tokenWhenQueued)).finally(() => {
      refreshing = null
    })
    return refreshing
  }

  const fetchUser = async (token, { retry = true } = {}) => {
    try {
      const response = await http.get('/users/me', { headers: { Authorization: `Bearer ${token}` } })
      return unwrap(response).user
    } catch (cause) {
      const error = toApiError(cause)
      if (retry && error.status === 401 && error.code === 'AUTHENTICATION_REQUIRED') {
        return fetchUser(await refreshAccessToken(token), { retry: false })
      }
      throw error
    }
  }

  const failureOf = (error) => ({ code: error.code, status: error.status, retryAfterSeconds: error.retryAfterSeconds })

  /** Turns a stored token into a live session. Safe to call repeatedly. */
  const restore = () => {
    if (state.status === SESSION_STATUS.AUTHENTICATED && accessToken) return Promise.resolve()
    if (restoring) return restoring
    restoring = (async () => {
      if (!storage.read() || loggingOut) {
        if (state.status !== SESSION_STATUS.ANONYMOUS) update({ status: SESSION_STATUS.ANONYMOUS })
        return
      }
      const startEpoch = epoch
      update({ status: SESSION_STATUS.RESTORING, failure: null })
      try {
        let token = accessToken
        let user = state.user
        if (!token) {
          const peer = await askPeersForToken()
          if (epoch !== startEpoch) return // Ended while waiting; whoever ended it updated the state.
          if (peer?.accessToken) {
            token = peer.accessToken
            user = peer.user ?? user
            accessToken = token
          }
        }
        if (!token) token = await refreshAccessToken(null)
        if (!user) user = await fetchUser(token)
        if (epoch !== startEpoch) return
        update({ status: SESSION_STATUS.AUTHENTICATED, user, endedReason: null, failure: null })
      } catch (cause) {
        const error = toApiError(cause)
        if (epoch !== startEpoch) return
        if (error.code !== 'SESSION_EXPIRED' && storage.read()) {
          update({ status: SESSION_STATUS.UNAVAILABLE, failure: failureOf(error) })
        }
      }
    })().finally(() => {
      restoring = null
    })
    return restoring
  }

  /** Starts a session from a successful login or MFA verification. */
  const establish = async ({ accessToken: token, refreshToken }) => {
    // Nothing still running for an earlier session may land on top of this one. A logout still
    // waiting for the server cannot revoke this session: it took its token when it started.
    abandonInFlightWork()
    const startEpoch = epoch
    issued = null
    storage.write(refreshToken)
    accessToken = token
    update({ status: SESSION_STATUS.RESTORING, pendingChallenge: null, endedReason: null, failure: null })
    try {
      // The login response has no role, so /users/me is always the source of truth.
      const user = await fetchUser(token)
      if (epoch !== startEpoch) return // Signed out while the user loaded.
      update({ status: SESSION_STATUS.AUTHENTICATED, user })
      channel.post({ type: 'tokens', accessToken, user })
    } catch (cause) {
      const error = toApiError(cause)
      if (epoch !== startEpoch) return
      if (error.code !== 'SESSION_EXPIRED' && storage.read()) update({ status: SESSION_STATUS.UNAVAILABLE, failure: failureOf(error) })
    }
  }

  /**
   * Ends the session here and in every tab at once, then asks the server to revoke it.
   *
   * Everything local happens before anything waits: the refresh token leaves storage, the access
   * token leaves memory, other tabs are told, and any refresh still in flight anywhere is set to
   * revoke its result instead of storing it (see rotate). Closing the tab a moment later can no
   * longer leave a usable token behind. It takes no lock, so a slow refresh in another tab cannot
   * hold it up.
   *
   * Resolves `{ confirmed }`: true only when the server answered that it logged the token out. The
   * local sign-out stands either way.
   */
  const logout = () => {
    if (loggingOut) return loggingOut
    const refreshToken = storage.read()
    const print = refreshToken ? fingerprint(refreshToken) : null
    storage.clear()
    issued = null
    rememberSignedOut(print)
    clearLocal(SESSION_END.SIGNED_OUT)
    channel.post({ type: 'ended', reason: SESSION_END.SIGNED_OUT, revoking: print })
    loggingOut = (refreshToken ? revoke(refreshToken) : Promise.resolve(false))
      .then((confirmed) => ({ confirmed }))
      .finally(() => {
        loggingOut = null
      })
    return loggingOut
  }

  /** For a request: waits for a rotation in progress, and wakes a dormant session if needed. */
  const getRequestToken = async () => {
    if (loggingOut) return null
    if (refreshing) return refreshing
    if (accessToken) return accessToken
    return storage.read() ? refreshAccessToken(null) : null
  }

  return Object.freeze({
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getAccessToken: () => accessToken,
    getRequestToken,
    hasStoredSession: () => Boolean(storage.read()),
    refreshAccessToken,
    restore,
    establish,
    logout,
    endSession,
    setUser(user) {
      update({ user })
      channel.post({ type: 'user', user })
    },
    setPendingChallenge(pendingChallenge) {
      update({ pendingChallenge, endedReason: null })
    },
    clearEndedReason() {
      if (state.endedReason) update({ endedReason: null })
    },
    /** Keeps codes in memory until the visitor confirms they saved them, whatever happens to the session. */
    holdRecoveryCodes(codes, { reauthenticate = false } = {}) {
      update({ recoveryCodes: Object.freeze({ codes: Object.freeze([...codes]), reauthenticate }) })
    },
    acknowledgeRecoveryCodes() {
      update({ recoveryCodes: null })
    },
  })
}
