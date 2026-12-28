import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './errors'
import { createApiClient } from './client'
import { createMockBackend, fail, ok } from '@/test/mock-backend'

const setup = () => {
  const backend = createMockBackend()
  let current = 'access-1'
  const session = {
    getRequestToken: vi.fn(async () => current),
    hasStoredSession: vi.fn(() => true),
    refreshAccessToken: vi.fn(async () => {
      current = 'access-2'
      return current
    }),
  }
  const client = createApiClient({ session })
  client.defaults.adapter = backend.adapter
  return { backend, session, client }
}

describe('authenticated requests', () => {
  let env
  beforeEach(() => {
    env = setup()
  })

  it('sends the bearer token', async () => {
    env.backend.on('GET', '/users/me', ok({}))
    await env.client.get('/users/me')
    expect(env.backend.calls[0].authorization).toBe('Bearer access-1')
  })

  it('refreshes on 401 AUTHENTICATION_REQUIRED and replays the request with the new token', async () => {
    env.backend.on('POST', '/users/me/password', (_body, config) =>
      config.headers.Authorization === 'Bearer access-2' ? ok({ changed: true }) : fail(401, 'AUTHENTICATION_REQUIRED'),
    )
    const response = await env.client.post('/users/me/password', { currentPassword: 'a', newPassword: 'b' })
    expect(response.status).toBe(200)
    expect(env.session.refreshAccessToken).toHaveBeenCalledWith('access-1')
    expect(env.backend.calls.at(-1).body).toEqual({ currentPassword: 'a', newPassword: 'b' })
  })

  it('replays once and never loops', async () => {
    env.backend.on('GET', '/users/me', fail(401, 'AUTHENTICATION_REQUIRED'))
    await expect(env.client.get('/users/me')).rejects.toMatchObject({ status: 401 })
    expect(env.backend.calls).toHaveLength(2)
    expect(env.session.refreshAccessToken).toHaveBeenCalledTimes(1)
  })

  it('does not treat a wrong step-up code as an expired session', async () => {
    env.backend.on('POST', '/auth/mfa/step-up/verify', fail(401, 'INVALID_MFA_CHALLENGE'))
    await expect(env.client.post('/auth/mfa/step-up/verify', {})).rejects.toMatchObject({ code: 'INVALID_MFA_CHALLENGE' })
    expect(env.session.refreshAccessToken).not.toHaveBeenCalled()
  })

  it('does not refresh when no session is stored', async () => {
    env.session.hasStoredSession.mockReturnValue(false)
    env.backend.on('GET', '/users/me', fail(401, 'AUTHENTICATION_REQUIRED'))
    await expect(env.client.get('/users/me')).rejects.toMatchObject({ status: 401 })
    expect(env.session.refreshAccessToken).not.toHaveBeenCalled()
  })

  it('surfaces a refresh that was rate limited, without signing out', async () => {
    env.session.refreshAccessToken.mockRejectedValue(new ApiError({ status: 429, code: 'AUTH_SESSION_RATE_LIMITED' }))
    env.backend.on('GET', '/users/me', fail(401, 'AUTHENTICATION_REQUIRED'))
    await expect(env.client.get('/users/me')).rejects.toMatchObject({ code: 'AUTH_SESSION_RATE_LIMITED' })
  })

  it.each([
    [403, 'MFA_ASSURANCE_REQUIRED'],
    [404, 'RESOURCE_NOT_FOUND'],
    [409, 'MFA_ENROLLMENT_PENDING'],
    [429, 'RATE_LIMIT_EXCEEDED'],
  ])('passes %i %s straight through', async (status, code) => {
    env.backend.on('GET', '/x', fail(status, code))
    await expect(env.client.get('/x')).rejects.toMatchObject({ status, code })
    expect(env.session.refreshAccessToken).not.toHaveBeenCalled()
  })

  it('reports cancellation as cancelled', async () => {
    const controller = new AbortController()
    env.client.defaults.adapter = (config) =>
      new Promise((_resolve, reject) => {
        config.signal.addEventListener('abort', () => reject(new (class extends Error { name = 'CanceledError'; __CANCEL__ = true })()))
      })
    const request = env.client.get('/slow', { signal: controller.signal })
    await vi.waitFor(() => expect(env.session.getRequestToken).toHaveBeenCalled())
    await Promise.resolve()
    controller.abort()
    await expect(request).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' })
  })
})
