import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { Color, CylinderGeometry, EdgesGeometry, Euler, MathUtils, Object3D, Quaternion } from 'three'
import { lightScene, SceneLights, smooth, useSceneLifecycle, useSceneSettings } from '@/three'
import { FitCamera } from '@/three/FitCamera'
import { useSceneMaterials } from '@/three/materials'
import { SceneCanvas } from '@/three/SceneCanvas'
import { ShieldEmblem } from '@/three/ShieldEmblem'
import { StudioEnvironment } from '@/three/StudioEnvironment'
import { useHaloTexture } from '@/three/textures'
import { useInvalidateOn } from '@/three/useInvalidateOn'
import { useSceneTimeline } from '@/three/useSceneTimeline'
import { cn } from '@/utils/cn'

/*
 * The Vault: a glass hexagonal chamber holds the transaction. Three lock rings tumble while it is
 * funded, align when the conditions are met, then open as the transaction is released. The shield
 * and checkpoint ring on the plinth arm as the rings align, and eight beacons around the plinth
 * mark the main path of the transaction lifecycle. About 20 draw calls; geometry is built once.
 *
 * `step` pins one phase, `paused` holds the scene, and `onPhase` reports the phase on show.
 */
const CYCLE = 6.8
const ALIGN_START = 2.6
const ALIGN_END = 3.4
const RELEASE_START = 4.0
const RESET_START = 5.8
const STATIC_TIME = 3.6 // reduced motion: rings aligned, conditions met
const STEP_TIMES = { funded: 1.4, conditions: STATIC_TIME, released: 5.0 }
const BEACONS = 8 // the main path, Created to Completed, as in the lifecycle section

const CHAMBER = { radius: 0.78, height: 1.5, y: -0.2 }
const RINGS = [
  { radius: 1.08, tilt: [0.9, 0.3], speed: [0.55, 0.85], alignedY: -0.62 },
  { radius: 1.24, tilt: [0.35, 1.2], speed: [-0.7, 0.5], alignedY: -0.2 },
  { radius: 1.4, tilt: [1.3, 0.7], speed: [0.4, -0.65], alignedY: 0.22 },
]

function phaseAt(t) {
  if (t < ALIGN_START) return 'funded'
  if (t < RELEASE_START) return 'conditions'
  if (t < RESET_START) return 'released'
  return 'reset'
}

/** Funded is the 4th status on the main path, Delivered the 6th and Completed the 8th. */
function beaconsLit(t) {
  if (t < ALIGN_START || t >= RESET_START) return 4
  return t < RELEASE_START ? 6 : BEACONS
}

export default function VaultScene({ className, onReady, onContextLost, onPhase, step = null, paused = false }) {
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })

  return (
    <div className={cn('absolute inset-0', className)}>
      <SceneCanvas camera="product" onCreated={handleCreated} frameloop={paused || step ? 'demand' : undefined}>
        <VaultWorld onPhase={onPhase} step={step} paused={paused} />
      </SceneCanvas>
    </div>
  )
}

function VaultWorld({ onPhase, step, paused }) {
  const { animate, pointerEffects, tier } = useSceneSettings()
  const palette = lightScene
  useInvalidateOn(step)

  return (
    <>
      <SceneLights preset="studio" />
      {tier !== 'low' && <StudioEnvironment glow={palette.glow} />}
      <FitCamera radius={2.05} target={[0, -0.1, 0]} direction={[0.55, 0.42, 1]} fov={30} parallax={pointerEffects} />
      <Vault palette={palette} tier={tier} animate={animate} onPhase={onPhase} step={step} paused={paused} />
      <ContactShadows
        position={[0, -1.22, 0]}
        scale={6}
        blur={2.4}
        far={2.2}
        opacity={0.3}
        color={palette.structure}
        resolution={tier === 'high' ? 1024 : 512}
        frames={1}
      />
    </>
  )
}

