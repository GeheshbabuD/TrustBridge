import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

/** Soft radial sprite used for every glow. `core` sets how far the bright centre reaches (0..1). */
export function createHaloTexture(core = 0.4, strength = 0.4) {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(core, `rgba(255,255,255,${strength})`)
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** One halo texture per scene, released with it. */
export function useHaloTexture(core, strength) {
  const texture = useMemo(() => createHaloTexture(core, strength), [core, strength])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}
