import { describe, expect, it } from 'vitest'
import {
  CROSSING,
  crossingState,
  FIRST_CROSSING,
  heroScrollProgress,
  heroState,
  INTRO,
  introState,
  scrollCamera,
  SETTLED_STATE,
} from './heroTimeline'

const firstMomentAbove = (read, threshold = 0.01) => {
  for (let time = 0; time < 30; time += 0.02) {
    if (read(heroState(time)) > threshold) return time
  }
  return Infinity
}

describe('Digital Bridge timeline', () => {
  it('starts with nothing on stage', () => {
    const start = heroState(0)
    for (const key of ['environment', 'deck', 'towers', 'cables', 'platforms', 'checkpoint', 'appear']) {
      expect(start[key]).toBe(0)
    }
  })

  it('tells the story in the specified order', () => {
    const environment = firstMomentAbove((s) => s.environment)
    const bridge = firstMomentAbove((s) => s.deck)
    const platforms = firstMomentAbove((s) => s.platforms)
    const checkpoint = firstMomentAbove((s) => s.checkpoint)
    const transaction = firstMomentAbove((s) => s.appear)
    const travels = firstMomentAbove((s) => s.progress)
    const reacts = firstMomentAbove((s) => s.gate)
    const arrives = firstMomentAbove((s) => s.sellerGlow, 0.5)

    expect(environment).toBeLessThan(bridge)
    expect(bridge).toBeLessThan(platforms)
    expect(platforms).toBeLessThan(checkpoint)
    expect(checkpoint).toBeLessThan(transaction)
    expect(transaction).toBeLessThan(travels)
    expect(travels).toBeLessThan(reacts)
    expect(reacts).toBeLessThan(arrives)
  })

  it('finishes the entrance before the first crossing ends and stays finished', () => {
    const lastStage = Math.max(...Object.values(INTRO).map(([, end]) => end))
    expect(lastStage).toBeLessThan(FIRST_CROSSING + CROSSING.travelEnd)
    const settled = introState(lastStage + 60)
    expect(Object.values(settled).every((value) => value === 1)).toBe(true)
  })

  it('repeats the crossing, leaving a calm rest between transactions', () => {
    const atStart = heroState(FIRST_CROSSING + 2)
    const oneCycleLater = heroState(FIRST_CROSSING + 2 + CROSSING.cycle)
    expect(oneCycleLater.progress).toBeCloseTo(atStart.progress)

    expect(CROSSING.cycle).toBeGreaterThan(CROSSING.fadeEnd)
    expect(crossingState(CROSSING.fadeEnd + 0.5).appear).toBe(0)
  })

  it('lights the checkpoint most at mid-span', () => {
    const atCentre = crossingState((CROSSING.departEnd + CROSSING.travelEnd) / 2)
    expect(atCentre.progress).toBeCloseTo(0.5)
    expect(atCentre.gate).toBeCloseTo(1)
    expect(crossingState(CROSSING.departEnd).gate).toBe(0)
  })

  it('gives reduced motion a complete still composition', () => {
    for (const key of ['environment', 'deck', 'towers', 'cables', 'platforms', 'checkpoint', 'appear']) {
      expect(SETTLED_STATE[key]).toBe(1)
    }
  })
})

describe('hero scroll camera', () => {
  it('reports how far the hero has scrolled away', () => {
    expect(heroScrollProgress(0, 800)).toBe(0)
    expect(heroScrollProgress(120, 800)).toBe(0)
    expect(heroScrollProgress(-400, 800)).toBe(0.5)
    expect(heroScrollProgress(-2000, 800)).toBe(1)
    expect(heroScrollProgress(-10, 0)).toBe(1)
  })

  it('stays put at the top of the page and pushes in as the hero leaves', () => {
    expect(scrollCamera(0)).toEqual({ dolly: 0, orbit: 0, lookDown: 0 })
    const halfway = scrollCamera(0.5)
    const end = scrollCamera(1)
    expect(halfway.dolly).toBeGreaterThan(0)
    expect(end.dolly).toBeGreaterThan(halfway.dolly)
    expect(end.dolly).toBeLessThan(0.5)
  })
})
