import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, MathUtils, Object3D, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { lightScene, SceneLights, useSceneLifecycle, useSceneSettings } from '@/three'
import { FitCamera } from '@/three/FitCamera'
import { SceneCanvas } from '@/three/SceneCanvas'
import { LabelProjector, SceneLabelLayer } from '@/three/SceneLabels'
import { StudioEnvironment } from '@/three/StudioEnvironment'
import { useHaloTexture } from '@/three/textures'
import { useInvalidateOn } from '@/three/useInvalidateOn'
import { useSceneTimeline } from '@/three/useSceneTimeline'
import { cn } from '@/utils/cn'

/*
 * The Milestone Ribbon: a rising path with eight status beacons, between a buyer lane and a seller
 * lane. A progress fill travels along it; each beacon it passes lights up, raises a record chip
 * (one history record per change) and marks the lane of the party whose action caused it.
 * About 12 draw calls: posts, caps, chips and lane marks are instanced, and the fill is a draw range.
 *
 * `step` (a milestone code) pins the ribbon there, `paused` holds it, `onPhase` reports the milestone.
 */
const POINTS = [
  [-5.2, -0.55, 0.5],
  [-3.4, -0.3, -0.35],
  [-1.4, 0.0, 0.35],
  [0.6, 0.25, -0.35],
  [2.6, 0.55, 0.35],
  [4.4, 0.95, -0.2],
  [5.4, 1.15, 0.1],
]
const curveAt = (offsetZ, offsetY = 0) =>
  new CatmullRomCurve3(POINTS.map(([x, y, z]) => new Vector3(x, y + offsetY, z + offsetZ)))

const CURVE = curveAt(0)
const LANE_OFFSET = 0.78
const LANES = [
  { key: 'buyer', curve: curveAt(LANE_OFFSET, -0.14) },
  { key: 'seller', curve: curveAt(-LANE_OFFSET, -0.14) },
]
const SEGMENTS = 220
const RADIAL = 8
const CODES = ['CREATED', 'ACCEPTED', 'AWAITING_PAYMENT', 'FUNDED', 'IN_PROGRESS', 'DELIVERED', 'RELEASE_PENDING', 'COMPLETED']
const MILESTONES = CODES.map((_, i) => 0.03 + (i * 0.94) / 7)
// Which lane each status change belongs to: who acts for it in the designed process.
const MILESTONE_LANES = ['buyer', 'seller', 'buyer', 'buyer', 'seller', 'seller', 'buyer', 'seller']
const POST_HEIGHT = 0.42
const TRAVEL = 7.0
const HOLD_END = 8.2
const CYCLE = 8.8
const milestoneTime = (index) => MILESTONES[index] * TRAVEL + 0.35
const STEP_TIMES = Object.fromEntries(CODES.map((code, index) => [code, milestoneTime(index)]))
const STATIC_TIME = milestoneTime(4) // reduced motion: five milestones recorded

const LABEL_INDEXES = [0, 3, 7]
const LABELS = [{ text: 'Created' }, { text: 'Funded' }, { text: 'Completed' }, { text: 'Buyer lane' }, { text: 'Seller lane' }]

export default function RibbonScene({ className, onReady, onContextLost, onPhase, step = null, paused = false }) {
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })
  const labelRefs = useRef([])

  return (
    <div className={cn('absolute inset-0', className)}>
      <SceneCanvas camera="hero" onCreated={handleCreated} frameloop={paused || step ? 'demand' : undefined}>
        <RibbonWorld labelRefs={labelRefs} onPhase={onPhase} step={step} paused={paused} />
      </SceneCanvas>
      <SceneLabelLayer labels={LABELS} labelRefs={labelRefs} />
    </div>
  )
}

// Wide canvases (desktop hero) frame the ribbon in the upper part of the band, leaving the
// bottom edge free for the overlapping copy card. Narrow canvases centre the ribbon.
const WIDE_FRAMING = { extent: [11.6, 5.2], target: [0.2, -0.5, 0] }
const NARROW_FRAMING = { extent: [11.4, 4.2], target: [0.2, 0.2, 0] }

