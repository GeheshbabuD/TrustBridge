import axios from 'axios'
import { session as defaultSession } from '@/lib/auth/session'
import { toApiError } from './errors'
import { httpDefaults } from './http'

/**
 * Client for authenticated endpoints.
 *
 * Only 401 AUTHENTICATION_REQUIRED means the access token was rejected. Other 401s are answers: a
 * wrong step-up code is 401 INVALID_MFA_CHALLENGE, and treating that as an expired session would
 * sign someone out for a typo.
 *
 * Replaying after a refresh is safe for every method, because that 401 comes from the auth
 * middleware before any handler runs. Each request is replayed at most once.
 */
export const createApiClient = ({ session = defaultSession } = {}) => {
  const client = axios.create(httpDefaults)

  client.interceptors.request.use(async (config) => {
    const token = await session.getRequestToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
      config.sentToken = token
    }
    return config
  })

  client.interceptors.response.use(undefined, async (cause) => {
    const error = toApiError(cause)
    const config = cause?.config
    const canReplay = error.status === 401 && error.code === 'AUTHENTICATION_REQUIRED' && config && !config.replayed
    if (!canReplay || !session.hasStoredSession()) throw error

    config.replayed = true
    await session.refreshAccessToken(config.sentToken ?? null)
    return client.request(config)
  })

  return client
}

export const api = createApiClient()
