import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { BoxGeometry, Color, MathUtils, MeshStandardMaterial, Object3D } from 'three'
import { darkScene, range, SceneLights, useSceneLifecycle, useSceneSettings } from '@/three'
import { Atmosphere } from '@/three/Atmosphere'
import { FitCamera } from '@/three/FitCamera'
import { useSceneMaterials } from '@/three/materials'
import { SceneCanvas } from '@/three/SceneCanvas'
import { LabelProjector, SceneLabelLayer } from '@/three/SceneLabels'
import { StudioEnvironment } from '@/three/StudioEnvironment'
import { useHaloTexture } from '@/three/textures'
import { useInvalidateOn } from '@/three/useInvalidateOn'
import { useSceneTimeline } from '@/three/useSceneTimeline'
import { cn } from '@/utils/cn'

/*
 * The Ledger: a wallet floats above an open journal. Entries land in pairs, one debit and one
 * credit of equal size, so both columns stay level and the journal balances to zero. Nothing is
 * ever edited; after five pairs the journal settles and a new one begins. The wallet turns to the
 * side it is showing, and beads travel between it and the journal: into the journal for a buyer's
 * payment, up into the wallet for a seller's release. This is an illustration: nothing here is a
 * real balance. About 14 draw calls.
 *
 * `step` ('buyer' | 'seller') pins a view, `paused` holds the scene, `onPhase` reports the view.
 */
const PAIRS = 5
const PAIR_INTERVAL = 1.0
const DROP = 0.6
const HOLD_END = 6.6
const CYCLE = 7.6
const STATIC_TIME = 3.2 // reduced motion: three pairs recorded, balanced

const COLUMN_X = 0.85
const PLATE_TOP = -1.18
const BLOCK_HEIGHT = 0.16
const BLOCK_GAP = 0.03
const DROP_FROM = 1.0
const WALLET_Y = 1.22
const BEADS = 5

const VIEW_TURN = { buyer: -0.3, seller: 0.3 }

const easeOutBack = (u) => {
  const c1 = 1.4
  const c3 = c1 + 1
  return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2
}

const stackTop = (pairs) => PLATE_TOP + pairs * (BLOCK_HEIGHT + BLOCK_GAP)

const LABELS = [{ text: 'Debit' }, { text: 'Credit' }, { text: 'Balances to zero' }]

export default function LedgerScene({ className, onReady, onContextLost, onPhase, step = null, paused = false }) {
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })
  const labelRefs = useRef([])

  return (
    <div className={cn('absolute inset-0', className)}>
      <SceneCanvas camera="product" onCreated={handleCreated} frameloop={paused || step ? 'demand' : undefined}>
        <LedgerWorld labelRefs={labelRefs} onPhase={onPhase} step={step} paused={paused} />
      </SceneCanvas>
      <SceneLabelLayer labels={LABELS} labelRefs={labelRefs} />
    </div>
  )
}

function LedgerWorld({ labelRefs, onPhase, step, paused }) {
  const { animate, pointerEffects, tier, particleScale } = useSceneSettings()
  const palette = darkScene
  const materials = useSceneMaterials(palette, tier)
  const haloTexture = useHaloTexture()
  useInvalidateOn(step)

  return (
    <>
      <SceneLights preset="night" />
      {tier !== 'low' && <StudioEnvironment glow={palette.glow} mood="night" />}
      <FitCamera radius={2.55} target={[0, 0.05, 0]} direction={[0.5, 0.42, 1]} fov={30} parallax={pointerEffects} />
      <Journal
        palette={palette}
        materials={materials}
        haloTexture={haloTexture}
        animate={animate}
        labelRefs={labelRefs}
        onPhase={onPhase}
        step={step}
        paused={paused}
      />
      <Atmosphere color={palette.glow} texture={haloTexture} count={Math.round(24 * particleScale)} size={[6, 4, 3]} center={[0, 0.2, -1]} opacity={0.5} animate={animate && !paused} mist={false} />
    </>
  )
}

