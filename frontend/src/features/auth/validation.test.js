import { describe, expect, it } from 'vitest'
import {
  isRecoveryCode,
  isTotpCode,
  normalizeEmail,
  normalizeRecoveryCode,
  normalizeTotpCode,
  validateEmail,
  validateLocale,
  validateNewPassword,
  validatePasswordMatch,
  validateTimeZone,
} from './validation'

describe('passwords, matching the backend rules', () => {
  it('requires 12 characters, counted as code points', () => {
    expect(validateNewPassword('a'.repeat(11))).toMatch(/12/)
    expect(validateNewPassword('a'.repeat(12))).toBeNull()
    expect(validateNewPassword('😀'.repeat(11))).toMatch(/12/)
  })

  it('rejects over 72 UTF-8 bytes, which is what bcrypt reads', () => {
    expect(validateNewPassword('a'.repeat(72))).toBeNull()
    expect(validateNewPassword('a'.repeat(73))).toMatch(/too long/)
    expect(validateNewPassword('é'.repeat(37))).toMatch(/too long/)
  })

  it('rejects whitespace-only passwords', () => {
    expect(validateNewPassword(' '.repeat(20))).toBe('Enter a password.')
  })

  it('checks that confirmation matches', () => {
    expect(validatePasswordMatch('abc', 'abd')).toMatch(/do not match/)
    expect(validatePasswordMatch('abc', 'abc')).toBeNull()
  })
})

describe('email', () => {
  it('validates and normalizes', () => {
    expect(validateEmail('')).toMatch(/Enter/)
    expect(validateEmail('nope')).toMatch(/valid/)
    expect(validateEmail('  a@b.co ')).toBeNull()
    expect(normalizeEmail('  A@B.CO ')).toBe('a@b.co')
  })
})

describe('codes', () => {
  it('cleans a pasted authenticator code', () => {
    expect(normalizeTotpCode('123 456')).toBe('123456')
    expect(normalizeTotpCode('12a3456789')).toBe('123456')
    expect(isTotpCode('123456')).toBe(true)
    expect(isTotpCode('12345')).toBe(false)
  })

  it('cleans a pasted recovery code to the stored form', () => {
    const code = normalizeRecoveryCode('abcd-ef01 2345-6789 abcd-ef01 2345-6789')
    expect(code).toBe('ABCDEF0123456789ABCDEF0123456789')
    expect(isRecoveryCode(code)).toBe(true)
  })
})

describe('preferences', () => {
  it('accepts valid values and empty ones', () => {
    expect(validateLocale('en-IN')).toBeNull()
    expect(validateLocale('')).toBeNull()
    expect(validateTimeZone('Asia/Kolkata')).toBeNull()
    expect(validateTimeZone('')).toBeNull()
  })

  it('rejects invalid values', () => {
    expect(validateLocale('not a locale')).toMatch(/en-IN/)
    expect(validateTimeZone('Mars/Olympus')).toMatch(/Asia/)
  })
})
