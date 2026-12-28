import { brand } from '@/styles/tokens'
import { cn } from '@/utils/cn'

/** TrustBridge mark: two towers and a suspension cable on a navy tile. Decorative. */
export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8 shrink-0', className)}>
      <rect width="32" height="32" rx="8" fill={brand.navy} />
      <path
        d="M4 21.5 Q7 15.5 10 9 Q16 23 22 9 Q25 15.5 28 21.5"
        fill="none"
        stroke={brand.teal}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 8.5V24 M22 8.5V24 M4.5 21.5H27.5"
        fill="none"
        stroke={brand.offWhite}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** Mark plus wordmark. Wrap it in a link with an accessible name, e.g. "TrustBridge home". */
export function Logo({ className }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-body font-semibold tracking-tight text-fg">TrustBridge</span>
    </span>
  )
}
