import { useRef } from 'react'
import { MathUtils } from 'three'

const MAX_STEP = 0.05 // A long gap between frames must not skip part of the story.
const SETTLE = 0.002

/**
 * Time source for a looping scene. Inside useFrame:
 *
 *   const timeline = useSceneTimeline({ cycle, animate, paused, pinned, still })
 *   useFrame(({ invalidate }, delta) => {
 *     const { t, elapsed } = timeline(delta, invalidate)
 *   })
 *
 * - plays through `cycle` seconds, unless `paused` or `animate` is false
 * - `pinned` (a time in the cycle, or null) eases there and then requests no more frames, so a
 *   chosen state costs nothing while it is on screen
 * - with `animate` false it jumps straight to `pinned` or `still`
 *
 * `elapsed` keeps rising across cycles, for continuous motion such as a slow rotation. A scene
 * resumes where it stopped, however long it was paused or off screen.
 */
export function useSceneTimeline({ cycle, animate, paused = false, pinned = null, still = 0 }) {
  const clock = useRef({ t: animate ? 0 : (pinned ?? still), elapsed: 0 })

  return (delta, invalidate) => {
    const state = clock.current
    const step = Math.min(delta, MAX_STEP)

    if (!animate) {
      state.t = pinned ?? still
      return state
    }
    if (pinned !== null) {
      state.t = MathUtils.damp(state.t, pinned, 5, step)
      if (Math.abs(state.t - pinned) < SETTLE) state.t = pinned
      else invalidate()
      return state
    }
    if (!paused) {
      state.t = (state.t + step) % cycle
      state.elapsed += step
    }
    return state
  }
}
