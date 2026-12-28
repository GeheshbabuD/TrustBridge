import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/lib/auth/useAuth'
import { AuthShell } from '../components/AuthShell'
import { CodeField } from '../components/CodeField'
import { FormError } from '../components/FormError'
import { useSubmit } from '../hooks/useSubmit'
import { isRecoveryCode, isTotpCode } from '../validation'

const challengeErrors = {
  INVALID_MFA_CHALLENGE: 'That code was not accepted. Check it and try again, or go back and sign in again if it has been a few minutes.',
}

/**
 * Second sign-in step. The challenge token lives only in the session manager's memory, never in
 * the URL or history, so reloading this page returns to /login by design.
 */
export function VerifyMfaPage() {
  const { pendingChallenge, verifyChallenge } = useAuth()
  const location = useLocation()
  const [kind, setKind] = useState('totp')
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState(null)
  const codeField = useRef(null)
  const recovery = kind === 'recovery'

  const { submit, pending, error, clearError } = useSubmit(async () => {
    try {
      await verifyChallenge(code)
    } catch (cause) {
      setCode('')
      codeField.current?.focus()
      throw cause
    }
  })

  useEffect(() => {
    codeField.current?.focus()
  }, [kind])

  if (!pendingChallenge) return <Navigate to={ROUTES.login} replace state={location.state} />

  const switchKind = () => {
    setKind(recovery ? 'totp' : 'recovery')
    setCode('')
    setFieldError(null)
    clearError()
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!(recovery ? isRecoveryCode(code) : isTotpCode(code))) {
      setFieldError(recovery ? 'Enter your 32-character recovery code.' : 'Enter the 6-digit code from your authenticator app.')
      codeField.current?.focus()
      return
    }
    setFieldError(null)
    submit()
  }

  return (
    <AuthShell
      title="Two-step verification"
      description={recovery ? 'Enter one of your saved recovery codes. Each code works once.' : 'Enter the code from your authenticator app.'}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={switchKind} className="inline-block rounded-xs py-1 font-medium text-accent-fg underline underline-offset-4">
            {recovery ? 'Use an authenticator code' : 'Use a recovery code'}
          </button>
          <Link to={ROUTES.login} className="inline-block rounded-xs py-1 font-medium text-fg-muted underline underline-offset-4">
            Back to log in
          </Link>
        </div>
      }
    >
      <title>Two-step verification · TrustBridge</title>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError error={error} overrides={challengeErrors} />
        <CodeField key={kind} ref={codeField} kind={kind} value={code} onValueChange={setCode} error={fieldError} required />
        <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Verifying">
          Verify
        </Button>
      </form>
    </AuthShell>
  )
}
