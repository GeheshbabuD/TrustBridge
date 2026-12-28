import { lazy } from 'react'
import { Link } from 'react-router'
import { ArrowRight, KeyRound, ScanFace, Smartphone } from 'lucide-react'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SceneHost } from '@/three'
import { ConceptNotice, SceneStepper, useSceneDemo } from '../../shared'
import { verificationSteps } from '../content'
import { ShieldIllustration } from './ShieldIllustration'

const ShieldScene = lazy(() => import('../scene/ShieldScene'))

/** Centred hero: headline above a circular portal, flanked by the two sign-in factors. */
export function VerificationHero() {
  const demo = useSceneDemo('code')

  return (
    <section aria-labelledby="verification-title" className="relative isolate overflow-hidden py-12 sm:py-16">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(45%_45%_at_50%_68%,rgb(204_251_241/0.55),transparent_72%)]" />
      <div className="page-container flex flex-col items-center gap-12">
        <div className="flex max-w-3xl flex-col items-center gap-6 text-center">
          <Badge variant="accent" icon={<ScanFace />}>
            Identity verification
          </Badge>
          <h1 id="verification-title" className="text-h1 text-fg">
            Proving it is really you
          </h1>
          <p className="text-body-lg text-fg-muted">
            Account verification layers a password with codes from an authenticator app, plus a fresh check before
            sensitive actions. These protections are built in the backend but are not yet ready for production.
          </p>
          <ConceptNotice className="text-left">
            Nothing here verifies who a buyer or seller is in the real world.
          </ConceptNotice>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="#layers" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              See the layers
              <ArrowRight />
            </Link>
            <Link to={ROUTES.register} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              Get started
            </Link>
          </div>
        </div>

        <div className="grid w-full max-w-5xl items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
          <FactorCard Icon={KeyRound} kind="Something you know" title="Your password" body="Stored only as a bcrypt hash, never as readable text." className="md:order-1" />
          <SceneHost
            scene={ShieldScene}
            fallback={<ShieldIllustration className="size-full p-3" />}
            label="Rotating rings around an account: the core lights for the password, six code segments light in turn while a timer ring drains, a step-up token passes the top of the outer ring, and a ring of one-time recovery codes appears."
            className="order-first mx-auto aspect-square w-[min(100%,22rem)] overflow-hidden rounded-full border border-border bg-surface shadow-lg md:order-2 md:w-[24rem]"
            sceneProps={demo.sceneProps}
            {...demo.hostProps}
          />
          <FactorCard Icon={Smartphone} kind="Something you have" title="An authenticator code" body="A six-digit code from an app on your phone, new every 30 seconds." className="md:order-3" />
        </div>
        <SceneStepper
          demo={demo}
          steps={verificationSteps}
          label="Verification steps"
          note="Simulated demonstration, shown faster than real time. This pictures account security only, not who a person is."
          className="w-full max-w-3xl"
        />
      </div>
    </section>
  )
}

function FactorCard({ Icon, kind, title, body, className }) {
  return (
    <div className={`flex flex-col gap-2 rounded-card border border-border bg-surface p-5 shadow-sm ${className}`}>
      <span className="flex items-center gap-2 text-overline uppercase text-accent-fg [&_svg]:size-4">
        <Icon aria-hidden="true" />
        {kind}
      </span>
      <h2 className="text-h4 text-fg">{title}</h2>
      <p className="text-body-sm text-fg-muted">{body}</p>
    </div>
  )
}
