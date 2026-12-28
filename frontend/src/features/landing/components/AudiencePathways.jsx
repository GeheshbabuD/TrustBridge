import { Link } from 'react-router'
import { ArrowRight, ChevronRight, CircleCheck } from 'lucide-react'
import { RevealGroup, RevealItem } from '@/components/motion'
import { buttonVariants, Card } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { audiences } from '../content'
import { HomeSection, SectionHeading } from './HomeSection'

/**
 * Buyer and seller pathways. Both cards share one layout, size and emphasis so neither audience
 * reads as secondary. Each card is an in-page navigation target (#buyers, #sellers).
 */
export function AudiencePathways() {
  return (
    <HomeSection labelledBy="audiences-title">
      <div className="page-container flex flex-col gap-12">
        <SectionHeading
          id="audiences-title"
          eyebrow="Buyers and sellers"
          title="Built for both sides of the deal"
          description="One account works for buying and selling. Your role is set for each transaction."
        />

        <RevealGroup className="grid gap-6 md:grid-cols-2">
          {audiences.map((audience) => (
            <RevealItem key={audience.id} className="flex">
              <Card
                as="article"
                id={audience.id}
                tabIndex={-1}
                aria-labelledby={`${audience.id}-title`}
                variant="elevated"
                padding="lg"
                className="w-full scroll-mt-20 gap-6! focus:outline-none"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-lg bg-primary text-on-primary [&_svg]:size-5">
                    <audience.icon aria-hidden="true" />
                  </span>
                  <p className="text-overline uppercase text-accent-fg">{audience.label}</p>
                </div>

                <div className="flex flex-col gap-3">
                  <h3 id={`${audience.id}-title`} className="text-h3 text-fg">
                    {audience.title}
                  </h3>
                  <p className="text-body text-fg-muted">{audience.description}</p>
                </div>

                <ol
                  aria-label={`${audience.label}: how a transaction goes`}
                  className="flex flex-wrap items-center gap-x-1 gap-y-2 rounded-lg bg-surface-muted p-3"
                >
                  {audience.journey.map((stage, index) => (
                    <li key={stage} className="flex items-center gap-1 text-body-sm font-medium text-fg">
                      {index > 0 && <ChevronRight aria-hidden="true" className="size-4 text-fg-subtle" />}
                      <span className="rounded-md bg-surface px-2.5 py-1 shadow-xs">{stage}</span>
                    </li>
                  ))}
                </ol>

                <ul className="flex flex-col gap-3">
                  {audience.benefits.map((benefit) => (
                    <li key={benefit} className="flex gap-3 text-body-sm text-fg">
                      <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-fg" />
                      {benefit}
                    </li>
                  ))}
                </ul>

                <Link
                  to={ROUTES.register}
                  className={buttonVariants({ variant: 'primary', size: 'lg', className: 'mt-auto self-start' })}
                >
                  {audience.cta}
                  <ArrowRight />
                </Link>
              </Card>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </HomeSection>
  )
}
