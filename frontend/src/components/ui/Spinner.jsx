import { LoaderCircle } from 'lucide-react'
import { cn } from '@/utils/cn'

/**
 * Rotating loading indicator. Decorative by default, because the surrounding control usually
 * carries the loading state (e.g. Button's aria-busy). Pass `label` when the spinner stands alone,
 * so screen readers announce it as a status.
 *
 * Marked data-motion="essential": it keeps rotating under prefers-reduced-motion because it
 * conveys state.
 */
export function Spinner({ label, className, ...props }) {
  const icon = (
    <LoaderCircle
      aria-hidden="true"
      data-motion="essential"
      className={cn('size-4 shrink-0 animate-spin', className)}
      {...props}
    />
  )

  if (!label) return icon

  return (
    <span role="status" className="inline-flex items-center">
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  )
}
