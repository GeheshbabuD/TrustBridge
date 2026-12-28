import { useMemo } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { mediaQueries } from '@/styles/tokens'
import { getCameraConfig } from './camera'
import { detectQualityTier, getDeviceHints, isWebGLAvailable, qualityTiers } from './quality'

/**
 * Resolves render settings for a 3D scene from the viewport, the reduced-motion preference and
 * device signals. Scenes should branch on these values rather than on user agents.
 *
 * Returns:
 * - webgl: false when WebGL 2 is unavailable; render a static fallback instead
 * - tier, dpr, antialias, shadows, particleScale, postprocessing: see qualityTiers in quality.js
 * - isMobile: viewport below the md breakpoint
 * - animate: false under prefers-reduced-motion; render a still composition, no idle loops
 * - frameloop: 'demand' when not animating, so R3F renders only after invalidate()
 * - pointerEffects: parallax and hover tilts; only for fine pointers with motion allowed
 * - camera: camera config for the preset and viewport
 */
export function useSceneSettings({ camera = 'hero', quality } = {}) {
  const isDesktop = useMediaQuery(mediaQueries.md)
  const canHover = useMediaQuery(mediaQueries.canHover)
  const prefersReducedMotion = usePrefersReducedMotion()

  return useMemo(() => {
    const isMobile = !isDesktop
    const tier = qualityTiers[quality] ? quality : detectQualityTier({ isMobile, ...getDeviceHints() })
    const animate = !prefersReducedMotion

    return {
      webgl: isWebGLAvailable(),
      tier,
      ...qualityTiers[tier],
      isMobile,
      animate,
      frameloop: animate ? 'always' : 'demand',
      pointerEffects: animate && canHover,
      camera: getCameraConfig(camera, { isMobile }),
    }
  }, [isDesktop, canHover, prefersReducedMotion, quality, camera])
}