function Vault({ palette, tier, animate, onPhase, step, paused }) {
  const rings = useRef([])
  const firstRingMesh = useRef(null) // its material is shared by all three rings
  const chamber = useRef(null)
  const token = useRef(null)
  const halo = useRef(null)
  const lid = useRef(null)
  const beacons = useRef(null)
  const checkpoint = useRef(null)
  const lastPhase = useRef(null)
  const litCount = useRef(-1)

  const chamberGeometry = useMemo(() => new CylinderGeometry(CHAMBER.radius, CHAMBER.radius, CHAMBER.height, 6, 1), [])
  const chamberEdges = useMemo(() => new EdgesGeometry(chamberGeometry), [chamberGeometry])
  const haloTexture = useHaloTexture()
  const materials = useSceneMaterials(palette, tier)
  const scratch = useMemo(
    () => ({
      euler: new Euler(),
      tumble: new Quaternion(),
      aligned: new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0)),
      dummy: new Object3D(),
      lit: new Color(palette.glow),
      unlit: new Color(palette.structureMuted),
    }),
    [palette.glow, palette.structureMuted],
  )
  const timeline = useSceneTimeline({ cycle: CYCLE, animate, paused, pinned: STEP_TIMES[step] ?? null, still: STATIC_TIME })

  useEffect(
    () => () => {
      chamberGeometry.dispose()
      chamberEdges.dispose()
    },
    [chamberGeometry, chamberEdges],
  )

  // The beacons sweep around the front of the plinth, Created on the left, Completed on the right.
  useLayoutEffect(() => {
    for (let i = 0; i < BEACONS; i++) {
      const angle = Math.PI * (0.92 + (i / (BEACONS - 1)) * 1.16) + Math.PI / 2
      scratch.dummy.position.set(Math.cos(angle) * 1.04, -0.93, Math.sin(angle) * 1.04)
      scratch.dummy.updateMatrix()
      beacons.current.setMatrixAt(i, scratch.dummy.matrix)
    }
    beacons.current.instanceMatrix.needsUpdate = true
  }, [scratch])

  useFrame(({ invalidate }, delta) => {
    const { t, elapsed } = timeline(delta, invalidate)

    const phase = phaseAt(t)
    if (phase !== lastPhase.current) {
      lastPhase.current = phase
      if (phase !== 'reset' && !step) onPhase?.(phase)
    }

    const resetting = smooth((t - RESET_START) / (CYCLE - RESET_START))
    const align = t < ALIGN_START ? 0 : smooth((t - ALIGN_START) / (ALIGN_END - ALIGN_START)) * (1 - resetting)
    const release = smooth((t - RELEASE_START) / (RESET_START - RELEASE_START))
    const lidOpen = smooth((t - RELEASE_START) / 0.6) * (1 - resetting)
    const appear = Math.min(smooth(t / 0.5), 1 - smooth((t - 5.3) / 0.6))

    rings.current.forEach((ring, index) => {
      if (!ring) return
      const { tilt, speed, alignedY } = RINGS[index]
      scratch.euler.set(tilt[0] + elapsed * speed[0], tilt[1] + elapsed * speed[1], 0)
      scratch.tumble.setFromEuler(scratch.euler)
      ring.quaternion.slerpQuaternions(scratch.tumble, scratch.aligned, align)
      ring.position.y = MathUtils.lerp(CHAMBER.y, alignedY, align)
      ring.scale.setScalar(1 + 0.14 * release * (1 - resetting))
    })
    firstRingMesh.current.material.emissiveIntensity = 0.12 + 0.6 * align
    checkpoint.current.material.opacity = 0.25 + 0.65 * align
    checkpoint.current.scale.setScalar(1 + 0.03 * align)

    const lit = beaconsLit(t)
    if (lit !== litCount.current) {
      litCount.current = lit
      for (let i = 0; i < BEACONS; i++) beacons.current.setColorAt(i, i < lit ? scratch.lit : scratch.unlit)
      beacons.current.instanceColor.needsUpdate = true
    }

    // Rises out of the opened chamber, fades at the top, then reappears inside for the next cycle.
    token.current.position.y = CHAMBER.y + Math.sin(elapsed * 1.6) * 0.04 + release * 1.85
    token.current.scale.setScalar(Math.max(appear, 1e-4))
    token.current.rotation.y = elapsed * 0.8
    halo.current.opacity = 0.55 * appear // `halo` is the sprite's material

    lid.current.position.y = CHAMBER.y + CHAMBER.height / 2 + 0.03 + lidOpen * 0.42
    lid.current.rotation.y = lidOpen * 0.7
    chamber.current.material.opacity = 0.08 + 0.1 * align
  })

  return (
    <group>
      {/* Plinth */}
      <mesh material={materials.structure} position={[0, -1.12, 0]}>
        <cylinderGeometry args={[1.26, 1.34, 0.2, 6]} />
      </mesh>
      <mesh material={materials.terminal} position={[0, -0.99, 0]}>
        <cylinderGeometry args={[1.08, 1.08, 0.06, 6]} />
      </mesh>

      {/* Escrow checkpoint: a ring of light on the plinth that arms with the lock rings */}
      <mesh ref={checkpoint} position={[0, -0.955, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[CHAMBER.radius + 0.12, 0.018, 8, 6]} />
        <meshBasicMaterial color={palette.glow} transparent opacity={0.25} toneMapped={false} />
      </mesh>
      <instancedMesh ref={beacons} args={[undefined, undefined, BEACONS]} frustumCulled={false}>
        <sphereGeometry args={[0.03, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <ShieldEmblem material={materials.accent} markMaterial={materials.terminal} position={[0.57, -1.12, 0.99]} rotation={[0, Math.PI / 6, 0]} scale={0.085} />

      {/* Glass chamber */}
      <mesh ref={chamber} geometry={chamberGeometry} material={materials.glass} position={[0, CHAMBER.y, 0]} />
      <lineSegments geometry={chamberEdges} position={[0, CHAMBER.y, 0]}>
        <lineBasicMaterial color={palette.accent} transparent opacity={0.85} />
      </lineSegments>
      <mesh ref={lid} material={materials.structure} position={[0, CHAMBER.y + CHAMBER.height / 2 + 0.03, 0]}>
        <cylinderGeometry args={[CHAMBER.radius + 0.06, CHAMBER.radius + 0.06, 0.06, 6]} />
      </mesh>

      {/* The transaction */}
      <group ref={token} position={[0, CHAMBER.y, 0]}>
        <mesh>
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color={palette.accent} emissive={palette.glow} emissiveIntensity={0.6} roughness={0.25} metalness={0.2} />
        </mesh>
        <sprite scale={[0.9, 0.9, 1]}>
          <spriteMaterial ref={halo} map={haloTexture} color={palette.glow} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>

      {/* Lock rings, each with a notch so its rotation reads */}
      {RINGS.map(({ radius }, index) => (
        <group
          key={radius}
          ref={(node) => {
            rings.current[index] = node
          }}
          position={[0, CHAMBER.y, 0]}
        >
          <mesh ref={index === 0 ? firstRingMesh : undefined} material={materials.accent}>
            <torusGeometry args={[radius, 0.022, 10, 96]} />
          </mesh>
          <mesh material={materials.terminal} position={[radius, 0, 0]}>
            <boxGeometry args={[0.1, 0.07, 0.07]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
