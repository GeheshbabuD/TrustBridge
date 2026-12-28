import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CatmullRomCurve3, Color, MathUtils, MeshStandardMaterial, Object3D, TubeGeometry, Vector3 } from 'three'
import { lightScene, phaseAt, range, SceneLights, useSceneLifecycle, useSceneSettings } from '@/three'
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
 * The Shield: rings around an account, walking through account verification one layer at a time.
 * The password lights the core, six code segments light in turn (an authenticator code forming)
 * while a timer arc drains, a step-up token passes the top of the outer ring for a fresh check, and
 * a ring of recovery slips appears: one-time codes kept safe, not used to sign in. Two tilted
 * verification rings turn around the account throughout.
 *
 * The cycle is shown faster than the real 30-second code window. About 12 draw calls. This pictures
 * account security only; nothing here verifies who a person is in the real world.
 *
 * `step` pins a layer, `paused` holds the scene, `onPhase` reports the layer on show.
 */
const CYCLE = 9
const DIGITS = 6
const TILE_RADIUS = 0.95
const TIMER_RADIUS = 1.3
const OUTER_RADIUS = 1.68
const SLIP_RADIUS = 1.12
const DASHES = 28
const SLIPS = 10
const TIMER_SEGMENTS = 128

const PHASES = [
  { key: 'password', start: 0 },
  { key: 'code', start: 1.6 },
  { key: 'stepup', start: 4.2 },
  { key: 'recovery', start: 6.2 },
]
const STEP_TIMES = { password: 1.1, code: 3.8, stepup: 5.2, recovery: 7.6 }
const STATIC_TIME = STEP_TIMES.code // reduced motion: code complete, timer part-drained
const TOKEN_TOP_TIME = STEP_TIMES.stepup

function circleCurve(radius) {
  // Starts at 12 o'clock and runs clockwise, so a shrinking draw range drains like a timer.
  const points = Array.from({ length: 97 }, (_, i) => {
    const angle = Math.PI / 2 - (i / 96) * Math.PI * 2
    return new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
  })
  return new CatmullRomCurve3(points, false)
}

export default function ShieldScene({ className, onReady, onContextLost, onPhase, step = null, paused = false }) {
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })

  return (
    <div className={cn('absolute inset-0', className)}>
      <SceneCanvas camera="product" onCreated={handleCreated} frameloop={paused || step ? 'demand' : undefined}>
        <ShieldWorld onPhase={onPhase} step={step} paused={paused} />
      </SceneCanvas>
    </div>
  )
}

function ShieldWorld({ onPhase, step, paused }) {
  const { animate, pointerEffects, tier } = useSceneSettings()
  useInvalidateOn(step)

  return (
    <>
      <SceneLights preset="studio" />
      {tier !== 'low' && <StudioEnvironment glow={lightScene.glow} />}
      <FitCamera radius={1.95} target={[0, 0, 0]} direction={[0.12, 0.1, 1]} fov={30} margin={1.16} parallax={pointerEffects} />
      <Shield palette={lightScene} tier={tier} animate={animate} onPhase={onPhase} step={step} paused={paused} />
    </>
  )
}

