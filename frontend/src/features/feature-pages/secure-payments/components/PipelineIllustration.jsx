import { palette, status } from '@/styles/tokens'
import { cn } from '@/utils/cn'

const GATES = [
  { x: 210, label: 'Created' },
  { x: 500, label: 'Pending' },
  { x: 790, label: 'Captured' },
]

/** Static Attempt Pipeline on the dark hero: rail, three gates, failure branch, confirmation arc. */
export function PipelineIllustration({ className }) {
  return (
    <svg viewBox="0 0 1000 320" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className={cn('block', className)}>
      <defs>
        <radialGradient id="pipeline-halo">
          <stop offset="0" stopColor={palette.teal[300]} stopOpacity="0.7" />
          <stop offset="1" stopColor={palette.teal[300]} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Confirmation arc */}
      <path d="M790 140 Q645 30 500 140" fill="none" stroke={palette.teal[300]} strokeWidth="2" strokeDasharray="7 7" opacity="0.6" />
      {/* Rail */}
      <line x1="60" y1="170" x2="940" y2="170" stroke={palette.navy[400]} strokeWidth="4" strokeLinecap="round" />
      {/* Failure branch */}
      <path d="M500 170 Q560 220 650 270" fill="none" stroke={status.dark.danger} strokeWidth="2.5" strokeDasharray="9 6" />
      <circle cx="654" cy="272" r="11" fill={status.dark.danger} />

      {GATES.map(({ x }) => (
        <ellipse key={x} cx={x} cy="170" rx="16" ry="42" fill="none" stroke={palette.teal[400]} strokeWidth="5" />
      ))}
      {/* Verification hexagon at Captured */}
      <polygon points="790,108 844,139 844,201 790,232 736,201 736,139" fill="none" stroke={palette.teal[300]} strokeWidth="2" />

      {/* Attempt arriving at Captured */}
      <circle cx="790" cy="170" r="40" fill="url(#pipeline-halo)" />
      <circle cx="790" cy="170" r="11" fill={palette.teal[400]} />

      <g className="fill-fg text-[18px] font-semibold" style={{ fontFamily: 'inherit' }}>
        {GATES.map(({ x, label }) => (
          <text key={label} x={x} y="98" textAnchor="middle">
            {label}
          </text>
        ))}
        <text x="654" y="306" textAnchor="middle" fill={status.dark.danger}>
          Failed
        </text>
      </g>
    </svg>
  )
}
