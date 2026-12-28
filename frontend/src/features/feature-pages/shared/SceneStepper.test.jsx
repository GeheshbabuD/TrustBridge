import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SceneStepper } from './SceneStepper'
import { useSceneDemo } from './useSceneDemo'

const reducedMotion = vi.hoisted(() => ({ value: false }))
vi.mock('@/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => reducedMotion.value }))

const steps = [
  { key: 'one', label: 'First', description: 'First description.' },
  { key: 'two', label: 'Second', description: 'Second description.' },
]

function Harness({ sceneStatus }) {
  const demo = useSceneDemo('one')
  return (
    <>
      <button type="button" onClick={() => demo.hostProps.onStatus(sceneStatus)}>
        report scene
      </button>
      <button type="button" onClick={() => demo.sceneProps.onPhase('two')}>
        scene moved
      </button>
      <SceneStepper demo={demo} steps={steps} label="Steps" note="Simulated demonstration." />
    </>
  )
}

describe('useSceneDemo', () => {
  it('pins a chosen step, and resumes from it', () => {
    reducedMotion.value = false
    const { result } = renderHook(() => useSceneDemo('one'))
    act(() => result.current.hostProps.onStatus('ready'))
    expect(result.current.playing).toBe(true)

    act(() => result.current.select('two'))
    expect(result.current.active).toBe('two')
    expect(result.current.playing).toBe(false)
    expect(result.current.sceneProps.step).toBe('two')

    act(() => result.current.togglePlay())
    expect(result.current.pinned).toBeNull()
    expect(result.current.playing).toBe(true)
  })

  it('pausing keeps the step on show', () => {
    reducedMotion.value = false
    const { result } = renderHook(() => useSceneDemo('one'))
    act(() => result.current.hostProps.onStatus('ready'))
    act(() => result.current.sceneProps.onPhase('two'))
    act(() => result.current.togglePlay())
    expect(result.current.playing).toBe(false)
    expect(result.current.active).toBe('two')
    expect(result.current.sceneProps.paused).toBe(true)
  })

  it('cannot play without a live scene or under reduced motion', () => {
    reducedMotion.value = false
    const fallback = renderHook(() => useSceneDemo('one'))
    act(() => fallback.result.current.hostProps.onStatus('static'))
    expect(fallback.result.current.canPlay).toBe(false)

    reducedMotion.value = true
    const reduced = renderHook(() => useSceneDemo('one'))
    act(() => reduced.result.current.hostProps.onStatus('ready'))
    expect(reduced.result.current.canPlay).toBe(false)
  })
})

describe('SceneStepper', () => {
  it('works from the keyboard and describes the chosen step', async () => {
    reducedMotion.value = false
    const user = userEvent.setup()
    render(<Harness sceneStatus="static" />)

    expect(screen.getByRole('group', { name: 'Steps' })).toBeTruthy()
    expect(document.querySelector('[aria-live]').textContent).toContain('First description.')

    screen.getByRole('button', { name: 'Second' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Second' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'First' }).getAttribute('aria-pressed')).toBe('false')
    const announced = document.querySelector('[aria-live]')
    expect(announced.textContent).toContain('Second description.')
    expect(announced.getAttribute('aria-live')).toBe('polite')
  })

  it('stays quiet while the scene plays by itself', async () => {
    reducedMotion.value = false
    const user = userEvent.setup()
    render(<Harness sceneStatus="ready" />)
    await user.click(screen.getByRole('button', { name: 'report scene' }))
    await user.click(screen.getByRole('button', { name: 'scene moved' }))

    const description = document.querySelector('[aria-live]')
    expect(description.textContent).toContain('Second description.')
    expect(description.getAttribute('aria-live')).toBe('off')
    expect(screen.getByRole('button', { name: 'Second' }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('button', { name: 'Second' }).getAttribute('data-active')).toBe('true')
  })

  it('offers pause only when there is a live scene to pause', async () => {
    reducedMotion.value = false
    const user = userEvent.setup()
    const { unmount } = render(<Harness sceneStatus="static" />)
    await user.click(screen.getByRole('button', { name: 'report scene' }))
    expect(screen.queryByRole('button', { name: /animation/ })).toBeNull()
    unmount()

    render(<Harness sceneStatus="ready" />)
    await user.click(screen.getByRole('button', { name: 'report scene' }))
    await user.click(screen.getByRole('button', { name: 'Pause the animation' }))
    expect(screen.getByRole('button', { name: 'Play the animation' })).toBeTruthy()
  })

  it('labels the demonstration', () => {
    reducedMotion.value = false
    render(<Harness sceneStatus="static" />)
    expect(screen.getByText('Simulated demonstration.')).toBeTruthy()
  })
})
