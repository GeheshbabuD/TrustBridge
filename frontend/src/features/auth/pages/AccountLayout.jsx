import { NavLink, Outlet } from 'react-router'
import { LogOut, ShieldCheck, UserRound } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/lib/auth/useAuth'
import { cn } from '@/utils/cn'
import { ProtectedRoute } from '../components/RouteGuards'
import { StepUpProvider } from '../components/StepUpProvider'

const navigationFor = (_role) => [
  { label: 'Profile', to: ROUTES.account, end: true, Icon: UserRound },
  { label: 'Security', to: ROUTES.accountSecurity, end: false, Icon: ShieldCheck },
]

function AccountShell() {
  const { user, isAdmin, logout } = useAuth()

  return (
    <div className="page-container py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-overline uppercase text-accent-fg">Your account</p>
          <p className="truncate text-body-sm text-fg-muted">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Badge variant="primary" size="sm">
              Administrator
            </Badge>
          )}
          <Button variant="outline" size="sm" leadingIcon={<LogOut aria-hidden="true" />} onClick={logout}>
            Log out
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Account" className="-mx-gutter overflow-x-auto px-gutter lg:mx-0 lg:px-0">
          <ul className="flex gap-1 lg:flex-col">
            {navigationFor(user.role).map(({ label, to, end, Icon }) => (
              <li key={to} className="shrink-0">
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex h-10 items-center gap-2 rounded-control px-3 text-body-sm font-medium transition-colors duration-(--duration-fast) [&_svg]:size-4',
                      isActive ? 'bg-primary text-on-primary' : 'text-fg-muted hover:bg-fg/5 hover:text-fg',
                    )
                  }
                >
                  <Icon aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

/** Every /account page: requires a session, and has step-up available for sensitive actions. */
export function AccountLayout() {
  return (
    <ProtectedRoute>
      <StepUpProvider>
        <AccountShell />
      </StepUpProvider>
    </ProtectedRoute>
  )
}
