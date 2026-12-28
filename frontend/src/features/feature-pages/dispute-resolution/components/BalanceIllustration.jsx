import { palette } from '@/styles/tokens'
import { cn } from '@/utils/cn'

const TRAYS = [
  { x: 92, label: 'Buyer evidence' },
  { x: 328, label: 'Seller evidence' },
]

/** Static Balance: level beam, two trays with equal evidence, the reviewer's lens above. */
export function BalanceIllustration({ className }) {
  return (
    <svg viewBox="0 0 420 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className={cn('block', className)}>
      <ellipse cx="210" cy="372" rx="120" ry="12" fill={palette.navy[900]} opacity="0.1" />
      <ellipse cx="210" cy="356" rx="86" ry="14" fill={palette.navy[900]} />
      <rect x="205" y="96" width="10" height="260" rx="4" fill={palette.navy[900]} />
      <rect x="76" y="90" width="268" height="9" rx="4" fill={palette.navy[900]} />
      <rect x="80" y="88" width="260" height="2" fill={palette.teal[500]} />
      <circle cx="210" cy="92" r="11" fill={palette.white} stroke={palette.navy[200]} />

      {TRAYS.map(({ x, label }) => (
        <g key={label}>
          <rect x={x - 1.5} y="98" width="3" height="128" fill={palette.navy[900]} />
          {/* Evidence cards */}
          {[0, 1].map((level) => (
            <rect key={level} x={x - 26 + level * 4} y={214 - level * 6} width="52" height="5" rx="1.5" fill={level === 0 ? palette.white : palette.teal[200]} stroke={palette.navy[200]} strokeWidth="0.75" />
          ))}
          <ellipse cx={x} cy="226" rx="56" ry="9" fill={palette.white} stroke={palette.navy[200]} />
          <ellipse cx={x} cy="224" rx="48" ry="6" fill="none" stroke={palette.teal[500]} strokeWidth="1.5" />
          <text x={x} y="262" textAnchor="middle" className="fill-fg text-[13px] font-semibold" style={{ fontFamily: 'inherit' }}>
            {label}
          </text>
        </g>
      ))}

      {/* Reviewer's lens, centred: review in progress, no verdict */}
      <ellipse cx="210" cy="160" rx="38" ry="9" fill="none" stroke={palette.teal[500]} strokeWidth="4" />
      <path d="M174 162 L150 214 H270 L246 162 Z" fill={palette.teal[300]} opacity="0.14" />
      {/* A pill keeps the label readable where it crosses the post, like the 3D scene's labels. */}
      <rect x="176" y="125" width="68" height="18" rx="9" fill={palette.white} stroke={palette.navy[200]} />
      <text x="210" y="138" textAnchor="middle" className="fill-fg-muted text-[12px] font-semibold" style={{ fontFamily: 'inherit' }}>
        Reviewer
      </text>
    </svg>
  )
}
