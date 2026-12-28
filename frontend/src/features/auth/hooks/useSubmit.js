import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiError } from '@/lib/api/errors'

const IGNORED_CODES = new Set(['REQUEST_CANCELLED', 'STEP_UP_CANCELLED'])

/**
 * Runs an async action with one in-flight call at a time. The ref is the real guard against double
 * submission: state updates arrive a render too late to stop a fast second click or Enter press.
 */
export function useSubmit(action) {
  const latest = useRef(action)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    latest.current = action
  })

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const submit = useCallback(async (...args) => {
    if (inFlight.current) return undefined
    inFlight.current = true
    setPending(true)
    setError(null)
    try {
      return await latest.current(...args)
    } catch (cause) {
      const apiError = toApiError(cause)
      if (mounted.current && !IGNORED_CODES.has(apiError.code)) setError(apiError)
      return undefined
    } finally {
      inFlight.current = false
      if (mounted.current) setPending(false)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return { submit, pending, error, clearError }
}
