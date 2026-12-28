import { useMemo, useSyncExternalStore } from 'react'
import { loginWithPassword, verifyLoginChallenge } from '@/features/auth/api/auth.api'
import { AuthContext } from '@/lib/auth/auth-context'
import { session } from '@/lib/auth/session'
import { SESSION_STATUS } from '@/lib/auth/session-manager'

const login = async (credentials) => {
  const result = await loginWithPassword(credentials)
  if (result.mfaRequired) {
    session.setPendingChallenge({ challengeToken: result.challengeToken, expiresAt: result.expiresAt })
    return { mfaRequired: true }
  }
  await session.establish(result)
  return { mfaRequired: false }
}

const verifyChallenge = async (code) => {
  const { challengeToken } = session.getState().pendingChallenge ?? {}
  await session.establish(await verifyLoginChallenge({ challengeToken, code }))
}

const actions = Object.freeze({
  login,
  verifyChallenge,
  logout: session.logout,
  restore: session.restore,
  endSession: session.endSession,
  setUser: session.setUser,
  holdRecoveryCodes: session.holdRecoveryCodes,
  acknowledgeRecoveryCodes: session.acknowledgeRecoveryCodes,
})

/** Exposes the session manager to React. All session rules live in the manager, not here. */
export function AuthProvider({ children }) {
  const state = useSyncExternalStore(session.subscribe, session.getState)

  const value = useMemo(
    () => ({
      ...state,
      ...actions,
      isAuthenticated: state.status === SESSION_STATUS.AUTHENTICATED,
      /** True whenever a session may exist, even before it is confirmed: use it for navigation. */
      hasSession: state.status !== SESSION_STATUS.ANONYMOUS,
      isAdmin: state.user?.role === 'ADMIN',
    }),
    [state],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
