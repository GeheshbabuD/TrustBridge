import { useState } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * State for a feature page's interactive scene. The scene reports the step it is showing, and the
 * visitor can pin a step or pause, from controls that exist with or without WebGL.
 *
 *   const demo = useSceneDemo('funded')
 *   <SceneHost {...demo.hostProps} sceneProps={demo.sceneProps} ... />
 *   <SceneStepper demo={demo} steps={steps} label="Escrow states" />
 *
 * - `active`: the step on show, pinned or playing
 * - `playing`: the scene is advancing by itself
 * - `canPlay`: a live scene exists and motion is allowed, so a play control makes sense
 */
export function useSceneDemo(initial) {
  const reducedMotion = usePrefersReducedMotion()
  const [reported, setReported] = useState(initial)
  const [pinned, setPinned] = useState(null)
  const [paused, setPaused] = useState(false)
  const [sceneStatus, setSceneStatus] = useState('loading')

  const canPlay = sceneStatus === 'ready' && !reducedMotion
  const playing = canPlay && pinned === null && !paused

  return {
    active: pinned ?? reported,
    pinned,
    playing,
    canPlay,
    select: setPinned,
    togglePlay: () => {
      if (playing) {
        setPaused(true)
        return
      }
      setPinned(null)
      setPaused(false)
    },
    sceneProps: { step: pinned, paused, onPhase: setReported },
    hostProps: { onStatus: setSceneStatus },
  }
}
