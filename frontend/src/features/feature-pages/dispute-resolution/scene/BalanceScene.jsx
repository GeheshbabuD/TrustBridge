import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { BoxGeometry, Color, DoubleSide, MathUtils, Object3D } from 'three'
import { lightScene, phaseAt, range, SceneLights, useSceneLifecycle, useSceneSettings } from '@/three'
import { FitCamera } from '@/three/FitCamera'
import { useSceneMaterials } from '@/three/materials'
import { SceneCanvas } from '@/three/SceneCanvas'
import { LabelProjector, SceneLabelLayer } from '@/three/SceneLabels'
import { StudioEnvironment } from '@/three/StudioEnvironment'
import { useInvalidateOn } from '@/three/useInvalidateOn'
import { useSceneTimeline } from '@/three/useSceneTimeline'
import { cn } from '@/utils/cn'

/*
 * The Balance: a dispute moves through its four statuses. Evidence cards arrive in turn on the
 * buyer's and the seller's tray, and a reviewer's lens goes to whichever side just received
 * evidence. The beam sways a little with each card and always returns to level. When a decision
 * is recorded, a plain record rises above the pivot: the scene never tips towards a side, because
 * a person decides, and the outcome is not something this picture shows.
 * About 16 draw calls; the cards are one instanced mesh.
 *
 * `step` pins a status, `paused` holds the scene, `onPhase` reports the status on show.
 */
const PIVOT_Y = 1.05
const ARM = 1.55
const HANG = 1.05
const CARDS_PER_SIDE = 3
const INTERVAL = 0.8
const DROP = 0.55
const CARDS_START = 0.8
const REVIEW_END = 5.6
const RESOLVED_END = 7.4
const CYCLE = 8.6
const CARD = { w: 0.5, h: 0.026, d: 0.34 }

const PHASES = [
  { key: 'OPEN', start: 0 },
  { key: 'UNDER_REVIEW', start: CARDS_START },
  { key: 'RESOLVED', start: REVIEW_END },
  { key: 'CLOSED', start: RESOLVED_END },
]
const STEP_TIMES = { OPEN: 0.4, UNDER_REVIEW: 3.9, RESOLVED: 6.6, CLOSED: 8.1 }
const STATIC_TIME = STEP_TIMES.UNDER_REVIEW // reduced motion: evidence on both sides, beam level

const SIDES = [-1, 1] // buyer, seller
// Card n lands on side n % 2, so the two sides alternate.
const cardStart = (n) => CARDS_START + n * INTERVAL
const landingTime = (n) => cardStart(n) + DROP

const LABELS = [{ text: 'Buyer evidence' }, { text: 'Seller evidence' }, { text: 'Reviewer' }]

export default function BalanceScene({ className, onReady, onContextLost, onPhase, step = null, paused = false }) {
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })
  const labelRefs = useRef([])

  return (
    <div className={cn('absolute inset-0', className)}>
      <SceneCanvas camera="product" onCreated={handleCreated} frameloop={paused || step ? 'demand' : undefined}>
        <BalanceWorld labelRefs={labelRefs} onPhase={onPhase} step={step} paused={paused} />
      </SceneCanvas>
      <SceneLabelLayer labels={LABELS} labelRefs={labelRefs} />
    </div>
  )
}

function BalanceWorld({ labelRefs, onPhase, step, paused }) {
  const { animate, pointerEffects, tier } = useSceneSettings()
  const palette = lightScene
  useInvalidateOn(step)

  return (
    <>
      <SceneLights preset="studio" />
      {tier !== 'low' && <StudioEnvironment glow={palette.glow} />}
      {/* Square-on, on purpose: from an angle, perspective lowers the nearer side and a perfectly
          level beam looks as if it has tipped towards one party. */}
      <FitCamera radius={2.3} target={[0, 0.05, 0]} direction={[0, 0.32, 1]} fov={30} parallax={pointerEffects} />
      <Balance palette={palette} tier={tier} animate={animate} labelRefs={labelRefs} onPhase={onPhase} step={step} paused={paused} />
      <ContactShadows position={[0, -1.32, 0]} scale={6} blur={2.4} far={2.6} opacity={0.28} color={palette.structure} resolution={tier === 'high' ? 1024 : 512} frames={1} />
    </>
  )
}

