import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ShoppingBag, Store } from 'lucide-react'
import { AdditiveBlending, Object3D } from 'three'
import { darkScene, lightingPresets, useSceneLifecycle, useSceneSettings } from '@/three'
import { Atmosphere } from '@/three/Atmosphere'
import { useSceneMaterials } from '@/three/materials'
import { SceneCanvas } from '@/three/SceneCanvas'
import { LabelProjector, SceneLabelLayer } from '@/three/SceneLabels'
import { StudioEnvironment } from '@/three/StudioEnvironment'
import { useHaloTexture } from '@/three/textures'
import { useInvalidateOn } from '@/three/useInvalidateOn'
import { cn } from '@/utils/cn'
import { Bridge } from './Bridge'
import { ENDPOINT_ANCHORS, PLATFORM_RADIUS, PLATFORM_X, TOWER_BASE } from './bridgeGeometry'
import { CameraRig } from './CameraRig'
import { heroScrollProgress, heroState, SETTLED_STATE } from './heroTimeline'
import { TransactionFlow } from './TransactionFlow'

const LABELS = [
  { text: 'Buyer', Icon: ShoppingBag },
  { text: 'Seller', Icon: Store },
]
const LABEL_PARTIES = ['buyer', 'seller']

const HIT_REGIONS = [
  { party: 'buyer', x: -PLATFORM_X, radius: PLATFORM_RADIUS + 0.1 },
  { party: 'escrow', x: 0, radius: 0.55 },
  { party: 'seller', x: PLATFORM_X, radius: PLATFORM_RADIUS + 0.1 },
]

// Far behind the subject, low and fogged: a hint of depth, never a feature of the picture.
const SKYLINE_COUNT = 30
const SKYLINE = Array.from({ length: SKYLINE_COUNT }, (_, i) => {
  const wave = Math.sin(i * 12.9898) * 43758.5453
  const random = wave - Math.floor(wave)
  return {
    x: -17 + (34 * i) / (SKYLINE_COUNT - 1) + (random - 0.5) * 0.6,
    z: -9 - random * 5,
    width: 0.5 + random * 0.6,
    height: 1.1 + ((i * 7) % 11) * 0.2,
  }
})

/**
 * The Digital Bridge: buyer and seller in glass pavilions on opposite platforms, joined by a
 * suspension bridge at night. A protected transaction crosses through the escrow checkpoint at
 * mid-span, and the lights along the way answer it.
 *
 * Loaded lazily by components/HeroScene.jsx through the shared SceneHost (default export for
 * React.lazy). `onReady` and `onContextLost` come from SceneHost.
 *
 * - `focus`: 'buyer' | 'escrow' | 'seller' | null, highlighted from the page's controls
 * - `onFocusParty`: reports the pointer hovering a party
 * - `paused`: holds the story where it is
 */
