import { Link } from 'react-router'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Parallax } from '@/components/motion'
import { Badge, buttonVariants } from '@/components/ui'
import { HOME_SECTIONS, homeSectionPath, ROUTES } from '@/constants/routes'
import { HeroScene } from './HeroScene'

/**
 * Hero: headline and calls to action above a full-width panorama of the Digital Bridge, on the
 * brand's navy night canvas. The text is not animated in, so the headline paints immediately (it
 * is the largest contentful element).
 */
export function HeroSection() {
  return (
    <section data-theme="dark" aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-canvas">
      <Parallax
        distance={70}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_66%,rgb(45_212_191/0.16),transparent_72%),radial-gradient(45%_40%_at_50%_0%,rgb(45_212_191/0.07),transparent_75%)]"
      />

      <div className="page-container flex flex-col items-center pt-10 text-center sm:pt-14 lg:pt-16">
        <Badge variant="accent" icon={<ShieldCheck />}>
          Escrow-protected transactions
        </Badge>
        <h1 id="hero-title" className="mt-6 max-w-4xl text-display text-fg">
          The secure bridge between buyers and sellers
        </h1>
        <p className="mt-5 max-w-2xl text-body-lg text-fg-muted">
          TrustBridge is designed to keep each payment in escrow until the agreed conditions are met, so both sides can
          transact with confidence.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link to={ROUTES.register} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
            Get started
            <ArrowRight />
          </Link>
          <Link
            to={homeSectionPath(HOME_SECTIONS.howItWorks)}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            How it works
          </Link>
        </div>
      </div>

      <HeroScene className="mx-auto mt-4 h-[clamp(16rem,40vw,31rem)] w-full max-w-[100rem]" />
    </section>
  )
}
