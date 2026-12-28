import { cn } from '@/utils/cn'

const variantStyles = {
  default: 'border-border bg-surface shadow-sm',
  elevated: 'border-border bg-surface shadow-lg',
  outline: 'border-border bg-transparent',
  muted: 'border-transparent bg-surface-muted',
}

const paddingStyles = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

/**
 * Surface container. Compose with CardHeader, CardTitle, CardDescription, CardContent and
 * CardFooter.
 *
 * - `variant`: default | elevated | outline | muted
 * - `padding`: none | sm | md | lg
 * - `as`: semantic element (article, section, li ...)
 * - `interactive`: hover elevation, and the focus ring when a child has keyboard focus. For a
 *   whole-card click target, put one link inside and stretch it over the card with
 *   `after:absolute after:inset-0`; the card itself stays non-focusable.
 */
export function Card({
  ref,
  as: Component = 'div',
  variant = 'default',
  padding = 'md',
  interactive = false,
  className,
  ...props
}) {
  return (
    <Component
      ref={ref}
      className={cn(
        'relative flex flex-col gap-4 rounded-card border text-fg',
        variantStyles[variant] ?? variantStyles.default,
        paddingStyles[padding] ?? paddingStyles.md,
        interactive && [
          'transition-[box-shadow,border-color,translate] duration-(--duration-base) ease-standard',
          'hover:border-border-strong hover:shadow-md motion-safe:hover:-translate-y-0.5',
          'has-focus-visible:focus-ring',
        ],
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5', className)} {...props} />
}

/** Defaults to <h3>; set `as` to match the page's heading outline. */
export function CardTitle({ as: Component = 'h3', className, ...props }) {
  return <Component className={cn('text-h4 text-fg', className)} {...props} />
}

export function CardDescription({ className, ...props }) {
  return <p className={cn('text-body-sm text-fg-muted', className)} {...props} />
}

export function CardContent({ className, ...props }) {
  return <div className={cn('text-body-sm text-fg', className)} {...props} />
}

export function CardFooter({ className, ...props }) {
  return <div className={cn('flex flex-wrap items-center gap-3 pt-2', className)} {...props} />
}
