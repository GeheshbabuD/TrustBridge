import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  IcosahedronGeometry,
  MathUtils,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
} from 'three'
import { mergeParts } from '@/three/mergeParts'
import { ShieldEmblem } from '@/three/ShieldEmblem'
import {
  DECK_HALF_LENGTH,
  DECK_TOP,
  GATE_DEPTH,
  GATE_RADIUS,
  PATH_Y,
  PAVILION_HEIGHT,
  PAVILION_RADIUS,
  PLATFORM_RADIUS,
  PLATFORM_RISE,
  PLATFORM_X,
  pathX,
  PORTAL_HEIGHT,
  PORTAL_X,
  PORTAL_Z,
  TOWER_BASE,
} from './bridgeGeometry'

const PARTICLE_RADIUS = 0.06
const TRAIL_SPACING = 0.0055
const ROLE_SIDES = ['buyer', 'seller']
const PORTAL_PYLONS = [-PORTAL_X, PORTAL_X].flatMap((x) => [-PORTAL_Z, PORTAL_Z].map((z) => [x, z]))

// Pointy-top hexagon vertices (the checkpoint's struts run through these, along z).
const HEX_VERTICES = Array.from({ length: 6 }, (_, i) => {
  const angle = Math.PI / 2 + (Math.PI / 3) * i
  return [GATE_RADIUS * Math.cos(angle), GATE_RADIUS * Math.sin(angle)]
})

/** Parts that share a material and move together, merged into one draw call each (see mergeParts). */
function createFlowGeometries() {
  return {
    // The checkpoint's hexagonal frame: a ring at each face and a strut along each edge.
    gateFrame: mergeParts([
      ...[-GATE_DEPTH / 2, GATE_DEPTH / 2].map((z) => ({ geometry: new TorusGeometry(GATE_RADIUS, 0.014, 8, 6), position: [0, 0, z], rotation: [0, 0, Math.PI / 2] })),
      ...HEX_VERTICES.map(([vx, vy]) => ({ geometry: new CylinderGeometry(0.008, 0.008, GATE_DEPTH, 6), position: [vx, vy, 0], rotation: [Math.PI / 2, 0, 0] })),
    ]),
    // The beams the portal pylons carry
    portalBeams: mergeParts(
      [-PORTAL_Z, PORTAL_Z].map((z) => ({ geometry: new BoxGeometry(PORTAL_X * 2 + 0.03, 0.02, 0.03), position: [0, DECK_TOP + PORTAL_HEIGHT, z] })),
    ),
  }
}

/**
 * Everything that reacts to the transaction: the escrow checkpoint with its shield, the status
 * rings and pavilion lights, the light pools on the ground and the transaction itself. Each frame
 * reads the story from `stage` (see heroTimeline.js).
 */
