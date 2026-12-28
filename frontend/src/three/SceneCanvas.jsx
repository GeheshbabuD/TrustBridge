import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { useInViewport } from '@/hooks/useInViewport'
import { cn } from '@/utils/cn'
import { glDefaults, warmUpShaders } from './renderer'
import { useSceneSettings } from './useSceneSettings'

/**
 * R3F <Canvas> with TrustBridge rendering defaults. Scenes render inside it; this component
 * owns no scene content.
 *
 *   <SceneCanvas camera="hero" fallback={<img src={poster} alt="" />}>
 *     <SceneLights preset="night" />
 *     ...scene
 *   </SceneCanvas>
 *
 * Built in:
 * - brand-accurate renderer settings (glDefaults) and a responsive camera
 * - quality tier per device; pixel ratio drops to the tier minimum when the frame rate falls
 * - pauses rendering while scrolled off screen
 * - frameloop "demand" under prefers-reduced-motion (call invalidate() after changes)
 * - `fallback` instead of the canvas when WebGL 2 is unavailable
 * - decorative by default (aria-hidden); pass `label` when the scene conveys information
 * - `precompile`: compile every shader before the first frame (see warmUpShaders). Nothing renders
 *   and `onCreated` waits until then, so a scene that times its entrance from its first frame, and
 *   reports ready from onCreated (useSceneLifecycle), starts both only once it can run without
 *   compile stalls. Worth it for scenes that reveal objects partway through an animation.
 *
 * Read the same settings inside the scene with useSceneSettings() to scale detail and animation.
 */
export function SceneCanvas({
  camera = 'hero',
  quality,
  label,
  fallback = null,
  frameloop,
  precompile = false,
  onCreated,
  className,
  children,
  ...canvasProps
}) {
  const settings = useSceneSettings({ camera, quality })
  const containerRef = useRef(null)
  const inViewport = useInViewport(containerRef, { rootMargin: '100px' })
  const [minDpr, maxDpr] = settings.dpr
  // R3F applies a plain number as given, so without this a 1x display would render at the cap.
  const dpr = Math.min(maxDpr, window.devicePixelRatio || 1)
  const [degraded, setDegraded] = useState(false)
  const [warm, setWarm] = useState(!precompile)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const gl = useMemo(() => ({ ...glDefaults, antialias: settings.antialias }), [settings.antialias])

  if (!settings.webgl) return fallback

  const a11yProps = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  // R3F calls this once, after the scene graph exists and before anything has rendered.
  const handleCreated = (state) => {
    if (!precompile) return onCreated?.(state)
    warmUpShaders(state).then(() => {
      if (!mounted.current) return
      setWarm(true) // leaving frameloop "never" requests the first frame
      onCreated?.(state)
    })
  }

  return (
    <div ref={containerRef} className={cn('relative size-full', className)} {...a11yProps}>
      <Canvas
        dpr={degraded ? minDpr : dpr}
        frameloop={warm && inViewport ? (frameloop ?? settings.frameloop) : 'never'}
        gl={gl}
        camera={settings.camera}
        shadows={settings.shadows}
        onCreated={handleCreated}
        {...canvasProps}
      >
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setDegraded(true)}
          onIncline={() => setDegraded(false)}
          onFallback={() => setDegraded(true)}
        />
        <Suspense fallback={null}>{children}</Suspense>
      </Canvas>
    </div>
  )
}
