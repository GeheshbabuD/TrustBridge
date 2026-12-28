import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/motion'
import { buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { HomeSection } from './HomeSection'

/** Closing call to action on a navy panel (the only dark surface on the page). */
export function FinalCta() {
  return (
    <HomeSection labelledBy="final-cta-title">
      <div className="page-container">
        <Reveal
          data-theme="dark"
          className="relative isolate overflow-hidden rounded-dialog bg-canvas px-6 py-14 text-center shadow-xl sm:px-12 sm:py-20"
        >
          <CtaBackdrop />
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
            <h2 id="final-cta-title" className="text-h1 text-fg">
              Make your next transaction a protected one
            </h2>
            <p className="text-body-lg text-fg-muted">
              Create an account to get started. One account works for both buying and selling.
            </p>
            <div className="mt-3 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link to={ROUTES.register} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                Get started
                <ArrowRight />
              </Link>
              <Link to={ROUTES.login} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                Log in
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </HomeSection>
  )
}

/** Faint bridge cables behind the panel content. */
function CtaBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 400"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 -z-10 size-full stroke-teal-400"
      fill="none"
    >
      <path d="M-20 360 Q220 300 340 90 Q600 520 860 90 Q980 300 1220 360" strokeWidth="1.5" opacity="0.35" />
      <path d="M-20 380 H1220" strokeWidth="1" opacity="0.2" />
      <path d="M340 60 V400 M860 60 V400" strokeWidth="1" opacity="0.18" />
    </svg>
  )
}
