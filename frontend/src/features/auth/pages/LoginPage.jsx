import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Mail } from 'lucide-react'
import { Alert, Button, Input } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SESSION_END } from '@/lib/auth/session-manager'
import { useAuth } from '@/lib/auth/useAuth'
import { AuthShell } from '../components/AuthShell'
import { FormError } from '../components/FormError'
import { PasswordField } from '../components/PasswordField'
import { useSubmit } from '../hooks/useSubmit'
import { normalizeEmail, validateEmail, validateRequiredPassword } from '../validation'

const notices = {
  registered: { variant: 'success', text: 'Your account is ready. Sign in to continue.' },
  [SESSION_END.EXPIRED]: { variant: 'warning', text: 'Your session ended. Sign in again to continue.' },
  [SESSION_END.SIGNED_OUT]: { variant: 'info', text: 'You have signed out.' },
  [SESSION_END.MFA_ENABLED]: { variant: 'success', text: 'Two-step verification is on. Sign in with your authenticator app.' },
  [SESSION_END.MFA_DISABLED]: { variant: 'info', text: 'Two-step verification is off. Sign in again to continue.' },
  [SESSION_END.PASSWORD_CHANGED]: { variant: 'success', text: 'Your password has changed. Sign in with your new password.' },
  [SESSION_END.DEACTIVATED]: { variant: 'info', text: 'Your account has been deactivated.' },
}

export function LoginPage() {
  const { login, endedReason } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const emailField = useRef(null)
  const passwordField = useRef(null)
  const notice = notices[location.state?.notice ?? endedReason]

  const { submit, pending, error } = useSubmit(async () => {
    // On success GuestRoute sends the visitor on, so that logic lives in one place.
    const result = await login({ email: normalizeEmail(email), password })
    if (result?.mfaRequired) navigate(ROUTES.verifyMfa, { state: { from: location.state?.from } })
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    const errors = { email: validateEmail(email), password: validateRequiredPassword(password) }
    setFieldErrors(errors)
    if (errors.email) return emailField.current?.focus()
    if (errors.password) return passwordField.current?.focus()
    return submit()
  }

  return (
    <AuthShell
      title="Log in"
      description="Welcome back. Sign in to manage your TrustBridge account."
      footer={
        <>
          New to TrustBridge?{' '}
          <Link to={ROUTES.register} className="inline-block py-1 font-medium text-accent-fg underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <title>Log in · TrustBridge</title>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {notice && !error && <Alert variant={notice.variant}>{notice.text}</Alert>}
        <FormError error={error} />
        <Input
          ref={emailField}
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          leadingIcon={<Mail />}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
          required
        />
        <PasswordField
          ref={passwordField}
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
          required
        />
        <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Signing in">
          Log in
        </Button>
      </form>
    </AuthShell>
  )
}
