/*
 * Timeline helpers shared by every scene. Pure maths with no three.js import, so pages and unit
 * tests can use them without loading the 3D bundle.
 */
export const clamp01 = (u) => Math.min(Math.max(u, 0), 1)

/** Eases 0..1 with zero velocity at both ends. */
export const smooth = (u) => {
  const x = clamp01(u)
  return x * x * (3 - 2 * x)
}

/** 0 before `start`, 1 after `end`, eased in between. */
export const range = (t, start, end) => smooth((t - start) / (end - start))

/** Bell curve centred on `centre`: 1 at the centre, falling off over `width`. */
export const pulse = (t, centre, width) => Math.exp(-(((t - centre) / width) ** 2))

/** The key of the last phase whose `start` has passed. Phases are in time order. */
export function phaseAt(t, phases) {
  let current = phases[0].key
  for (const { key, start } of phases) {
    if (t >= start) current = key
  }
  return current
}
