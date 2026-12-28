import { lazy } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CreditCard } from 'lucide-react'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SceneHost } from '@/three'
import { ConceptNotice, SceneStepper, useSceneDemo } from '../../shared'
import { attemptStates, paymentJourney } from '../content'
import { PipelineIllustration } from './PipelineIllustration'

const PipelineScene = lazy(() => import('../scene/PipelineScene'))

const dot = {
  neutral: 'bg-fg-subtle',
  info: 'bg-info',
  success: 'bg-success',
  danger: 'bg-danger',
}

/** Full-bleed navy hero: copy above a wide tunnel, with its controls and a legend of states below. */
export function PaymentsHero() {
  const demo = useSceneDemo('captured')

  return (
    <section data-theme="dark" aria-labelledby="payments-title" className="relative isolate overflow-hidden bg-canvas">
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-[radial-gradient(60%_70%_at_50%_100%,rgb(45_212_191/0.16),transparent_70%)]" />
      <div className="page-container grid gap-8 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end lg:gap-16 lg:pt-20">
        <div className="flex flex-col items-start gap-6">
          <Badge variant="accent" icon={<CreditCard />}>
            Secure payments
          </Badge>
          <h1 id="payments-title" className="text-h1 text-fg">
            Every payment attempt, tracked to its outcome
          </h1>
        </div>
        <div className="flex flex-col gap-5">
          <p className="text-body-lg text-fg-muted">
            Payments into escrow are designed around server-side verification: an attempt counts only when the server
            has confirmed it with the payment provider, never because a browser says it worked.
          </p>
          <ConceptNotice>No payment provider is connected, and no payments can be made yet.</ConceptNotice>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="#principles" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              How verification works
              <ArrowRight />
            </Link>
            <Link to={ROUTES.register} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              Get started
            </Link>
          </div>
        </div>
      </div>

      <SceneHost
        scene={PipelineScene}
        fallback={<PipelineIllustration className="size-full px-4" />}
        label="A payment attempt travels a tunnel of rings through Created, Pending and Captured gates. One attempt branches off to Failed, then a retry returns to Created and is captured and verified."
        className="mx-auto mt-6 h-[clamp(16rem,36vw,27rem)] w-full max-w-[100rem]"
        sceneProps={demo.sceneProps}
        {...demo.hostProps}
      />

      <div className="page-container flex flex-col gap-6 pb-12 sm:pb-16">
        <SceneStepper
          demo={demo}
          steps={paymentJourney}
          label="Payment journey"
          note="Simulated demonstration using invented data. No payment has been made, captured or retried."
          className="mx-auto w-full max-w-3xl"
        />
        <ul aria-label="Attempt states" className="flex flex-wrap justify-center gap-2">
          {attemptStates.map((state) => (
            <li key={state.code} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-caption font-semibold text-fg">
              <span aria-hidden="true" className={`size-2 rounded-full ${dot[state.tone]}`} />
              {state.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
