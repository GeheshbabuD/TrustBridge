import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { PATH_Y } from './bridgeGeometry'
import { CAMERA_FOV, CAMERA_TARGET, computeFraming } from './framing'
import { scrollCamera } from './heroTimeline'

const FOCUS_SIDE = { buyer: -1, seller: 1 }
const ENTRANCE_PULL = 0.08 // The camera settles in from slightly further back.

/**
 * Frames the bridge for the current canvas size, then layers the camera moves on top of that
 * framing: a slow settle during the entrance, a push towards the checkpoint as the hero scrolls
 * away, damped parallax towards a fine pointer, and a drift towards a focused party.
 *
 * Framing is applied inside the frame loop, to whichever camera R3F currently uses (it creates a
 * new one when the breakpoint changes). That keeps it correct under frameloop="demand" too.
 */
export function CameraRig({ stage, scrollRef, focusRef, pointerEffects, scrollEffects }) {
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)
  const invalidate = useThree((state) => state.invalidate)
  const framing = useMemo(() => computeFraming(width / Math.max(height, 1)), [width, height])
  const applied = useRef({ camera: null, framing: null })
  const scroll = useRef(0)
  const scratch = useMemo(() => ({ position: new Vector3(), target: new Vector3(), offset: new Vector3(), up: new Vector3(0, 1, 0) }), [])

  // Request a frame whenever the framing changes so it is applied even when not animating.
  useLayoutEffect(() => invalidate(), [framing, invalidate])

  useFrame((state, delta) => {
    const { camera, pointer, scene } = state
    const reframed = applied.current.camera !== camera || applied.current.framing !== framing

    if (reframed) {
      // Fog starts just behind the bridge, so the subject stays clean at any distance.
      scene.fog.near = framing.distance + 1.5
      scene.fog.far = framing.distance + 15
      camera.fov = CAMERA_FOV
      camera.near = 0.1
      camera.far = 80
      camera.position.copy(framing.position)
      camera.lookAt(CAMERA_TARGET)
      camera.updateProjectionMatrix()
      applied.current = { camera, framing }
    }

    if (!scrollEffects) return
    const step = Math.min(delta, 0.05)
    scroll.current = MathUtils.damp(scroll.current, scrollRef.current, 6, step)
    const { dolly, orbit, lookDown } = scrollCamera(scroll.current)

    const entrance = 1 - stage.current.camera
    const distance = framing.distance * (1 - dolly + ENTRANCE_PULL * entrance)
    const side = FOCUS_SIDE[focusRef.current] ?? 0
    const reach = framing.distance * 0.025

    scratch.target.set(0, MathUtils.lerp(CAMERA_TARGET.y, PATH_Y, lookDown), 0)
    scratch.position
      .copy(framing.direction)
      .applyAxisAngle(scratch.up, orbit + 0.05 * entrance)
      .multiplyScalar(distance)
      .add(scratch.target)
    scratch.position.add(
      scratch.offset.set((pointerEffects ? pointer.x * reach : 0) + side * reach * 1.4, pointerEffects ? pointer.y * reach * 0.5 : 0, 0),
    )

    // A new frame size or camera lands exactly; only continuous moves are damped.
    camera.position.lerp(scratch.position, reframed ? 1 : 1 - Math.exp(-3 * step))
    camera.lookAt(scratch.target)
  })

  return null
}
