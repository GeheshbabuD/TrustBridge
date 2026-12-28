import { lazy } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Route } from 'lucide-react'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SceneHost } from '@/three'
import { ConceptNotice, SceneStepper, useSceneDemo } from '../../shared'
import { milestones } from '../content'
import { RibbonIllustration } from './RibbonIllustration'

const RibbonScene = lazy(() => import('../scene/RibbonScene'))

const milestoneSteps = milestones.map(({ code, name, meaning }) => ({ key: code, label: name, description: meaning }))

/**
 * Scene-first hero: the full-width Milestone Ribbon leads, and the copy sits on a card that
 * overlaps the band's lower edge, below the ribbon, beside the controls for its milestones.
 */
export function TrackingHero() {
  const demo = useSceneDemo('IN_PROGRESS')

  return (
    <section aria-labelledby="tracking-title" className="relative isolate pb-12 lg:pb-16">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(241_244_249)_0%,rgb(248_250_252)_70%)]" />
      <SceneHost
        scene={RibbonScene}
        // lg:pb-32 matches the card's overlap, so the card never covers the illustrated milestones.
        fallback={<RibbonIllustration className="size-full px-4 lg:pb-32" />}
        label="A rising path with eight milestone beacons between a buyer lane and a seller lane. A progress line travels along it, and each beacon it reaches lights up, raises a record and marks the lane of the party who acted."
        className="mx-auto h-[clamp(16rem,48vw,22rem)] w-full max-w-[100rem] lg:h-[clamp(18rem,40svh,30rem)]"
        sceneProps={demo.sceneProps}
        {...demo.hostProps}
      />
      <div className="page-container relative -mt-10 grid gap-6 lg:-mt-32 lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] lg:items-start">
        <div className="flex max-w-xl flex-col items-start gap-5 rounded-dialog border border-border bg-surface/95 p-6 shadow-xl backdrop-blur-sm sm:p-8">
          <Badge variant="accent" icon={<Route />}>
            Transaction tracking
          </Badge>
          <h1 id="tracking-title" className="text-h1 text-fg">
            Know where every transaction stands
          </h1>
          <p className="text-body-lg text-fg-muted">
            Every status change is designed to be recorded: what changed, who or what changed it, and when. Buyer and
            seller follow the same history.
          </p>
          <ConceptNotice>Tracking is not available yet; the records it would use are defined in the data model.</ConceptNotice>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="#history" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              Explore the history
              <ArrowRight />
            </Link>
            <Link to={ROUTES.register} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              Get started
            </Link>
          </div>
        </div>
        <SceneStepper
          demo={demo}
          steps={milestoneSteps}
          label="Milestones"
          note="Simulated demonstration. No transaction is being tracked."
          className="rounded-dialog border border-border bg-surface/95 p-5 shadow-lg backdrop-blur-sm sm:p-6 lg:mt-40"
        />
      </div>
    </section>
  )
}
