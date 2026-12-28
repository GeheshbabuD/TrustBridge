import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from './Button'

const variantConfig = {
  neutral: { Icon: Info, container: 'border-border bg-surface', icon: 'text-fg-muted', title: 'text-fg' },
  info: { Icon: Info, container: 'border-info-border bg-info-soft', icon: 'text-info', title: 'text-info-fg' },
  success: {
    Icon: CircleCheck,
    container: 'border-success-border bg-success-soft',
    icon: 'text-success',
    title: 'text-success-fg',
  },
  warning: {
    Icon: TriangleAlert,
    container: 'border-warning-border bg-warning-soft',
    icon: 'text-warning',
    title: 'text-warning-fg',
  },
  danger: {
    Icon: CircleAlert,
    container: 'border-danger-border bg-danger-soft',
    icon: 'text-danger',
    title: 'text-danger-fg',
  },
}

/**
 * Inline message banner.
 *
 * - `variant`: neutral | info | success | warning | danger
 * - `title`, `children` (description), `action` (e.g. a Button)
 * - `icon`: replace the default variant icon; `icon={null}` hides it
 * - `onDismiss`: shows a close button labelled by `dismissLabel`
 * - `role`: defaults to "alert" (announced immediately) for danger and warning, and "status"
 *   (announced politely) otherwise. Pass role={undefined} explicitly for static page content that
 *   should not be announced.
 */
export function Alert({
  variant = 'info',
  title,
  icon,
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  className,
  children,
  ...props
}) {
  const config = variantConfig[variant] ?? variantConfig.info
  const role = 'role' in props ? props.role : variant === 'danger' || variant === 'warning' ? 'alert' : 'status'
  const { Icon } = config

  return (
    <div
      {...props}
      role={role}
      className={cn('flex gap-3 rounded-card border p-4 text-fg', config.container, className)}
    >
      {icon !== null && (
        <span aria-hidden="true" className={cn('mt-px shrink-0 [&_svg]:size-5', config.icon)}>
          {icon ?? <Icon />}
        </span>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className={cn('text-body-sm font-semibold', config.title)}>{title}</p>}
        {children && <div className="text-body-sm">{children}</div>}
        {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
      </div>

      {onDismiss && (
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={dismissLabel}
          onClick={onDismiss}
          className="-me-1.5 -mt-1.5"
        >
          <X />
        </Button>
      )}
    </div>
  )
}
