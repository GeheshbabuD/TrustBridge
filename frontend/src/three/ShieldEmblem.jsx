import { useEffect, useMemo } from 'react'
import { BoxGeometry, ExtrudeGeometry, Shape } from 'three'

function createShieldShape() {
  const shape = new Shape()
  shape.moveTo(0, 1)
  shape.quadraticCurveTo(0.42, 0.98, 0.82, 0.76)
  shape.lineTo(0.82, 0.05)
  shape.bezierCurveTo(0.82, -0.5, 0.4, -0.82, 0, -1)
  shape.bezierCurveTo(-0.4, -0.82, -0.82, -0.5, -0.82, 0.05)
  shape.lineTo(-0.82, 0.76)
  shape.quadraticCurveTo(-0.42, 0.98, 0, 1)
  return shape
}

const CHECK = [
  { position: [-0.17, -0.1, 0.17], rotation: -Math.PI / 4, length: 0.42 },
  { position: [0.16, 0.08, 0.17], rotation: Math.PI / 4, length: 0.82 },
]

/**
 * The TrustBridge security shield: a bevelled emblem with a check mark. `material` colours the body
 * and `markMaterial` the check. `bodyRef` reaches the body mesh, for driving the material's glow.
 */
export function ShieldEmblem({ material, markMaterial, bodyRef, ...groupProps }) {
  const geometry = useMemo(() => {
    const shield = new ExtrudeGeometry(createShieldShape(), {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.04,
      bevelSegments: 2,
      curveSegments: 14,
    })
    shield.center()
    return shield
  }, [])
  const stroke = useMemo(() => new BoxGeometry(1, 0.15, 0.04), [])
  useEffect(
    () => () => {
      geometry.dispose()
      stroke.dispose()
    },
    [geometry, stroke],
  )

  return (
    <group {...groupProps}>
      <mesh ref={bodyRef} geometry={geometry} material={material} />
      {CHECK.map(({ position, rotation, length }) => (
        <mesh key={length} geometry={stroke} material={markMaterial} position={position} rotation={[0, 0, rotation]} scale={[length, 1, 1]} />
      ))}
    </group>
  )
}