function Shield({ palette, tier, animate, onPhase, step, paused }) {
  const tiles = useRef(null)
  const timer = useRef(null)
  const dashes = useRef(null)
  const slips = useRef(null)
  const token = useRef(null)
  const halo = useRef(null)
  const core = useRef(null)
  const orbits = useRef([])
  const lastPhase = useRef(null)

  const geometries = useMemo(
    () => ({
      tile: new BoxGeometry(0.26, 0.36, 0.06),
      dash: new BoxGeometry(0.16, 0.035, 0.035),
      slip: new BoxGeometry(0.15, 0.09, 0.02),
      timer: new TubeGeometry(circleCurve(TIMER_RADIUS), TIMER_SEGMENTS, 0.03, 8, false),
    }),
    [],
  )
  const haloTexture = useHaloTexture(0.45, 0.3)
  const materials = useSceneMaterials(palette, tier)
  // Shared by the core and the shield, so one uniform lights the whole account.
  const shieldMaterial = useMemo(
    () => new MeshStandardMaterial({ color: palette.structure, emissive: palette.glow, emissiveIntensity: 0.1, roughness: 0.3, metalness: 0.55 }),
    [palette.structure, palette.glow],
  )
  const scratch = useMemo(
    () => ({ dummy: new Object3D(), lit: new Color(palette.glow), unlit: new Color(palette.structureMuted), color: new Color() }),
    [palette.glow, palette.structureMuted],
  )
  const timeline = useSceneTimeline({ cycle: CYCLE, animate, paused, pinned: STEP_TIMES[step] ?? null, still: STATIC_TIME })

  useEffect(
    () => () => {
      for (const geometry of Object.values(geometries)) geometry.dispose()
      shieldMaterial.dispose()
    },
    [geometries, shieldMaterial],
  )

  // Tile, dash and slip positions are fixed; only colours and rotation change.
  useLayoutEffect(() => {
    const { dummy } = scratch
    const place = (mesh, count, radius, turn, index) => {
      const angle = Math.PI / 2 - (index / count) * Math.PI * 2
      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0)
      dummy.rotation.set(0, 0, angle + turn)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    }
    for (let i = 0; i < DIGITS; i++) place(tiles.current, DIGITS, TILE_RADIUS, -Math.PI / 2, i)
    for (let i = 0; i < DASHES; i++) place(dashes.current, DASHES, OUTER_RADIUS, Math.PI / 2, i)
    for (let i = 0; i < SLIPS; i++) place(slips.current, SLIPS, SLIP_RADIUS, -Math.PI / 2, i)
    tiles.current.instanceMatrix.needsUpdate = true
    dashes.current.instanceMatrix.needsUpdate = true
    slips.current.instanceMatrix.needsUpdate = true
  }, [scratch])

  useFrame(({ invalidate }, delta) => {
    const { t, elapsed } = timeline(delta, invalidate)
    const fade = MathUtils.smoothstep(t, CYCLE - 0.7, CYCLE - 0.1)

    const phase = phaseAt(t, PHASES)
    if (phase !== lastPhase.current) {
      lastPhase.current = phase
      if (!step) onPhase?.(phase)
    }

    // Password: the account core lights and the shield begins to glow.
    const password = range(t, 0.2, 1.0) * (1 - fade)
    core.current.material.emissiveIntensity = 0.1 + 0.9 * password

    // Authenticator code: digits light one after another while the timer drains.
    for (let i = 0; i < DIGITS; i++) {
      const on = MathUtils.smoothstep(t, 1.7 + i * 0.32, 1.9 + i * 0.32) * (1 - fade)
      tiles.current.setColorAt(i, scratch.color.copy(scratch.unlit).lerp(scratch.lit, on))
    }
    tiles.current.instanceColor.needsUpdate = true
    const remaining = 1 - t / CYCLE
    timer.current.geometry.setDrawRange(0, Math.floor(remaining * TIMER_SEGMENTS) * 8 * 6)

    // Rotating verification rings, and a slow turn of the dashes around the edge.
    dashes.current.rotation.z = elapsed * 0.08
    orbits.current.forEach((orbit, index) => {
      if (!orbit) return
      orbit.rotation.x = 1.2 + elapsed * (index === 0 ? 0.32 : -0.26)
      orbit.rotation.y = 0.5 + elapsed * (index === 0 ? 0.21 : 0.17)
    })

    // Step-up: the token completes one lap each cycle, reaching the top for the fresh check.
    const orbit = Math.PI / 2 - ((t - TOKEN_TOP_TIME) / CYCLE) * Math.PI * 2
    token.current.position.set(Math.cos(orbit) * OUTER_RADIUS, Math.sin(orbit) * OUTER_RADIUS, 0.05)
    const atTop = Math.exp(-(((Math.sin(orbit) - 1) / 0.05) ** 2))
    token.current.scale.setScalar(1 + 0.35 * atTop)
    halo.current.opacity = 0.25 + 0.5 * atTop

    // Recovery codes: one-time slips, set aside around the code ring.
    const recovery = range(t, 6.3, 7.0) * (1 - fade)
    for (let i = 0; i < SLIPS; i++) {
      slips.current.setColorAt(i, scratch.color.copy(scratch.unlit).lerp(scratch.lit, recovery))
    }
    slips.current.instanceColor.needsUpdate = true
    slips.current.material.opacity = recovery
    slips.current.visible = recovery > 0.01
  })

  return (
    <group>
      {/* Account core, with the shield in front of it */}
      <mesh ref={core} material={shieldMaterial}>
        <sphereGeometry args={[0.34, 40, 28]} />
      </mesh>
      <ShieldEmblem material={shieldMaterial} markMaterial={materials.terminal} position={[0, 0, 0.42]} scale={0.3} />
      <sprite scale={[1.5, 1.5, 1]} position={[0, 0, -0.2]}>
        <spriteMaterial map={haloTexture} color={palette.glow} transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </sprite>

      <instancedMesh ref={tiles} args={[geometries.tile, undefined, DIGITS]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.35} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={slips} args={[geometries.slip, undefined, SLIPS]} frustumCulled={false} visible={false}>
        <meshStandardMaterial roughness={0.4} transparent opacity={0} />
      </instancedMesh>

      {/* Timer: faint full ring with the draining arc on top */}
      <mesh>
        <torusGeometry args={[TIMER_RADIUS, 0.012, 8, 128]} />
        <meshBasicMaterial color={palette.structureMuted} transparent opacity={0.5} />
      </mesh>
      <mesh ref={timer} geometry={geometries.timer} material={materials.accent} />

      {/* Tilted verification rings */}
      {[1.46, 1.54].map((radius, index) => (
        <mesh
          key={radius}
          ref={(node) => {
            orbits.current[index] = node
          }}
          material={materials.structureMuted}
        >
          <torusGeometry args={[radius, 0.008, 6, 96]} />
        </mesh>
      ))}

      <instancedMesh ref={dashes} args={[geometries.dash, undefined, DASHES]} frustumCulled={false} material={materials.structure} />

      {/* Step-up token */}
      <group ref={token}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={materials.accent}>
          <torusGeometry args={[0.13, 0.03, 8, 6]} />
        </mesh>
        <sprite scale={[0.6, 0.6, 1]}>
          <spriteMaterial ref={halo} map={haloTexture} color={palette.glow} transparent opacity={0.3} depthWrite={false} toneMapped={false} />
        </sprite>
      </group>
    </group>
  )
}
