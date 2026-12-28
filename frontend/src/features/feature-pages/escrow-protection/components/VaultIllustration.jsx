import { palette } from '@/styles/tokens'
import { cn } from '@/utils/cn'

const hex = (cx, cy, rx, ry) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i
    return `${cx + rx * Math.cos(a)},${cy + ry * Math.sin(a)}`
  }).join(' ')

/** Static Vault: the escrow chamber with its three lock rings aligned (conditions met). */
export function VaultIllustration({ className }) {
  return (
    <svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true" className={cn('block', className)}>
      <defs>
        <radialGradient id="vault-glow">
          <stop offset="0" stopColor={palette.teal[300]} stopOpacity="0.6" />
          <stop offset="1" stopColor={palette.teal[300]} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vault-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.teal[100]} stopOpacity="0.7" />
          <stop offset="1" stopColor={palette.teal[200]} stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <ellipse cx="200" cy="360" rx="150" ry="16" fill={palette.navy[900]} opacity="0.1" />
      {/* Plinth */}
      <polygon points={hex(200, 338, 150, 34)} fill={palette.navy[900]} />
      <polygon points={hex(200, 326, 130, 28)} fill={palette.white} stroke={palette.navy[200]} />

      {/* Rear halves of the rings */}
      <g fill="none" stroke={palette.navy[800]} strokeWidth="5" opacity="0.45">
        <path d="M68 290 A132 30 0 0 1 332 290" />
        <path d="M50 230 A150 34 0 0 1 350 230" />
        <path d="M32 172 A168 38 0 0 1 368 172" />
      </g>

      {/* Glass chamber */}
      <polygon points="110,110 150,90 250,90 290,110 290,310 250,330 150,330 110,310" fill="url(#vault-glass)" stroke={palette.teal[500]} strokeWidth="2" />
      <path d="M150 90 V330 M250 90 V330" stroke={palette.teal[500]} strokeWidth="1.2" opacity="0.6" />
      <polygon points="104,104 150,82 250,82 296,104 250,98 150,98" fill={palette.navy[900]} />

      {/* Transaction */}
      <circle cx="200" cy="210" r="64" fill="url(#vault-glow)" />
      <polygon points="200,172 232,210 200,248 168,210" fill={palette.teal[500]} />
      <polygon points="200,172 232,210 200,210" fill={palette.teal[300]} />

      {/* Front halves of the rings, aligned */}
      <g fill="none" stroke={palette.navy[800]} strokeWidth="5">
        <path d="M68 290 A132 30 0 0 0 332 290" />
        <path d="M50 230 A150 34 0 0 0 350 230" />
        <path d="M32 172 A168 38 0 0 0 368 172" />
      </g>
      <g fill={palette.teal[400]}>
        <rect x="326" y="284" width="14" height="10" rx="2" />
        <rect x="344" y="224" width="14" height="10" rx="2" />
        <rect x="362" y="166" width="14" height="10" rx="2" />
      </g>
    </svg>
  )
}
