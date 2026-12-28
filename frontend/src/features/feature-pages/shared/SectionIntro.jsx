import { Reveal } from '@/components/motion'
import { cn } from '@/utils/cn'

/** Eyebrow, h2 and lead paragraph for a feature-page section, revealed on scroll. */
export function SectionIntro({ id, eyebrow, title, lead, align = 'center', className }) {
  return (
    <Reveal
      className={cn(
        'flex flex-col gap-3',
        align === 'center' ? 'mx-auto max-w-2xl items-center text-center' : 'max-w-2xl',
        className,
      )}
    >
      {eyebrow && <p className="text-overline uppercase text-accent-fg">{eyebrow}</p>}
      <h2 id={id} className="text-h2 text-fg">
        {title}
      </h2>
      {lead && <p className="text-body-lg text-fg-muted">{lead}</p>}
    </Reveal>
  )
}
