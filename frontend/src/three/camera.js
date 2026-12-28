/*
 * Perspective camera presets. A narrow field of view keeps architectural shapes (the bridge)
 * free of wide-angle distortion. Keep `far` as small as the scene allows: it improves depth
 * precision and lets the GPU skip distant geometry.
 */
export const cameraPresets = Object.freeze({
  /** Full-bleed hero scene. */
  hero: Object.freeze({ fov: 35, near: 0.1, far: 100, position: [0, 1.2, 9] }),
  /** Single object framed in a card or split layout. */
  product: Object.freeze({ fov: 30, near: 0.1, far: 50, position: [0, 0.5, 6] }),
})

/**
 * Camera distance at which a subject fits the view. Pass `radius` to fit a bounding sphere, or
 * `extent` ([width, height]) to fit a flat rectangle facing the camera. Pure math, no three.js.
 */
export function getFitDistance({ radius, extent, fov = 32, aspect = 1, margin = 1.08 }) {
  const halfV = ((fov * Math.PI) / 180) / 2
  const halfH = Math.atan(Math.tan(halfV) * aspect)
  if (extent) {
    const [width, height] = extent
    return Math.max(width / 2 / Math.tan(halfH), height / 2 / Math.tan(halfV)) * margin
  }
  return ((radius ?? 1) / Math.sin(Math.min(halfV, halfH))) * margin
}

/**
 * Returns a camera config for the viewport. Portrait phones get a wider field of view and a
 * camera pulled back, so the subject still fits the narrow frame.
 */
export function getCameraConfig(preset = 'hero', { isMobile = false } = {}) {
  const base = cameraPresets[preset] ?? cameraPresets.hero
  const [x, y, z] = base.position

  if (!isMobile) return { ...base, position: [x, y, z] }
  return { ...base, fov: base.fov + 10, position: [x, y, z * 1.2] }
}
