import { Link } from 'react-router'
import { FEATURE_PAGES } from '@/constants/features'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/lib/auth/useAuth'
import { Logo } from './Logo'
import { primaryNav } from './navigation'

const guestLinks = [
  { label: 'Log in', to: ROUTES.login },
  { label: 'Create an account', to: ROUTES.register },
]

const sessionLinks = [
  { label: 'Your account', to: ROUTES.account },
  { label: 'Security', to: ROUTES.accountSecurity },
]

const columnsFor = (hasSession) => [
  { title: 'Features', links: FEATURE_PAGES.map((page) => ({ label: page.title, to: page.path })) },
  { title: 'Platform', links: primaryNav.filter((item) => item.label !== 'Features') },
  { title: 'Account', links: hasSession ? sessionLinks : guestLinks },
  {
    title: 'Legal',
    links: [
      { label: 'Terms of service', to: ROUTES.terms },
      { label: 'Privacy policy', to: ROUTES.privacy },
    ],
  },
]

// Read once per page load; a static year is fine for a copyright line.
const YEAR = new Date().getFullYear()

export function SiteFooter() {
  const { hasSession } = useAuth()

  return (
    <footer className="border-t border-border bg-surface">
      <div className="page-container grid gap-10 py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="flex max-w-xs flex-col gap-4">
          <Link to={ROUTES.home} aria-label="TrustBridge home" className="w-fit rounded-control">
            <Logo />
          </Link>
          <p className="text-body-sm text-fg-muted">
            Escrow-protected transactions that connect buyers and sellers securely.
          </p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {columnsFor(hasSession).map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <h2 className="text-body-sm font-semibold text-fg">{column.title}</h2>
              <ul className="flex flex-col gap-1">
                {column.links.map((link) => (
                  <li key={link.to}>
                    {/* py-1 gives each link a 28px-tall target */}
                    <Link
                      to={link.to}
                      className="inline-block rounded-xs py-1 text-body-sm text-fg-muted transition-colors duration-(--duration-fast) hover:text-fg"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-border">
        <div className="page-container flex flex-col gap-2 py-6 text-caption text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© {YEAR} TrustBridge</p>
          <p>TrustBridge is in active development. Features described here may change before launch.</p>
        </div>
      </div>
    </footer>
  )
}
