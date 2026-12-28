import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/motion'
import { buttonVariants } from '@/components/ui'
import { HOME_SECTIONS, homeSectionPath, ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'

const tones = {
  navy: { theme: 'dark', panel: 'bg-canvas shadow-xl' },
  soft: { theme: undefined, panel: 'border border-accent-border bg-accent-soft' },
  plain: { theme: undefined, panel: 'border border-border bg-surface shadow-sm' },
}

/**
 * Closing call to action. "Get started" leads to the registration page; the secondary link returns
 * to the feature overview.
 */
export function FeatureCta({ title, body, tone = 'plain', className }) {
  const style = tones[tone] ?? tones.plain

  return (
    <section aria-labelledby="feature-cta-title" className={cn('py-section', className)}>
      <div className="page-container">
        <Reveal
          data-theme={style.theme}
          className={cn(
            'flex flex-col items-start gap-6 rounded-dialog px-6 py-10 sm:px-10 sm:py-12 lg:flex-row lg:items-center lg:justify-between',
            style.panel,
          )}
        >
          <div className="flex max-w-xl flex-col gap-2">
            <h2 id="feature-cta-title" className="text-h3 text-fg">
              {title}
            </h2>
            <p className="text-body text-fg-muted">{body}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to={ROUTES.register} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              Get started
              <ArrowRight />
            </Link>
            <Link to={homeSectionPath(HOME_SECTIONS.features)} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              All features
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
