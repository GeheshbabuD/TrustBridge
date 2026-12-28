import { Alert } from '@/components/ui'
import { describeError } from '@/lib/api/error-messages'

/** Announced error banner. `overrides` maps an error code to page-specific copy. */
export function FormError({ error, overrides, className }) {
  if (!error) return null
  const { message, tone, requestId } = describeError(error, overrides)

  return (
    <Alert variant={tone} className={className}>
      {message}
      {requestId && <span className="mt-1 block text-caption text-fg-muted">Reference: {requestId}</span>}
    </Alert>
  )
}
