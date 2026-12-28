import { lazy } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Scale } from 'lucide-react'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SceneHost } from '@/three'
import { ConceptNotice, SceneStepper, useSceneDemo } from '../../shared'
import { stages } from '../content'
import { BalanceIllustration } from './BalanceIllustration'

const BalanceScene = lazy(() => import('../scene/BalanceScene'))

const lifecycleSteps = stages.map(({ code, name, body }) => ({ key: code, label: name, description: body }))

/** Mirrored split hero on a muted surface: the Balance and its lifecycle left, copy on the right. */
export function DisputesHero() {
  const demo = useSceneDemo('UNDER_REVIEW')

  return (
    <section aria-labelledby="disputes-title" className="border-b border-border bg-surface-muted">
      <div className="page-container grid items-center gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <div className="flex flex-col items-start gap-6 lg:order-2">
          <Badge variant="accent" icon={<Scale />}>
            Dispute resolution
          </Badge>
          <h1 id="disputes-title" className="text-h1 text-fg">
            When something goes wrong, a person reviews it
          </h1>
          <p className="text-body-lg text-fg-muted">
            Either party can raise a dispute on a transaction. Both sides share evidence, and a TrustBridge administrator
            decides how the transaction proceeds, with the reason recorded. Nothing is released while a dispute is open.
          </p>
          <ConceptNotice>Disputes cannot be raised yet; this is how the process is designed.</ConceptNotice>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="#process" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              Follow a dispute
              <ArrowRight />
            </Link>
            <Link to={ROUTES.register} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              Get started
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:order-1">
          <SceneHost
            scene={BalanceScene}
            fallback={<BalanceIllustration className="size-full p-4" />}
            label="A balance scale with a tray of buyer evidence and a tray of seller evidence. A reviewer's lens examines each side while the beam stays level, and a recorded decision appears above the pivot without favouring either side."
            className="h-[clamp(18rem,70vw,30rem)] lg:h-[28rem]"
            sceneProps={demo.sceneProps}
            {...demo.hostProps}
          />
          <SceneStepper
            demo={demo}
            steps={lifecycleSteps}
            label="Dispute lifecycle"
            note="Simulated demonstration. The scene never shows an outcome: an administrator decides each dispute."
          />
        </div>
      </div>
    </section>
  )
}
