import { api } from '@/lib/api/client'
import { http, unwrap } from '@/lib/api/http'

/*
 * Public endpoints use `http`, which has no auth interceptors; signed-in endpoints use `api`.
 * The login response's HTTP status is not needed: a 202 carries `mfaRequired: true`.
 */

export const registerAccount = async ({ email, password, displayName }) =>
  unwrap(await http.post('/auth/register', { email, password, ...(displayName ? { displayName } : {}) }))

export const loginWithPassword = async ({ email, password }) => unwrap(await http.post('/auth/login', { email, password }))

export const verifyLoginChallenge = async ({ challengeToken, code }) =>
  unwrap(await http.post('/auth/mfa/challenge/verify', { challengeToken, code }))

export const getMfaStatus = async ({ signal } = {}) => unwrap(await api.get('/auth/mfa/status', { signal }))

export const startMfaEnrollment = async () => unwrap(await api.post('/auth/mfa/enroll', {}))

export const verifyMfaEnrollment = async ({ code }) => unwrap(await api.post('/auth/mfa/verify', { code }))

export const regenerateRecoveryCodes = async () => unwrap(await api.post('/auth/mfa/recovery-codes/regenerate', {}))

export const disableMfa = async () => unwrap(await api.post('/auth/mfa/disable', {}))

export const createStepUpChallenge = async ({ purpose, resourceId }, { signal } = {}) =>
  unwrap(await api.post('/auth/mfa/step-up/challenge', { purpose, ...(resourceId ? { resourceId } : {}) }, { signal }))

export const verifyStepUpChallenge = async ({ challengeToken, code }) =>
  unwrap(await api.post('/auth/mfa/step-up/verify', { challengeToken, code }))
