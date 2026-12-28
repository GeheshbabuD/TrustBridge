import { NeutralToneMapping, SRGBColorSpace, Vector4 } from 'three'

/**
 * WebGLRenderer defaults for every TrustBridge canvas (passed as the R3F `gl` prop by SceneCanvas).
 *
 * - alpha: the canvas is transparent, so the section's CSS background (bg-canvas) shows through
 *   and the page has no colour seam while the scene loads
 * - NeutralToneMapping: keeps brand colours true; R3F's default (ACES Filmic) desaturates and
 *   shifts the teal
 * - stencil off and no preserveDrawingBuffer: less GPU memory and faster frames
 * - antialias is overridden per quality tier (see quality.js)
 */
export const glDefaults = Object.freeze({
  powerPreference: 'high-performance',
  antialias: true,
  alpha: true,
  stencil: false,
  depth: true,
  preserveDrawingBuffer: false,
  outputColorSpace: SRGBColorSpace,
  toneMapping: NeutralToneMapping,
  toneMappingExposure: 1,
})

/**
 * Compiles every material in the scene, hidden objects included, before the first frame (see
 * SceneCanvas `precompile`). Where KHR_parallel_shader_compile is available the GPU compiles in the
 * background while the main thread stays free. Otherwise three.js compiles each program the first
 * time it draws it and waits for the result, which stalls whichever frame first shows that object.
 *
 * Once compiled, the scene is drawn once into a single pixel with every object shown, so each
 * program's first use (reading back its uniforms and attributes) also happens now, not on the frame
 * that first shows the object. Call it while the canvas is still hidden.
 *
 * Resolves when that is done, or after `timeout` ms in any case. It never rejects: a scene that
 * could not warm up still renders, compiling as it goes.
 */
export function warmUpShaders({ gl, scene, camera }, timeout = 4000) {
  return new Promise((resolve) => {
    let settled = false
    const finish = (compiled) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      // After a timeout the programs may still be linking, and drawing now would wait for them.
      if (compiled) {
        try {
          drawEverythingOnce(gl, scene, camera)
        } catch {
          // A scene that cannot draw yet will report it from its first real frame.
        }
      }
      resolve()
    }
    const timer = setTimeout(() => finish(false), timeout)
    try {
      gl.compileAsync(scene, camera).then(
        () => finish(true),
        () => finish(false),
      )
    } catch {
      finish(false)
    }
  })
}

function drawEverythingOnce(gl, scene, camera) {
  const hidden = []
  scene.traverse((object) => {
    if (object.visible) return
    hidden.push(object)
    object.visible = true
  })
  const scissor = gl.getScissor(new Vector4())
  const scissorTest = gl.getScissorTest()
  gl.setScissor(0, 0, 1, 1)
  gl.setScissorTest(true)
  try {
    gl.render(scene, camera)
  } finally {
    gl.setScissor(scissor)
    gl.setScissorTest(scissorTest)
    for (const object of hidden) object.visible = false
  }
}
