import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'

/** Rendered by React Router when a route throws while rendering or loading. */
export function RouteErrorPage() {
  const error = useRouteError()
  const isResponse = isRouteErrorResponse(error)

  if (import.meta.env.DEV && !isResponse) console.error(error)

  return (
    <section aria-labelledby="route-error-title" className="page-container py-section">
      <title>Something went wrong · TrustBridge</title>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 text-center">
        <p className="text-overline uppercase text-accent-fg">{isResponse ? `Error ${error.status}` : 'Unexpected error'}</p>
        <h1 id="route-error-title" className="text-h1 text-fg">
          Something went wrong
        </h1>
        <p className="text-body-lg text-fg-muted">This page could not be displayed. Please try again.</p>
        <Link to={ROUTES.home} reloadDocument className={buttonVariants({ variant: 'primary', className: 'mt-2' })}>
          Back to home
        </Link>
      </div>
    </section>
  )
}
