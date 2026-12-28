/** User-facing copy, keyed by the backend's stable `error.code`. */
const messages = Object.freeze({
  // Connectivity
  NETWORK_ERROR: 'We could not reach TrustBridge. Check your connection and try again.',
  REQUEST_TIMEOUT: 'That took too long to respond. Please try again.',
  INTERNAL_SERVER_ERROR: 'Something went wrong on our side. Please try again.',
  AUTHENTICATION_UNAVAILABLE: 'Sign-in is temporarily unavailable. Please try again shortly.',
  REFRESH_LOCK_UNAVAILABLE: 'Your session is busy in another tab. Please try again.',

  // Validation and CORS
  VALIDATION_ERROR: 'Some of those details could not be accepted. Check them and try again.',
  MALFORMED_JSON: 'That request could not be read. Please try again.',
  CORS_ORIGIN_DENIED: 'This site is not allowed to reach the TrustBridge API. Check the CORS_ALLOWED_ORIGINS setting.',

  // Registration, login and session
  REGISTRATION_CONFLICT: 'We could not create an account with those details. If you already have one, try signing in.',
  INVALID_CREDENTIALS: 'That email or password is incorrect.',
  AUTHENTICATION_REQUIRED: 'Your session has ended. Please sign in again.',
  SESSION_EXPIRED: 'Your session has ended. Please sign in again.',
  ACCOUNT_UNAVAILABLE: 'Your session has ended. Please sign in again.',
  INVALID_REFRESH_TOKEN: 'Your session has ended. Please sign in again.',

  // MFA
  INVALID_MFA_CHALLENGE: 'That code was not accepted. Check it and try again, or sign in again if it has been a few minutes.',
  MFA_VERIFICATION_FAILED: 'That code was not accepted. Check your authenticator app and try again.',
  MFA_ALREADY_ENABLED: 'Two-step verification is already on for this account.',
  MFA_ENROLLMENT_PENDING:
    'A setup is already in progress and its key cannot be shown again. Finish it where you started, or try again in about 10 minutes.',
  MFA_ENROLLMENT_UNAVAILABLE: 'This setup has expired. Please start again.',
  MFA_ENCRYPTION_UNAVAILABLE: 'Two-step verification is temporarily unavailable. Please try again shortly.',
  MFA_STORAGE_UNAVAILABLE: 'Two-step verification is temporarily unavailable. Please try again shortly.',

  // Step-up
  MFA_ASSURANCE_REQUIRED: 'Please confirm it is you with your authenticator app.',
  MFA_STEP_UP_REQUIRED:
    'This action needs a session signed in with your authenticator app. Sign in again with an app code, not a recovery code.',
  MFA_STEP_UP_PURPOSE_UNSUPPORTED: 'This action cannot be verified right now.',
  MFA_STEP_UP_RESOURCE_INVALID: 'This action cannot be verified right now.',
  MFA_STEP_UP_UNAVAILABLE: 'Verification is temporarily unavailable. Please try again shortly.',

  // Account
  CURRENT_PASSWORD_INVALID: 'Your current password is incorrect.',
  USER_NOT_FOUND: 'Your session has ended. Please sign in again.',
  USER_STORAGE_UNAVAILABLE: 'Your account could not be updated right now. Please try again shortly.',
  FORBIDDEN: 'This action is not available for your account.',
  RESOURCE_NOT_FOUND: 'We could not find what you were looking for.',
})

const formatWait = (seconds) => {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`
  const minutes = Math.ceil(seconds / 60)
  return `${minutes} minute${minutes === 1 ? '' : 's'}`
}

const rateLimitMessage = (error) =>
  error.retryAfterSeconds
    ? `Too many attempts. Please wait about ${formatWait(error.retryAfterSeconds)} and try again.`
    : 'Too many attempts. Please wait a few minutes and try again.'

/**
 * Turns an error into something to show. `overrides` maps a code to page-specific copy.
 * Returns { message, tone, requestId }; `tone` picks the Alert variant.
 */
export const describeError = (error, overrides = {}) => {
  const code = error?.code
  const limited = error?.status === 429
  return {
    message: overrides[code] ?? (limited ? rateLimitMessage(error) : messages[code]) ?? 'Something went wrong. Please try again.',
    tone: limited ? 'warning' : 'danger',
    requestId: error?.status >= 500 ? (error.requestId ?? null) : null,
  }
}
