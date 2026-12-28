import { describe, expect, it } from 'vitest'
import { clamp01, phaseAt, pulse, range, smooth } from './timing'

describe('scene timing', () => {
  it('clamps and eases between 0 and 1', () => {
    expect(clamp01(-2)).toBe(0)
    expect(clamp01(3)).toBe(1)
    expect(smooth(0)).toBe(0)
    expect(smooth(0.5)).toBe(0.5)
    expect(smooth(1)).toBe(1)
  })

  it('range holds outside its window', () => {
    expect(range(1, 2, 4)).toBe(0)
    expect(range(3, 2, 4)).toBe(0.5)
    expect(range(9, 2, 4)).toBe(1)
  })

  it('pulse peaks at its centre and falls away', () => {
    expect(pulse(5, 5, 1)).toBe(1)
    expect(pulse(6, 5, 1)).toBeLessThan(0.5)
  })

  it('phaseAt returns the latest phase that has started', () => {
    const phases = [
      { key: 'a', start: 0 },
      { key: 'b', start: 2 },
      { key: 'c', start: 4 },
    ]
    expect(phaseAt(0, phases)).toBe('a')
    expect(phaseAt(2, phases)).toBe('b')
    expect(phaseAt(3.9, phases)).toBe('b')
    expect(phaseAt(100, phases)).toBe('c')
  })
})
