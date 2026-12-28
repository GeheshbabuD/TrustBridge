import { RevealGroup, RevealItem } from '@/components/motion'
import { Badge } from '@/components/ui'
import { cn } from '@/utils/cn'
import { CAPABILITY_STATUS, STATUS_AS_OF } from './capabilities'
import { SectionIntro } from './SectionIntro'

export function StatusBadge({ status, size = 'sm' }) {
  const meta = CAPABILITY_STATUS[status]
  return (
    <Badge variant={meta.badge} size={size} dot>
      {meta.label}
    </Badge>
  )
}

/**
 * "Where this feature stands": every capability with its honest status, plus a legend for the
 * statuses used. Each feature page passes its own items.
 *
 * items: [{ title, detail, status: keyof CAPABILITY_STATUS }]
 */
export function CapabilityStatus({ id = 'status', featureTitle, items, className }) {
  const usedStatuses = [...new Set(items.map((item) => item.status))]

  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className={cn('scroll-mt-16 py-section focus:outline-none', className)}>
      <div className="page-container grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <SectionIntro
            id={`${id}-title`}
            eyebrow="Status"
            title={`Where ${featureTitle.toLowerCase()} stands today`}
            lead="TrustBridge is in development. Here is exactly what exists and what does not."
            align="start"
          />
          <dl className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5">
            {usedStatuses.map((status) => (
              <div key={status} className="flex flex-col gap-1">
                <dt>
                  <StatusBadge status={status} />
                </dt>
                <dd className="text-body-sm text-fg-muted">{CAPABILITY_STATUS[status].description}</dd>
              </div>
            ))}
          </dl>
          <p className="text-caption text-fg-subtle">{STATUS_AS_OF}</p>
        </div>

        <RevealGroup as="ul" className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
          {items.map((item) => (
            <RevealItem as="li" key={item.title} className="flex flex-col gap-2 p-5 sm:flex-row sm:items-start sm:gap-6">
              <div className="sm:w-40 sm:shrink-0 sm:pt-0.5">
                <StatusBadge status={item.status} />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-body font-semibold text-fg">{item.title}</h3>
                <p className="text-body-sm text-fg-muted">{item.detail}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