function RibbonWorld({ labelRefs, onPhase, step, paused }) {
  const { animate, pointerEffects, tier } = useSceneSettings()
  const palette = lightScene
  const wide = useThree((state) => state.size.width / Math.max(state.size.height, 1) > 1.8)
  const framing = wide ? WIDE_FRAMING : NARROW_FRAMING
  const anchors = useMemo(() => {
    const milestones = LABEL_INDEXES.map((index) => {
      const p = CURVE.getPointAt(MILESTONES[index])
      return [p.x, p.y + POST_HEIGHT + 0.62, p.z]
    })
    const laneStarts = LANES.map(({ curve }) => {
      const p = curve.getPointAt(0.1)
      return [p.x, p.y + 0.02, p.z]
    })
    return [...milestones, ...laneStarts]
  }, [])
  useInvalidateOn(step)

  return (
    <>
      <SceneLights preset="studio" />
      {tier !== 'low' && <StudioEnvironment glow={palette.glow} />}
      <FitCamera extent={framing.extent} target={framing.target} direction={[0.12, 0.62, 1]} fov={28} parallax={pointerEffects} />
      <Ribbon palette={palette} animate={animate} onPhase={onPhase} step={step} paused={paused} />
      <LabelProjector anchors={anchors} labelRefs={labelRefs} />
      <ContactShadows position={[0, -0.95, 0]} scale={[13, 5]} blur={2.6} far={2.4} opacity={0.22} color={palette.structure} resolution={tier === 'high' ? 1024 : 512} frames={1} />
    </>
  )
}