export function TransactionFlow({ palette, materials, stage, focusRef, animate, haloTexture, trailCount = 20, followLight = true }) {
  const particle = useRef(null)
  const shell = useRef(null)
  const halo = useRef(null)
  const trail = useRef(null)
  const strip = useRef(null)
  const membrane = useRef(null)
  const checkpoint = useRef(null)
  const gateFrame = useRef(null) // its material is shared by the portal beams
  const shieldBody = useRef(null)
  const gateHalo = useRef(null)
  const portal = useRef(null)
  const portalBeams = useRef(null)
  const roleLights = useRef([])
  const rings = useRef([])
  const roofs = useRef([])
  const pools = useRef([])
  const follow = useRef(null)
  const focus = useRef([0, 0, 0]) // buyer, seller, escrow: eased so a highlight never snaps

  const shellGeometry = useMemo(() => {
    const source = new IcosahedronGeometry(0.13, 0)
    const edges = new EdgesGeometry(source)
    source.dispose()
    return edges
  }, [])
  const shieldMaterials = useMemo(
    () => ({
      body: new MeshStandardMaterial({
        color: palette.accent,
        emissive: palette.glow,
        emissiveIntensity: 0.5,
        roughness: 0.22,
        metalness: 0.35,
        transparent: true,
        opacity: 0.92,
      }),
      mark: new MeshBasicMaterial({ color: palette.highlight, toneMapped: false }),
    }),
    [palette.accent, palette.glow, palette.highlight],
  )
  const geometries = useMemo(() => createFlowGeometries(), [])
  const dummy = useMemo(() => new Object3D(), [])

  useEffect(
    () => () => {
      shellGeometry.dispose()
      shieldMaterials.body.dispose()
      shieldMaterials.mark.dispose()
      for (const geometry of Object.values(geometries)) geometry.dispose()
    },
    [shellGeometry, shieldMaterials, geometries],
  )

  // Trail beads fade from the glow colour towards the background (alpha-free, so no sorting).
  useLayoutEffect(() => {
    const mesh = trail.current
    const from = new Color(palette.glow)
    const to = new Color(palette.background)
    const color = new Color()
    for (let i = 0; i < trailCount; i++) {
      mesh.setColorAt(i, color.copy(from).lerp(to, ((i + 1) / (trailCount + 1)) * 0.85))
    }
    mesh.instanceColor.needsUpdate = true
  }, [palette, trailCount])

  useLayoutEffect(() => {
    PORTAL_PYLONS.forEach(([x, z], i) => {
      dummy.position.set(x, DECK_TOP + PORTAL_HEIGHT / 2, z)
      dummy.updateMatrix()
      portal.current.setMatrixAt(i, dummy.matrix)
    })
    portal.current.instanceMatrix.needsUpdate = true
  }, [dummy])

  useFrame(({ invalidate }, delta) => {
    const s = stage.current
    const step = Math.min(delta, 0.05)
    const x = pathX(s.progress)

    particle.current.position.set(x, PATH_Y, 0)
    particle.current.scale.setScalar(Math.max(s.appear, 1e-4))
    if (animate) {
      shell.current.rotation.x += step * 0.4
      shell.current.rotation.y += step * 0.7
    }
    halo.current.material.opacity = 0.75 * s.appear

    // The trail stretches with speed and collapses into the transaction when it is at rest.
    for (let i = 0; i < trailCount; i++) {
      const falloff = 1 - (i + 1) / (trailCount + 1)
      const beadProgress = Math.max(s.progress - (i + 1) * TRAIL_SPACING * s.speed, 0)
      dummy.position.set(pathX(beadProgress), PATH_Y, 0)
      dummy.scale.setScalar(s.speed > 0.02 ? PARTICLE_RADIUS * (0.35 + 0.65 * falloff) * falloff * s.appear : 1e-4)
      dummy.updateMatrix()
      trail.current.setMatrixAt(i, dummy.matrix)
    }
    trail.current.instanceMatrix.needsUpdate = true

    // Secured section of the deck: lit from the buyer's end up to the transaction.
    const span = MathUtils.clamp(x + DECK_HALF_LENGTH, 0, DECK_HALF_LENGTH * 2)
    strip.current.scale.x = Math.max(span, 1e-4)
    strip.current.position.x = -DECK_HALF_LENGTH + span / 2
    strip.current.material.opacity = 0.95 * s.strip

    // A party in focus lifts its own lights, whether that came from the pointer or a control.
    const current = focusRef.current
    focus.current = focus.current.map((value, index) => {
      const target = (index === 2 ? current === 'escrow' : current === ROLE_SIDES[index]) ? 1 : 0
      if (!animate) return target
      // A paused canvas draws only on request, so a highlight has to ask for its remaining frames.
      if (Math.abs(value - target) > 0.01) invalidate()
      return MathUtils.damp(value, target, 8, step)
    })

    // The checkpoint arms during the entrance, then answers the transaction passing through it.
    const armed = s.checkpoint
    const gate = Math.max(s.gate, focus.current[2] * 0.7)
    const breath = 0.04 * s.breathe
    checkpoint.current.scale.setScalar(Math.max(0.7 + 0.3 * armed, 1e-4))
    checkpoint.current.visible = armed > 0.01
    gateFrame.current.material.emissiveIntensity = armed * (0.3 + breath + 1.5 * gate)
    shieldBody.current.material.emissiveIntensity = armed * (0.45 + breath * 2 + 1.5 * gate)
    membrane.current.opacity = armed * (0.08 + 0.26 * gate)
    gateHalo.current.material.opacity = armed * (0.12 + breath + 0.5 * gate)
    pools.current[2].material.opacity = armed * (0.1 + 0.45 * gate)
    portal.current.scale.y = Math.max(armed, 1e-4)
    portal.current.visible = armed > 0.01
    portalBeams.current.visible = armed > 0.5

    ROLE_SIDES.forEach((_, index) => {
      const pulseGlow = index === 0 ? s.buyerGlow : s.sellerGlow
      const glow = Math.max(pulseGlow, focus.current[index] * 0.8)
      const lit = s.platforms * (0.3 + 0.7 * glow)
      rings.current[index].material.opacity = lit
      rings.current[index].scale.setScalar(1 + 0.08 * glow)
      roofs.current[index].material.opacity = lit
      roleLights.current[index].position.y = (1 - s.platforms) * -PLATFORM_RISE
      roleLights.current[index].scale.setScalar(0.82 + 0.18 * s.platforms) // matches the platform's own rise
      pools.current[index].material.opacity = s.platforms * (0.12 + 0.5 * glow)
    })

    if (follow.current) {
      follow.current.position.set(x, PATH_Y + 0.28, 0.32)
      follow.current.intensity = 2.8 * s.appear
    }
  })

  return (
    <group>
      {/* Escrow checkpoint: a hexagonal prism on the deck at mid-span, framed by a portal and
          carrying the shield. The transaction passes behind its translucent front face. */}
      <group ref={checkpoint} position={[0, PATH_Y, 0]}>
        <mesh ref={gateFrame} geometry={geometries.gateFrame} material={materials.accent} />
        <mesh position={[0, 0, GATE_DEPTH / 2]} rotation={[0, 0, Math.PI / 2]}>
          <circleGeometry args={[GATE_RADIUS - 0.012, 6]} />
          {/* One pass: a flat face looks the same either way, and the default two passes would
              flag the material as changed twice a frame (see createSceneMaterials). */}
          <meshBasicMaterial ref={membrane} color={palette.glow} transparent opacity={0.1} side={DoubleSide} forceSinglePass depthWrite={false} toneMapped={false} />
        </mesh>
        <ShieldEmblem bodyRef={shieldBody} material={shieldMaterials.body} markMaterial={shieldMaterials.mark} position={[0, 0.01, GATE_DEPTH / 2 + 0.03]} scale={0.145} />
        <sprite ref={gateHalo} position={[0, 0, -GATE_DEPTH / 2 - 0.05]} scale={[1.7, 1.7, 1]}>
          <spriteMaterial map={haloTexture} color={palette.glow} transparent opacity={0.2} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>

      {/* Portal pylons and the beam they carry */}
      <instancedMesh ref={portal} args={[undefined, materials.structureInstanced, PORTAL_PYLONS.length]} frustumCulled={false}>
        <boxGeometry args={[0.03, PORTAL_HEIGHT, 0.03]} />
      </instancedMesh>
      <mesh ref={portalBeams} geometry={geometries.portalBeams} material={materials.accent} visible={false} />

      {/* Secured deck section */}
      <mesh ref={strip} position={[0, DECK_TOP + 0.004, 0]}>
        <boxGeometry args={[1, 0.006, 0.05]} />
        <meshBasicMaterial color={palette.glow} transparent toneMapped={false} />
      </mesh>

      {/* Buyer and seller lights: a status ring on the floor and a band under the pavilion roof */}
      {[-PLATFORM_X, PLATFORM_X].map((x, index) => (
        <group
          key={x}
          position={[x, 0, 0]}
          ref={(node) => {
            roleLights.current[index] = node
          }}
        >
          <mesh
            ref={(node) => {
              rings.current[index] = node
            }}
            position={[0, DECK_TOP + 0.005, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[PLATFORM_RADIUS - 0.12, 0.014, 8, 64]} />
            <meshBasicMaterial color={palette.glow} transparent opacity={0} toneMapped={false} />
          </mesh>
          <mesh
            ref={(node) => {
              roofs.current[index] = node
            }}
            position={[0, DECK_TOP + PAVILION_HEIGHT - 0.01, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[PAVILION_RADIUS, 0.012, 6, 6]} />
            <meshBasicMaterial color={palette.glow} transparent opacity={0} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Light pools on the ground below the platforms and the checkpoint */}
      {[-PLATFORM_X, PLATFORM_X, 0].map((x, index) => (
        <mesh
          key={x}
          ref={(node) => {
            pools.current[index] = node
          }}
          position={[x, TOWER_BASE + 0.015, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={index === 2 ? [3.4, 1.6, 1] : [3, 1.8, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={haloTexture} color={palette.glow} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}

      {/* The protected transaction */}
      <group ref={particle} position={[pathX(0), PATH_Y, 0]} scale={1e-4}>
        <mesh>
          <sphereGeometry args={[PARTICLE_RADIUS, 24, 16]} />
          <meshBasicMaterial color={palette.highlight} toneMapped={false} />
        </mesh>
        <lineSegments ref={shell} geometry={shellGeometry}>
          <lineBasicMaterial color={palette.accent} transparent opacity={0.8} />
        </lineSegments>
        <sprite ref={halo} scale={[0.75, 0.75, 1]}>
          <spriteMaterial map={haloTexture} color={palette.glow} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
      {followLight && <pointLight ref={follow} color={palette.glow} intensity={0} distance={3.2} decay={2} />}

      <instancedMesh ref={trail} args={[undefined, undefined, trailCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
