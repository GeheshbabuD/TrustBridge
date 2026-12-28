import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'

const messages = {
  legal: 'This document is being prepared and will be published before launch.',
}

/**
 * Placeholder for a route that is planned but not built yet. It states that clearly instead of
 * imitating the real page, so every link on the site resolves to an honest destination.
 */
export function PlannedRoutePage({ title, kind }) {
  return (
    <section aria-labelledby="planned-title" className="page-container py-section">
      <title>{`${title} · TrustBridge`}</title>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 text-center">
        <Badge variant="info" dot>
          Coming soon
        </Badge>
        <h1 id="planned-title" className="text-h1 text-fg">
          {title}
        </h1>
        <p className="text-body-lg text-fg-muted">{messages[kind]}</p>
        <Link to={ROUTES.home} className={buttonVariants({ variant: 'primary', className: 'mt-2' })}>
          <ArrowLeft />
          Back to home
        </Link>
      </div>
    </section>
  )
}
