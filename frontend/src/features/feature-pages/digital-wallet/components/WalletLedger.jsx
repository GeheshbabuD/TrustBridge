import { useState } from 'react'
import { ArrowDown, Lock } from 'lucide-react'
import { Reveal } from '@/components/motion'
import { Badge, Tab, TabList, TabPanel, Tabs } from '@/components/ui'
import { SectionIntro } from '../../shared'
import { ledgerViews } from '../content'

/** Double-entry explained in three tabbed diagrams. No amounts: entry sizes are shown as bars. */
export function WalletLedger() {
  const [view, setView] = useState('record')

  return (
    <section id="ledger" tabIndex={-1} aria-labelledby="ledger-title" className="scroll-mt-16 py-section focus:outline-none">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="ledger-title"
          eyebrow="The ledger underneath"
          title="Every movement recorded twice"
          lead="Any wallet view would be built from ledger records, never from a number that can be overwritten. This is how the ledger is designed."
        />

        <Reveal className="mx-auto flex w-full max-w-4xl flex-col gap-6">
          <Tabs value={view} onValueChange={setView}>
            <TabList
              label="Ledger topics"
              className="mx-auto flex w-full max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-surface-muted p-1 sm:w-fit"
            >
              {ledgerViews.map((item) => (
                <Tab
                  key={item.value}
                  value={item.value}
                  className="h-10 shrink-0 rounded-full px-4 text-body-sm font-medium whitespace-nowrap text-fg-muted transition-colors duration-(--duration-fast) hover:text-fg aria-selected:bg-surface aria-selected:text-fg aria-selected:shadow-sm"
                >
                  {item.label}
                </Tab>
              ))}
            </TabList>

            <TabPanel value="record" className="mt-6">
              <DiagramFrame caption="A journal is a group of entries. Amounts are always positive and marked as a debit or a credit; in every journal, debits and credits for each currency add up to the same total.">
                <JournalCard title="Journal" entries={[['Debit', 'w-3/4'], ['Credit', 'w-3/4']]} />
                <p className="text-center text-body-sm font-semibold text-accent-fg">Debits − credits = 0</p>
              </DiagramFrame>
            </TabPanel>

            <TabPanel value="correct" className="mt-6">
              <DiagramFrame caption="Entries are never edited or deleted. A mistake is corrected by appending a compensating journal that reverses it, then the correct entries, so the full history stays intact.">
                <div className="flex flex-col items-center gap-2">
                  <JournalCard title="Original journal" note="Kept as recorded" locked entries={[['Debit', 'w-2/3'], ['Credit', 'w-2/3']]} />
                  <ArrowDown aria-hidden="true" className="size-4 text-fg-subtle" />
                  <JournalCard title="Compensating journal" note="Reverses the original" entries={[['Credit', 'w-2/3'], ['Debit', 'w-2/3']]} />
                  <ArrowDown aria-hidden="true" className="size-4 text-fg-subtle" />
                  <JournalCard title="Corrected journal" note="The right entries" entries={[['Debit', 'w-1/2'], ['Credit', 'w-1/2']]} />
                </div>
              </DiagramFrame>
            </TabPanel>

            <TabPanel value="format" className="mt-6">
              <DiagramFrame caption="Amounts are stored as whole numbers in the currency’s smallest unit, together with a currency code. Never as floating-point numbers, and never silently converted between currencies.">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                  <span className="rounded-card border border-border bg-surface px-5 py-3 font-mono text-h4 text-fg-muted line-through decoration-danger/70">12.50</span>
                  <ArrowDown aria-hidden="true" className="size-5 text-fg-subtle sm:-rotate-90" />
                  <span className="flex items-center gap-2 rounded-card border border-accent-border bg-accent-soft px-5 py-3">
                    <span className="font-mono text-h4 text-accent-fg">1250</span>
                    <Badge variant="neutral" size="sm">
                      minor units + currency code
                    </Badge>
                  </span>
                </div>
                <p className="text-center text-caption text-fg-subtle">Example values only.</p>
              </DiagramFrame>
            </TabPanel>
          </Tabs>
        </Reveal>
      </div>
    </section>
  )
}

function DiagramFrame({ caption, children }) {
  return (
    <figure className="flex flex-col gap-6 rounded-dialog border border-border bg-surface-muted p-6 sm:p-10">
      <div className="flex flex-col gap-4">{children}</div>
      <figcaption className="mx-auto max-w-2xl text-center text-body text-fg-muted">{caption}</figcaption>
    </figure>
  )
}

function JournalCard({ title, note, entries, locked = false }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-body-sm font-semibold text-fg">
          {locked && <Lock aria-hidden="true" className="size-3.5 text-fg-subtle" />}
          {title}
        </span>
        {note && <span className="text-caption text-fg-subtle">{note}</span>}
      </div>
      <ul className="flex flex-col gap-2">
        {entries.map(([direction, width], index) => (
          <li key={index} className="flex items-center gap-3">
            <span className="w-14 shrink-0 text-caption font-semibold uppercase tracking-wide text-fg-muted">{direction}</span>
            <span className="h-2.5 flex-1 rounded-full bg-surface-muted">
              <span
                aria-hidden="true"
                className={`block h-full rounded-full ${direction === 'Debit' ? 'bg-accent' : 'bg-navy-300'} ${width}`}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
