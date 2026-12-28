import { afterEach, describe, expect, it, vi } from 'vitest'
import { Mesh, Object3D, Scene, Vector4 } from 'three'
import { warmUpShaders } from './renderer'

/** A stand-in for WebGLRenderer: records what the warm-up draws, with which objects visible. */
function fakeRenderer({ compileAsync }) {
  let scissor = new Vector4(0, 0, 300, 150)
  let scissorTest = false
  const renders = []
  return {
    renders,
    compileAsync,
    getScissor: (target) => target.copy(scissor),
    getScissorTest: () => scissorTest,
    setScissor: (x, y, w, h) => {
      scissor = x instanceof Vector4 ? x.clone() : new Vector4(x, y, w, h)
    },
    setScissorTest: (value) => {
      scissorTest = value
    },
    render: (scene) => {
      const visible = []
      scene.traverse((object) => visible.push(object.visible))
      renders.push({ scissor: scissor.toArray(), scissorTest, allVisible: visible.every(Boolean) })
    },
    state: () => ({ scissor: scissor.toArray(), scissorTest }),
  }
}

function sceneWithHiddenPart() {
  const scene = new Scene()
  const hidden = new Mesh()
  hidden.visible = false
  const group = new Object3D()
  group.visible = false
  group.add(new Mesh())
  scene.add(new Mesh(), hidden, group)
  return { scene, hidden, group }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('warmUpShaders', () => {
  it('compiles, then draws once into one pixel with every object shown, and restores the scene', async () => {
    const gl = fakeRenderer({ compileAsync: vi.fn(() => Promise.resolve()) })
    const { scene, hidden, group } = sceneWithHiddenPart()

    await warmUpShaders({ gl, scene, camera: {} })

    expect(gl.compileAsync).toHaveBeenCalledWith(scene, {})
    expect(gl.renders).toEqual([{ scissor: [0, 0, 1, 1], scissorTest: true, allVisible: true }])
    expect(hidden.visible).toBe(false)
    expect(group.visible).toBe(false)
    expect(gl.state()).toEqual({ scissor: [0, 0, 300, 150], scissorTest: false })
  })

  it('gives up waiting after the timeout without drawing, so a scene is never held back for good', async () => {
    vi.useFakeTimers()
    const gl = fakeRenderer({ compileAsync: () => new Promise(() => {}) })
    const { scene } = sceneWithHiddenPart()

    const warm = warmUpShaders({ gl, scene, camera: {} }, 4000)
    await vi.advanceTimersByTimeAsync(4000)

    await expect(warm).resolves.toBeUndefined()
    expect(gl.renders).toHaveLength(0)
  })

  it('never rejects when compiling fails', async () => {
    const throwing = fakeRenderer({
      compileAsync: () => {
        throw new Error('context lost')
      },
    })
    const rejecting = fakeRenderer({ compileAsync: () => Promise.reject(new Error('context lost')) })

    await expect(warmUpShaders({ gl: throwing, scene: new Scene(), camera: {} })).resolves.toBeUndefined()
    await expect(warmUpShaders({ gl: rejecting, scene: new Scene(), camera: {} })).resolves.toBeUndefined()
    expect(throwing.renders).toHaveLength(0)
    expect(rejecting.renders).toHaveLength(0)
  })
})
