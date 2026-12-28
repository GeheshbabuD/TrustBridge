import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Color, MathUtils, Object3D, QuadraticBezierCurve3, TorusGeometry, Vector3 } from 'three'
import { darkScene, phaseAt, pulse, SceneLights, useSceneLifecycle, useSceneSettings } from '@/three'
import { Atmosphere } from '@/three/Atmosphere'
import { FitCamera } from '@/three/FitCamera'
import { SceneCanvas } from '@/three/SceneCanvas'
import { LabelProjector, SceneLabelLayer } from '@/three/SceneLabels'
import { useHaloTexture } from '@/three/textures'
import { useInvalidateOn } from '@/three/useInvalidateOn'
import { useSceneTimeline } from '@/three/useSceneTimeline'
import { cn } from '@/utils/cn'

/*
 * The Payment Tunnel: an attempt travels a tunnel of rings through the Created, Pending and Captured
 * gates, with a stream of smaller particles running alongside it. In this demonstration the first
 * attempt branches off to Failed, follows the retry arc back to Created, and the second attempt is
 * captured. Verification then confirms it and a signal returns along the confirmation arc. About 16
 * draw calls: rings and particles are instanced.
 *
 * `step` pins one state, `paused` holds the scene, `onPhase` reports the state on show.
 */
const RAIL_START = -4.2
const RAIL_END = 4.2
const GATES = [-2.6, 0, 2.6] // Created, Pending, Captured
// Rings face along the rail, turned towards the camera so they read as rings, not slivers.
const RING_TURN = Math.PI / 2 - 0.6
const ATTEMPT = 3.4 // Each of the two attempts takes this long.
const CYCLE = ATTEMPT * 2
const RETRY_END = 1 // Seconds of the second attempt spent on the retry arc.

const TUNNEL_RINGS = 19
const STREAM = 18

const PHASES = [
  { key: 'created', start: 0 },
  { key: 'pending', start: 1.2 },
  { key: 'failed', start: 2.2 },
  { key: 'retry', start: ATTEMPT },
  { key: 'pending-retry', start: ATTEMPT + 1.4 },
  { key: 'captured', start: ATTEMPT + 2.2 },
]
const STEP_TIMES = { created: 0.76, pending: 1.7, failed: 3.1, retry: ATTEMPT + 0.55, captured: ATTEMPT + 2.55 }
const STATIC_TIME = STEP_TIMES.captured // reduced motion: an attempt at the Captured gate, verified

const FAIL_BRANCH = new QuadraticBezierCurve3(new Vector3(0, 0, 0), new Vector3(0.7, -0.15, 0.7), new Vector3(1.5, -1.0, 1.0))
const FAILED_NODE = FAIL_BRANCH.getPoint(1)
const RETRY_ARC = new QuadraticBezierCurve3(FAILED_NODE.clone(), new Vector3(-1.1, -1.7, 1.2), new Vector3(GATES[0], 0, 0))
const CONFIRM_ARC = new QuadraticBezierCurve3(new Vector3(2.6, 0.6, 0), new Vector3(1.3, 1.8, 0), new Vector3(0, 0.6, 0))

const LABELS = [
  { text: 'Created' },
  { text: 'Pending' },
  { text: 'Captured' },
  { text: 'Failed', tone: 'danger' },
  { text: 'Retry' },
]
const RETRY_MID = RETRY_ARC.getPoint(0.5)
const ANCHORS = [
  [GATES[0], 0.98, 0],
  [GATES[1], 0.98, 0],
  [GATES[2], 0.98, 0],
  [FAILED_NODE.x + 0.1, FAILED_NODE.y - 0.32, FAILED_NODE.z],
  [RETRY_MID.x, RETRY_MID.y - 0.24, RETRY_MID.z],
]

const ease = (u) => {
  const x = MathUtils.clamp(u, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

export default function PipelineScene({ className, onReady, onContextLost, onPhase, step = null, paused = false }) {
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })
  const labelRefs = useRef([])

  return (
    <div className={cn('absolute inset-0', className)}>
      <SceneCanvas camera="hero" onCreated={handleCreated} frameloop={paused || step ? 'demand' : undefined}>
        <PipelineWorld labelRefs={labelRefs} onPhase={onPhase} step={step} paused={paused} />
      </SceneCanvas>
      <SceneLabelLayer labels={LABELS} labelRefs={labelRefs} />
    </div>
  )
}

