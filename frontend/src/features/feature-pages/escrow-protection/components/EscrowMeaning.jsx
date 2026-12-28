import { FileCheck2, Landmark } from 'lucide-react'
import { RevealGroup, RevealItem } from '@/components/motion'
import { SectionIntro } from '../../shared'

const points = [
  {
    Icon: Landmark,
    title: 'A status, not custody',
    body: 'TrustBridge records escrow as an internal status and accounting record for each transaction. That record does not by itself establish legal custody of funds, and funds are not insured or guaranteed by TrustBridge.',
  },
  {
    Icon: FileCheck2,
    title: 'Approval first, payout second',
    body: 'Authorizing a release or refund is recorded first. The payout or refund itself is a separate operation with the payment provider, and a transaction completes only after that result is verified.',
  },
]

/** Plain-language limits of escrow on TrustBridge, so the protection is never overstated. */
export function EscrowMeaning() {
  return (
    <section aria-labelledby="meaning-title" className="pb-section">
      <div className="page-container grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] lg:items-start lg:gap-16">
        <SectionIntro
          id="meaning-title"
          eyebrow="What escrow means here"
          title="Clear about what the protection is"
          lead="Escrow on TrustBridge is a set of rules about when money may move. These are the limits of what it does."
          align="start"
        />
        <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2">
          {points.map(({ Icon, title, body }) => (
            <RevealItem as="li" key={title} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-6 shadow-sm">
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-on-primary [&_svg]:size-5">
                <Icon aria-hidden="true" />
              </span>
              <h3 className="text-h4 text-fg">{title}</h3>
              <p className="text-body-sm text-fg-muted">{body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
