import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { SCENE_BOUNDS } from './bridgeGeometry'

export const CAMERA_FOV = 30
export const CAMERA_TARGET = new Vector3(0, 0.72, 0)

const MARGIN_X = 0.94 // keep the platforms clear of the canvas edges (NDC units)
const MARGIN_Y = 0.86

const corners = []
for (const x of [SCENE_BOUNDS.minX, SCENE_BOUNDS.maxX])
  for (const y of [SCENE_BOUNDS.minY, SCENE_BOUNDS.maxY])
    for (const z of [SCENE_BOUNDS.minZ, SCENE_BOUNDS.maxZ]) corners.push(new Vector3(x, y, z))

/**
 * Camera framing for a canvas aspect ratio. Wide (desktop) canvases get a near-frontal panorama;
 * narrower (mobile) canvases turn the bridge to a three-quarter view so it fills more of the
 * frame. The distance is solved so the whole bridge always fits inside the margins.
 */
export function computeFraming(aspect) {
  const wideness = MathUtils.clamp((aspect - 1.2) / (2.6 - 1.2), 0, 1)
  // A near-frontal desktop view keeps buyer and seller the same size on screen.
  const yaw = MathUtils.degToRad(MathUtils.lerp(28, 4, wideness))
  const pitch = MathUtils.degToRad(MathUtils.lerp(18, 10, wideness))
  const direction = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

  const probe = new PerspectiveCamera(CAMERA_FOV, aspect, 0.1, 100)
  const point = new Vector3()
  const fits = (distance) => {
    probe.position.copy(CAMERA_TARGET).addScaledVector(direction, distance)
    probe.lookAt(CAMERA_TARGET)
    probe.updateMatrixWorld()
    return corners.every((corner) => {
      point.copy(corner).project(probe)
      return Math.abs(point.x) <= MARGIN_X && Math.abs(point.y) <= MARGIN_Y && point.z < 1
    })
  }

  // Binary search for the closest distance at which everything fits.
  let near = 2
  let far = 80
  for (let i = 0; i < 24; i++) {
    const mid = (near + far) / 2
    if (fits(mid)) far = mid
    else near = mid
  }

  return { distance: far, direction, yaw, position: CAMERA_TARGET.clone().addScaledVector(direction, far) }
}
