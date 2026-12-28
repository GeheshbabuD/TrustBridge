import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '@/app/providers/AppProviders'
import { routes } from '@/app/router/router'
import { ROUTES } from '@/constants/routes'
import { api } from '@/lib/api/client'
import { http } from '@/lib/api/http'
import { session } from '@/lib/auth/session'
import { SESSION_END, SESSION_STATUS } from '@/lib/auth/session-manager'
import { createMockBackend, fail, ok, token, USER } from '@/test/mock-backend'
import { STEP_UP_PURPOSE } from './step-up'

/*
 * Every flow runs through the real routes, providers and session manager, against a MOCKED backend.
 * These prove the frontend follows the documented contract, not that the real backend does.
 */

const PASSWORD = 'correct-horse-battery'
const CHALLENGE = token('challenge')
const SESSION_TOKENS = { accessToken: 'access-1', refreshToken: token('refresh-1'), tokenType: 'Bearer' }
const RECOVERY_CODES = Array.from({ length: 10 }, (_, index) => String(index).repeat(32))
const SECRET = 'JBSWY3DPEHPK3PXP'

let backend

const renderApp = (path = '/', state) => {
  const router = createMemoryRouter(routes, { initialEntries: [{ pathname: path, state }] })
  const view = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { router, ...view }
}

const signedIn = async (user = USER) => {
  backend.on('GET', '/users/me', ok({ user }))
  await session.establish(SESSION_TOKENS)
  backend.calls.length = 0
}

