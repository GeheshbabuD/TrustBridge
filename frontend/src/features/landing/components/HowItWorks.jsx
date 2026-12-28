import { RevealGroup, RevealItem } from '@/components/motion'
import { HOME_SECTIONS } from '@/constants/routes'
import { steps } from '../content'
import { HomeSection, SectionHeading } from './HomeSection'

/** Four-step escrow lifecycle. Vertical timeline on mobile, horizontal from the lg breakpoint. */
export function HowItWorks() {
  return (
    <HomeSection id={HOME_SECTIONS.howItWorks} labelledBy="how-it-works-title">
      <div className="page-container flex flex-col gap-14">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="How TrustBridge works"
          title="Four steps from agreement to release"
          description="Every transaction follows the same protected path, so both sides always know what happens next."
        />

        <div className="relative">
          {/* Connector line behind the step markers */}
          <span
            aria-hidden="true"
            className="absolute bottom-6 left-6 top-6 w-px bg-border lg:inset-x-[12.5%] lg:bottom-auto lg:top-6 lg:h-px lg:w-auto"
          />
          <RevealGroup as="ol" interval={0.08} className="relative grid gap-10 lg:grid-cols-4 lg:gap-8">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <RevealItem as="li" key={title} className="flex gap-5 lg:flex-col lg:items-center lg:text-center">
                <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-accent-fg shadow-sm [&_svg]:size-5">
                  <Icon aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-[0.6875rem] font-semibold text-on-primary"
                  >
                    {index + 1}
                  </span>
                </span>
                <div className="flex flex-col gap-2 pt-1 lg:pt-0">
                  <h3 className="text-h4 text-fg">
                    <span className="sr-only">Step {index + 1}: </span>
                    {title}
                  </h3>
                  <p className="text-body-sm text-fg-muted">{description}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </HomeSection>
  )
}
