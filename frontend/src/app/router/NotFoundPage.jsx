import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'

export function NotFoundPage() {
  return (
    <section aria-labelledby="not-found-title" className="page-container py-section">
      <title>Page not found · TrustBridge</title>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 text-center">
        <p className="text-overline uppercase text-accent-fg">Error 404</p>
        <h1 id="not-found-title" className="text-h1 text-fg">
          Page not found
        </h1>
        <p className="text-body-lg text-fg-muted">The page you are looking for does not exist or has moved.</p>
        <Link to={ROUTES.home} className={buttonVariants({ variant: 'primary', className: 'mt-2' })}>
          Back to home
        </Link>
      </div>
    </section>
  )
}