const expectNoAxeViolations = async (container) => {
  const { violations } = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  })
  expect(violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.html}`)).toEqual([])
}

/** Exact label, allowing the required-field asterisk. "Password" must not match "Confirm password". */
const labelled = (label) => new RegExp(`^${label}\\*?$`)

const fill = async (label, value) => {
  const field = await screen.findByLabelText(labelled(label), { selector: 'input' })
  await userEvent.clear(field)
  await userEvent.type(field, value)
}

beforeEach(() => {
  backend = createMockBackend()
  http.defaults.adapter = backend.adapter
  api.defaults.adapter = backend.adapter
  session.endSession()
  session.acknowledgeRecoveryCodes()
  session.clearEndedReason()
  window.localStorage.clear()
})

describe('registration', () => {
  it('creates an account with no tokens, then goes to login', async () => {
    backend.on('POST', '/auth/register', ok({ user: { id: USER.id } }, 201))
    const { router } = renderApp(ROUTES.register)
    await fill('Display name', 'Asha')
    await fill('Email', ' ASHA@example.com ')
    await fill('Password', PASSWORD)
    await fill('Confirm password', PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    await screen.findByText('Your account is ready. Sign in to continue.')
    expect(router.state.location.pathname).toBe(ROUTES.login)
    expect(backend.calls[0].body).toEqual({ email: 'asha@example.com', password: PASSWORD, displayName: 'Asha' })
    expect(session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('validates in the browser, because the API returns no field errors', async () => {
    renderApp(ROUTES.register)
    await fill('Email', 'not-an-email')
    await fill('Password', 'short')
    await fill('Confirm password', 'different')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy()
    expect(screen.getByText('Use at least 12 characters.')).toBeTruthy()
    expect(screen.getByText('The passwords do not match.')).toBeTruthy()
    expect(backend.calls).toHaveLength(0)
    expect(document.activeElement).toBe(screen.getByLabelText('Email', { exact: false }))
  })

  it('shows a conflict without revealing whether the email exists', async () => {
    backend.on('POST', '/auth/register', fail(409, 'REGISTRATION_CONFLICT'))
    renderApp(ROUTES.register)
    await fill('Email', 'taken@example.com')
    await fill('Password', PASSWORD)
    await fill('Confirm password', PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect((await screen.findByRole('alert')).textContent).toContain('could not create an account')
  })

  it('does not offer fake email verification', async () => {
    renderApp(ROUTES.register)
    await screen.findByRole('button', { name: 'Create account' })
    expect(document.body.textContent).not.toMatch(/verify your email|confirmation email/i)
    expect(document.body.textContent).toContain('Password reset is not available yet')
  })
})

describe('login', () => {
  const submitLogin = async () => {
    await fill('Email', USER.email)
    await fill('Password', PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
  }

  it('signs in, loads the role from /users/me and opens the account', async () => {
    backend.on('POST', '/auth/login', ok({ user: { id: USER.id, email: USER.email }, ...SESSION_TOKENS }))
    backend.on('GET', '/users/me', ok({ user: USER }))
    const { router } = renderApp(ROUTES.login)
    await submitLogin()

    await screen.findByRole('heading', { name: 'Profile' })
    expect(router.state.location.pathname).toBe(ROUTES.account)
    expect(session.getState().user.role).toBe('USER')
  })

  it('keeps the access token out of browser storage', async () => {
    backend.on('POST', '/auth/login', ok(SESSION_TOKENS))
    backend.on('GET', '/users/me', ok({ user: USER }))
    renderApp(ROUTES.login)
    await submitLogin()
    await screen.findByRole('heading', { name: 'Profile' })

    const stored = JSON.stringify({ ...window.localStorage }) + JSON.stringify({ ...window.sessionStorage })
    expect(stored).not.toContain(SESSION_TOKENS.accessToken)
    expect(stored).not.toContain(PASSWORD)
  })

  it('shows a wrong password as an error', async () => {
    backend.on('POST', '/auth/login', fail(401, 'INVALID_CREDENTIALS'))
    renderApp(ROUTES.login)
    await submitLogin()
    expect((await screen.findByRole('alert')).textContent).toContain('email or password is incorrect')
    expect(session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('gives retry guidance on 429', async () => {
    backend.on('POST', '/auth/login', fail(429, 'AUTH_LOGIN_RATE_LIMITED', { 'retry-after': '300' }))
    renderApp(ROUTES.login)
    await submitLogin()
    expect((await screen.findByRole('alert')).textContent).toContain('about 5 minutes')
  })

  it('submits once however fast the button is pressed', async () => {
    let release
    backend.on('POST', '/auth/login', () => new Promise((resolve) => { release = () => resolve(fail(401, 'INVALID_CREDENTIALS')) }))
    renderApp(ROUTES.login)
    await fill('Email', USER.email)
    await fill('Password', PASSWORD)
    const button = screen.getByRole('button', { name: 'Log in' })
    await userEvent.click(button)
    await userEvent.click(button)
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(release).toBeTypeOf('function'))
    expect(backend.callsTo('POST', '/auth/login')).toHaveLength(1)
    release()
  })

  it('offers no fake password reset', async () => {
    renderApp(ROUTES.login)
    await screen.findByRole('button', { name: 'Log in' })
    expect(screen.queryByRole('link', { name: /forgot|reset/i })).toBeNull()
  })

  it('lets the password be shown and hidden', async () => {
    renderApp(ROUTES.login)
    const field = await screen.findByLabelText('Password', { exact: false, selector: 'input' })
    expect(field.type).toBe('password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(field.type).toBe('text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(field.type).toBe('password')
  })
})

describe('MFA login', () => {
  const reachChallenge = async (path = ROUTES.login, state) => {
    backend.on('POST', '/auth/login', ok({ mfaRequired: true, challengeToken: CHALLENGE, expiresAt: '2026-11-05T10:00:00Z' }, 202))
    const app = renderApp(path, state)
    await fill('Email', USER.email)
    await fill('Password', PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await screen.findByRole('heading', { name: 'Two-step verification' })
    return app
  }

  it('moves to the challenge on a 202, with no tokens yet and nothing secret in the URL', async () => {
    const { router } = await reachChallenge()
    expect(router.state.location.pathname).toBe(ROUTES.verifyMfa)
    expect(JSON.stringify(router.state.location)).not.toContain(CHALLENGE)
    expect(session.hasStoredSession()).toBe(false)
  })

  it('verifies a code, then loads the user', async () => {
    backend.on('POST', '/auth/mfa/challenge/verify', ok(SESSION_TOKENS))
    backend.on('GET', '/users/me', ok({ user: USER }))
    await reachChallenge()
    await fill('6-digit code', '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }))

    await screen.findByRole('heading', { name: 'Profile' })
    expect(backend.callsTo('POST', '/auth/mfa/challenge/verify')[0].body).toEqual({ challengeToken: CHALLENGE, code: '123456' })
    expect(backend.callsTo('GET', '/users/me')).toHaveLength(1)
  })

  it('accepts a recovery code instead', async () => {
    backend.on('POST', '/auth/mfa/challenge/verify', ok(SESSION_TOKENS))
    backend.on('GET', '/users/me', ok({ user: USER }))
    await reachChallenge()
    await userEvent.click(screen.getByRole('button', { name: 'Use a recovery code' }))
    await fill('Recovery code', 'abcd-ef01-2345-6789-abcd-ef01-2345-6789')
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }))

    await screen.findByRole('heading', { name: 'Profile' })
    expect(backend.callsTo('POST', '/auth/mfa/challenge/verify')[0].body.code).toBe('ABCDEF0123456789ABCDEF0123456789')
  })

  it('clears a rejected code and keeps the challenge for another try', async () => {
    backend.on('POST', '/auth/mfa/challenge/verify', fail(401, 'INVALID_MFA_CHALLENGE'))
    await reachChallenge()
    await fill('6-digit code', '000000')
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }))

    expect((await screen.findByRole('alert')).textContent).toContain('not accepted')
    expect(screen.getByLabelText('6-digit code', { exact: false }).value).toBe('')
    expect(session.getState().pendingChallenge).toBeTruthy()
  })

  it('sends a visitor with no challenge back to login', async () => {
    const { router } = renderApp(ROUTES.verifyMfa)
    await screen.findByRole('button', { name: 'Log in' })
    expect(router.state.location.pathname).toBe(ROUTES.login)
  })

  it('returns to the original destination after MFA', async () => {
    backend.on('POST', '/auth/mfa/challenge/verify', ok(SESSION_TOKENS))
    backend.on('GET', '/users/me', ok({ user: USER }))
    backend.on('GET', '/auth/mfa/status', ok({ enabled: true, enrollmentPending: false, requiredByPolicy: false, unusedRecoveryCodes: 10 }))
    const { router } = await reachChallenge(ROUTES.login, { from: { pathname: ROUTES.accountSecurity } })
    await fill('6-digit code', '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Verify' }))
    await screen.findByRole('heading', { name: 'Security' })
    expect(router.state.location.pathname).toBe(ROUTES.accountSecurity)
  })
})

describe('protected routes', () => {
  it('sends a visitor to login and keeps the destination', async () => {
    const { router } = renderApp(ROUTES.accountSecurity)
    await screen.findByRole('button', { name: 'Log in' })
    expect(router.state.location.pathname).toBe(ROUTES.login)
    expect(router.state.location.state.from.pathname).toBe(ROUTES.accountSecurity)
  })

  it('never renders protected content while a session is being restored', async () => {
    window.localStorage.setItem('trustbridge.session.v1', token('stored'))
    let finishRefresh
    backend.on('POST', '/auth/refresh', () => new Promise((resolve) => { finishRefresh = () => resolve(ok({ ...SESSION_TOKENS, refreshToken: token('next') })) }))
    backend.on('GET', '/users/me', ok({ user: USER }))
    session.restore()
    renderApp(ROUTES.account)
    await waitFor(() => expect(finishRefresh).toBeTypeOf('function'))
    await screen.findByRole('status')
    expect(screen.queryByRole('heading', { name: 'Profile' })).toBeNull()
    finishRefresh()
    await screen.findByRole('heading', { name: 'Profile' })
  })

  it('sends a signed-in visitor away from login and registration', async () => {
    await signedIn()
    const { router } = renderApp(ROUTES.register)
    await screen.findByRole('heading', { name: 'Profile' })
    expect(router.state.location.pathname).toBe(ROUTES.account)
  })

  it('shows a retry, not a sign-out, when restoring is rate limited', async () => {
    window.localStorage.setItem('trustbridge.session.v1', token('stored'))
    backend.on('POST', '/auth/refresh', fail(429, 'AUTH_SESSION_RATE_LIMITED'))
    session.restore()
    renderApp(ROUTES.account)
    await screen.findByRole('heading', { name: 'We could not confirm your session' })
    expect(session.hasStoredSession()).toBe(true)
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })

  it('uses the existing 404 page for unknown routes', async () => {
    renderApp('/account/nope')
    await screen.findByRole('heading', { name: 'Page not found' })
  })

  it('hides self-service actions the API refuses for administrators', async () => {
    await signedIn({ ...USER, role: 'ADMIN' })
    backend.on('GET', '/auth/mfa/status', ok({ enabled: true, enrollmentPending: false, requiredByPolicy: true, unusedRecoveryCodes: 10 }))
    renderApp(ROUTES.accountSecurity)
    await screen.findByText('Create new recovery codes')
    expect(screen.getByText('Administrator')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Turn off' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Deactivate account' })).toBeNull()
  })
})

describe('sessions', () => {
  it('loads the profile', async () => {
    await signedIn()
    renderApp(ROUTES.account)
    await screen.findByRole('heading', { name: 'Profile' })
    expect(screen.getAllByText(USER.email).length).toBeGreaterThan(0)
    expect(screen.getByLabelText('Display name').value).toBe('Asha')
  })

  it('sends only what changed when saving the profile', async () => {
    await signedIn()
    backend.on('PATCH', '/users/me', ok({ user: { ...USER, profile: { ...USER.profile, displayName: 'Asha R' } } }))
    renderApp(ROUTES.account)
    await fill('Display name', 'Asha R')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByText('Your profile has been saved.')
    expect(backend.callsTo('PATCH', '/users/me')[0].body).toEqual({ displayName: 'Asha R' })
    expect(session.getState().user.profile.displayName).toBe('Asha R')
  })

  it('is honest that notifications are not sent yet', async () => {
    await signedIn()
    renderApp(ROUTES.account)
    expect(await screen.findByText(/does not send notifications yet/)).toBeTruthy()
  })

  it('refreshes silently when the access token has expired', async () => {
    await signedIn()
    backend.on('GET', '/auth/mfa/status', (_body, config) =>
      config.headers.Authorization === 'Bearer access-2'
        ? ok({ enabled: false, enrollmentPending: false, requiredByPolicy: false, unusedRecoveryCodes: 0 })
        : fail(401, 'AUTHENTICATION_REQUIRED'),
    )
    backend.on('POST', '/auth/refresh', ok({ accessToken: 'access-2', refreshToken: token('refresh-2'), tokenType: 'Bearer' }))
    renderApp(ROUTES.accountSecurity)
    await screen.findByRole('link', { name: 'Set up two-step verification' })
    expect(backend.callsTo('POST', '/auth/refresh')).toHaveLength(1)
    expect(session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
  })

  it('returns to login with an explanation when the session has expired, keeping the destination', async () => {
    await signedIn()
    backend.on('GET', '/auth/mfa/status', fail(401, 'AUTHENTICATION_REQUIRED'))
    backend.on('POST', '/auth/refresh', fail(401, 'INVALID_REFRESH_TOKEN'))
    const { router } = renderApp(ROUTES.accountSecurity)
    await screen.findByText('Your session ended. Sign in again to continue.')
    expect(router.state.location.pathname).toBe(ROUTES.login)
    expect(router.state.location.state.from.pathname).toBe(ROUTES.accountSecurity)
  })

  it('logs out, clearing the session even when the request fails', async () => {
    await signedIn()
    backend.on('POST', '/auth/logout', fail(500, 'INTERNAL_SERVER_ERROR'))
    const { router } = renderApp(ROUTES.account)
    await screen.findByRole('heading', { name: 'Profile' })
    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Log out' }))

    await screen.findByText('You have signed out.')
    expect(router.state.location.pathname).toBe(ROUTES.login)
    // The message shows at once, but the stored token goes once the cross-tab lock is held, which
    // takes at least 40 ms on the lease fallback used here. It goes just before the request is sent,
    // so the request is the exact moment to check, and proves the failing call really happened.
    await waitFor(() => expect(backend.callsTo('POST', '/auth/logout')).toHaveLength(1))
    expect(backend.callsTo('POST', '/auth/logout')[0].body).toEqual({ refreshToken: SESSION_TOKENS.refreshToken })
    expect(session.hasStoredSession()).toBe(false)
    expect(session.getAccessToken()).toBeNull()
  })

  it('shows account links on a public page without spending a refresh', async () => {
    window.localStorage.setItem('trustbridge.session.v1', token('stored'))
    window.dispatchEvent(new StorageEvent('storage', { key: 'trustbridge.session.v1' }))
    expect(session.getState().status).toBe(SESSION_STATUS.DORMANT)

    renderApp('/')
    const header = within(await screen.findByRole('banner'))
    expect(header.getByRole('link', { name: 'Account' })).toBeTruthy()
    expect(header.queryByRole('link', { name: 'Log in' })).toBeNull()
    expect(within(screen.getByRole('contentinfo')).queryByRole('link', { name: 'Log in' })).toBeNull()
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Your account' })).toBeTruthy()
    expect(backend.calls).toHaveLength(0)
  })

  it('signs this tab out when another tab removes the session', async () => {
    await signedIn()
    window.localStorage.removeItem('trustbridge.session.v1')
    window.dispatchEvent(new StorageEvent('storage', { key: 'trustbridge.session.v1' }))
    expect(session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
    expect(session.getAccessToken()).toBeNull()
  })
})

describe('MFA enrollment and recovery codes', () => {
  const enrollment = { enrollmentId: 'e1', expiresAt: '2026-11-05T10:10:00Z', secret: SECRET, provisioningUri: `otpauth://totp/TrustBridge:a?secret=${SECRET}&issuer=TrustBridge` }

  const reachRecoveryCodes = async () => {
    await signedIn()
    backend.on('POST', '/auth/mfa/enroll', ok(enrollment, 201))
    backend.on('POST', '/auth/mfa/verify', ok({ enabled: true, recoveryCodes: RECOVERY_CODES }))
    const app = renderApp(ROUTES.accountMfa)
    await userEvent.click(await screen.findByRole('button', { name: 'Start setup' }))
    await fill('6-digit code', '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Turn on two-step verification' }))
    await screen.findByRole('heading', { name: 'Save your recovery codes' })
    return app
  }

  it('does not start enrollment until asked, because that reserves a 10-minute window', async () => {
    await signedIn()
    renderApp(ROUTES.accountMfa)
    await screen.findByRole('button', { name: 'Start setup' })
    expect(backend.callsTo('POST', '/auth/mfa/enroll')).toHaveLength(0)
  })

  it('shows a locally drawn QR code and the setup key', async () => {
    await signedIn()
    backend.on('POST', '/auth/mfa/enroll', ok(enrollment, 201))
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderApp(ROUTES.accountMfa)
    await userEvent.click(await screen.findByRole('button', { name: 'Start setup' }))
    await screen.findByRole('img', { name: /QR code/ })
    expect(screen.getByText('JBSW Y3DP EHPK 3PXP')).toBeTruthy()
    expect(document.querySelector('img[src^="http"]')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('moves focus to the new step, because starting removes the button that had it', async () => {
    await signedIn()
    backend.on('POST', '/auth/mfa/enroll', ok(enrollment, 201))
    renderApp(ROUTES.accountMfa)
    await userEvent.click(await screen.findByRole('button', { name: 'Start setup' }))
    const heading = await screen.findByRole('heading', { name: 'Add TrustBridge to your app' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
  })

  it('explains a setup already in progress', async () => {
    await signedIn()
    backend.on('POST', '/auth/mfa/enroll', fail(409, 'MFA_ENROLLMENT_PENDING'))
    renderApp(ROUTES.accountMfa)
    await userEvent.click(await screen.findByRole('button', { name: 'Start setup' }))
    expect((await screen.findByRole('alert')).textContent).toContain('about 10 minutes')
  })

  it('displays every recovery code', async () => {
    await reachRecoveryCodes()
    const list = screen.getByRole('list', { name: 'Recovery codes' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(10)
    RECOVERY_CODES.forEach((code) => expect(within(list).getByText(code)).toBeTruthy())
  })

  it('requires confirmation before continuing', async () => {
    await reachRecoveryCodes()
    const button = screen.getByRole('button', { name: 'Continue to sign in' })
    expect(button.disabled).toBe(true)
    await userEvent.click(screen.getByRole('checkbox', { name: /saved these codes/ }))
    expect(button.disabled).toBe(false)
  })

  it('never loses the codes when the session ends, which enabling MFA itself causes', async () => {
    await reachRecoveryCodes()
    session.endSession(SESSION_END.EXPIRED)
    await waitFor(() => expect(session.getState().status).toBe(SESSION_STATUS.ANONYMOUS))
    expect(screen.getByRole('heading', { name: 'Save your recovery codes' })).toBeTruthy()
    expect(screen.getByText(RECOVERY_CODES[0])).toBeTruthy()
  })

  it('warns before the page is closed with unsaved codes', async () => {
    await reachRecoveryCodes()
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('never stores recovery codes or the secret in the browser', async () => {
    await reachRecoveryCodes()
    const stored = JSON.stringify({ ...window.localStorage }) + JSON.stringify({ ...window.sessionStorage })
    expect(stored).not.toContain(RECOVERY_CODES[1])
    expect(stored).not.toContain(SECRET)
  })

  it('finishes by signing in again, because the password-only session is no longer valid', async () => {
    backend.on('POST', '/auth/logout', ok({ loggedOut: true }))
    const { router } = await reachRecoveryCodes()
    await userEvent.click(screen.getByRole('checkbox', { name: /saved these codes/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue to sign in' }))

    await screen.findByText('Two-step verification is on. Sign in with your authenticator app.')
    expect(router.state.location.pathname).toBe(ROUTES.login)
    expect(session.hasStoredSession()).toBe(false)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('keeps focus in the page when new codes are dismissed, which changes no route', async () => {
    await signedIn()
    const { router } = renderApp(ROUTES.account)
    await screen.findByRole('heading', { name: 'Profile' })
    act(() => session.holdRecoveryCodes(RECOVERY_CODES))
    await userEvent.click(await screen.findByRole('checkbox', { name: /saved these codes/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    await screen.findByRole('heading', { name: 'Profile' })
    expect(router.state.location.pathname).toBe(ROUTES.account)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })
})

describe('focus across pages', () => {
  it('moves to the main content when a link that had focus disappears', async () => {
    renderApp(ROUTES.login)
    const form = await screen.findByRole('main')
    await userEvent.click(within(form).getByRole('link', { name: 'Create an account' }))
    await screen.findByRole('heading', { name: 'Create your account' })
    await waitFor(() => expect(document.activeElement).toBe(form))
  })

  it('takes no focus on the first page shown, so the first Tab still reaches the skip link', async () => {
    renderApp(ROUTES.login)
    await screen.findByRole('heading', { name: 'Log in' })
    expect(document.activeElement).toBe(document.body)
  })
})

describe('step-up authentication', () => {
  const stepUpResponses = () => {
    backend.on('POST', '/auth/mfa/step-up/challenge', ok({ challengeToken: CHALLENGE, purpose: 'X', resourceType: 'USER', resourceId: USER.id, expiresAt: '2026-11-05T10:05:00Z' }, 201))
  }

  const submitPasswordChange = async () => {
    await fill('Current password', PASSWORD)
    await fill('New password', 'a-brand-new-password')
    await fill('Confirm new password', 'a-brand-new-password')
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
  }

  it('changes a password directly when MFA is off, then signs in again', async () => {
    await signedIn()
    backend.on('POST', '/users/me/password', ok({ changed: true, sessionsInvalidated: true }))
    const { router } = renderApp(ROUTES.accountPassword)
    await submitPasswordChange()

    await screen.findByText('Your password has changed. Sign in with your new password.')
    expect(router.state.location.pathname).toBe(ROUTES.login)
    expect(backend.callsTo('POST', '/auth/mfa/step-up/challenge')).toHaveLength(0)
    expect(session.hasStoredSession()).toBe(false)
  })

  it('asks for a code on MFA_ASSURANCE_REQUIRED, then retries once', async () => {
    await signedIn()
    stepUpResponses()
    let allowed = false
    backend.on('POST', '/users/me/password', () => (allowed ? ok({ changed: true }) : fail(403, 'MFA_ASSURANCE_REQUIRED')))
    backend.on('POST', '/auth/mfa/step-up/verify', () => {
      allowed = true
      return ok({ purpose: 'USER_PASSWORD_CHANGE' })
    })
    renderApp(ROUTES.accountPassword)
    await submitPasswordChange()

    const dialog = await screen.findByRole('dialog', { hidden: true })
    expect(dialog.textContent).toContain('to change your password')
    await within(dialog).findByLabelText('6-digit code', { exact: false })
    await userEvent.type(within(dialog).getByLabelText('6-digit code', { exact: false }), '123456')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Verify', hidden: true }))

    await screen.findByText('Your password has changed. Sign in with your new password.')
    expect(backend.callsTo('POST', '/auth/mfa/step-up/challenge')[0].body).toEqual({ purpose: STEP_UP_PURPOSE.USER_PASSWORD_CHANGE, resourceId: USER.id })
    expect(backend.callsTo('POST', '/users/me/password')).toHaveLength(2)
  })

  it('keeps the session and the dialog when a code is wrong', async () => {
    await signedIn()
    stepUpResponses()
    backend.on('POST', '/users/me/password', fail(403, 'MFA_ASSURANCE_REQUIRED'))
    backend.on('POST', '/auth/mfa/step-up/verify', fail(401, 'INVALID_MFA_CHALLENGE'))
    renderApp(ROUTES.accountPassword)
    await submitPasswordChange()
    const dialog = await screen.findByRole('dialog', { hidden: true })
    await within(dialog).findByLabelText('6-digit code', { exact: false })
    await userEvent.type(within(dialog).getByLabelText('6-digit code', { exact: false }), '000000')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Verify', hidden: true }))

    expect((await within(dialog).findByRole('alert', { hidden: true })).textContent).toContain('not accepted')
    expect(backend.callsTo('POST', '/auth/refresh')).toHaveLength(0)
    expect(session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
  })

  it('cancels cleanly and leaves the form usable', async () => {
    await signedIn()
    stepUpResponses()
    backend.on('POST', '/users/me/password', fail(403, 'MFA_ASSURANCE_REQUIRED'))
    renderApp(ROUTES.accountPassword)
    await submitPasswordChange()
    const dialog = await screen.findByRole('dialog', { hidden: true })
    await within(dialog).findByLabelText('6-digit code', { exact: false })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel', hidden: true }))

    await waitFor(() => expect(dialog.open).toBe(false))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('button', { name: 'Change password' }).getAttribute('aria-busy')).toBeNull()
  })

  it('explains that a recovery-code session cannot step up', async () => {
    await signedIn()
    backend.on('POST', '/users/me/password', fail(403, 'MFA_ASSURANCE_REQUIRED'))
    backend.on('POST', '/auth/mfa/step-up/challenge', fail(403, 'MFA_STEP_UP_REQUIRED'))
    renderApp(ROUTES.accountPassword)
    await submitPasswordChange()
    const dialog = await screen.findByRole('dialog', { hidden: true })
    expect((await within(dialog).findByRole('alert', { hidden: true })).textContent).toContain('not a recovery code')
    expect(within(dialog).getByRole('button', { name: 'Sign out and sign in again', hidden: true })).toBeTruthy()
  })

  it('reports a wrong current password before any step-up', async () => {
    await signedIn()
    backend.on('POST', '/users/me/password', fail(403, 'CURRENT_PASSWORD_INVALID'))
    renderApp(ROUTES.accountPassword)
    await submitPasswordChange()
    expect((await screen.findByRole('alert')).textContent).toContain('current password is incorrect')
    expect(backend.callsTo('POST', '/auth/mfa/step-up/challenge')).toHaveLength(0)
  })

  it('offers every documented purpose', () => {
    expect(Object.keys(STEP_UP_PURPOSE).sort()).toEqual(
      ['ADMIN_USER_STATUS_UPDATE', 'ESCROW_REFUND', 'ESCROW_RELEASE', 'MFA_DISABLE', 'MFA_RECOVERY_CODES_REGENERATE', 'USER_ACCOUNT_DEACTIVATE', 'USER_PASSWORD_CHANGE'].sort(),
    )
  })
})

describe('account deactivation', () => {
  it('needs the password and the typed confirmation', async () => {
    await signedIn()
    renderApp(ROUTES.accountDeactivate)
    await screen.findByRole('heading', { name: 'Deactivate account' })
    await userEvent.click(within(screen.getByRole('form', { name: 'Deactivate account' })).getByRole('button', { name: 'Deactivate account' }))
    expect(await screen.findByText('Enter your password.')).toBeTruthy()
    expect(screen.getByText('Type DEACTIVATE to confirm.')).toBeTruthy()
    expect(backend.calls).toHaveLength(0)
  })

  it('deactivates after a final confirmation, sending the exact confirmation value', async () => {
    await signedIn()
    backend.on('POST', '/users/me/deactivate', ok({ deactivated: true, sessionsInvalidated: true }))
    const { router } = renderApp(ROUTES.accountDeactivate)
    await fill('Current password', PASSWORD)
    await fill('Type DEACTIVATE to confirm', 'DEACTIVATE')
    await userEvent.click(within(screen.getByRole('form', { name: 'Deactivate account' })).getByRole('button', { name: 'Deactivate account' }))
    const dialog = await screen.findByRole('dialog', { name: 'Deactivate your account?', hidden: true })
    expect(backend.calls).toHaveLength(0)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Deactivate', hidden: true }))

    await screen.findByText('Your account has been deactivated.')
    expect(router.state.location.pathname).toBe(ROUTES.login)
    expect(backend.callsTo('POST', '/users/me/deactivate')[0].body).toEqual({ currentPassword: PASSWORD, confirmation: 'DEACTIVATE' })
  })

  it('is not offered to administrators', async () => {
    await signedIn({ ...USER, role: 'ADMIN' })
    renderApp(ROUTES.accountDeactivate)
    await screen.findByRole('heading', { name: 'Page not found' })
  })
})

describe('accessibility (axe, in jsdom, so no colour contrast)', () => {
  it.each([
    ['login', ROUTES.login, 'Log in'],
    ['registration', ROUTES.register, 'Create account'],
  ])('%s page has no violations', async (_name, path, button) => {
    const { container } = renderApp(path)
    await screen.findByRole('button', { name: button })
    await expectNoAxeViolations(container)
  })

  it('account pages have no violations', async () => {
    await signedIn()
    backend.on('GET', '/auth/mfa/status', ok({ enabled: true, enrollmentPending: false, requiredByPolicy: false, unusedRecoveryCodes: 2 }))
    for (const [path, heading] of [
      [ROUTES.account, 'Profile'],
      [ROUTES.accountSecurity, 'Security'],
      [ROUTES.accountPassword, 'Change password'],
    ]) {
      const { container, unmount } = renderApp(path)
      await screen.findByRole('heading', { name: heading })
      await expectNoAxeViolations(container)
      unmount()
    }
  })

  it('links errors to their fields', async () => {
    renderApp(ROUTES.login)
    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }))
    const email = await screen.findByLabelText('Email', { exact: false })
    expect(email.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(email.getAttribute('aria-describedby')).textContent).toContain('Enter your email')
  })

  it('moves focus to the recovery codes heading, because the whole page was replaced', async () => {
    await signedIn()
    session.holdRecoveryCodes(RECOVERY_CODES)
    renderApp(ROUTES.account)
    const heading = await screen.findByRole('heading', { name: 'Save your recovery codes' })
    await waitFor(() => expect(document.activeElement).toBe(heading))
  })
})

describe('secrets', () => {
  it('never reach the console during a full sign-in', async () => {
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((method) => vi.spyOn(console, method).mockImplementation(() => {}))
    backend.on('POST', '/auth/login', ok(SESSION_TOKENS))
    backend.on('GET', '/users/me', ok({ user: USER }))
    renderApp(ROUTES.login)
    await fill('Email', USER.email)
    await fill('Password', PASSWORD)
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await screen.findByRole('heading', { name: 'Profile' })

    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls))
    expect(logged).not.toContain(PASSWORD)
    expect(logged).not.toContain(SESSION_TOKENS.refreshToken)
    expect(logged).not.toContain(SESSION_TOKENS.accessToken)
  })
})
