import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Mail, UserRound } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { registerAccount } from '../api/auth.api'
import { AuthShell } from '../components/AuthShell'
import { FormError } from '../components/FormError'
import { PasswordField } from '../components/PasswordField'
import { useSubmit } from '../hooks/useSubmit'
import { normalizeEmail, PASSWORD_MIN_CHARACTERS, validateDisplayName, validateEmail, validateNewPassword, validatePasswordMatch } from '../validation'

export function RegisterPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState({ displayName: '', email: '', password: '', confirmation: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const fields = { displayName: useRef(null), email: useRef(null), password: useRef(null), confirmation: useRef(null) }

  const bind = (name) => ({
    name,
    ref: fields[name],
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
    error: fieldErrors[name],
  })

  const { submit, pending, error } = useSubmit(async () => {
    await registerAccount({ email: normalizeEmail(values.email), password: values.password, displayName: values.displayName.trim() })
    navigate(ROUTES.login, { state: { notice: 'registered' }, replace: true })
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    const errors = {
      displayName: validateDisplayName(values.displayName),
      email: validateEmail(values.email),
      password: validateNewPassword(values.password),
      confirmation: validatePasswordMatch(values.password, values.confirmation),
    }
    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors).find((name) => errors[name])
    if (firstInvalid) return fields[firstInvalid].current?.focus()
    return submit()
  }

  return (
    <AuthShell
      title="Create your account"
      description="One account for buying and selling on TrustBridge."
      footer={
        <>
          Already have an account?{' '}
          <Link to={ROUTES.login} className="inline-block py-1 font-medium text-accent-fg underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <title>Create your account · TrustBridge</title>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError error={error} />
        <Input label="Display name" hint="Optional." autoComplete="name" leadingIcon={<UserRound />} {...bind('displayName')} />
        <Input label="Email" type="email" autoComplete="email" leadingIcon={<Mail />} required {...bind('email')} />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN_CHARACTERS} characters. Password reset is not available yet, so keep it somewhere safe.`}
          required
          {...bind('password')}
        />
        <PasswordField label="Confirm password" autoComplete="new-password" required {...bind('confirmation')} />
        <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Creating your account">
          Create account
        </Button>
      </form>
    </AuthShell>
  )
}
