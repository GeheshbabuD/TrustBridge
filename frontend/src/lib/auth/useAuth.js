import { use } from 'react'
import { AuthContext } from './auth-context'

/** Session state and actions. Must be used inside <AuthProvider>. */
export function useAuth() {
  const value = use(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.')
  return value
}
