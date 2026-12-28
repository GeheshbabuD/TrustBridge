import { Suspense, useEffect, useState } from 'react'
import { cn } from '@/utils/cn'
import { getDeviceHints, isWebGLAvailable } from './quality'
import { SceneErrorBoundary } from './SceneErrorBoundary'

/**
 * Hosts a lazily loaded 3D scene over its static fallback.
 *
 *   const VaultScene = lazy(() => import('../scene/VaultScene'))
 *   <SceneHost scene={VaultScene} fallback={<VaultIllustration />} label="..." className="h-96" />
 *
 * The fallback renders immediately; the scene loads on top and cross-fades in once its first
 * frame is ready. The fallback stays when WebGL is unavailable or software-rendered, Save-Data is
 * on, the scene chunk fails to load, or the scene errors or loses its WebGL context.
 *
 * - `scene`: a React.lazy component. It receives `className`, `onReady`, `onContextLost` and
 *   `sceneProps`, and should wire the first two through useSceneLifecycle().
 * - `fallback`: static element, sized to fill the host
 * - `label`: accessible description of the visual (role="img"); omit when purely decorative
 * - `onStatus`: called with 'ready' while the live scene is on screen and 'static' when the
 *   fallback is what the visitor will keep seeing, so a page can hide controls that need a scene
 */
export function SceneHost({ scene: Scene, fallback, label, className, sceneProps, onStatus }) {
  // Hardware acceleration required: on a software renderer an animated scene slows the whole page.
  const [canLoadScene] = useState(
    () => isWebGLAvailable({ requireHardwareAcceleration: true }) && !getDeviceHints().saveData,
  )
  const [status, setStatus] = useState('loading') // loading | ready | failed
  const sceneVisible = status === 'ready'

  useEffect(() => {
    if (status === 'ready') onStatus?.('ready')
    else if (status === 'failed' || !canLoadScene) onStatus?.('static')
  }, [status, canLoadScene, onStatus])

  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  return (
    <div {...a11y} className={cn('relative', className)}>
      <div
        aria-hidden="true"
        data-scene-fallback=""
        className={cn(
          'absolute inset-0 transition-opacity duration-(--duration-slower) ease-standard',
          sceneVisible && 'opacity-0',
        )}
      >
        {fallback}
      </div>
      {canLoadScene && status !== 'failed' && (
        <SceneErrorBoundary onError={() => setStatus('failed')}>
          <Suspense fallback={null}>
            <Scene
              className={cn(
                'transition-opacity duration-(--duration-slower) ease-standard',
                sceneVisible ? 'opacity-100' : 'opacity-0',
              )}
              onReady={() => setStatus('ready')}
              onContextLost={() => setStatus('failed')}
              {...sceneProps}
            />
          </Suspense>
        </SceneErrorBoundary>
      )}
    </div>
  )
}
