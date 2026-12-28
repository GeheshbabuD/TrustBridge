import { useState } from 'react'
import { ShoppingBag, Store } from 'lucide-react'
import { Reveal } from '@/components/motion'
import { Badge, Tab, TabList, TabPanel, Tabs } from '@/components/ui'
import { SectionIntro } from '../../shared'
import { perspectives } from '../content'

const icons = { buyer: ShoppingBag, seller: Store }

/**
 * Buyer and seller views side by side with a segmented switch. The mock is a skeleton with no
 * amounts, clearly marked as an illustration of an unbuilt concept.
 */
export function WalletViews() {
  const [party, setParty] = useState('buyer')

  return (
    <section aria-labelledby="views-title" className="border-y border-border bg-surface-muted py-section">
      <div className="page-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
        <div className="flex flex-col gap-6">
          <SectionIntro
            id="views-title"
            eyebrow="Your view"
            title="The same ledger, seen from your side"
            lead="One account works for buying and selling, so the wallet is meant to show each transaction from the role you have in it."
            align="start"
          />
          <Tabs value={party} onValueChange={setParty}>
            <TabList label="Perspective" className="inline-flex gap-1 rounded-full border border-border bg-surface p-1">
              {Object.entries(perspectives).map(([key, item]) => {
                const Icon = icons[key]
                return (
                  <Tab
                    key={key}
                    value={key}
                    className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-body-sm font-medium text-fg-muted transition-colors duration-(--duration-fast) hover:text-fg aria-selected:bg-primary aria-selected:text-on-primary [&_svg]:size-4"
                  >
                    <Icon aria-hidden="true" />
                    {item.label}
                  </Tab>
                )
              })}
            </TabList>
            {Object.entries(perspectives).map(([key, item]) => (
              <TabPanel key={key} value={key} className="mt-6">
                <ul className="flex flex-col gap-3">
                  {item.rows.map((row) => (
                    <li key={row} className="flex gap-3 text-body text-fg">
                      <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                      {row}
                    </li>
                  ))}
                </ul>
              </TabPanel>
            ))}
          </Tabs>
        </div>

        <Reveal variant="scale" aria-hidden="true">
          <div className="relative rounded-dialog border border-border bg-surface p-5 shadow-lg sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-body-sm font-semibold text-fg">{perspectives[party].label}</span>
              <Badge variant="warning" size="sm">
                Illustration · not built
              </Badge>
            </div>
            <ul className="flex flex-col divide-y divide-border">
              {perspectives[party].rows.map((row, index) => (
                <li key={row} className="flex items-center gap-4 py-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-caption font-semibold text-accent-fg">
                    {index + 1}
                  </span>
                  <span className="flex flex-1 flex-col gap-2">
                    <span className="h-2.5 w-3/5 rounded-full bg-navy-200 dark:bg-navy-600" />
                    <span className="h-2 w-2/5 rounded-full bg-surface-muted" />
                  </span>
                  <span className="h-6 w-16 rounded-full bg-surface-muted" />
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
