import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { getFitDistance } from './camera'

/**
 * Frames a subject for the current canvas size and keeps it framed on resize. Optional damped
 * pointer parallax (pass `parallax` only for fine pointers with motion allowed).
 *
 * - `target`: point the camera looks at
 * - `direction`: view direction from the target towards the camera (normalised internally)
 * - `radius`: fit a sphere of this radius, or
 * - `extent`: [width, height] of the area to keep visible (better for wide, flat subjects)
 *
 * Framing is applied inside the frame loop to whichever camera R3F currently uses, so it also
 * works under frameloop="demand".
 */
export function FitCamera({
  target = [0, 0, 0],
  direction = [0, 0, 1],
  radius,
  extent,
  fov = 32,
  margin = 1.08,
  parallax = false,
  parallaxStrength = 0.03,
}) {
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)
  const invalidate = useThree((state) => state.invalidate)
  const applied = useRef({ camera: null, framing: null })

  // Destructured to primitives so new array literals on each render do not re-frame the camera.
  const [tx, ty, tz] = target
  const [dx, dy, dz] = direction
  const hasExtent = extent !== undefined
  const [ew, eh] = extent ?? [0, 0]

  const framing = useMemo(() => {
    const aspect = width / Math.max(height, 1)
    const distance = getFitDistance({ radius, extent: hasExtent ? [ew, eh] : undefined, fov, aspect, margin })
    const lookAt = new Vector3(tx, ty, tz)
    const position = new Vector3(dx, dy, dz).normalize().multiplyScalar(distance).add(lookAt)
    return { distance, lookAt, position }
  }, [width, height, radius, hasExtent, ew, eh, fov, margin, tx, ty, tz, dx, dy, dz])

  useLayoutEffect(() => invalidate(), [framing, invalidate])

  useFrame((state, delta) => {
    const { camera, pointer } = state
    if (applied.current.camera !== camera || applied.current.framing !== framing) {
      camera.fov = fov
      camera.near = 0.1
      camera.far = Math.max(40, framing.distance * 4)
      camera.position.copy(framing.position)
      camera.lookAt(framing.lookAt)
      camera.updateProjectionMatrix()
      applied.current = { camera, framing }
    }
    if (!parallax) return
    const reach = framing.distance * parallaxStrength
    camera.position.x = MathUtils.damp(camera.position.x, framing.position.x + pointer.x * reach, 2.5, delta)
    camera.position.y = MathUtils.damp(camera.position.y, framing.position.y + pointer.y * reach * 0.6, 2.5, delta)
    camera.lookAt(framing.lookAt)
  })

  return null
}
