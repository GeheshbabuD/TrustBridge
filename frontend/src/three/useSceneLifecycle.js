import { useCallback } from 'react'

/**
 * Returns an `onCreated` handler for <SceneCanvas> that reports when the first frame is on screen
 * (`onReady`) and when the browser drops the WebGL context (`onContextLost`). <SceneHost> passes
 * both callbacks to every lazily loaded scene.
 */
export function useSceneLifecycle({ onReady, onContextLost } = {}) {
  return useCallback(
    ({ gl }) => {
      // A precompiling SceneCanvas calls this only once its shaders are ready: the context may
      // have been lost while it waited, and that event will not fire again.
      if (gl.getContext().isContextLost()) {
        onContextLost?.()
        return
      }
      gl.domElement.addEventListener(
        'webglcontextlost',
        (event) => {
          event.preventDefault()
          onContextLost?.()
        },
        { once: true },
      )
      requestAnimationFrame(() => onReady?.())
    },
    [onReady, onContextLost],
  )
}
