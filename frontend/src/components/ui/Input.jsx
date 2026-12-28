import { useId } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from '@/utils/cn'

const sizeStyles = {
  sm: 'h-8 text-body-sm',
  // 16px text below the sm breakpoint stops iOS Safari from zooming into the field on focus.
  md: 'h-10 text-base sm:text-body-sm',
  lg: 'h-12 text-body',
}

/**
 * Text input with its label, hint and error message wired together for assistive technology.
 *
 * - `label` (recommended): visible label linked with htmlFor; `hideLabel` keeps it for screen
 *   readers only. Without a label, pass aria-label or aria-labelledby.
 * - `hint`: help text, announced through aria-describedby
 * - `error`: sets aria-invalid, shows the message with an icon and links it via aria-describedby
 * - `leadingIcon`: decorative Lucide icon inside the field, e.g. <Mail />
 * - `trailing`: interactive control inside the field's end, e.g. a show-password button
 * - `className` styles the wrapper; `inputClassName` styles the <input>
 * - all other props (type, name, value, onChange, autoComplete, required ...) go to the <input>
 */
export function Input({
  ref,
  id,
  label,
  hideLabel = false,
  hint,
  error,
  size = 'md',
  leadingIcon,
  trailing,
  required,
  className,
  inputClassName,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...props
}) {
  const generatedId = useId()
  const inputId = id ?? `input-${generatedId}`
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined
  const invalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true'

  if (import.meta.env.DEV && !label && !props['aria-label'] && !props['aria-labelledby']) {
    console.warn('Input: provide a label, aria-label or aria-labelledby.')
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn('text-body-sm font-medium text-fg', hideLabel && 'sr-only')}
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ms-0.5 text-danger-fg">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-fg-subtle [&_svg]:size-4"
          >
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(
            'block w-full min-w-0 rounded-control border border-border-strong bg-field px-3 text-fg shadow-xs',
            'transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard',
            'placeholder:text-fg-subtle',
            'interactive:hover:border-fg-muted',
            'focus-visible:border-ring focus-visible:outline-offset-0',
            'aria-invalid:border-danger aria-invalid:focus-visible:outline-danger',
            'disabled:opacity-60 disabled:shadow-none',
            leadingIcon && 'ps-9',
            trailing && 'pe-11',
            sizeStyles[size] ?? sizeStyles.md,
            inputClassName,
          )}
          {...props}
        />
        {trailing && <span className="absolute inset-y-0 end-1 flex items-center">{trailing}</span>}
      </div>

      {hint && (
        <p id={hintId} className="text-body-sm text-fg-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-body-sm font-medium text-danger-fg">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
