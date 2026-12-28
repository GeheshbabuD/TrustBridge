import { brand, palette, status } from '@/styles/tokens'

/*
 * Scene colours as sRGB hex strings. Three.js (r152+) treats hex colours as sRGB and converts
 * them to linear space for lighting, so materials render in the same brand colours as the CSS.
 * Keep NeutralToneMapping (see renderer.js) to avoid hue shifts in the brand teal.
 */

/** Navy night scene: landing hero and dark feature sections. */
export const darkScene = Object.freeze({
  background: brand.navy, // matches the dark canvas (bg-canvas in data-theme="dark")
  backgroundDeep: palette.navy[950], // vignette and far planes
  fog: brand.navy, // fog colour must equal the background to fade geometry out cleanly
  structure: palette.navy[600], // primary geometry (bridge deck, towers)
  structureMuted: palette.navy[700], // secondary geometry
  structureMetalness: 0.55,
  accent: brand.teal, // signature teal: cables, data paths, highlights
  glow: palette.teal[300], // emissive highlights; keep intensity low to avoid bloom washout
  emissiveDim: palette.teal[700], // idle emissive state
  highlight: brand.offWhite, // particles, specular highlights
  grid: palette.navy[700], // floor grids and guide lines
  success: status.dark.success,
  danger: status.dark.danger,
})

/** Off-white daylight scene: light feature pages and product renders. */
export const lightScene = Object.freeze({
  background: brand.offWhite,
  backgroundDeep: palette.navy[50],
  fog: brand.offWhite,
  structure: palette.navy[700],
  structureMuted: palette.navy[300],
  structureMetalness: 0.25,
  accent: palette.teal[500], // a step darker than brand teal so it holds up on off-white
  glow: brand.teal,
  emissiveDim: palette.teal[200],
  highlight: palette.white,
  grid: palette.navy[100],
  success: status.light.success,
  danger: status.light.danger,
})

export const sceneThemes = Object.freeze({ dark: darkScene, light: lightScene })
