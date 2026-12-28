import { useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CardDescription, CardHeader, CardTitle, Input } from '@/components/ui'
import { useAuth } from '@/lib/auth/useAuth'
import { updateProfile } from '../api/account.api'
import { FormError } from '../components/FormError'
import { useSubmit } from '../hooks/useSubmit'
import { validateDisplayName, validateLocale, validateTimeZone } from '../validation'

const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return 'Asia/Kolkata'
  }
}

const notificationOptions = [
  { name: 'transactionUpdates', label: 'Transaction updates' },
  { name: 'productUpdates', label: 'Product news' },
]

const initialValues = (user) => ({
  displayName: user.profile?.displayName ?? '',
  locale: user.profile?.preferences?.locale ?? '',
  timeZone: user.profile?.preferences?.timeZone ?? '',
  transactionUpdates: user.profile?.notificationPreferences?.transactionUpdates ?? false,
  productUpdates: user.profile?.notificationPreferences?.productUpdates ?? false,
})

/** Sends only what changed: the API rejects an empty update. */
const changesBetween = (before, after) => {
  const changes = {}
  if (after.displayName.trim() !== before.displayName) changes.displayName = after.displayName.trim() || null
  const preferences = {}
  if (after.locale.trim() && after.locale.trim() !== before.locale) preferences.locale = after.locale.trim()
  if (after.timeZone.trim() && after.timeZone.trim() !== before.timeZone) preferences.timeZone = after.timeZone.trim()
  if (Object.keys(preferences).length) changes.preferences = preferences
  const notifications = {}
  notificationOptions.forEach(({ name }) => {
    if (after[name] !== before[name]) notifications[name] = after[name]
  })
  if (Object.keys(notifications).length) changes.notificationPreferences = notifications
  return changes
}

export function ProfilePage() {
  const { user, setUser } = useAuth()
  const [values, setValues] = useState(() => initialValues(user))
  const [fieldErrors, setFieldErrors] = useState({})
  const [saved, setSaved] = useState(false)
  const fields = { displayName: useRef(null), locale: useRef(null), timeZone: useRef(null) }

  const change = (name, value) => {
    setSaved(false)
    setValues((current) => ({ ...current, [name]: value }))
  }
  const bind = (name) => ({
    name,
    ref: fields[name],
    value: values[name],
    onChange: (event) => change(name, event.target.value),
    error: fieldErrors[name],
  })

  const { submit, pending, error } = useSubmit(async () => {
    const changes = changesBetween(initialValues(user), values)
    if (Object.keys(changes).length) {
      const updated = await updateProfile(changes)
      setUser(updated)
      setValues(initialValues(updated))
    }
    setSaved(true)
  })

  const handleSubmit = (event) => {
    event.preventDefault()
    const errors = {
      displayName: validateDisplayName(values.displayName),
      locale: validateLocale(values.locale),
      timeZone: validateTimeZone(values.timeZone),
    }
    setFieldErrors(errors)
    const firstInvalid = Object.keys(errors).find((name) => errors[name])
    if (firstInvalid) return fields[firstInvalid].current?.focus()
    return submit()
  }

  return (
    <div className="flex flex-col gap-6">
      <title>Profile · TrustBridge</title>
      <h1 className="text-h2 text-fg">Profile</h1>

      <Card as="section" aria-labelledby="account-details">
        <CardHeader>
          <CardTitle as="h2" id="account-details">
            Account details
          </CardTitle>
        </CardHeader>
        <dl className="grid gap-3 text-body-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
          <dt className="text-fg-muted">Email</dt>
          <dd className="break-words font-medium text-fg">{user.email}</dd>
          <dt className="text-fg-muted">Status</dt>
          <dd>
            <Badge variant="success" size="sm" dot>
              Active
            </Badge>
          </dd>
          <dt className="text-fg-muted">Member since</dt>
          <dd className="text-fg">{new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</dd>
        </dl>
      </Card>

      <Card as="form" noValidate onSubmit={handleSubmit} aria-labelledby="profile-preferences">
        <CardHeader>
          <CardTitle as="h2" id="profile-preferences">
            Preferences
          </CardTitle>
          <CardDescription>Your name and how you would like dates and messages shown.</CardDescription>
        </CardHeader>
        <FormError error={error} />
        {saved && <Alert variant="success">Your profile has been saved.</Alert>}
        <Input label="Display name" autoComplete="name" hint="Leave empty to remove it." {...bind('displayName')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Language" placeholder="en-IN" {...bind('locale')} />
          <Input label="Time zone" placeholder={browserTimeZone()} {...bind('timeZone')} />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-body-sm font-medium text-fg">Notifications</legend>
          {notificationOptions.map(({ name, label }) => (
            <label key={name} className="flex items-center gap-3 text-body-sm text-fg">
              <input
                type="checkbox"
                name={name}
                checked={values[name]}
                onChange={(event) => change(name, event.target.checked)}
                className="size-4 accent-accent"
              />
              {label}
            </label>
          ))}
          <p className="text-body-sm text-fg-muted">Your choices are saved, but TrustBridge does not send notifications yet.</p>
        </fieldset>
        <div>
          <Button type="submit" loading={pending} loadingLabel="Saving">
            Save changes
          </Button>
        </div>
      </Card>
    </div>
  )
}
