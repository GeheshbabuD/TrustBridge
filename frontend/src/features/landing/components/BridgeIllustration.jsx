import { useId } from 'react'
import { palette } from '@/styles/tokens'
import { cn } from '@/utils/cn'

/*
 * Static Digital Bridge: shown while the 3D scene loads, and permanently when WebGL is
 * unavailable or software-rendered, the scene fails, or the visitor has Save-Data enabled. Same
 * night composition as the 3D scene: buyer and seller pavilions, a suspension bridge, the escrow
 * checkpoint and its shield at mid-span, and a transaction just past it.
 *
 * Geometry mirrors scene/bridgeGeometry.js: 112.5 px per unit horizontally, ~98 px vertically.
 */
const DECK_Y = 300
const DECK_LEFT = 150
const DECK_RIGHT = 1050
const TOWER_LEFT = 341
const TOWER_RIGHT = 859
const TOWER_TOP = 112
const TOWER_BASE = 342
const CABLE_LOW = 223
const SIDE_CONTROL = 236
const PATH_Y = 270
const GATE_RADIUS = 27.5
const PARTICLE_X = 750
const PLATFORMS = [
  { x: 66, label: 'Buyer' },
  { x: 1134, label: 'Seller' },
]

const quadratic = (a, control, b, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * control + t ** 2 * b

function cableY(x) {
  if (x >= TOWER_LEFT && x <= TOWER_RIGHT) {
    const t = (x - TOWER_LEFT) / (TOWER_RIGHT - TOWER_LEFT)
    return quadratic(TOWER_TOP, 2 * CABLE_LOW - TOWER_TOP, TOWER_TOP, t)
  }
  const t = x < TOWER_LEFT ? (x - DECK_LEFT) / (TOWER_LEFT - DECK_LEFT) : (DECK_RIGHT - x) / (DECK_RIGHT - TOWER_RIGHT)
  return quadratic(DECK_Y - 4, SIDE_CONTROL, TOWER_TOP, t)
}

// Suspender positions in scene units, converted to px (mid-span gap leaves room for the checkpoint).
const SUSPENDER_UNITS = [0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.6, 2.9, 3.2, 3.5, 3.8]
const SUSPENDERS = SUSPENDER_UNITS.flatMap((u) => [600 - u * 112.5, 600 + u * 112.5])

const hexagon = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 3) * i - Math.PI / 2
  return `${600 + GATE_RADIUS * Math.cos(angle)},${PATH_Y + GATE_RADIUS * Math.sin(angle)}`
}).join(' ')

const mainCable = `M${TOWER_LEFT} ${TOWER_TOP} Q600 ${2 * CABLE_LOW - TOWER_TOP} ${TOWER_RIGHT} ${TOWER_TOP}`
const sideCables = [
  `M${DECK_LEFT} ${DECK_Y - 4} Q${(DECK_LEFT + TOWER_LEFT) / 2} ${SIDE_CONTROL} ${TOWER_LEFT} ${TOWER_TOP}`,
  `M${DECK_RIGHT} ${DECK_Y - 4} Q${(DECK_RIGHT + TOWER_RIGHT) / 2} ${SIDE_CONTROL} ${TOWER_RIGHT} ${TOWER_TOP}`,
]

