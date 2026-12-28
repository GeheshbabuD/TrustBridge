import { cn } from '@/utils/cn'

// Each utility group below is set exactly once per button (one border colour, one padding, one
// size), because Tailwind resolves conflicting utilities by stylesheet order, not class order.
const base = [
  'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap',
  'rounded-control border font-medium',
  'transition-[color,background-color,border-color,box-shadow,translate,scale] duration-(--duration-fast) ease-standard',
  'interactive:active:translate-y-px motion-safe:interactive:active:scale-[0.98]',
  // A trailing arrow leans the way the button goes.
  '[&>svg:last-child:not(:first-child)]:transition-transform [&>svg:last-child:not(:first-child)]:duration-(--duration-base)',
  'motion-safe:interactive:hover:[&>svg:last-child:not(:first-child)]:translate-x-0.5',
  'disabled:opacity-50 aria-busy:cursor-progress',
  '[&_svg]:shrink-0',
].join(' ')

export const buttonVariantStyles = Object.freeze({
  /** Main call to action. Navy on light surfaces, teal on dark surfaces. */
  primary:
    'border-transparent bg-primary text-on-primary shadow-xs interactive:hover:bg-primary-hover interactive:active:bg-primary-active',
  /** Lower-emphasis action next to a primary one. */
  secondary:
    'border-transparent bg-secondary text-on-secondary interactive:hover:bg-secondary-hover interactive:active:bg-secondary-active',
  /** Brand teal highlight, in both themes. */
  accent:
    'border-transparent bg-accent text-on-accent shadow-xs interactive:hover:bg-accent-hover interactive:active:bg-accent-active',
  /** Bordered, transparent background. */
  outline:
    'border-border-strong bg-transparent text-fg interactive:hover:bg-fg/5 interactive:active:bg-fg/10',
  /** Text-only, for toolbars and icon buttons. */
  ghost: 'border-transparent bg-transparent text-fg interactive:hover:bg-fg/5 interactive:active:bg-fg/10',
  /** Irreversible actions (cancel escrow, delete account). */
  destructive:
    'border-transparent bg-destructive text-on-destructive shadow-xs interactive:hover:bg-destructive-hover interactive:active:bg-destructive-active',
})

export const buttonSizeStyles = Object.freeze({
  sm: 'h-8 px-3 text-body-sm',
  md: 'h-10 px-4 text-body-sm',
  lg: 'h-12 px-6 text-body',
})

const iconOnlySizeStyles = Object.freeze({
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-12',
})

const iconSizeStyles = Object.freeze({
  sm: '[&_svg]:size-4',
  md: '[&_svg]:size-4',
  lg: '[&_svg]:size-5',
})

/**
 * Class names for the button look. Use it to style elements that are not <button>, such as a
 * router <Link> that should look like a button:
 *
 *   <Link to="/signup" className={buttonVariants({ variant: 'accent', size: 'lg' })}>Get started</Link>
 */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  iconOnly = false,
  fullWidth = false,
  className,
} = {}) {
  const resolvedSize = buttonSizeStyles[size] ? size : 'md'

  return cn(
    base,
    buttonVariantStyles[variant] ?? buttonVariantStyles.primary,
    iconOnly ? iconOnlySizeStyles[resolvedSize] : buttonSizeStyles[resolvedSize],
    iconSizeStyles[resolvedSize],
    fullWidth && 'w-full',
    className,
  )
}
