import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { KeyRound, RefreshCw, ShieldCheck, ShieldOff, TriangleAlert } from 'lucide-react'
import { Alert, Badge, Button, buttonVariants, Card, CardDescription, CardHeader, CardTitle, Dialog, Spinner } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { toApiError } from '@/lib/api/errors'
import { SESSION_END } from '@/lib/auth/session-manager'
import { useAuth } from '@/lib/auth/useAuth'
import { disableMfa, getMfaStatus, regenerateRecoveryCodes } from '../api/auth.api'
import { FormError } from '../components/FormError'
import { useStepUp } from '../hooks/useStepUp'
import { useSubmit } from '../hooks/useSubmit'
import { STEP_UP_PURPOSE } from '../step-up'
import './RecoveryCodesPage' // Loaded now: when codes arrive, this must not depend on a download.

const LOW_RECOVERY_CODES = 3

function MfaCard() {
  const { user, isAdmin, holdRecoveryCodes, endSession } = useAuth()
  const { withStepUp } = useStepUp()
  const [status, setStatus] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [confirming, setConfirming] = useState(null) // 'regenerate' | 'disable'

  useEffect(() => {
    const controller = new AbortController()
    getMfaStatus({ signal: controller.signal })
      .then((next) => {
        setStatus(next)
        setLoadError(null)
      })
      .catch((cause) => {
        const error = toApiError(cause)
        if (!error.isCancelled) setLoadError(error)
      })
    return () => controller.abort()
  }, [loadAttempt])

  const regenerate = useSubmit(async () => {
    setConfirming(null)
    const { codes } = await withStepUp({ purpose: STEP_UP_PURPOSE.MFA_RECOVERY_CODES_REGENERATE, resourceId: user.id }, regenerateRecoveryCodes)
    holdRecoveryCodes(codes)
  })

  const disable = useSubmit(async () => {
    setConfirming(null)
    await withStepUp({ purpose: STEP_UP_PURPOSE.MFA_DISABLE, resourceId: user.id }, disableMfa)
    endSession(SESSION_END.MFA_DISABLED) // The API has revoked every session.
  })

  return (
    <Card as="section" aria-labelledby="mfa-title">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-3">
          <CardTitle as="h2" id="mfa-title">
            Two-step verification
          </CardTitle>
          {status && (
            <Badge variant={status.enabled ? 'success' : 'neutral'} size="sm" dot>
              {status.enabled ? 'On' : 'Off'}
            </Badge>
          )}
        </div>
        <CardDescription>Adds a code from an authenticator app to your sign-in.</CardDescription>
      </CardHeader>

      {!status && !loadError && <Spinner label="Loading security settings" className="size-5 text-fg-muted" />}
      {loadError && (
        <div className="flex flex-col items-start gap-3">
          <FormError error={loadError} className="w-full" />
          <Button variant="outline" size="sm" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
            Try again
          </Button>
        </div>
      )}
      <FormError error={regenerate.error ?? disable.error} />

      {status && !status.enabled && (
        <div className="flex flex-col items-start gap-3">
          {status.enrollmentPending && (
            <Alert variant="info" className="w-full">
              A setup was started and has not been finished. Its key cannot be shown again, so a new setup can start once it
              expires, about 10 minutes after it began.
            </Alert>
          )}
          <Link to={ROUTES.accountMfa} className={buttonVariants({ variant: 'primary' })}>
            <ShieldCheck aria-hidden="true" />
            Set up two-step verification
          </Link>
        </div>
      )}

      {status?.enabled && (
        <div className="flex flex-col gap-4">
          {status.unusedRecoveryCodes <= LOW_RECOVERY_CODES && (
            <Alert variant="warning" icon={<TriangleAlert />}>
              You have {status.unusedRecoveryCodes} recovery {status.unusedRecoveryCodes === 1 ? 'code' : 'codes'} left. Create new
              ones so you do not get locked out.
            </Alert>
          )}
          <p className="text-body-sm text-fg-muted">
            {status.unusedRecoveryCodes} unused recovery {status.unusedRecoveryCodes === 1 ? 'code' : 'codes'}.
            {status.requiredByPolicy && ' Required for administrator accounts.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              leadingIcon={<RefreshCw aria-hidden="true" />}
              loading={regenerate.pending}
              loadingLabel="Creating new codes"
              onClick={() => setConfirming('regenerate')}
            >
              Create new recovery codes
            </Button>
            {!isAdmin && (
              <Button
                variant="ghost"
                leadingIcon={<ShieldOff aria-hidden="true" />}
                loading={disable.pending}
                loadingLabel="Turning off"
                onClick={() => setConfirming('disable')}
              >
                Turn off
              </Button>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={confirming === 'regenerate'}
        onOpenChange={() => setConfirming(null)}
        title="Create new recovery codes?"
        description="Your current recovery codes will stop working."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button onClick={() => regenerate.submit()}>Create new codes</Button>
          </>
        }
      />
      <Dialog
        open={confirming === 'disable'}
        onOpenChange={() => setConfirming(null)}
        title="Turn off two-step verification?"
        description="Your account will be protected by your password alone, and you will be signed out everywhere."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(null)}>
              Keep it on
            </Button>
            <Button variant="destructive" onClick={() => disable.submit()}>
              Turn off
            </Button>
          </>
        }
      />
    </Card>
  )
}

export function SecurityPage() {
  const { isAdmin } = useAuth()

  return (
    <div className="flex flex-col gap-6">
      <title>Security · TrustBridge</title>
      <h1 className="text-h2 text-fg">Security</h1>
      <MfaCard />

      <Card as="section" aria-labelledby="password-title">
        <CardHeader>
          <CardTitle as="h2" id="password-title">
            Password
          </CardTitle>
          <CardDescription>Changing it signs you out on every device.</CardDescription>
        </CardHeader>
        <div>
          <Link to={ROUTES.accountPassword} className={buttonVariants({ variant: 'outline' })}>
            <KeyRound aria-hidden="true" />
            Change password
          </Link>
        </div>
      </Card>

      {!isAdmin && (
        <Card as="section" aria-labelledby="deactivate-title" className="border-danger-border">
          <CardHeader>
            <CardTitle as="h2" id="deactivate-title">
              Deactivate account
            </CardTitle>
            <CardDescription>This cannot be undone from the app.</CardDescription>
          </CardHeader>
          <div>
            <Link to={ROUTES.accountDeactivate} className={buttonVariants({ variant: 'outline', className: 'text-danger-fg' })}>
              Deactivate account
            </Link>
          </div>
        </Card>
      )}
    </div>
  )
}
