import { useEffect, useMemo } from 'react'
import { DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'

/**
 * The materials every scene is built from. Sharing them keeps the program count low, and a single
 * uniform can drive a whole structure's glow.
 *
 * Glass is a clearcoated transparent surface rather than `transmission`, which would render the
 * scene a second time every frame. The low tier drops the clearcoat for a plain standard material.
 *
 * Instanced meshes take the `...Instanced` copies. three.js compiles a separate program for
 * instancing, and a material shared between instanced and plain meshes switches between the two
 * programs, rebuilding its parameters, every time the draw order alternates between them.
 *
 * `singlePassGlass`: draw the glass's two sides in one pass. three.js draws a transparent
 * double-sided material back faces first, then front faces, flagging the material as changed for
 * each pass, so every glass mesh rebuilds its program parameters twice a frame. At glass opacity
 * the draw order of the two faces changes a pixel by under 1%.
 */
export function createSceneMaterials(palette, tier = 'high', { singlePassGlass = false } = {}) {
  const Glass = tier === 'low' ? MeshStandardMaterial : MeshPhysicalMaterial
  const glassDetail = tier === 'low' ? {} : { clearcoat: 1, clearcoatRoughness: 0.14 }
  const structure = new MeshStandardMaterial({ color: palette.structure, roughness: 0.34, metalness: palette.structureMetalness })
  const structureMuted = new MeshStandardMaterial({ color: palette.structureMuted, roughness: 0.46, metalness: palette.structureMetalness * 0.7 })

  return {
    structure,
    structureMuted,
    structureInstanced: structure.clone(),
    structureMutedInstanced: structureMuted.clone(),
    terminal: new MeshStandardMaterial({ color: palette.highlight, roughness: 0.42, metalness: 0.12 }),
    accent: new MeshStandardMaterial({
      color: palette.accent,
      emissive: palette.glow,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.3,
    }),
    glass: new Glass({
      color: palette.glow,
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      metalness: 0,
      envMapIntensity: 0.55,
      side: DoubleSide,
      forceSinglePass: singlePassGlass,
      depthWrite: false,
      ...glassDetail,
    }),
  }
}

/** createSceneMaterials for a component's lifetime. Pass the tier from useSceneSettings(). */
export function useSceneMaterials(palette, tier, { singlePassGlass = false } = {}) {
  const materials = useMemo(() => createSceneMaterials(palette, tier, { singlePassGlass }), [palette, tier, singlePassGlass])
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose()
    },
    [materials],
  )
  return materials
}
