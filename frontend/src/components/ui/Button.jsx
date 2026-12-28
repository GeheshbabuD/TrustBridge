import { cn } from '@/utils/cn'
import { buttonVariants } from './button-variants'
import { Spinner } from './Spinner'

/**
 * Accessible button.
 *
 * - `variant`: primary | secondary | accent | outline | ghost | destructive
 * - `size`: sm (32px) | md (40px) | lg (48px)
 * - `iconOnly`: square button; requires `aria-label`
 * - `loading`: shows a spinner without changing the button's width, sets aria-busy, and blocks
 *   clicks and form submission while keeping keyboard focus (aria-disabled, not `disabled`)
 * - `disabled`: native disabled; removed from the tab order
 * - `leadingIcon` / `trailingIcon`: Lucide elements, e.g. leadingIcon={<ShieldCheck />}
 *
 * Defaults to type="button" so it never submits a form by accident; pass type="submit" explicitly.
 */
export function Button({
  ref,
  type = 'button',
  variant = 'primary',
  size = 'md',
  iconOnly = false,
  fullWidth = false,
  loading = false,
  loadingLabel = 'Loading',
  disabled = false,
  leadingIcon,
  trailingIcon,
  className,
  children,
  onClick,
  ...props
}) {
  if (import.meta.env.DEV && iconOnly && !props['aria-label'] && !props['aria-labelledby']) {
    console.warn('Button: icon-only buttons need an aria-label or aria-labelledby.')
  }

  const handleClick = (event) => {
    if (loading) {
      event.preventDefault()
      return
    }
    onClick?.(event)
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      className={buttonVariants({ variant, size, iconOnly, fullWidth, className })}
      onClick={handleClick}
      {...props}
    >
      <span className={cn('inline-flex items-center justify-center gap-[inherit]', loading && 'opacity-0')}>
        {leadingIcon}
        {children}
        {trailingIcon}
      </span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner />
          <span className="sr-only">{loadingLabel}</span>
        </span>
      )}
    </button>
  )
}
