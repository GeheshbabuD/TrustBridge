import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const UNIT_SCALE = new Vector3(1, 1, 1)

/**
 * One geometry from several static parts that share a material, so they draw in a single call.
 * Every draw call costs main-thread time in three.js (uniform uploads, state changes), which is
 * what limits a scene's frame rate on a phone, so parts that never move independently should not
 * each be a mesh.
 *
 * Each part is `{ geometry, position, rotation }`, placed as a mesh with those props would place it.
 * The parts must share attributes (the built-in primitives all have position, normal and uv) and
 * are disposed. Dispose the result with the component that uses it.
 */
export function mergeParts(parts) {
  const matrix = new Matrix4()
  const position = new Vector3()
  const quaternion = new Quaternion()
  const euler = new Euler()
  const placed = parts.map(({ geometry, position: [px, py, pz] = [0, 0, 0], rotation: [rx, ry, rz] = [0, 0, 0] }) =>
    geometry.applyMatrix4(matrix.compose(position.set(px, py, pz), quaternion.setFromEuler(euler.set(rx, ry, rz)), UNIT_SCALE)),
  )
  const merged = mergeGeometries(placed)
  for (const geometry of placed) geometry.dispose()
  return merged
}
