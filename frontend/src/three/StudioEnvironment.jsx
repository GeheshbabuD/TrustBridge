import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'

const SETTLE_FRAMES = 2

/**
 * Local image-based lighting, so metal and glass have something to reflect. Rendered once from
 * light cards: no HDR download. Skip it on the low quality tier.
 *
 * The first frame draws the scene before the environment exists. A continuous canvas corrects that
 * on its next frame, but a render-on-demand canvas (reduced motion, a paused scene) has no next
 * frame, so this asks for the ones it needs.
 */
export function StudioEnvironment({ glow, mood = 'day' }) {
  const night = mood === 'night'
  const frames = useRef(0)

  useFrame(({ invalidate }) => {
    if (frames.current >= SETTLE_FRAMES) return
    frames.current += 1
    invalidate()
  })

  return (
    <Environment resolution={64} frames={1}>
      <Lightformer intensity={night ? 2 : 2.4} color="#ffffff" position={[0, 5, 4]} scale={[12, 3, 1]} />
      <Lightformer intensity={night ? 0.5 : 1.1} color="#ffffff" position={[0, 0.5, 9]} scale={[16, 2, 1]} />
      <Lightformer intensity={1.3} color={glow} position={[-6, 1.5, -2]} rotation-y={Math.PI / 3} scale={[4, 2, 1]} />
      <Lightformer intensity={0.8} color={night ? glow : '#ffffff'} position={[6, 2, -3]} rotation-y={-Math.PI / 3} scale={[4, 2, 1]} />
    </Environment>
  )
}
