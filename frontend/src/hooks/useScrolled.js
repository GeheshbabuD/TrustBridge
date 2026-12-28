import { useCallback, useSyncExternalStore } from 'react'

/**
 * True once the page has scrolled past `threshold` pixels. Re-renders only when that changes,
 * not on every scroll event.
 */
export function useScrolled(threshold = 8) {
  const subscribe = useCallback((onChange) => {
    window.addEventListener('scroll', onChange, { passive: true })
    return () => window.removeEventListener('scroll', onChange)
  }, [])

  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > threshold,
    () => false,
  )
}
