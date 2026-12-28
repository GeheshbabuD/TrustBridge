/*
 * Identity Verification copy. What exists is account verification, implemented in the backend
 * but NOT production-ready (backend/docs/PROGRESS_REPORT.md: pending production KMS, PostgreSQL
 * concurrency verification, recovery governance and security review). Sources: API_DOCUMENTATION.md
 * (register, login, TOTP enrollment/verify, login challenge, step-up), SECURITY_PLAN.md.
 * There are no identity-document checks, verification providers or verified badges.
 */

/** What the Shield scene walks through, including what recovery codes do not do yet. */
export const verificationSteps = [
  { key: 'password', label: 'Password', description: 'Something you know. Stored only as a bcrypt hash, and sign-in attempts are rate-limited.' },
  { key: 'code', label: 'Authenticator code', description: 'Something you have. A six-digit code from your app, accepted once, with a new one every 30 seconds.' },
  { key: 'stepup', label: 'Step-up check', description: 'A fresh code before a sensitive action, valid only for that action and only for a few minutes.' },
  { key: 'recovery', label: 'Recovery codes', description: 'One-time codes shown once at setup, for you to keep safe. Signing in with one is not available yet.' },
]

export const layers = [
  {
    key: 'password',
    title: 'Password',
    kind: 'Something you know',
    body: 'Each account has one normalised email address and a password stored only as a bcrypt hash. Sign-in attempts are rate-limited.',
  },
  {
    key: 'code',
    title: 'Authenticator code at sign-in',
    kind: 'Something you have',
    body: 'With two-step verification on, signing in also needs a code from your authenticator app. The challenge expires after five minutes and allows five attempts.',
  },
  {
    key: 'stepup',
    title: 'Step-up check',
    kind: 'A fresh check',
    body: 'Before a sensitive action, the platform can ask for a new code that is valid only for that specific action, for a few minutes.',
  },
]

export const totpSteps = [
  {
    title: 'Scan a setup code',
    body: 'Add TrustBridge to an authenticator app on your phone. The setup secret is shown once and stored encrypted.',
  },
  {
    title: 'Enter a six-digit code',
    body: 'The app shows a new code every 30 seconds (the RFC 6238 standard). Each code is accepted only once.',
  },
  {
    title: 'Keep your recovery codes',
    body: 'You receive a set of one-time recovery codes. They are shown only once and cannot be retrieved later.',
  },
]

export const notIncluded = [
  'Checks of identity documents such as ID cards or passports',
  'Third-party identity verification providers',
  'Verified badges on buyer or seller profiles',
  'Biometric sign-in',
  'Signing in with a recovery code, or self-service recovery of a lost authenticator',
]

export const capabilities = [
  {
    title: 'Hashed passwords and unique accounts',
    detail: 'Normalised, unique email addresses and bcrypt password hashing at registration and sign-in.',
    status: 'built',
  },
  {
    title: 'Authenticator-app two-step verification',
    detail: 'TOTP enrollment with one-time recovery codes. Not production-ready: production key management and review are still outstanding.',
    status: 'built',
  },
  {
    title: 'Sign-in challenge with attempt limits',
    detail: 'A five-minute second-factor challenge with five attempts. Required for administrator accounts.',
    status: 'built',
  },
  {
    title: 'Step-up checks for sensitive actions',
    detail: 'Purpose-bound re-verification. The mechanism exists; only one account action uses it so far.',
    status: 'built',
  },
  {
    title: 'Production readiness',
    detail: 'Production key management, database concurrency testing, recovery governance and a security review.',
    status: 'planned',
  },
  {
    title: 'Verifying who buyers and sellers are',
    detail: 'Identity checks of the people behind accounts. No documents, providers or verified badges exist.',
    status: 'concept',
  },
]
