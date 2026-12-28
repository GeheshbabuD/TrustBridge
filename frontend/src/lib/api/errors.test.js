import { describe, expect, it } from 'vitest'
import { AxiosError } from 'axios'
import { describeError } from './error-messages'
import { ApiError, toApiError } from './errors'

const axiosError = ({ status, data, headers = {} }) =>
  new AxiosError('Request failed', undefined, { data: '{"password":"hunter2-secret"}', headers: { Authorization: 'Bearer secret-token' } }, null, {
    status,
    data,
    headers,
  })

describe('toApiError', () => {
  it('reads the backend error shape', () => {
    const error = toApiError(axiosError({ status: 409, data: { message: 'Conflict', error: { code: 'REGISTRATION_CONFLICT' }, requestId: 'abc' } }))
    expect(error).toMatchObject({ status: 409, code: 'REGISTRATION_CONFLICT', requestId: 'abc' })
  })

  it('never keeps passwords or tokens from the request', () => {
    const error = toApiError(axiosError({ status: 500, data: {} }))
    const everything = JSON.stringify({ ...error, keys: Object.getOwnPropertyNames(error), message: error.message, cause: error.cause })
    expect(everything).not.toContain('hunter2-secret')
    expect(everything).not.toContain('secret-token')
    expect(error.config).toBeUndefined()
    expect(error.response).toBeUndefined()
  })

  it('reads Retry-After as seconds', () => {
    expect(toApiError(axiosError({ status: 429, data: {}, headers: { 'retry-after': '120' } })).retryAfterSeconds).toBe(120)
  })

  it('names connection problems and cancellation', () => {
    expect(toApiError(new AxiosError('down')).code).toBe('NETWORK_ERROR')
    expect(toApiError(new AxiosError('slow', 'ECONNABORTED')).code).toBe('REQUEST_TIMEOUT')
    expect(toApiError(new AxiosError('stop', AxiosError.ERR_CANCELED)).code).toBe('NETWORK_ERROR')
  })

  it('treats 422 as a validation error, and does not relabel 404 as forbidden', () => {
    expect(toApiError(axiosError({ status: 422, data: {} })).isValidation).toBe(true)
    expect(toApiError(axiosError({ status: 404, data: { error: { code: 'RESOURCE_NOT_FOUND' } } })).code).toBe('RESOURCE_NOT_FOUND')
  })

  it('leaves an ApiError as it is', () => {
    const error = new ApiError({ code: 'X' })
    expect(toApiError(error)).toBe(error)
  })
})

describe('describeError', () => {
  it('chooses copy by code, never by the server message', () => {
    expect(describeError(new ApiError({ code: 'INVALID_CREDENTIALS', message: 'anything' })).message).toBe('That email or password is incorrect.')
  })

  it('gives retry guidance for rate limits, as a warning', () => {
    const { message, tone } = describeError(new ApiError({ status: 429, code: 'AUTH_LOGIN_RATE_LIMITED', retryAfterSeconds: 90 }))
    expect(message).toContain('2 minutes')
    expect(tone).toBe('warning')
  })

  it('shows a support reference only for server faults', () => {
    expect(describeError(new ApiError({ status: 500, code: 'INTERNAL_SERVER_ERROR', requestId: 'r1' })).requestId).toBe('r1')
    expect(describeError(new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', requestId: 'r2' })).requestId).toBeNull()
  })

  it('prefers a page-specific override', () => {
    expect(describeError(new ApiError({ code: 'FORBIDDEN' }), { FORBIDDEN: 'Custom' }).message).toBe('Custom')
  })
})
