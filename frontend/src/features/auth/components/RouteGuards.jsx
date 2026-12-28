import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { ROUTES } from '@/constants/routes'
import { SESSION_END, SESSION_STATUS } from '@/lib/auth/session-manager'
import { useAuth } from '@/lib/auth/useAuth'
import { SessionLoading, SessionUnavailable } from './SessionStatus'

/** `from` is only ever an internal location; a string is rejected unless it is a local path. */
const safeDestination = (from) => {
  if (typeof from === 'string') return from.startsWith('/') && !from.startsWith('//') ? from : ROUTES.account
  return from?.pathname ? from : ROUTES.account
}

const useRestoreDormantSession = () => {
  const { status, restore } = useAuth()
  useEffect(() => {
    if (status === SESSION_STATUS.DORMANT) restore()
  }, [status, restore])
  return status
}

/**
 * Pages that need a signed-in user. Nothing renders until the session is confirmed. A session ended
 * on purpose, such as by changing a password, does not keep the old destination.
 */
export function ProtectedRoute({ role, children }) {
  const status = useRestoreDormantSession()
  const { user, endedReason } = useAuth()
  const location = useLocation()

  if (status === SESSION_STATUS.UNAVAILABLE) return <SessionUnavailable />
  if (status === SESSION_STATUS.ANONYMOUS) {
    const keepDestination = !endedReason || endedReason === SESSION_END.EXPIRED
    return <Navigate to={ROUTES.login} replace state={keepDestination ? { from: location } : undefined} />
  }
  if (status !== SESSION_STATUS.AUTHENTICATED) return <SessionLoading />
  // A 404, as the API does: the page does not confirm that something exists for other roles.
  if (role && user?.role !== role) return <NotFoundPage />
  return children ?? <Outlet />
}

/** Sign-in pages. A signed-in visitor goes on to where they were heading. */
export function GuestRoute() {
  const status = useRestoreDormantSession()
  const location = useLocation()

  if (status === SESSION_STATUS.UNAVAILABLE) return <SessionUnavailable />
  if (status === SESSION_STATUS.AUTHENTICATED) return <Navigate to={safeDestination(location.state?.from)} replace />
  if (status !== SESSION_STATUS.ANONYMOUS) return <SessionLoading />
  return <Outlet />
}
