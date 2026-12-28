import { clamp01, pulse, range, smooth } from '@/three/timing'

/*
 * The Digital Bridge story, as pure functions of time. Nothing here touches three.js, so the order
 * of events can be unit tested. Stage values run from 0 (not yet visible) to 1 (fully present).
 *
 *   1 environment fades in    2 bridge rises       3 platforms illuminate   4 checkpoint activates
 *   5 transaction appears     6 crosses the bridge 7 checkpoint reacts      8 destination lights
 *   9 settles into a calm, repeating crossing
 */
export const INTRO = Object.freeze({
  environment: [0, 0.9],
  deck: [0.35, 1.35],
  towers: [0.55, 1.5],
  cables: [1.1, 1.9],
  platforms: [1.6, 2.4],
  checkpoint: [2.2, 3.0],
  camera: [0, 2.8],
})

/** The first crossing starts here; every later one repeats this timing. */
export const FIRST_CROSSING = 2.8

// One crossing, in seconds from its start. The rest after FADE_END is the calm between crossings.
export const CROSSING = Object.freeze({ appear: 0.5, departEnd: 0.9, travelEnd: 5.7, fadeStart: 6.8, fadeEnd: 7.6, cycle: 9.6 })

/** Fully lit and at rest: the state a reduced-motion visitor sees. */
export const SETTLED_STATE = Object.freeze({
  environment: 1,
  deck: 1,
  towers: 1,
  cables: 1,
  platforms: 1,
  checkpoint: 1,
  camera: 1,
  breathe: 0.5,
  progress: 0.64,
  speed: 0.8,
  appear: 1,
  buyerGlow: 0.25,
  sellerGlow: 0.25,
  strip: 1,
  gate: 0.5,
})

export function introState(time) {
  const stage = (key) => range(time, INTRO[key][0], INTRO[key][1])

  return {
    environment: stage('environment'),
    deck: stage('deck'),
    towers: stage('towers'),
    cables: stage('cables'),
    platforms: stage('platforms'),
    checkpoint: stage('checkpoint'),
    camera: stage('camera'),
  }
}

/** One crossing. `t` runs from 0 to CROSSING.cycle. */
export function crossingState(t) {
  const { appear, departEnd, travelEnd, fadeStart, fadeEnd } = CROSSING
  const travel = clamp01((t - departEnd) / (travelEnd - departEnd))
  const progress = smooth(travel)
  const fadeOut = range(t, fadeStart, fadeEnd)

  return {
    progress,
    speed: travel > 0 && travel < 1 ? 4 * travel * (1 - travel) : 0, // normalised: 1 at mid-span
    appear: Math.min(range(t, 0, appear), 1 - fadeOut),
    buyerGlow: pulse(t, 0.55, 0.45),
    sellerGlow: pulse(t, travelEnd + 0.45, 0.8),
    strip: 1 - fadeOut,
    gate: clamp01(1 - Math.abs(progress - 0.5) / 0.14),
  }
}

const BEFORE_FIRST_CROSSING = Object.freeze({
  progress: 0,
  speed: 0,
  appear: 0,
  buyerGlow: 0,
  sellerGlow: 0,
  strip: 0,
  gate: 0,
})

/** Everything the scene needs at `time` seconds after it first appeared. */
export function heroState(time) {
  const crossing = time < FIRST_CROSSING ? BEFORE_FIRST_CROSSING : crossingState((time - FIRST_CROSSING) % CROSSING.cycle)

  return { ...introState(time), ...crossing, breathe: 0.5 + 0.5 * Math.sin(time * 0.4) }
}

/** Scroll progress through the hero (0..1) as camera moves: a slow push towards the checkpoint. */
export function scrollCamera(progress) {
  const u = smooth(progress)
  return { dolly: 0.26 * u, orbit: 0.2 * u, lookDown: u }
}

/** Fraction of the hero scrolled past the top of the viewport, for scrollCamera(). */
export function heroScrollProgress(top, height) {
  return clamp01(-top / Math.max(height, 1))
}
