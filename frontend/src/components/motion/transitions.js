import { durations, easings } from '@/styles/tokens'

/**
 * Shared Framer Motion transition presets, built from the same duration and easing tokens as
 * the CSS transitions (see src/styles/tokens.js).
 *
 * - fast / base: hover, focus and colour feedback
 * - entrance: elements appearing on screen
 * - exit: elements leaving (shorter than the entrance, accelerating out)
 * - spring: tactile press and hover feedback, settles quickly without overshoot
 */
export const transitions = {
  fast: { duration: durations.fast, ease: easings.standard },
  base: { duration: durations.base, ease: easings.standard },
  entrance: { duration: durations.slow, ease: easings.emphasized },
  slowEntrance: { duration: durations.slower, ease: easings.emphasized },
  exit: { duration: durations.fast, ease: easings.exit },
  spring: { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 },
}

/** Travel distances in px. Keep movement short: it should hint at direction, not draw attention. */
export const distances = {
  sm: 8,
  md: 16,
}
