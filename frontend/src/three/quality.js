/*
 * Device capability and quality tiers. Free of three.js imports, so pages can read these without
 * loading the 3D bundle.
 */

/**
 * Quality tiers. Scenes should read the tier's flags (particleScale, postprocessing, shadows)
 * instead of checking device type themselves.
 *
 * - dpr: [min, max] device pixel ratio; the canvas starts at max and drops to min when the frame
 *   rate falls (see SceneCanvas)
 * - particleScale: multiply particle and instance counts by this
 */
export const qualityTiers = Object.freeze({
  // Capped below 2: scenes run as wide as the page, and 2x would cost a third more pixels.
  high: Object.freeze({ dpr: [1, 1.75], antialias: true, shadows: false, particleScale: 1, postprocessing: true }),
  medium: Object.freeze({ dpr: [1, 1.5], antialias: true, shadows: false, particleScale: 0.6, postprocessing: false }),
  low: Object.freeze({ dpr: [1, 1], antialias: false, shadows: false, particleScale: 0.3, postprocessing: false }),
})

/** Coarse device signals. Each is optional in browsers, so missing values count as capable. */
export function getDeviceHints() {
  if (typeof navigator === 'undefined') return { cores: 8, memory: 8, saveData: false }
  return {
    cores: navigator.hardwareConcurrency ?? 8,
    memory: navigator.deviceMemory ?? 8, // Chromium only, in GB
    saveData: navigator.connection?.saveData === true,
  }
}

/** Picks a quality tier from viewport and device signals. */
export function detectQualityTier({ isMobile = false, cores = 8, memory = 8, saveData = false } = {}) {
  if (saveData || cores <= 2 || memory <= 2) return 'low'
  if (isMobile || cores <= 4 || memory <= 4) return 'medium'
  return 'high'
}

const webglSupport = new Map()
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i

/**
 * Whether WebGL 2 is available (required by three r163+). Cached per option after the first
 * call; the probe context is released immediately because browsers cap the number of live
 * contexts.
 *
 * `requireHardwareAcceleration`: also reject software renderers (SwiftShader, llvmpipe), which
 * browsers fall back to on blocklisted GPUs, VMs and remote desktops. Continuous scenes on a
 * software renderer can starve the whole page of frames, so decorative scenes should pass true
 * and show their static fallback instead.
 */
export function isWebGLAvailable({ requireHardwareAcceleration = false } = {}) {
  const key = requireHardwareAcceleration ? 'hardware' : 'any'
  if (webglSupport.has(key)) return webglSupport.get(key)
  if (typeof document === 'undefined') return false

  let supported = false
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext(
      'webgl2',
      requireHardwareAcceleration ? { failIfMajorPerformanceCaveat: true } : undefined,
    )
    supported = Boolean(context)
    if (context && requireHardwareAcceleration) {
      const info = context.getExtension('WEBGL_debug_renderer_info')
      const renderer = String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER))
      supported = !SOFTWARE_RENDERER.test(renderer)
    }
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    supported = false
  }
  webglSupport.set(key, supported)
  return supported
}
