import { palette } from '@/styles/tokens'
import { cn } from '@/utils/cn'

// Beacon positions along the path; the first five are reached (lit), as in the 3D still frame.
const BEACONS = [
  [80, 300], [215, 282], [350, 256], [485, 236], [620, 210], [755, 182], [890, 150], [1000, 128],
]
const REACHED = 5

/** Static Milestone Ribbon: rising path, eight beacons, records raised above the reached ones. */
export function RibbonIllustration({ className }) {
  const path = `M${BEACONS.map(([x, y]) => `${x} ${y + 40}`).join(' L')}`
  const reachedPath = `M${BEACONS.slice(0, REACHED).map(([x, y]) => `${x} ${y + 40}`).join(' L')}`

  return (
    <svg viewBox="0 0 1080 380" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className={cn('block', className)}>
      <ellipse cx="540" cy="356" rx="470" ry="12" fill={palette.navy[900]} opacity="0.08" />
      <path d={path} fill="none" stroke={palette.navy[300]} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d={reachedPath} fill="none" stroke={palette.teal[500]} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      {BEACONS.map(([x, y], index) => {
        const reached = index < REACHED
        return (
          <g key={x}>
            <line x1={x} y1={y + 40} x2={x} y2={y} stroke={palette.navy[900]} strokeWidth="3" />
            <circle cx={x} cy={y} r="10" fill={reached ? palette.teal[400] : palette.navy[300]} />
            {reached && <rect x={x - 22} y={y - 44} width="44" height="26" rx="4" fill={palette.white} stroke={palette.navy[200]} />}
          </g>
        )
      })}
      <circle cx={BEACONS[REACHED - 1][0] + 60} cy={BEACONS[REACHED - 1][1] + 26} r="9" fill={palette.teal[500]} />
    </svg>
  )
}
