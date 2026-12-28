import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { HoverDepth, RevealGroup, RevealItem } from '@/components/motion'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { HOME_SECTIONS } from '@/constants/routes'
import { features } from '../content'
import { HomeSection, SectionHeading } from './HomeSection'

/**
 * Introduces the six features and links to their pages. Each card is one link (the title,
 * stretched over the card), so it reads as a single, clearly named target.
 */
export function FeatureOverview() {
  return (
    <HomeSection id={HOME_SECTIONS.features} labelledBy="features-title" className="bg-surface-muted">
      <div className="page-container flex flex-col gap-12">
        <SectionHeading
          id="features-title"
          eyebrow="Features"
          title="Everything a protected transaction needs"
          description="Six connected capabilities, each with its own page to explore."
        />

        <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {features.map(({ key, path, title, description, icon: Icon }) => (
            <RevealItem as="li" key={key} className="flex">
              <HoverDepth className="flex w-full">
              <Card interactive className="group w-full">
                <span className="flex size-11 items-center justify-center rounded-lg bg-accent-soft text-accent-fg transition-transform duration-(--duration-base) ease-standard motion-safe:group-hover:scale-110 [&_svg]:size-5">
                  <Icon aria-hidden="true" />
                </span>
                <CardHeader>
                  <CardTitle>
                    <Link to={path} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none">
                      {title}
                    </Link>
                  </CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <span
                  aria-hidden="true"
                  className="mt-auto inline-flex items-center gap-1.5 text-body-sm font-medium text-accent-fg [&_svg]:size-4"
                >
                  Explore
                  <ArrowRight className="transition-transform duration-(--duration-base) ease-standard motion-safe:group-hover:translate-x-1" />
                </span>
              </Card>
              </HoverDepth>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </HomeSection>
  )
}
