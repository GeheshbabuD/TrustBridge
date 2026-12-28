/**
 * JavaScript mirror of the TrustBridge design tokens, for code that cannot read Tailwind
 * classes: Three.js materials and lights, Framer Motion transitions and matchMedia queries.
 *
 * Styling source of truth: ./theme.css. Keep the values below in sync with it.
 */

export const palette = Object.freeze({
  navy: Object.freeze({
    50: '#F1F4F9',
    100: '#E3E8F1',
    200: '#C8D1E1',
    300: '#A1B0CA',
    400: '#7488AB',
    500: '#54698F',
    600: '#3F5175',
    700: '#2C3B5A',
    800: '#1B2843',
    900: '#101B32',
    950: '#0A1122',
  }),
  teal: Object.freeze({
    50: '#F0FDFA',
    100: '#CCFBF1',
    200: '#99F6E4',
    300: '#5EEAD4',
    400: '#2DD4BF',
    500: '#14B8A6',
    600: '#0D9488',
    700: '#0F766E',
    800: '#115E59',
    900: '#134E4A',
    950: '#042F2E',
  }),
  offWhite: '#F8FAFC',
  white: '#FFFFFF',
})

/** The three approved identity colours. */
export const brand = Object.freeze({
  navy: palette.navy[900],
  teal: palette.teal[400],
  offWhite: palette.offWhite,
})

/** Status indicator colours (icons, dots, chart marks) for light and dark surfaces. */
export const status = Object.freeze({
  light: Object.freeze({ success: '#16A34A', warning: '#D97706', danger: '#DC2626', info: '#2563EB' }),
  dark: Object.freeze({ success: '#4ADE80', warning: '#FBBF24', danger: '#F87171', info: '#60A5FA' }),
})

/** Breakpoints in px; identical to --breakpoint-* in theme.css (rem x 16). */
export const breakpoints = Object.freeze({
  xs: 480,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
})

/** Media queries for useMediaQuery / matchMedia. Breakpoint queries are mobile-first (min-width). */
export const mediaQueries = Object.freeze({
  xs: '(min-width: 30rem)',
  sm: '(min-width: 40rem)',
  md: '(min-width: 48rem)',
  lg: '(min-width: 64rem)',
  xl: '(min-width: 80rem)',
  '2xl': '(min-width: 96rem)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
  coarsePointer: '(pointer: coarse)',
  canHover: '(hover: hover) and (pointer: fine)',
})

/** Durations in seconds (Framer Motion units); CSS equivalents are --duration-* in theme.css. */
export const durations = Object.freeze({
  instant: 0.08,
  fast: 0.15,
  base: 0.2,
  slow: 0.32,
  slower: 0.48,
})

/** Cubic-bezier easings; CSS equivalents are --ease-* in theme.css. */
export const easings = Object.freeze({
  standard: [0.2, 0, 0, 1],
  emphasized: [0.16, 1, 0.3, 1],
  exit: [0.4, 0, 1, 1],
})
