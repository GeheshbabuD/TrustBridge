/*
 * Client-side rules mirroring backend/src/validators. The backend returns only a general
 * VALIDATION_ERROR with no per-field detail, so field messages have to come from here.
 */
export const PASSWORD_MIN_CHARACTERS = 12
export const PASSWORD_MAX_BYTES = 72
const EMAIL_MAX_LENGTH = 320
const DISPLAY_NAME_MAX_LENGTH = 120
const LOCALE_PATTERN = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/

const byteLength = (value) => new TextEncoder().encode(value).length

export const normalizeEmail = (value) => value.trim().toLowerCase()

export const validateEmail = (value) => {
  const email = value.trim()
  if (!email) return 'Enter your email address.'
  if (email.length > EMAIL_MAX_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  return null
}

export const validateRequiredPassword = (value) => (value.trim() ? null : 'Enter your password.')

/** Counts characters as the backend does: by code point, so an emoji counts once. */
export const validateNewPassword = (value) => {
  if (!value.trim()) return 'Enter a password.'
  if (Array.from(value).length < PASSWORD_MIN_CHARACTERS) return `Use at least ${PASSWORD_MIN_CHARACTERS} characters.`
  if (byteLength(value) > PASSWORD_MAX_BYTES) return 'That password is too long. Use a shorter one.'
  return null
}

export const validatePasswordMatch = (password, confirmation) =>
  password === confirmation ? null : 'The passwords do not match.'

export const validateDisplayName = (value) =>
  value.trim().length > DISPLAY_NAME_MAX_LENGTH ? `Use ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.` : null

export const validateLocale = (value) => {
  const locale = value.trim()
  return !locale || (locale.length <= 16 && LOCALE_PATTERN.test(locale)) ? null : 'Use a language tag such as en-IN.'
}

export const validateTimeZone = (value) => {
  const zone = value.trim()
  if (!zone) return null
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return null
  } catch {
    return 'Use a time zone such as Asia/Kolkata.'
  }
}

/** Keeps only digits, so a pasted "123 456" still works. */
export const normalizeTotpCode = (value) => value.replace(/\D/g, '').slice(0, 6)

export const isTotpCode = (value) => /^\d{6}$/.test(value)

/** Recovery codes are 32 hex characters, stored uppercase. Tolerates spaces and hyphens from copying. */
export const normalizeRecoveryCode = (value) => value.replace(/[^a-fA-F0-9]/g, '').slice(0, 32).toUpperCase()

export const isRecoveryCode = (value) => /^[A-F0-9]{32}$/.test(value)
