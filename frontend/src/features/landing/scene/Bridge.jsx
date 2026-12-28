import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { BoxGeometry, CylinderGeometry, Object3D, SphereGeometry } from 'three'
import { mergeParts } from '@/three/mergeParts'
import {
  cablePoints,
  DECK_HALF_LENGTH,
  DECK_THICKNESS,
  DECK_TOP,
  DECK_WIDTH,
  PAVILION_HEIGHT,
  PAVILION_RADIUS,
  PLATFORM_RADIUS,
  PLATFORM_RISE,
  PLATFORM_X,
  suspenderSegments,
  TOWER_BASE,
  TOWER_LEG,
  TOWER_TOP,
  TOWER_X,
  TOWER_Z,
} from './bridgeGeometry'

const COLUMNS = 6
const LANE = DECK_WIDTH / 2 - 0.012

/** Columns at the six corners of both pavilions, as one instanced mesh. */
const COLUMN_POSITIONS = [-PLATFORM_X, PLATFORM_X].flatMap((x) =>
  Array.from({ length: COLUMNS }, (_, i) => {
    const angle = (Math.PI / 3) * i
    return [x + Math.cos(angle) * PAVILION_RADIUS, DECK_TOP + PAVILION_HEIGHT / 2, Math.sin(angle) * PAVILION_RADIUS]
  }),
)

const TOWER_HEIGHT = TOWER_TOP - TOWER_BASE

/** Parts that share a material and move together, merged into one draw call each (see mergeParts). */
function createBridgeGeometries() {
  return {
    // Two legs and two cross beams, placed relative to the tower's rising group.
    tower: mergeParts([
      ...[-TOWER_Z, TOWER_Z].map((z) => ({
        geometry: new BoxGeometry(TOWER_LEG, TOWER_HEIGHT, TOWER_LEG),
        position: [0, TOWER_BASE + TOWER_HEIGHT / 2, z],
      })),
      { geometry: new BoxGeometry(TOWER_LEG, TOWER_LEG, TOWER_Z * 2 + TOWER_LEG), position: [0, TOWER_TOP - 0.04, 0] },
      { geometry: new BoxGeometry(TOWER_LEG * 0.8, TOWER_LEG * 0.8, TOWER_Z * 2), position: [0, 1.25, 0] },
    ]),
    towerLights: mergeParts(
      [-TOWER_Z, TOWER_Z].map((z) => ({ geometry: new SphereGeometry(0.03, 12, 8), position: [0, TOWER_TOP + 0.05, z] })),
    ),
    // Teal deck edges
    deckEdges: mergeParts(
      [-1, 1].map((side) => ({ geometry: new BoxGeometry(DECK_HALF_LENGTH * 2, 0.008, 0.014), position: [0, DECK_TOP + 0.004, side * LANE] })),
    ),
    // The platform's base ring and the pavilion's roof
    platformTrim: mergeParts([
      { geometry: new CylinderGeometry(PLATFORM_RADIUS + 0.06, PLATFORM_RADIUS + 0.1, 0.08, 48), position: [0, -0.16, 0] },
      { geometry: new CylinderGeometry(PAVILION_RADIUS + 0.09, PAVILION_RADIUS + 0.04, 0.05, 6), position: [0, DECK_TOP + PAVILION_HEIGHT + 0.02, 0] },
    ]),
  }
}

/**
 * The bridge: deck, towers, cables and a glass pavilion on each platform. Geometry is primitive and
 * built once. Cables are screen-space lines, so they stay crisp at any distance.
 *
 * The structure rises during the scene's entrance, driven by `stage` (see heroTimeline.js). This
 * loop stops writing once everything has landed.
 */
