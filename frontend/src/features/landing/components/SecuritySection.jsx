import { RevealGroup, RevealItem } from '@/components/motion'
import { HOME_SECTIONS } from '@/constants/routes'
import { securityItems } from '../content'
import { HomeSection, SectionHeading } from './HomeSection'

/** Account security. Lists only safeguards implemented in the platform (see content.js). */
export function SecuritySection() {
  return (
    <HomeSection id={HOME_SECTIONS.security} labelledBy="security-title" className="bg-surface-muted">
      <div className="page-container flex flex-col gap-12">
        <SectionHeading
          id="security-title"
          eyebrow="Security"
          title="Account protection at the foundation"
          description="These safeguards are built into how TrustBridge handles sign-in and access. We list only protections the platform implements."
        />

        <RevealGroup as="ul" className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {securityItems.map(({ icon: Icon, title, description }) => (
            <RevealItem as="li" key={title} className="flex flex-col gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-accent-fg shadow-xs [&_svg]:size-5">
                <Icon aria-hidden="true" />
              </span>
              <h3 className="text-h4 text-fg">{title}</h3>
              <p className="text-body-sm text-fg-muted">{description}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </HomeSection>
  )
}