function PipelineWorld({ labelRefs, onPhase, step, paused }) {
  const { animate, pointerEffects, particleScale } = useSceneSettings()
  const haloTexture = useHaloTexture(0.35)
  useInvalidateOn(step)

  return (
    <>
      <SceneLights preset="night" />
      <FitCamera extent={[9.8, 4.3]} target={[0, -0.32, 0.3]} direction={[0.2, 0.36, 1]} fov={30} parallax={pointerEffects} />
      <Pipeline palette={darkScene} animate={animate} haloTexture={haloTexture} streamCount={Math.max(6, Math.round(STREAM * particleScale))} onPhase={onPhase} step={step} paused={paused} />
      <Atmosphere color={darkScene.glow} texture={haloTexture} count={Math.round(30 * particleScale)} size={[12, 3.4, 3]} center={[0, 0, -1.6]} opacity={0.4} animate={animate && !paused} mist={false} />
      <LabelProjector anchors={ANCHORS} labelRefs={labelRefs} />
    </>
  )
}

function Pipeline({ palette, animate, haloTexture, streamCount, onPhase, step, paused }) {
  const token = useRef(null)
  const tokenMaterial = useRef(null)
  const halo = useRef(null)
  const gateRings = useRef([])
  const tunnel = useRef(null)
  const stream = useRef(null)
  const verifyRing = useRef(null)
  const signal = useRef(null)
  const failedNode = useRef(null)
  const lastPhase = useRef(null)

  const colors = useMemo(
    () => ({
      accent: new Color(palette.accent),
      danger: new Color(palette.danger),
      ring: new Color(palette.structure),
      glow: new Color(palette.glow),
      mixed: new Color(),
    }),
    [palette.accent, palette.danger, palette.structure, palette.glow],
  )
  const branchPoints = useMemo(() => FAIL_BRANCH.getPoints(32), [])
  const retryPoints = useMemo(() => RETRY_ARC.getPoints(32), [])
  const arcPoints = useMemo(() => CONFIRM_ARC.getPoints(32), [])
  const ringGeometry = useMemo(() => new TorusGeometry(0.66, 0.012, 6, 48), [])
  const scratch = useMemo(() => ({ point: new Vector3(), dummy: new Object3D() }), [])
  const timeline = useSceneTimeline({ cycle: CYCLE, animate, paused, pinned: STEP_TIMES[step] ?? null, still: STATIC_TIME })
  useEffect(() => () => ringGeometry.dispose(), [ringGeometry])

  useLayoutEffect(() => {
    const { dummy } = scratch
    for (let i = 0; i < TUNNEL_RINGS; i++) {
      dummy.position.set(MathUtils.lerp(RAIL_START, RAIL_END, i / (TUNNEL_RINGS - 1)), 0, 0)
      dummy.rotation.set(0, RING_TURN, 0)
      dummy.updateMatrix()
      tunnel.current.setMatrixAt(i, dummy.matrix)
      tunnel.current.setColorAt(i, colors.ring)
    }
    tunnel.current.instanceMatrix.needsUpdate = true
    tunnel.current.instanceColor.needsUpdate = true
  }, [colors, scratch])

  useFrame(({ invalidate }, delta) => {
    const { t, elapsed } = timeline(delta, invalidate)
    const { point, dummy } = scratch
    const firstAttempt = t < ATTEMPT
    const u = (t % ATTEMPT) / ATTEMPT

    const shownPhase = phaseAt(t, PHASES)
    if (shownPhase !== lastPhase.current) {
      lastPhase.current = shownPhase
      if (!step) onPhase?.(shownPhase === 'pending-retry' ? 'pending' : shownPhase)
    }

    let onRail = true
    let failing = 0
    let captured = 0
    if (firstAttempt) {
      if (u < 0.5) {
        point.set(MathUtils.lerp(RAIL_START, 0, ease(u / 0.5)), 0, 0)
      } else {
        onRail = false
        failing = MathUtils.smoothstep(u, 0.5, 0.65)
        FAIL_BRANCH.getPoint(ease((u - 0.5) / 0.5), point)
      }
    } else {
      const since = t - ATTEMPT
      if (since < RETRY_END) {
        onRail = false
        failing = 1 - MathUtils.smoothstep(since, 0, 0.6)
        RETRY_ARC.getPoint(ease(since / RETRY_END), point)
      } else {
        const rail = (since - RETRY_END) / (ATTEMPT - RETRY_END)
        point.set(MathUtils.lerp(GATES[0], RAIL_END, ease(rail)), 0, 0)
        captured = MathUtils.smoothstep(point.x, GATES[2] - 0.2, GATES[2]) * (1 - MathUtils.smoothstep(rail, 0.9, 1))
      }
    }

    const appear = firstAttempt ? MathUtils.smoothstep(u, 0, 0.05) : 1 - MathUtils.smoothstep(u, 0.92, 1)
    token.current.position.copy(point)
    token.current.scale.setScalar(Math.max(appear, 1e-4))
    tokenMaterial.current.color.copy(colors.mixed.copy(colors.accent).lerp(colors.danger, failing))
    halo.current.color.copy(tokenMaterial.current.color)
    halo.current.opacity = 0.6 * appear

    GATES.forEach((x, gate) => {
      const passing = onRail ? pulse(point.x, x, 0.45) : 0
      gateRings.current[gate].material.emissiveIntensity = 0.25 + 1.6 * passing
    })

    // A wave of light runs along the tunnel with the attempt.
    for (let i = 0; i < TUNNEL_RINGS; i++) {
      const x = MathUtils.lerp(RAIL_START, RAIL_END, i / (TUNNEL_RINGS - 1))
      const lit = onRail ? pulse(x, point.x, 0.9) * appear : 0
      tunnel.current.setColorAt(i, colors.mixed.copy(colors.ring).lerp(colors.glow, lit))
    }
    tunnel.current.instanceColor.needsUpdate = true

    // Payment particles stream down the rail in the background. Size only, so they never read as
    // individual payments.
    for (let i = 0; i < streamCount; i++) {
      const phase = (elapsed * 0.09 + i / streamCount) % 1
      const angle = i * 2.4
      dummy.position.set(MathUtils.lerp(RAIL_START, RAIL_END, phase), Math.sin(angle) * 0.3, Math.cos(angle) * 0.3)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(Math.sin(phase * Math.PI) * 0.024 + 1e-4)
      dummy.updateMatrix()
      stream.current.setMatrixAt(i, dummy.matrix)
    }
    stream.current.instanceMatrix.needsUpdate = true

    verifyRing.current.material.opacity = 0.12 + 0.78 * captured
    verifyRing.current.scale.setScalar(1 + 0.12 * captured)
    const back = !firstAttempt ? MathUtils.clamp((u - 0.76) / 0.2, 0, 1) : 0
    CONFIRM_ARC.getPoint(back, signal.current.position)
    signal.current.scale.setScalar(back > 0 && back < 1 ? 1 : 1e-4)

    failedNode.current.material.emissiveIntensity = 0.3 + 1.4 * (firstAttempt ? MathUtils.smoothstep(u, 0.8, 0.92) : 0)
  })

  return (
    <group>
      {/* Main rail, the failure branch, the retry arc and the confirmation arc */}
      <Line points={[[RAIL_START, 0, 0], [RAIL_END, 0, 0]]} color={palette.structure} lineWidth={2.5} />
      <Line points={branchPoints} color={palette.danger} lineWidth={1.5} dashed dashSize={0.12} gapSize={0.08} />
      <Line points={retryPoints} color={palette.glow} lineWidth={1.25} dashed dashSize={0.1} gapSize={0.09} transparent opacity={0.75} />
      <Line points={arcPoints} color={palette.glow} lineWidth={1} dashed dashSize={0.1} gapSize={0.1} transparent opacity={0.6} />

      {/* The tunnel */}
      <instancedMesh ref={tunnel} args={[ringGeometry, undefined, TUNNEL_RINGS]} frustumCulled={false}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={stream} args={[undefined, undefined, streamCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color={palette.glow} toneMapped={false} />
      </instancedMesh>

      {/* Gates */}
      {GATES.map((x, gate) => (
        <mesh
          key={x}
          ref={(node) => {
            gateRings.current[gate] = node
          }}
          position={[x, 0, 0]}
          rotation={[0, RING_TURN, 0]}
        >
          <torusGeometry args={[0.74, 0.034, 10, 56]} />
          <meshStandardMaterial color={palette.structure} emissive={palette.glow} emissiveIntensity={0.25} roughness={0.32} metalness={0.5} />
        </mesh>
      ))}

      {/* Verification ring around the Captured gate */}
      <mesh ref={verifyRing} position={[GATES[2], 0, 0]} rotation={[0, RING_TURN, Math.PI / 6]}>
        <torusGeometry args={[0.92, 0.014, 6, 6]} />
        <meshBasicMaterial color={palette.glow} transparent opacity={0.12} toneMapped={false} />
      </mesh>

      {/* Failed outcome */}
      <mesh ref={failedNode} position={FAILED_NODE}>
        <sphereGeometry args={[0.13, 20, 14]} />
        <meshStandardMaterial color={palette.danger} emissive={palette.danger} emissiveIntensity={0.3} roughness={0.4} />
      </mesh>

      {/* Confirmation signal */}
      <mesh ref={signal}>
        <sphereGeometry args={[0.05, 12, 8]} />
        <meshBasicMaterial color={palette.highlight} toneMapped={false} />
      </mesh>

      {/* The payment attempt */}
      <group ref={token}>
        <mesh>
          <sphereGeometry args={[0.11, 20, 14]} />
          <meshBasicMaterial ref={tokenMaterial} color={palette.accent} toneMapped={false} />
        </mesh>
        <sprite scale={[0.7, 0.7, 1]}>
          <spriteMaterial ref={halo} map={haloTexture} color={palette.accent} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
    </group>
  )
}