export function Bridge({ palette, materials, stage }) {
  const deck = useRef(null)
  const towers = useRef([])
  const lines = useRef([])
  const platforms = useRef([])
  const columns = useRef(null)
  const settled = useRef(false)

  const cables = useMemo(() => [cablePoints(-TOWER_Z), cablePoints(TOWER_Z)], [])
  const suspenders = useMemo(() => suspenderSegments(), [])
  const geometries = useMemo(() => createBridgeGeometries(), [])
  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry.dispose()
    },
    [geometries],
  )

  useLayoutEffect(() => {
    const dummy = new Object3D()
    COLUMN_POSITIONS.forEach((position, i) => {
      dummy.position.set(...position)
      dummy.updateMatrix()
      columns.current.setMatrixAt(i, dummy.matrix)
    })
    columns.current.instanceMatrix.needsUpdate = true
  }, [])

  useFrame(() => {
    if (settled.current) return
    const s = stage.current

    deck.current.scale.x = Math.max(s.deck, 1e-4)
    for (const tower of towers.current) tower.scale.y = Math.max(s.towers, 1e-4)
    for (const line of lines.current) if (line) line.material.opacity = s.cables
    for (const platform of platforms.current) {
      platform.scale.setScalar(Math.max(0.82 + 0.18 * s.platforms, 1e-4))
      platform.position.y = (1 - s.platforms) * -PLATFORM_RISE
    }
    columns.current.position.y = (1 - s.platforms) * -PLATFORM_RISE
    columns.current.visible = s.platforms > 0.01

    settled.current = s.deck === 1 && s.towers === 1 && s.cables === 1 && s.platforms === 1
  })

  const lineRef = (index) => (node) => {
    lines.current[index] = node
  }

  return (
    <group>
      <group ref={deck}>
        <mesh material={materials.structure}>
          <boxGeometry args={[DECK_HALF_LENGTH * 2, DECK_THICKNESS, DECK_WIDTH]} />
        </mesh>
        <mesh geometry={geometries.deckEdges}>
          <meshBasicMaterial color={palette.accent} toneMapped={false} />
        </mesh>
      </group>

      {[-TOWER_X, TOWER_X].map((x, index) => (
        <Tower
          key={x}
          x={x}
          geometries={geometries}
          material={materials.structure}
          lightColor={palette.glow}
          groupRef={(node) => {
            towers.current[index] = node
          }}
        />
      ))}

      {cables.map((points, index) => (
        <Line key={index} ref={lineRef(index)} points={points} color={palette.accent} lineWidth={1.8} transparent opacity={0} />
      ))}
      <Line ref={lineRef(2)} points={suspenders} segments color={palette.structure} lineWidth={1} transparent opacity={0} />

      {[-PLATFORM_X, PLATFORM_X].map((x, index) => (
        <group
          key={x}
          position={[x, 0, 0]}
          ref={(node) => {
            platforms.current[index] = node
          }}
        >
          <mesh material={materials.structureMuted} position={[0, -0.04, 0]}>
            <cylinderGeometry args={[PLATFORM_RADIUS, PLATFORM_RADIUS + 0.04, 0.16, 48]} />
          </mesh>
          <mesh geometry={geometries.platformTrim} material={materials.structure} />
          {/* Glass pavilion: the transaction waits inside it */}
          <mesh material={materials.glass} position={[0, DECK_TOP + PAVILION_HEIGHT / 2, 0]}>
            <cylinderGeometry args={[PAVILION_RADIUS, PAVILION_RADIUS, PAVILION_HEIGHT, 6, 1, true]} />
          </mesh>
        </group>
      ))}

      <instancedMesh ref={columns} args={[undefined, materials.structureInstanced, COLUMNS * 2]} frustumCulled={false}>
        <cylinderGeometry args={[0.012, 0.012, PAVILION_HEIGHT, 6]} />
      </instancedMesh>
    </group>
  )
}

function Tower({ x, geometries, material, lightColor, groupRef }) {
  return (
    // Rooted at the base, so the tower rises out of the ground as it scales.
    <group ref={groupRef} position={[x, TOWER_BASE, 0]}>
      <group position={[0, -TOWER_BASE, 0]}>
        <mesh geometry={geometries.tower} material={material} />
        <mesh geometry={geometries.towerLights}>
          <meshBasicMaterial color={lightColor} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
