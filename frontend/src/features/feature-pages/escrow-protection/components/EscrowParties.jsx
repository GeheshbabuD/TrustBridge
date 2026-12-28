import { ShieldCheck, ShoppingBag, Store } from 'lucide-react'
import { RevealGroup, RevealItem } from '@/components/motion'
import { SectionIntro } from '../../shared'
import { partyStages } from '../content'

/**
 * Buyer and seller side by side, joined by the escrow spine in the middle. Identical treatment
 * for both parties; on small screens each stage stacks buyer, then seller.
 */
export function EscrowParties() {
  return (
    <section aria-labelledby="parties-title" className="py-section">
      <div className="page-container flex flex-col gap-12">
        <SectionIntro
          id="parties-title"
          eyebrow="Both sides"
          title="Two parties, one set of conditions"
          lead="Escrow only works when both sides can see the same agreement. Here is what each party does at each stage."
        />

        <div className="hidden grid-cols-[1fr_9rem_1fr] items-end gap-6 md:grid" aria-hidden="true">
          <PartyHeading Icon={ShoppingBag} label="Buyer" />
          <span className="text-center text-overline uppercase text-fg-subtle">Escrow</span>
          <PartyHeading Icon={Store} label="Seller" />
        </div>

        <RevealGroup as="ol" className="relative flex flex-col gap-6">
          <span aria-hidden="true" className="absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-accent-border md:block" />
          {partyStages.map((row) => (
            <RevealItem
              as="li"
              key={row.stage}
              className="grid gap-3 rounded-card border border-border bg-surface p-5 md:grid-cols-[1fr_9rem_1fr] md:items-center md:gap-6 md:border-0 md:bg-transparent md:p-0"
            >
              <PartyCell label="Buyer" text={row.buyer} />
              <div className="order-first flex items-center gap-2 md:order-none md:flex-col md:gap-2">
                <span className="relative flex size-10 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-accent-fg">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </span>
                <h3 className="text-body-sm font-semibold text-fg md:text-center">{row.stage}</h3>
              </div>
              <PartyCell label="Seller" text={row.seller} />
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}

function PartyHeading({ Icon, label }) {
  return (
    <div className="flex items-center justify-center gap-2 text-body font-semibold text-fg [&_svg]:size-5 [&_svg]:text-accent-fg">
      <Icon />
      {label}
    </div>
  )
}

// The party label is visible on small screens and screen-reader-only from md, where the
// (decorative) column headings take over visually.
function PartyCell({ label, text }) {
  return (
    <div className="rounded-card md:border md:border-border md:bg-surface md:p-5 md:shadow-xs">
      <p className="text-overline uppercase text-accent-fg md:sr-only">{label}</p>
      <p className="text-body-sm text-fg">{text}</p>
    </div>
  )
}
