import { mediaQueries } from '@/styles/tokens'
import { useMediaQuery } from './useMediaQuery'

/**
 * True when the user has asked the OS to reduce motion. Framer Motion components already respect
 * this through <MotionProvider>; use this hook for everything else (Three.js render loops,
 * autoplaying media, scroll-linked effects).
 */
export function usePrefersReducedMotion() {
  return useMediaQuery(mediaQueries.reducedMotion)
}
