import { cn } from '@/utils/cn'

const variantStyles = {
  neutral: 'border-border bg-surface-muted text-fg-muted',
  primary: 'border-transparent bg-primary text-on-primary',
  accent: 'border-accent-border bg-accent-soft text-accent-fg',
  success: 'border-success-border bg-success-soft text-success-fg',
  warning: 'border-warning-border bg-warning-soft text-warning-fg',
  danger: 'border-danger-border bg-danger-soft text-danger-fg',
  info: 'border-info-border bg-info-soft text-info-fg',
}

const dotStyles = {
  neutral: 'bg-fg-subtle',
  primary: 'bg-on-primary',
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
}

const sizeStyles = {
  sm: 'h-5 gap-1 px-2 text-caption [&_svg]:size-3',
  md: 'h-6 gap-1.5 px-2.5 text-caption [&_svg]:size-3.5',
}

/**
 * Small status label, e.g. an escrow state. The text carries the meaning; colour, `dot` and
 * `icon` only reinforce it, so never rely on colour alone.
 *
 * - `variant`: neutral | primary | accent | success | warning | danger | info
 * - `size`: sm | md
 * - `dot`: leading status dot
 * - `icon`: leading Lucide element (decorative)
 */
export function Badge({
  variant = 'neutral',
  size = 'md',
  dot = false,
  icon,
  className,
  children,
  ...props
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border font-medium',
        variantStyles[variant] ?? variantStyles.neutral,
        sizeStyles[size] ?? sizeStyles.md,
        '[&_svg]:shrink-0',
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn('size-1.5 rounded-full', dotStyles[variant] ?? dotStyles.neutral)}
        />
      )}
      {icon}
      {children}
    </span>
  )
}
