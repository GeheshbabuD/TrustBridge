import { lazy } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SceneHost } from '@/three'
import { ConceptNotice, SceneStepper, useSceneDemo } from '../../shared'
import { heroPhases } from '../content'
import { VaultIllustration } from './VaultIllustration'

const VaultScene = lazy(() => import('../scene/VaultScene'))

/** Split hero: copy on the left, the Vault on the right with controls for its three phases. */
export function EscrowHero() {
  // The static illustration and the reduced-motion frame both show the aligned rings.
  const demo = useSceneDemo('conditions')

  return (
    <section aria-labelledby="escrow-title" className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_78%_40%,rgb(204_251_241/0.6),transparent_70%)]"
      />
      <div className="page-container grid items-center gap-10 py-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <div className="flex flex-col items-start gap-6">
          <Badge variant="accent" icon={<ShieldCheck />}>
            Escrow protection
          </Badge>
          <h1 id="escrow-title" className="text-h1 text-fg">
            Payment waits in escrow until the deal is done
          </h1>
          <p className="max-w-xl text-body-lg text-fg-muted">
            Buyer and seller agree the conditions first. The payment is recorded as funded in escrow and is released
            only when those conditions are met, or when a reviewed dispute decides otherwise.
          </p>
          <ConceptNotice className="max-w-xl">
            This page explains how escrow is designed to work. Escrow transactions are not available yet.
          </ConceptNotice>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="#lifecycle" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              Explore the lifecycle
              <ArrowRight />
            </Link>
            <Link to={ROUTES.register} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              Get started
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="relative overflow-hidden rounded-dialog border border-border bg-surface shadow-lg">
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_45%,rgb(204_251_241/0.5),transparent_75%)]" />
            <SceneHost
              scene={VaultScene}
              fallback={<VaultIllustration className="size-full p-6" />}
              label="An escrow vault: three lock rings around a glass chamber align when the conditions are met, then open to release the transaction. Beacons on the plinth mark progress along the lifecycle."
              className="h-[clamp(18rem,62vw,30rem)] lg:h-[30rem]"
              sceneProps={demo.sceneProps}
              {...demo.hostProps}
            />
          </div>
          <SceneStepper
            demo={demo}
            steps={heroPhases}
            label="Escrow phases"
            note="Simulated demonstration. No escrow transaction is taking place."
          />
        </div>
      </div>
    </section>
  )
}
