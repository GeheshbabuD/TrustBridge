import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react'
import { Alert, Button, buttonVariants, Card, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/lib/auth/useAuth'
import { startMfaEnrollment, verifyMfaEnrollment } from '../api/auth.api'
import { CodeField } from '../components/CodeField'
import { FormError } from '../components/FormError'
import { TotpQrCode } from '../components/TotpQrCode'
import { useSubmit } from '../hooks/useSubmit'
import { isTotpCode } from '../validation'
import './RecoveryCodesPage' // Loaded now: when codes arrive, this must not depend on a download.

/** Groups the base32 key so it can be read and typed without losing your place. */
const groupKey = (secret) => secret.match(/.{1,4}/g)?.join(' ') ?? secret

function BackToSecurity() {
  return (
    <Link to={ROUTES.accountSecurity} className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit' })}>
      <ArrowLeft aria-hidden="true" />
      Back to security
    </Link>
  )
}

/**
 * Enrollment. It starts only on request, because starting reserves a 10-minute window in which the
 * key can be neither shown again nor replaced. The secret stays in this component's state alone.
 */
export function MfaSetupPage() {
  const { holdRecoveryCodes } = useAuth()
  const [enrollment, setEnrollment] = useState(null)
  const [alreadyEnabled, setAlreadyEnabled] = useState(false)
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState(null)
  const codeField = useRef(null)
  const stepHeading = useRef(null)

  // Starting removes the button that had focus, which would leave keyboard users at the page top.
  const started = Boolean(enrollment)
  useEffect(() => {
    if (started) stepHeading.current?.focus()
  }, [started])

  const start = useSubmit(async () => {
    try {
      setEnrollment(await startMfaEnrollment())
    } catch (cause) {
      if (cause?.code === 'MFA_ALREADY_ENABLED') setAlreadyEnabled(true)
      throw cause
    }
  })

  const verify = useSubmit(async () => {
    try {
      const { recoveryCodes } = await verifyMfaEnrollment({ code })
      // Enabling MFA ends this session, so the visitor signs in again after saving their codes.
      holdRecoveryCodes(recoveryCodes, { reauthenticate: true })
    } catch (cause) {
      setCode('')
      codeField.current?.focus()
      throw cause
    }
  })

  const handleVerify = (event) => {
    event.preventDefault()
    if (!isTotpCode(code)) {
      setFieldError('Enter the 6-digit code from your authenticator app.')
      codeField.current?.focus()
      return
    }
    setFieldError(null)
    verify.submit()
  }

  if (alreadyEnabled) return <Navigate to={ROUTES.accountSecurity} replace />

  if (!enrollment) {
    return (
      <div className="flex flex-col gap-6">
        <title>Set up two-step verification · TrustBridge</title>
        <BackToSecurity />
        <h1 className="text-h2 text-fg">Set up two-step verification</h1>
        <Card as="section" aria-labelledby="mfa-intro">
          <CardHeader>
            <CardTitle as="h2" id="mfa-intro">
              Before you start
            </CardTitle>
            <CardDescription>You need an authenticator app on your phone, and about two minutes.</CardDescription>
          </CardHeader>
          <ol className="flex list-decimal flex-col gap-2 ps-5 text-body-sm text-fg">
            <li>Add TrustBridge to your authenticator app.</li>
            <li>Enter a code from the app to confirm it works.</li>
            <li>Save your recovery codes, then sign in again.</li>
          </ol>
          <FormError error={start.error} />
          <div>
            <Button leadingIcon={<ShieldCheck aria-hidden="true" />} loading={start.pending} loadingLabel="Starting setup" onClick={() => start.submit()}>
              Start setup
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <title>Add TrustBridge to your app · TrustBridge</title>
      <h1 ref={stepHeading} tabIndex={-1} className="scroll-mt-20 text-h2 text-fg focus:outline-none">
        Add TrustBridge to your app
      </h1>
      <Alert variant="info">Stay on this page until you finish. The key cannot be shown again, and setup expires after 10 minutes.</Alert>

      <Card as="section" aria-labelledby="mfa-scan">
        <CardHeader>
          <CardTitle as="h2" id="mfa-scan">
            1. Scan the QR code
          </CardTitle>
          <CardDescription>Or, on this phone, open the setup link or type the key into your app.</CardDescription>
        </CardHeader>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <TotpQrCode value={enrollment.provisioningUri} />
          <div className="flex w-full min-w-0 flex-col gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-body-sm font-medium text-fg">Setup key</p>
              <code className="rounded-control bg-surface-muted px-3 py-2 font-mono text-body-sm break-words text-fg">{groupKey(enrollment.secret)}</code>
            </div>
            <a href={enrollment.provisioningUri} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'w-fit' })}>
              <ExternalLink aria-hidden="true" />
              Open in authenticator app
            </a>
          </div>
        </div>
      </Card>

      <Card as="form" noValidate onSubmit={handleVerify} aria-labelledby="mfa-confirm">
        <CardHeader>
          <CardTitle as="h2" id="mfa-confirm">
            2. Enter a code from the app
          </CardTitle>
        </CardHeader>
        <FormError error={verify.error} />
        <CodeField ref={codeField} value={code} onValueChange={setCode} error={fieldError} className="max-w-xs" required />
        <div>
          <Button type="submit" loading={verify.pending} loadingLabel="Verifying">
            Turn on two-step verification
          </Button>
        </div>
      </Card>
    </div>
  )
}
