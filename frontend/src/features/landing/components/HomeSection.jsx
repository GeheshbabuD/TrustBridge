import { Reveal } from '@/components/motion'
import { cn } from '@/utils/cn'

/**
 * Homepage section. A section with an `id` is an in-page navigation target: it clears the sticky
 * header when scrolled to, and accepts programmatic focus so keyboard and screen reader users
 * continue from the section they navigated to.
 */
export function HomeSection({ id, labelledBy, className, children, ...props }) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      tabIndex={id ? -1 : undefined}
      className={cn('scroll-mt-16 py-section focus:outline-none', className)}
      {...props}
    >
      {children}
    </section>
  )
}

/** Eyebrow, h2 and lead paragraph, revealed on scroll. */
export function SectionHeading({ id, eyebrow, title, description, align = 'center', className }) {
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
      {description && <p className="text-body-lg text-fg-muted">{description}</p>}
    </Reveal>
  )
}