function Balance({ palette, tier, animate, labelRefs, onPhase, step, paused }) {
  // Live positions of the moving parts, read by the label anchors below.
  const live = useRef({ trays: [[-ARM, PIVOT_Y - HANG], [ARM, PIVOT_Y - HANG]], lensX: 0, lensY: 0.8 })
  const anchors = useMemo(
    () => [
      () => [live.current.trays[0][0], live.current.trays[0][1] - 0.32, 0.4],
      () => [live.current.trays[1][0], live.current.trays[1][1] - 0.32, 0.4],
      () => [live.current.lensX, live.current.lensY + 0.32, 0],
    ],
    [],
  )
  const beam = useRef(null)
  const trays = useRef([])
  const rods = useRef([])
  const cards = useRef(null)
  const lens = useRef(null)
  const scan = useRef(null)
  const record = useRef(null)
  const lastPhase = useRef(null)

  const dummy = useMemo(() => new Object3D(), [])
  const cardGeometry = useMemo(() => new BoxGeometry(CARD.w, CARD.h, CARD.d), [])
  const materials = useSceneMaterials(palette, tier)
  const timeline = useSceneTimeline({ cycle: CYCLE, animate, paused, pinned: STEP_TIMES[step] ?? null, still: STATIC_TIME })
  useEffect(() => () => cardGeometry.dispose(), [cardGeometry])

  // Both sides' evidence looks the same: neither party is favoured.
  useLayoutEffect(() => {
    const paper = new Color(palette.highlight)
    const tint = new Color(palette.emissiveDim)
    for (let i = 0; i < CARDS_PER_SIDE * 2; i++) cards.current.setColorAt(i, Math.floor(i / 2) % 2 === 0 ? paper : tint)
    cards.current.instanceColor.needsUpdate = true
  }, [palette])

  useFrame(({ invalidate }, delta) => {
    const { t, elapsed } = timeline(delta, invalidate)
    const fade = range(t, RESOLVED_END, CYCLE - 0.3)
    const step_ = Math.min(delta, 0.05)

    const phase = phaseAt(t, PHASES)
    if (phase !== lastPhase.current) {
      lastPhase.current = phase
      if (!step) onPhase?.(phase)
    }

    // Each landing nudges the beam towards that side; the sway decays back to level.
    let sway = 0
    let lastSide = 0
    let lastLanding = -Infinity
    for (let n = 0; n < CARDS_PER_SIDE * 2; n++) {
      const since = t - landingTime(n)
      if (since < 0) continue
      const side = SIDES[n % 2]
      sway += -side * 0.012 * Math.exp(-since * 3) * Math.cos(since * 8)
      lastSide = side
      lastLanding = landingTime(n)
    }
    if (!animate) sway = 0
    beam.current.rotation.z = sway

    SIDES.forEach((side, index) => {
      const x = Math.cos(sway) * side * ARM
      const y = PIVOT_Y + Math.sin(sway) * side * ARM - HANG
      trays.current[index].position.set(x, y, 0)
      rods.current[index].position.set(x, y + HANG / 2, 0)
      live.current.trays[index] = [x, y]
    })

    for (let n = 0; n < CARDS_PER_SIDE * 2; n++) {
      const sideIndex = n % 2
      const level = Math.floor(n / 2)
      const start = cardStart(n)
      const u = MathUtils.clamp((t - start) / DROP, 0, 1)
      const [trayX, trayY] = live.current.trays[sideIndex]
      const restY = trayY + 0.045 + level * (CARD.h + 0.008)
      dummy.position.set(trayX + (level - 1) * 0.04, MathUtils.lerp(restY + 1.8, restY, 1 - (1 - u) ** 3) - fade * 0.25, (level - 1) * 0.03)
      dummy.rotation.set(0, (level - 1) * 0.25 + sideIndex * 0.4, 0)
      dummy.scale.setScalar(t >= start ? 1 : 1e-4)
      dummy.updateMatrix()
      cards.current.setMatrixAt(n, dummy.matrix)
    }
    cards.current.instanceMatrix.needsUpdate = true
    cards.current.material.opacity = 1 - fade

    // The reviewer's lens goes to the side that most recently received evidence, then to the centre.
    const reviewing = animate && t < REVIEW_END && Number.isFinite(lastLanding) ? lastSide : 0
    const targetX = reviewing * ARM
    lens.current.position.x = animate ? MathUtils.damp(lens.current.position.x, targetX, 4, step_) : targetX
    if (animate && Math.abs(lens.current.position.x - targetX) > 0.002) invalidate()
    const lensY = PIVOT_Y - HANG + 0.75
    lens.current.position.y = lensY + (animate ? Math.sin(elapsed * 1.4) * 0.03 : 0)
    scan.current.material.opacity = 0.05 + (reviewing !== 0 ? 0.1 : 0.04)
    live.current.lensX = lens.current.position.x
    live.current.lensY = lens.current.position.y

    // A decision is recorded by an administrator: a plain record, on neither side.
    const recorded = range(t, REVIEW_END, REVIEW_END + 0.5) * (1 - fade)
    record.current.visible = recorded > 0.01
    record.current.position.y = PIVOT_Y + 0.22 + recorded * 0.14
    record.current.scale.setScalar(Math.max(recorded, 1e-4))
  })

  return (
    <group>
      {/* Base and pillar */}
      <mesh material={materials.structure} position={[0, -1.26, 0]}>
        <cylinderGeometry args={[0.85, 0.95, 0.12, 48]} />
      </mesh>
      <mesh material={materials.structure} position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 2.3, 24]} />
      </mesh>
      <mesh material={materials.terminal} position={[0, PIVOT_Y, 0]}>
        <sphereGeometry args={[0.09, 24, 16]} />
      </mesh>

      {/* Beam */}
      <group ref={beam} position={[0, PIVOT_Y, 0]}>
        <mesh material={materials.structure}>
          <boxGeometry args={[ARM * 2 + 0.2, 0.06, 0.09]} />
        </mesh>
        <mesh position={[0, 0.034, 0]}>
          <boxGeometry args={[ARM * 2, 0.006, 0.03]} />
          <meshBasicMaterial color={palette.accent} toneMapped={false} />
        </mesh>
      </group>

      {/* Hanging rods and trays (the trays stay level, as real hanging pans do) */}
      {SIDES.map((side, index) => (
        <group key={side}>
          <mesh
            ref={(node) => {
              rods.current[index] = node
            }}
            material={materials.structure}
          >
            <cylinderGeometry args={[0.012, 0.012, HANG, 8]} />
          </mesh>
          <group
            ref={(node) => {
              trays.current[index] = node
            }}
          >
            <mesh material={materials.terminal}>
              <cylinderGeometry args={[0.52, 0.48, 0.05, 48]} />
            </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.46, 0.012, 8, 64]} />
              <meshBasicMaterial color={palette.accent} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}

      <instancedMesh ref={cards} args={[cardGeometry, undefined, CARDS_PER_SIDE * 2]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.6} metalness={0} transparent />
      </instancedMesh>

      {/* The recorded decision: a plain slate above the pivot */}
      <mesh ref={record} material={materials.terminal} position={[0, PIVOT_Y + 0.22, 0]} visible={false}>
        <boxGeometry args={[0.46, 0.3, 0.02]} />
      </mesh>

      {/* Reviewer's lens with a soft review light below it */}
      <group ref={lens} position={[0, PIVOT_Y - HANG + 0.75, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
          <torusGeometry args={[0.3, 0.018, 10, 64]} />
        </mesh>
        <mesh ref={scan} position={[0, -0.32, 0]}>
          <cylinderGeometry args={[0.29, 0.5, 0.6, 32, 1, true]} />
          <meshBasicMaterial color={palette.glow} transparent opacity={0.08} depthWrite={false} toneMapped={false} side={DoubleSide} />
        </mesh>
      </group>
      <LabelProjector anchors={anchors} labelRefs={labelRefs} />
    </group>
  )
}
