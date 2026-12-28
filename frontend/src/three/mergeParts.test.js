import { describe, expect, it } from 'vitest'
import { BoxGeometry, Box3, CylinderGeometry, Vector3 } from 'three'
import { mergeParts } from './mergeParts'

describe('mergeParts', () => {
  it('keeps every vertex and index of every part', () => {
    const parts = [new BoxGeometry(1, 1, 1), new BoxGeometry(1, 2, 1), new CylinderGeometry(0.1, 0.1, 1, 6)]
    const vertices = parts.reduce((sum, g) => sum + g.attributes.position.count, 0)
    const indices = parts.reduce((sum, g) => sum + g.index.count, 0)
    const merged = mergeParts(parts.map((geometry) => ({ geometry })))

    expect(merged.attributes.position.count).toBe(vertices)
    expect(merged.index.count).toBe(indices)
    expect(Object.keys(merged.attributes).sort()).toEqual(['normal', 'position', 'uv'])
  })

  it('places each part as a mesh with the same position and rotation would', () => {
    const merged = mergeParts([
      { geometry: new BoxGeometry(2, 0.2, 0.2), position: [0, 3, 0] },
      // A 2-long box turned a quarter turn about z stands upright, centred at x = 5.
      { geometry: new BoxGeometry(2, 0.2, 0.2), position: [5, 0, 0], rotation: [0, 0, Math.PI / 2] },
    ])
    const bounds = new Box3().setFromBufferAttribute(merged.attributes.position)

    expect(bounds.min.toArray().map((v) => +v.toFixed(5))).toEqual([-1, -1, -0.1])
    expect(bounds.max.toArray().map((v) => +v.toFixed(5))).toEqual([5.1, 3.1, 0.1])
  })

  it('turns normals with their part', () => {
    const merged = mergeParts([{ geometry: new BoxGeometry(1, 1, 1), rotation: [0, 0, Math.PI / 2] }])
    const normals = merged.attributes.normal
    // BoxGeometry writes the +x face first; a quarter turn about z points it along +y.
    const first = new Vector3().fromBufferAttribute(normals, 0)

    expect(first.x).toBeCloseTo(0)
    expect(first.y).toBeCloseTo(1)
  })
})
