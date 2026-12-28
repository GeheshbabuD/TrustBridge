import { Link } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { FEATURE_PAGES } from '@/constants/features'
import { FEATURE_SUMMARIES } from './summaries'

/** Previous and next feature pages (wrapping around), so visitors can read them in sequence. */
export function NextFeature({ current }) {
  const index = FEATURE_PAGES.findIndex((page) => page.key === current)
  const previous = FEATURE_PAGES[(index - 1 + FEATURE_PAGES.length) % FEATURE_PAGES.length]
  const next = FEATURE_PAGES[(index + 1) % FEATURE_PAGES.length]

  return (
    <nav aria-label="More features" className="border-t border-border bg-surface">
      <div className="page-container grid gap-4 py-10 sm:grid-cols-2">
        {[
          { page: previous, label: 'Previous feature', Icon: ArrowLeft, align: 'start' },
          { page: next, label: 'Next feature', Icon: ArrowRight, align: 'end' },
        ].map(({ page, label, Icon, align }) => (
          <Link
            key={label}
            to={page.path}
            className={`group flex flex-col gap-1.5 rounded-card border border-border bg-canvas p-5 transition-[border-color,box-shadow] duration-(--duration-base) hover:border-border-strong hover:shadow-md ${align === 'end' ? 'sm:items-end sm:text-right' : ''}`}
          >
            <span className="inline-flex items-center gap-1.5 text-caption font-semibold uppercase tracking-wide text-accent-fg [&_svg]:size-3.5">
              {align === 'start' && <Icon aria-hidden="true" />}
              {label}
              {align === 'end' && <Icon aria-hidden="true" />}
            </span>
            <span className="text-h4 text-fg">{page.title}</span>
            <span className="text-body-sm text-fg-muted">{FEATURE_SUMMARIES[page.key]}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