function Journal({ palette, materials, haloTexture, animate, labelRefs, onPhase, step, paused }) {
  const blocks = useRef(null)
  const beam = useRef(null)
  const wallet = useRef(null)
  const seamLine = useRef(null)
  const beads = useRef(null)
  const stackHeight = useRef(0)
  const view = useRef(step ?? 'buyer')
  const turn = useRef(VIEW_TURN[step ?? 'buyer'])

  // Labels follow the top of the stacks as entries land.
  const anchors = useMemo(
    () => [
      () => [-COLUMN_X, stackTop(stackHeight.current) + 0.3, 0],
      () => [COLUMN_X, stackTop(stackHeight.current) + 0.3, 0],
      () => [0, PLATE_TOP - 0.3, 0.95],
    ],
    [],
  )
  const dummy = useMemo(() => new Object3D(), [])
  const blockGeometry = useMemo(() => new BoxGeometry(1.2, BLOCK_HEIGHT, 1.0), [])
  const seam = useMemo(() => new MeshStandardMaterial({ color: palette.accent, emissive: palette.glow, emissiveIntensity: 0.9, roughness: 0.3 }), [palette.accent, palette.glow])
  const timeline = useSceneTimeline({ cycle: CYCLE, animate, paused, pinned: step ? STATIC_TIME : null, still: STATIC_TIME })

  useEffect(
    () => () => {
      blockGeometry.dispose()
      seam.dispose()
    },
    [blockGeometry, seam],
  )

  // Debits teal, credits off-white: different sides, identical sizes.
  useLayoutEffect(() => {
    const debit = new Color(palette.accent)
    const credit = new Color(palette.highlight)
    for (let i = 0; i < PAIRS * 2; i++) blocks.current.setColorAt(i, i % 2 === 0 ? debit : credit)
    blocks.current.instanceColor.needsUpdate = true
  }, [palette])

  useFrame(({ invalidate }, delta) => {
    const { t, elapsed } = timeline(delta, invalidate)
    const fade = t > HOLD_END ? MathUtils.smoothstep(t, HOLD_END, CYCLE) : 0
    let landed = 0
    let lastLanding = -Infinity

    // Unless a view is chosen, the wallet swaps sides between journals.
    const nextView = step ?? (Math.floor(elapsed / CYCLE) % 2 === 0 ? 'buyer' : 'seller')
    if (nextView !== view.current) {
      view.current = nextView
      if (!step) onPhase?.(nextView)
    }

    for (let pair = 0; pair < PAIRS; pair++) {
      const start = pair * PAIR_INTERVAL
      const u = MathUtils.clamp((t - start) / DROP, 0, 1)
      const visible = t >= start
      if (u >= 1) {
        landed = pair + 1
        lastLanding = start + DROP
      }
      const restY = stackTop(pair) + BLOCK_HEIGHT / 2
      const y = MathUtils.lerp(DROP_FROM, restY, easeOutBack(u)) - fade * 0.6

      for (const side of [0, 1]) {
        dummy.position.set(side === 0 ? -COLUMN_X : COLUMN_X, y, 0)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(visible ? 1 - fade * 0.15 : 1e-4)
        dummy.updateMatrix()
        blocks.current.setMatrixAt(pair * 2 + side, dummy.matrix)
      }
    }
    blocks.current.instanceMatrix.needsUpdate = true
    blocks.current.material.opacity = 1 - fade
    stackHeight.current = landed

    // The beam sits across both stacks and flashes as each balanced pair lands.
    const flash = Math.exp(-(((t - lastLanding) / 0.25) ** 2))
    const beamY = stackTop(landed) + 0.08
    // Snaps into place for the single reduced-motion frame; eases otherwise.
    beam.current.position.y = animate ? MathUtils.damp(beam.current.position.y, beamY, 8, Math.min(delta, 0.05)) : beamY
    beam.current.material.emissiveIntensity = 0.5 + 2.2 * (Number.isFinite(lastLanding) ? flash : 0)
    beam.current.material.opacity = landed > 0 ? 1 - fade : 0

    // The wallet floats, turning towards the side on show.
    const target = VIEW_TURN[view.current]
    turn.current = animate ? MathUtils.damp(turn.current, target, 4, Math.min(delta, 0.05)) : target
    if (Math.abs(turn.current - target) > 0.002) invalidate()
    wallet.current.rotation.y = turn.current
    wallet.current.rotation.x = 0.12 + Math.sin(elapsed * 0.5) * 0.02
    wallet.current.position.y = WALLET_Y + Math.sin(elapsed * 0.9) * 0.05
    seamLine.current.material.emissiveIntensity = 0.7 + 1.6 * (Number.isFinite(lastLanding) ? flash : 0)

    // Beads run from the wallet to the journal for a buyer, and the other way for a seller.
    const flow = range(t, 0.2, 0.6) * (1 - fade)
    for (let i = 0; i < BEADS; i++) {
      const u = (elapsed * 0.32 + i / BEADS) % 1
      const travel = view.current === 'buyer' ? u : 1 - u
      const top = WALLET_Y - 0.42
      const bottom = stackTop(landed) + 0.1
      dummy.position.set(Math.sin(i * 2.4) * 0.22, MathUtils.lerp(top, bottom, travel), Math.cos(i * 2.4) * 0.12)
      dummy.scale.setScalar(Math.max(flow * Math.sin(u * Math.PI), 1e-4))
      dummy.updateMatrix()
      beads.current.setMatrixAt(i, dummy.matrix)
    }
    beads.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {/* Journal plate with a centre line dividing debits from credits */}
      <RoundedBox args={[3.4, 0.14, 1.9]} radius={0.05} smoothness={3} position={[0, PLATE_TOP - 0.07, 0]} material={materials.structureMuted} />
      <mesh position={[0, PLATE_TOP + 0.004, 0]}>
        <boxGeometry args={[0.02, 0.008, 1.7]} />
        <meshBasicMaterial color={palette.glow} toneMapped={false} />
      </mesh>

      <instancedMesh ref={blocks} args={[blockGeometry, undefined, PAIRS * 2]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.35} metalness={0.15} transparent />
      </instancedMesh>

      <mesh ref={beam} position={[0, PLATE_TOP + 0.08, 0]}>
        <boxGeometry args={[3.0, 0.035, 0.06]} />
        <meshStandardMaterial color={palette.accent} emissive={palette.glow} emissiveIntensity={0.5} transparent opacity={0} />
      </mesh>

      {/* The wallet: a leather-like body, a card just showing and a lit clasp */}
      <group ref={wallet} position={[0, WALLET_Y, 0]}>
        <RoundedBox args={[1.62, 0.54, 0.05]} radius={0.02} smoothness={2} position={[0, 0.4, -0.03]} rotation={[0, 0, 0.03]} material={materials.terminal} />
        <RoundedBox args={[1.86, 1.12, 0.2]} radius={0.09} smoothness={4} material={materials.structure} />
        <RoundedBox args={[1.86, 0.52, 0.06]} radius={0.03} smoothness={3} position={[0, 0.26, 0.11]} material={materials.structureMuted} />
        <mesh ref={seamLine} position={[0, -0.02, 0.145]} material={seam}>
          <boxGeometry args={[1.7, 0.012, 0.008]} />
        </mesh>
        <mesh position={[0.74, 0.06, 0.15]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
          <cylinderGeometry args={[0.075, 0.075, 0.045, 24]} />
        </mesh>
      </group>

      <instancedMesh ref={beads} args={[undefined, undefined, BEADS]} frustumCulled={false}>
        <sphereGeometry args={[0.03, 12, 8]} />
        <meshBasicMaterial color={palette.glow} toneMapped={false} />
      </instancedMesh>
      <sprite position={[0, WALLET_Y, -0.5]} scale={[3.2, 2.6, 1]}>
        <spriteMaterial map={haloTexture} color={palette.glow} transparent opacity={0.16} depthWrite={false} toneMapped={false} />
      </sprite>
      <LabelProjector anchors={anchors} labelRefs={labelRefs} />
    </group>
  )
}