export function BridgeIllustration({ className }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ids = { halo: `${uid}-halo`, trail: `${uid}-trail`, shadow: `${uid}-shadow`, deck: `${uid}-deck` }

  return (
    <svg
      viewBox="-110 40 1420 360"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={cn('block', className)}
    >
      <defs>
        <radialGradient id={ids.halo}>
          <stop offset="0" stopColor={palette.teal[400]} stopOpacity="0.55" />
          <stop offset="1" stopColor={palette.teal[400]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.trail} x1="0" x2="1">
          <stop offset="0" stopColor={palette.teal[400]} stopOpacity="0" />
          <stop offset="1" stopColor={palette.teal[400]} stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={ids.deck} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.navy[500]} />
          <stop offset="1" stopColor={palette.navy[700]} />
        </linearGradient>
        <filter id={ids.shadow} x="-10%" y="-200%" width="120%" height="500%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="600" cy="352" rx="560" ry="14" fill={palette.teal[400]} opacity="0.14" filter={`url(#${ids.shadow})`} />

      {/* Suspenders */}
      <g stroke={palette.navy[500]} strokeWidth="1.5">
        {SUSPENDERS.map((x) => (
          <line key={x} x1={x} x2={x} y1={cableY(x)} y2={DECK_Y - 4} />
        ))}
      </g>

      {/* Cables */}
      <g fill="none" stroke={palette.teal[400]} strokeWidth="2.5" strokeLinecap="round">
        <path d={mainCable} />
        {sideCables.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      {/* Towers */}
      <g fill={palette.navy[500]}>
        {[TOWER_LEFT, TOWER_RIGHT].map((x) => (
          <g key={x}>
            <rect x={x - 6} y={TOWER_TOP - 4} width="12" height={TOWER_BASE - TOWER_TOP + 4} rx="2" />
            <circle cx={x} cy={TOWER_TOP - 9} r="3.5" fill={palette.teal[400]} />
          </g>
        ))}
      </g>

      {/* Platforms */}
      {PLATFORMS.map(({ x, label }) => (
        <g key={label}>
          <ellipse cx={x} cy={DECK_Y + 13} rx="88" ry="15" fill={palette.navy[700]} />
          <ellipse cx={x} cy={DECK_Y + 5} rx="82" ry="14" fill={palette.navy[600]} stroke={palette.navy[400]} strokeWidth="1.5" />
          <ellipse cx={x} cy={DECK_Y + 4} rx="66" ry="9.5" fill="none" stroke={palette.teal[400]} strokeWidth="2" />
          {/* Glass pavilion */}
          <rect x={x - 46} y={DECK_Y - 54} width="92" height="56" fill={palette.teal[300]} fillOpacity="0.1" stroke={palette.teal[400]} strokeOpacity="0.55" />
          <rect x={x - 54} y={DECK_Y - 60} width="108" height="6" rx="2" fill={palette.navy[500]} />
          {/* Pill label above the platform, matching the 3D scene's labels */}
          <rect x={x - 44} y={DECK_Y - 104} width="88" height="30" rx="15" fill={palette.navy[800]} stroke={palette.navy[500]} />
          <text
            x={x}
            y={DECK_Y - 84}
            textAnchor="middle"
            className="fill-fg text-[14px] font-semibold"
            style={{ fontFamily: 'inherit' }}
          >
            {label}
          </text>
        </g>
      ))}

      {/* Deck, with the secured section lit up to the transaction */}
      <rect x={DECK_LEFT} y={DECK_Y - 4} width={DECK_RIGHT - DECK_LEFT} height="10" rx="3" fill={`url(#${ids.deck})`} />
      <rect x={DECK_LEFT} y={DECK_Y - 5} width={PARTICLE_X - DECK_LEFT} height="3" rx="1.5" fill={palette.teal[400]} />

      {/* Escrow checkpoint and its shield */}
      <circle cx="600" cy={PATH_Y} r="70" fill={`url(#${ids.halo})`} />
      <polygon points={hexagon} fill={palette.teal[300]} fillOpacity="0.16" stroke={palette.teal[400]} strokeWidth="3" strokeLinejoin="round" />
      <path
        d={`M600 ${PATH_Y - 15}q6 0 12 3v11q0 10-12 16q-12-6-12-16v-11q6-3 12-3z`}
        fill={palette.teal[400]}
      />
      <path d={`M594 ${PATH_Y}l4.5 4.5l7.5-8`} fill="none" stroke={palette.navy[900]} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Transaction in transit */}
      <rect x="560" y={PATH_Y - 3} width={PARTICLE_X - 566} height="6" rx="3" fill={`url(#${ids.trail})`} />
      <circle cx={PARTICLE_X} cy={PATH_Y} r="28" fill={`url(#${ids.halo})`} />
      <circle cx={PARTICLE_X} cy={PATH_Y} r="13" fill="none" stroke={palette.teal[300]} strokeWidth="1.5" strokeDasharray="4 3" />
      <circle cx={PARTICLE_X} cy={PATH_Y} r="7" fill={palette.teal[100]} />
    </svg>
  )
}
