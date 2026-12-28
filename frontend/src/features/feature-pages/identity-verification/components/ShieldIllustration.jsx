import { palette } from '@/styles/tokens'
import { cn } from '@/utils/cn'

const tiles = Array.from({ length: 6 }, (_, i) => {
  const angle = Math.PI / 2 - (i / 6) * Math.PI * 2
  return { x: 200 + Math.cos(angle) * 96, y: 200 - Math.sin(angle) * 96, rotate: 90 - (angle * 180) / Math.PI }
})
const dashes = Array.from({ length: 28 }, (_, i) => (i / 28) * 360)

/** Static Shield: account core, a complete six-segment code, a part-drained timer, outer ring. */
export function ShieldIllustration({ className }) {
  // Timer ring: 60% remaining, drawn clockwise from 12 o'clock.
  const circumference = 2 * Math.PI * 130
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={cn('block', className)}>
      <defs>
        <radialGradient id="shield-core">
          <stop offset="0" stopColor={palette.teal[200]} stopOpacity="0.8" />
          <stop offset="1" stopColor={palette.teal[200]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="80" fill="url(#shield-core)" />
      <circle cx="200" cy="200" r="34" fill={palette.navy[900]} />
      {tiles.map(({ x, y, rotate }) => (
        <rect key={`${x}-${y}`} x={x - 13} y={y - 18} width="26" height="36" rx="4" fill={palette.teal[400]} transform={`rotate(${rotate} ${x} ${y})`} />
      ))}
      <circle cx="200" cy="200" r="130" fill="none" stroke={palette.navy[300]} strokeWidth="1.5" opacity="0.6" />
      <circle
        cx="200"
        cy="200"
        r="130"
        fill="none"
        stroke={palette.teal[500]}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${circumference * 0.6} ${circumference}`}
        transform="rotate(-90 200 200)"
      />
      <g fill={palette.navy[900]}>
        {dashes.map((deg) => (
          <rect key={deg} x="364" y="198" width="16" height="4" rx="1" transform={`rotate(${deg} 200 200)`} />
        ))}
      </g>
      <polygon points="200,18 214,26 214,42 200,50 186,42 186,26" fill="none" stroke={palette.teal[500]} strokeWidth="4" />
    </svg>
  )
}