export default function DigitalBridgeScene({ className, onReady, onContextLost, focus = null, onFocusParty, paused = false }) {
  const wrapper = useRef(null)
  const labelRefs = useRef([])
  const scrollRef = useRef(0)
  const focusRef = useRef(focus)
  const handleCreated = useSceneLifecycle({ onReady, onContextLost })

  useEffect(() => {
    focusRef.current = focus
    labelRefs.current.forEach((label, index) => {
      if (label) label.dataset.active = String(LABEL_PARTIES[index] === focus)
    })
  }, [focus])

  // Scroll position is written to a ref and read in the frame loop: no React render per scroll.
  useEffect(() => {
    const section = wrapper.current?.closest('section')
    if (!section) return
    const update = () => {
      const { top, height } = section.getBoundingClientRect()
      scrollRef.current = heroScrollProgress(top, height)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <div ref={wrapper} className={cn('absolute inset-0', className)}>
      {/* precompile: the checkpoint, portal and columns appear partway through the entrance, and
          compiling their shaders then would stall it. */}
      <SceneCanvas camera="hero" precompile onCreated={handleCreated} frameloop={paused ? 'demand' : undefined}>
        <BridgeWorld labelRefs={labelRefs} scrollRef={scrollRef} focusRef={focusRef} focus={focus} onFocusParty={onFocusParty} paused={paused} />
      </SceneCanvas>
      {/* Dissolves the canvas's top edge into the hero. A gradient, not a CSS mask: a mask would force
          an extra compositing pass over the whole canvas on every frame. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[16%] bg-gradient-to-b from-canvas to-transparent" />
      <SceneLabelLayer labels={LABELS} labelRefs={labelRefs} />
    </div>
  )
}

// Memoised: the page re-renders this scene when it reports ready and when its status changes, and
// re-rendering the scene graph with the same props is wasted main-thread work as it first appears.
const BridgeWorld = memo(function BridgeWorld({ labelRefs, scrollRef, focusRef, focus, onFocusParty, paused }) {
  const { tier, animate, pointerEffects, particleScale } = useSceneSettings()
  const palette = darkScene
  const materials = useSceneMaterials(palette, tier, { singlePassGlass: true })
  const haloTexture = useHaloTexture()
  const stage = useRef(animate ? heroState(0) : SETTLED_STATE)
  const atmosphere = useRef(animate ? 0 : 1)
  const time = useRef(0)

  useInvalidateOn(focus)

  // Runs first (negative priority), so every part of the scene reads the same moment.
  useFrame((_, delta) => {
    if (!animate) {
      stage.current = SETTLED_STATE
      return
    }
    if (!paused) time.current += Math.min(delta, 0.05)
    stage.current = heroState(time.current)
    atmosphere.current = stage.current.environment
  }, -1)

  return (
    <>
      {/* CameraRig sets the range: it depends on how far back the canvas's shape puts the camera. */}
      <fog attach="fog" args={[palette.fog, 20, 40]} />
      <HeroLights stage={stage} />
      {tier !== 'low' && <StudioEnvironment glow={palette.glow} mood="night" />}

      <CameraRig stage={stage} scrollRef={scrollRef} focusRef={focusRef} pointerEffects={pointerEffects} scrollEffects={animate} />
      <Ground palette={palette} haloTexture={haloTexture} stage={stage} />
      {tier !== 'low' && <Skyline material={materials.structureMutedInstanced} stage={stage} />}
      <Bridge palette={palette} materials={materials} stage={stage} />
      <TransactionFlow
        palette={palette}
        materials={materials}
        stage={stage}
        focusRef={focusRef}
        animate={animate}
        haloTexture={haloTexture}
        trailCount={tier === 'low' ? 10 : 20}
        followLight={tier !== 'low'}
      />
      <Atmosphere
        color={palette.glow}
        texture={haloTexture}
        count={Math.round(44 * particleScale)}
        size={[16, 4.6, 7]}
        center={[0, 1.1, -1.4]}
        opacity={0.55}
        animate={animate && !paused}
        levelRef={atmosphere}
      />
      <LabelProjector anchors={ENDPOINT_ANCHORS} labelRefs={labelRefs} />

      {pointerEffects &&
        HIT_REGIONS.map(({ party, x, radius }) => (
          <mesh
            key={party}
            position={[x, 0.45, 0]}
            visible={false}
            onPointerOver={() => onFocusParty?.(party)}
            onPointerOut={() => onFocusParty?.(null)}
          >
            <cylinderGeometry args={[radius, radius, 1.5, 12]} />
          </mesh>
        ))}
    </>
  )
})

/** The night preset, faded in by the entrance. The rim light breathes slowly once settled. */
function HeroLights({ stage }) {
  const { ambient, hemisphere, key, rim, fill } = lightingPresets.night
  const ambientLight = useRef(null)
  const hemisphereLight = useRef(null)
  const keyLight = useRef(null)
  const rimLight = useRef(null)
  const fillLight = useRef(null)

  useFrame(() => {
    const { environment: level, breathe } = stage.current
    ambientLight.current.intensity = ambient.intensity * level
    hemisphereLight.current.intensity = hemisphere.intensity * level
    keyLight.current.intensity = key.intensity * level
    fillLight.current.intensity = fill.intensity * level
    rimLight.current.intensity = rim.intensity * level * (0.82 + 0.3 * breathe)
  })

  return (
    <>
      <ambientLight ref={ambientLight} color={ambient.color} intensity={0} />
      <hemisphereLight ref={hemisphereLight} args={[hemisphere.skyColor, hemisphere.groundColor, 0]} />
      <directionalLight ref={keyLight} color={key.color} intensity={0} position={key.position} />
      <directionalLight ref={rimLight} color={rim.color} intensity={0} position={rim.position} />
      <directionalLight ref={fillLight} color={fill.color} intensity={0} position={fill.position} />
    </>
  )
}

/** An unlit dark ground that fades out at its edges, with a wash of teal along the bridge. */
function Ground({ palette, haloTexture, stage }) {
  const ground = useRef(null)
  const wash = useRef(null)

  useFrame(() => {
    const { environment: level, breathe } = stage.current
    ground.current.material.opacity = 0.75 * level
    wash.current.material.opacity = (0.05 + 0.03 * breathe) * level
  })

  return (
    <group position={[0, TOWER_BASE, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh ref={ground} scale={[24, 12, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={palette.backgroundDeep} alphaMap={haloTexture} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={wash} position={[0, 0, 0.01]} scale={[15, 3.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={haloTexture} color={palette.glow} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Distant, fogged slabs behind the bridge. One draw call. */
function Skyline({ material, stage }) {
  const mesh = useRef(null)

  useLayoutEffect(() => {
    const dummy = new Object3D()
    SKYLINE.forEach(({ x, z, width, height }, i) => {
      dummy.position.set(x, TOWER_BASE + height / 2 - 0.2, z)
      dummy.scale.set(width, height, 0.8)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])

  useFrame(() => {
    mesh.current.visible = stage.current.environment > 0.02
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, material, SKYLINE_COUNT]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  )
}
