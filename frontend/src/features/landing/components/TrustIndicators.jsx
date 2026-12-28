import { RevealGroup, RevealItem } from '@/components/motion'
import { safeguards } from '../content'

/**
 * Platform safeguards directly under the hero: rules of the platform, not statistics. The card
 * overlaps the hero's lower edge, which carries the eye from the navy scene into the page.
 */
export function TrustIndicators() {
  return (
    <section aria-labelledby="safeguards-title" className="relative z-10 -mt-14 sm:-mt-16">
      <div className="page-container">
        <div className="rounded-dialog border border-border bg-surface p-6 shadow-xl sm:p-8">
          <h2 id="safeguards-title" className="sr-only">
            Platform safeguards
          </h2>
          <RevealGroup as="ul" className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {safeguards.map(({ icon: Icon, title, description }) => (
              <RevealItem as="li" key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-fg [&_svg]:size-5">
                  <Icon aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-body-sm font-semibold text-fg">{title}</h3>
                  <p className="text-body-sm text-fg-muted">{description}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  )
}
