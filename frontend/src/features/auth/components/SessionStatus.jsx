import { useEffect, useRef } from 'react'
import { Alert, Button, Spinner } from '@/components/ui'
import { describeError } from '@/lib/api/error-messages'
import { useAuth } from '@/lib/auth/useAuth'

/** Shown instead of a page while the session is confirmed, so protected content never flashes. */
export function SessionLoading() {
  return (
    <div aria-busy="true" className="flex min-h-[50svh] items-center justify-center">
      <Spinner label="Checking your session" className="size-6 text-fg-muted" />
    </div>
  )
}

/**
 * A rate limit or outage while restoring a session. The stored session is kept, because neither one
 * means it has ended: showing the login form here would look like an unexplained sign-out.
 */
export function SessionUnavailable() {
  const { failure, restore, logout } = useAuth()
  const heading = useRef(null)
  const { message } = describeError(failure)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section aria-labelledby="session-unavailable" className="page-container py-section">
      <title>Session unavailable · TrustBridge</title>
      <div className="mx-auto flex max-w-lg flex-col gap-5">
        <h1 id="session-unavailable" ref={heading} tabIndex={-1} className="scroll-mt-20 text-h2 text-fg focus:outline-none">
          We could not confirm your session
        </h1>
        <Alert variant="warning">{message}</Alert>
        <div className="flex flex-wrap gap-3">
          <Button onClick={restore}>Try again</Button>
          <Button variant="outline" onClick={logout}>
            Sign out
          </Button>
        </div>
      </div>
    </section>
  )
}
