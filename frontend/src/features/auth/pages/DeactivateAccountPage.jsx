import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Alert, Button, buttonVariants, Card, Dialog, Input } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SESSION_END } from '@/lib/auth/session-manager'
import { useAuth } from '@/lib/auth/useAuth'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { deactivateAccount } from '../api/account.api'
import { FormError } from '../components/FormError'
import { PasswordField } from '../components/PasswordField'
import { useStepUp } from '../hooks/useStepUp'
import { useSubmit } from '../hooks/useSubmit'
import { STEP_UP_PURPOSE } from '../step-up'
import { validateRequiredPassword } from '../validation'

const CONFIRMATION = 'DEACTIVATE'

/** The API allows only USER accounts to deactivate themselves, and an admin cannot undo it. */
export function DeactivateAccountPage() {
  const { user, isAdmin, endSession } = useAuth()
  const { withStepUp } = useStepUp()
  const [currentPassword, setCurrentPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [confirming, setConfirming] = useState(false)
  const passwordField = useRef(null)
  const confirmationField = useRef(null)
  const keepAccount = useRef(null)

  const { submit, pending, error } = useSubmit(async () => {
    setConfirming(false)
    await withStepUp({ purpose: STEP_UP_PURPOSE.USER_ACCOUNT_DEACTIVATE, resourceId: user.id }, () => deactivateAccount({ currentPassword }))
    endSession(SESSION_END.DEACTIVATED) // The API has revoked every session.
  })

  if (isAdmin) return <NotFoundPage />

  const handleSubmit = (event) => {
    event.preventDefault()
    const errors = {
      currentPassword: validateRequiredPassword(currentPassword),
      confirmation: confirmation === CONFIRMATION ? null : `Type ${CONFIRMATION} to confirm.`,
    }
    setFieldErrors(errors)
    if (errors.currentPassword) return passwordField.current?.focus()
    if (errors.confirmation) return confirmationField.current?.focus()
    return setConfirming(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <title>Deactivate account · TrustBridge</title>
      <Link to={ROUTES.accountSecurity} className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit' })}>
        <ArrowLeft aria-hidden="true" />
        Back to security
      </Link>
      <h1 className="text-h2 text-fg">Deactivate account</h1>
      <Alert variant="warning" title="This cannot be undone from the app">
        You will be signed out everywhere and will not be able to sign in again.
      </Alert>
      <Card as="form" noValidate onSubmit={handleSubmit} aria-label="Deactivate account" className="max-w-xl">
        <FormError error={error} />
        <PasswordField
          ref={passwordField}
          label="Current password"
          name="currentPassword"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          error={fieldErrors.currentPassword}
          required
        />
        <Input
          ref={confirmationField}
          label={`Type ${CONFIRMATION} to confirm`}
          name="confirmation"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={fieldErrors.confirmation}
          required
        />
        <div>
          <Button type="submit" variant="destructive" loading={pending} loadingLabel="Deactivating">
            Deactivate account
          </Button>
        </div>
      </Card>
      <Dialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Deactivate your account?"
        description="You will not be able to sign in again."
        initialFocusRef={keepAccount}
        footer={
          <>
            <Button ref={keepAccount} variant="outline" onClick={() => setConfirming(false)}>
              Keep my account
            </Button>
            <Button variant="destructive" onClick={() => submit()}>
              Deactivate
            </Button>
          </>
        }
      />
    </div>
  )
}
