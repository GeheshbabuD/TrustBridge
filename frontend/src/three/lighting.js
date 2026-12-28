import { brand, palette } from '@/styles/tokens'

/*
 * Lighting presets for <SceneLights preset="...">. Intensities assume Three.js physically based
 * units (r155+). Shadows are off by default: enable castShadow only on the key light and only
 * for the "high" quality tier, since shadow maps are the most expensive per-frame cost.
 *
 * Image-based lighting: avoid drei's <Environment preset="..."> because it downloads HDR files from
 * a third-party CDN at runtime. Build environments locally with <Environment><Lightformer /></Environment>
 * or ship a compressed .hdr in src/assets/textures/.
 */
export const lightingPresets = Object.freeze({
  /** Navy night with a teal rim: default for the landing hero and dark feature pages. */
  night: Object.freeze({
    ambient: { color: palette.navy[300], intensity: 0.35 },
    hemisphere: { skyColor: palette.navy[200], groundColor: palette.navy[950], intensity: 0.5 },
    key: { color: brand.offWhite, intensity: 1.6, position: [5, 8, 6] },
    rim: { color: brand.teal, intensity: 2.4, position: [-6, 3, -5] },
    fill: { color: palette.teal[200], intensity: 0.35, position: [-4, -2, 6] },
  }),

  /** Neutral daylight: light feature pages and product renders on off-white. */
  studio: Object.freeze({
    ambient: { color: palette.white, intensity: 0.6 },
    hemisphere: { skyColor: palette.white, groundColor: palette.navy[200], intensity: 0.6 },
    key: { color: palette.white, intensity: 2, position: [4, 6, 5] },
    rim: { color: palette.teal[300], intensity: 1, position: [-5, 4, -4] },
    fill: { color: palette.navy[100], intensity: 0.5, position: [-4, 1, 5] },
  }),

  /** Two lights only: low quality tier and static (reduced-motion) renders. */
  minimal: Object.freeze({
    ambient: { color: palette.navy[200], intensity: 0.7 },
    key: { color: brand.offWhite, intensity: 1.8, position: [4, 6, 5] },
  }),
})
