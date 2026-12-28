import axios from 'axios'

/**
 * The only error type the app handles. It copies safe fields out of an Axios error and never keeps
 * the original, because an Axios error carries `config.data` and the Authorization header: logging
 * one would leak passwords and tokens. Branch on `code`, never on `message`.
 */
export class ApiError extends Error {
  constructor({ status = 0, code = 'UNKNOWN_ERROR', message = 'The request could not be completed', requestId = null, retryAfterSeconds = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.requestId = requestId
    this.retryAfterSeconds = retryAfterSeconds
  }

  get isRateLimited() {
    return this.status === 429
  }

  get isCancelled() {
    return this.code === 'REQUEST_CANCELLED'
  }

  /** The backend sends 400 VALIDATION_ERROR with no field detail; 422 is handled the same way. */
  get isValidation() {
    return this.code === 'VALIDATION_ERROR' || this.status === 422
  }
}

const parseRetryAfter = (value) => {
  if (value === undefined || value === null || value === '') return null
  const seconds = Number(value)
  if (Number.isFinite(seconds)) return seconds > 0 ? Math.ceil(seconds) : null
  const date = Date.parse(value)
  if (Number.isNaN(date)) return null
  return Math.max(1, Math.ceil((date - Date.now()) / 1000))
}

export const toApiError = (error) => {
  if (error instanceof ApiError) return error
  if (axios.isCancel(error)) return new ApiError({ code: 'REQUEST_CANCELLED', message: 'The request was cancelled' })
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return new ApiError({ code: 'REQUEST_TIMEOUT', message: 'The request timed out' })
  }

  const response = error?.response
  if (!response) return new ApiError({ code: 'NETWORK_ERROR', message: 'The server could not be reached' })

  const body = response.data && typeof response.data === 'object' ? response.data : {}
  return new ApiError({
    status: response.status,
    code: typeof body.error?.code === 'string' ? body.error.code : `HTTP_${response.status}`,
    message: typeof body.message === 'string' ? body.message : 'The request could not be completed',
    requestId: typeof body.requestId === 'string' ? body.requestId : (response.headers?.['x-request-id'] ?? null),
    retryAfterSeconds: parseRetryAfter(response.headers?.['retry-after']),
  })
}
