import { palette } from '@/styles/tokens'
import { cn } from '@/utils/cn'

const ROWS = [0, 1, 2]

/** Static Ledger: three balanced pairs of entries on a journal plate (navy card background). */
export function LedgerIllustration({ className }) {
  return (
    <svg viewBox="0 0 420 380" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className={cn('block', className)}>
      {/* Journal plate */}
      <polygon points="40,280 210,350 380,280 210,210" fill={palette.navy[700]} />
      <polygon points="40,280 210,350 210,362 40,292" fill={palette.navy[800]} />
      <polygon points="210,350 380,280 380,292 210,362" fill={palette.navy[950]} />
      <line x1="125" y1="245" x2="295" y2="315" stroke={palette.teal[300]} strokeWidth="1.5" />

      {/* Debit (left) and credit (right) stacks of equal height */}
      {ROWS.map((row) => {
        const lift = row * 30
        return (
          <g key={row}>
            <g transform={`translate(0 ${-lift})`}>
              <polygon points="70,255 140,283 190,262 120,234" fill={palette.teal[400]} />
              <polygon points="70,255 140,283 140,305 70,277" fill={palette.teal[600]} />
              <polygon points="140,283 190,262 190,284 140,305" fill={palette.teal[700]} />
            </g>
            <g transform={`translate(0 ${-lift})`}>
              <polygon points="230,288 300,316 350,295 280,267" fill={palette.offWhite} />
              <polygon points="230,288 300,316 300,338 230,310" fill={palette.navy[200]} />
              <polygon points="300,316 350,295 350,317 300,338" fill={palette.navy[300]} />
            </g>
          </g>
        )
      })}

      {/* Balance beam across both stacks */}
      <line x1="60" y1="160" x2="360" y2="212" stroke={palette.teal[300]} strokeWidth="5" strokeLinecap="round" />
      <g className="fill-fg text-[13px] font-semibold" style={{ fontFamily: 'inherit' }}>
        <text x="120" y="120" textAnchor="middle">Debit</text>
        <text x="300" y="150" textAnchor="middle">Credit</text>
      </g>
    </svg>
  )
}
