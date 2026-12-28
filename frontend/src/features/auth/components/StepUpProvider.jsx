import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Dialog, Spinner } from '@/components/ui'
import { describeError } from '@/lib/api/error-messages'
import { toApiError } from '@/lib/api/errors'
import { useAuth } from '@/lib/auth/useAuth'
import { createStepUpChallenge, verifyStepUpChallenge } from '../api/auth.api'
import { useSubmit } from '../hooks/useSubmit'
import { STEP_UP_PROMPTS, stepUpCancelled, StepUpContext } from '../step-up'
import { isTotpCode } from '../validation'
import { CodeField } from './CodeField'
import { FormError } from './FormError'

function StepUpForm({ request, onVerified, onCancel }) {
  const { logout } = useAuth()
  const [challenge, setChallenge] = useState({ token: null, error: null })
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState(null)
  const codeField = useRef(null)
  const { purpose, resourceId } = request

  useEffect(() => {
    const controller = new AbortController()
    createStepUpChallenge({ purpose, resourceId }, { signal: controller.signal })
      .then(({ challengeToken }) => setChallenge({ token: challengeToken, error: null }))
      .catch((cause) => {
        const error = toApiError(cause)
        if (!error.isCancelled) setChallenge({ token: null, error })
      })
    return () => controller.abort()
  }, [purpose, resourceId])

  useEffect(() => {
    if (challenge.token) codeField.current?.focus()
  }, [challenge.token])

  const { submit, pending, error } = useSubmit(async () => {
    await verifyStepUpChallenge({ challengeToken: challenge.token, code })
    onVerified()
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!isTotpCode(code)) {
      setFieldError('Enter the 6-digit code from your authenticator app.')
      codeField.current?.focus()
      return
    }
    setFieldError(null)
    await submit()
    setCode('')
    codeField.current?.focus()
  }

  // A session opened with a recovery code cannot step up: only signing in again can help.
  if (challenge.error?.code === 'MFA_STEP_UP_REQUIRED') {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="warning">{describeError(challenge.error).message}</Alert>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onCancel}>
            Not now
          </Button>
          <Button onClick={logout}>Sign out and sign in again</Button>
        </div>
      </div>
    )
  }

  if (challenge.error) {
    return (
      <div className="flex flex-col gap-4">
        <FormError error={challenge.error} />
        <div className="flex justify-end">
          <Button variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>
      </div>
    )
  }

  if (!challenge.token) {
    return (
      <div className="flex justify-center py-6">
        <Spinner label="Preparing verification" className="size-5 text-fg-muted" />
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormError error={error} />
      <CodeField ref={codeField} value={code} onValueChange={setCode} error={fieldError} required />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={pending} loadingLabel="Verifying">
          Verify
        </Button>
      </div>
    </form>
  )
}

/**
 * Reusable step-up for any protected action, escrow and admin actions included. It only proves
 * recent MFA: each screen keeps its own role and ownership rules. See hooks/useStepUp.js.
 */
export function StepUpProvider({ children }) {
  const [request, setRequest] = useState(null)
  // A counter, not a boolean: each request needs a fresh form, and a fresh challenge.
  const sequence = useRef(0)

  const requestProof = useCallback(
    ({ purpose, resourceId }) =>
      new Promise((resolve, reject) => {
        sequence.current += 1
        setRequest({ id: sequence.current, purpose, resourceId, resolve, reject })
      }),
    [],
  )

  const withStepUp = useCallback(
    async (params, action) => {
      try {
        return await action()
      } catch (cause) {
        if (toApiError(cause).code !== 'MFA_ASSURANCE_REQUIRED') throw cause
      }
      await requestProof(params)
      return action()
    },
    [requestProof],
  )

  const value = useMemo(() => ({ requestProof, withStepUp }), [requestProof, withStepUp])

  const finish = (settle) => {
    settle()
    setRequest(null)
  }
  const cancel = () => finish(() => request?.reject(stepUpCancelled()))

  return (
    <StepUpContext value={value}>
      {children}
      <Dialog
        open={Boolean(request)}
        onOpenChange={(open) => {
          if (!open) cancel()
        }}
        title="Confirm it’s you"
        description={
          request
            ? `Enter a code from your authenticator app ${STEP_UP_PROMPTS[request.purpose] ?? 'to continue'}.`
            : undefined
        }
      >
        {request && (
          <StepUpForm key={request.id} request={request} onVerified={() => finish(request.resolve)} onCancel={cancel} />
        )}
      </Dialog>
    </StepUpContext>
  )
}
