// Configuration, hooks, lights and the lazy scene host. None of these modules import three or
// @react-three/*, so pages can use them without loading the 3D bundle.
export { cameraPresets, getCameraConfig, getFitDistance } from './camera'
export { lightingPresets } from './lighting'
export { darkScene, lightScene, sceneThemes } from './palette'
export { detectQualityTier, getDeviceHints, isWebGLAvailable, qualityTiers } from './quality'
export { SceneErrorBoundary } from './SceneErrorBoundary'
export { SceneHost } from './SceneHost'
export { SceneLights } from './SceneLights'
export { clamp01, phaseAt, pulse, range, smooth } from './timing'
export { useSceneLifecycle } from './useSceneLifecycle'
export { useSceneSettings } from './useSceneSettings'

// These import three / @react-three/* and are deliberately not re-exported. Import them by path
// from a lazily loaded scene module, so pages without a scene stay free of Three.js:
//   import { SceneCanvas } from '@/three/SceneCanvas'
//   import { FitCamera } from '@/three/FitCamera'
//   import { LabelProjector, SceneLabelLayer } from '@/three/SceneLabels'
//   import { glDefaults } from '@/three/renderer'
//   import { mergeParts } from '@/three/mergeParts'
//   import { useSceneMaterials } from '@/three/materials'
//   import { useHaloTexture } from '@/three/textures'
//   import { useSceneTimeline } from '@/three/useSceneTimeline'
//   import { useInvalidateOn } from '@/three/useInvalidateOn'
//   import { Atmosphere } from '@/three/Atmosphere'
//   import { ShieldEmblem } from '@/three/ShieldEmblem'
//   import { StudioEnvironment } from '@/three/StudioEnvironment'
