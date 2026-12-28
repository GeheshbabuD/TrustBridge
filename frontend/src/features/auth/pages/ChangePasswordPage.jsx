import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Button, buttonVariants, Card } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SESSION_END } from '@/lib/auth/session-manager'
import { useAuth } from '@/lib/auth/useAuth'
import { changePassword } from '../api/account.api'
import { FormError } from '../components/FormError'
import { PasswordField } from '../components/PasswordField'
import { useStepUp } from '../hooks/useStepUp'
import { useSubmit } from '../hooks/useSubmit'
import { STEP_UP_PURPOSE } from '../step-up'
import { PASSWORD_MIN_CHARACTERS, validateNewPassword, validatePasswordMatch, validateRequiredPassword } from '../validation'

export function ChangePasswordPage() {
  const { user, endSession } = useAuth()
  const { withStepUp } = useStepUp()
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirmation: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const fields = { currentPassword: useRef(null), newPassword: useRef(null), confirmation: useRef(null) }

  const bind = (name) => ({
    name,
    ref: fields[name],
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
    error: fieldErrors[name],
  })

  const { submit, pending, error } = useSubmit(async () => {
    const { currentPassword, newPassword } = values
    await withStepUp({ purpose: STEP_UP_PURPOSE.USER_PASSWORD_CHANGE, resourceId: user.id }, () => changePassword({ currentPassword, newPassword }))
    endSession(SESSION_END.PASSWORD_CHANGED) // The API has revoked every session.
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    const errors = {
      currentPassword: validateRequiredPassword(values.currentPassword),
      newPassword:
        validateNewPassword(values.newPassword) ??
        (values.newPassword === values.currentPassword ? 'Choose a different password from your current one.' : null),
      confirmation: validatePasswordMatch(values.newPassword, values.confirmation),
    }
    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors).find((name) => errors[name])
    if (firstInvalid) return fields[firstInvalid].current?.focus()
    return submit()
  }

  return (
    <div className="flex flex-col gap-6">
      <title>Change password · TrustBridge</title>
      <Link to={ROUTES.accountSecurity} className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit' })}>
        <ArrowLeft aria-hidden="true" />
        Back to security
      </Link>
      <h1 className="text-h2 text-fg">Change password</h1>
      <Card as="form" noValidate onSubmit={handleSubmit} aria-label="Change password" className="max-w-xl">
        <FormError error={error} />
        <PasswordField label="Current password" autoComplete="current-password" required {...bind('currentPassword')} />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN_CHARACTERS} characters. You will be signed out on every device.`}
          required
          {...bind('newPassword')}
        />
        <PasswordField label="Confirm new password" autoComplete="new-password" required {...bind('confirmation')} />
        <div>
          <Button type="submit" loading={pending} loadingLabel="Changing password">
            Change password
          </Button>
        </div>
      </Card>
    </div>
  )
}
