import axios from 'axios'
import { toApiError } from './errors'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const REQUEST_TIMEOUT_MS = 15_000

/** The backend has no cookie authentication, so credentials are never sent automatically. */
export const httpDefaults = Object.freeze({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  withCredentials: false,
  headers: { Accept: 'application/json' },
})

/**
 * Plain client for public endpoints and for token refresh itself. It deliberately has no auth
 * interceptors: a refresh that failed through an interceptor could trigger another refresh.
 */
export const http = axios.create(httpDefaults)
http.interceptors.response.use(undefined, (error) => Promise.reject(toApiError(error)))

/** The backend wraps every success as { success, message, data }. */
export const unwrap = (response) => response.data?.data
