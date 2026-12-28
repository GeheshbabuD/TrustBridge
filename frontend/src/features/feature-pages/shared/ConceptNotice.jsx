import { Link } from 'react-router'
import { FlaskConical } from 'lucide-react'
import { cn } from '@/utils/cn'

/**
 * Hero note that the page describes a product in development. Static text (not a live region),
 * linking to the page's status section for specifics.
 */
export function ConceptNotice({ children, className }) {
  return (
    <p
      className={cn(
        'flex items-start gap-2.5 rounded-control border border-border bg-surface/80 px-3.5 py-2.5 text-body-sm text-fg-muted',
        className,
      )}
    >
      <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-fg" />
      <span>
        <span className="font-semibold text-fg">In development.</span> {children}{' '}
        {/* Vertical padding on an inline link enlarges its target without moving the text. */}
        <Link to="#status" className="py-1 font-medium text-accent-fg underline underline-offset-4">
          See what exists today
        </Link>
        .
      </span>
    </p>
  )
}