function Ribbon({ palette, animate, onPhase, step, paused }) {
  const fill = useRef(null)
  const posts = useRef(null)
  const caps = useRef(null)
  const chips = useRef(null)
  const marks = useRef(null)
  const pulse = useRef(null)
  const halo = useRef(null)
  const highlight = useRef(null)
  const lastMilestone = useRef(-1)

  const geometries = useMemo(
    () => ({
      track: new TubeGeometry(CURVE, SEGMENTS, 0.03, RADIAL, false),
      fill: new TubeGeometry(CURVE, SEGMENTS, 0.042, RADIAL, false),
      post: new CylinderGeometry(0.018, 0.018, POST_HEIGHT, 8),
      cap: new SphereGeometry(0.085, 20, 14),
      chip: new BoxGeometry(0.42, 0.26, 0.025),
      mark: new BoxGeometry(0.2, 0.05, 0.2),
      lanes: LANES.map(({ curve }) => new TubeGeometry(curve, 96, 0.016, 6, false)),
    }),
    [],
  )
  const haloTexture = useHaloTexture()
  const points = useMemo(() => MILESTONES.map((t) => CURVE.getPointAt(t)), [])
  const lanePoints = useMemo(
    () =>
      MILESTONES.map((t, i) => {
        const lane = LANES.find(({ key }) => key === MILESTONE_LANES[i])
        return lane.curve.getPointAt(t)
      }),
    [],
  )
  const scratch = useMemo(
    () => ({ dummy: new Object3D(), point: new Vector3(), lit: new Color(palette.glow), unlit: new Color(palette.structureMuted), color: new Color() }),
    [palette.glow, palette.structureMuted],
  )
  const timeline = useSceneTimeline({ cycle: CYCLE, animate, paused, pinned: STEP_TIMES[step] ?? null, still: STATIC_TIME })

  useEffect(
    () => () => {
      const { lanes, ...single } = geometries
      for (const geometry of [...Object.values(single), ...lanes]) geometry.dispose()
    },
    [geometries],
  )

  // Posts and lane marks never move: place them once.
  useLayoutEffect(() => {
    const { dummy } = scratch
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1)
    points.forEach((p, i) => {
      dummy.position.set(p.x, p.y + POST_HEIGHT / 2, p.z)
      dummy.updateMatrix()
      posts.current.setMatrixAt(i, dummy.matrix)
    })
    lanePoints.forEach((p, i) => {
      dummy.position.copy(p)
      dummy.updateMatrix()
      marks.current.setMatrixAt(i, dummy.matrix)
    })
    posts.current.instanceMatrix.needsUpdate = true
    marks.current.instanceMatrix.needsUpdate = true
  }, [lanePoints, points, scratch])

  useFrame(({ invalidate }, delta) => {
    const { t } = timeline(delta, invalidate)
    const progress = MathUtils.clamp(t / TRAVEL, 0, 1)
    const fade = MathUtils.smoothstep(t, HOLD_END, CYCLE)
    const selected = CODES.indexOf(step)

    let reached = 0
    for (let i = 0; i < MILESTONES.length; i++) if (progress >= MILESTONES[i]) reached = i
    if (reached !== lastMilestone.current) {
      lastMilestone.current = reached
      if (!step) onPhase?.(CODES[reached])
    }

    // Progress fill as a draw range over the tube's segments.
    const indicesPerSegment = RADIAL * 6
    fill.current.geometry.setDrawRange(0, Math.floor(progress * SEGMENTS) * indicesPerSegment)
    fill.current.material.opacity = 1 - fade

    CURVE.getPointAt(Math.max(progress, 0.001), scratch.point)
    pulse.current.position.copy(scratch.point)
    const pulseVisible = (1 - fade) * MathUtils.smoothstep(t, 0, 0.3)
    pulse.current.scale.setScalar(Math.max(pulseVisible, 1e-4))
    halo.current.opacity = 0.55 * pulseVisible

    points.forEach((p, i) => {
      const since = (progress - MILESTONES[i]) * TRAVEL
      const lit = since >= 0 ? 1 - fade : 0
      scratch.color.copy(scratch.unlit).lerp(scratch.lit, lit)
      caps.current.setColorAt(i, scratch.color)
      marks.current.setColorAt(i, scratch.color)
      scratch.dummy.position.set(p.x, p.y + POST_HEIGHT, p.z)
      scratch.dummy.rotation.set(0, 0, 0)
      scratch.dummy.scale.setScalar((i === selected ? 1.5 : 1) + 0.25 * Math.exp(-((since / 0.25) ** 2)))
      scratch.dummy.updateMatrix()
      caps.current.setMatrixAt(i, scratch.dummy.matrix)

      // The history record rises from the beacon once it is reached.
      const rise = since >= 0 ? MathUtils.smoothstep(since, 0, 0.45) * (1 - fade) : 0
      scratch.dummy.position.set(p.x, p.y + POST_HEIGHT + 0.12 + rise * 0.3, p.z)
      scratch.dummy.scale.setScalar(Math.max(rise, 1e-4))
      scratch.dummy.updateMatrix()
      chips.current.setMatrixAt(i, scratch.dummy.matrix)
    })
    caps.current.instanceMatrix.needsUpdate = true
    caps.current.instanceColor.needsUpdate = true
    marks.current.instanceColor.needsUpdate = true
    chips.current.instanceMatrix.needsUpdate = true

    highlight.current.visible = selected >= 0
    if (selected >= 0) {
      const p = points[selected]
      highlight.current.position.set(p.x, p.y + POST_HEIGHT, p.z)
    }
  })

  return (
    <group>
      <mesh geometry={geometries.track}>
        <meshStandardMaterial color={palette.structureMuted} roughness={0.42} metalness={0.3} />
      </mesh>
      <mesh ref={fill} geometry={geometries.fill}>
        <meshStandardMaterial color={palette.accent} emissive={palette.glow} emissiveIntensity={0.5} roughness={0.3} transparent />
      </mesh>

      {/* Buyer lane in front, seller lane behind */}
      {geometries.lanes.map((geometry, index) => (
        <mesh key={LANES[index].key} geometry={geometry}>
          <meshStandardMaterial color={palette.structure} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
      <instancedMesh ref={marks} args={[geometries.mark, undefined, MILESTONES.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.35} metalness={0.2} />
      </instancedMesh>

      <instancedMesh ref={posts} args={[geometries.post, undefined, MILESTONES.length]}>
        <meshStandardMaterial color={palette.structure} roughness={0.4} metalness={0.4} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[geometries.cap, undefined, MILESTONES.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.35} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={chips} args={[geometries.chip, undefined, MILESTONES.length]} frustumCulled={false}>
        <meshStandardMaterial color={palette.emissiveDim} roughness={0.5} />
      </instancedMesh>

      {/* Marks the milestone a visitor has chosen */}
      <sprite ref={highlight} scale={[1, 1, 1]} visible={false}>
        <spriteMaterial map={haloTexture} color={palette.glow} transparent opacity={0.75} depthWrite={false} toneMapped={false} />
      </sprite>

      <group ref={pulse}>
        <mesh>
          <sphereGeometry args={[0.07, 16, 12]} />
          <meshBasicMaterial color={palette.accent} toneMapped={false} />
        </mesh>
        <sprite scale={[0.6, 0.6, 1]}>
          <spriteMaterial ref={halo} map={haloTexture} color={palette.glow} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
    </group>
  )
}
