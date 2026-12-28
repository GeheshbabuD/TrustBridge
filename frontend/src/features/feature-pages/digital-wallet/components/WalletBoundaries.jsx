import { Ban } from 'lucide-react'
import { RevealGroup, RevealItem } from '@/components/motion'
import { SectionIntro } from '../../shared'
import { notOffered } from '../content'

/** What the wallet is not, stated as plainly as what it is. */
export function WalletBoundaries() {
  return (
    <section aria-labelledby="boundaries-title" className="py-section">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="boundaries-title"
          eyebrow="Boundaries"
          title="What the wallet will not do"
          lead="Money on TrustBridge moves only as part of a transaction’s escrow process. None of the following exist, and none are described as planned."
        />
        <RevealGroup as="ul" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {notOffered.map((item) => (
            <RevealItem
              as="li"
              key={item.title}
              className="flex flex-col gap-2 rounded-card border border-danger-border bg-danger-soft/40 p-5"
            >
              <Ban aria-hidden="true" className="size-5 text-danger" />
              <h3 className="text-body-sm font-semibold text-fg">{item.title}</h3>
              <p className="text-body-sm text-fg-muted">{item.detail}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
