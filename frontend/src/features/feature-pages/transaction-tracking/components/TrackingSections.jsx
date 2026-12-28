import { useState } from 'react'
import { ArrowRight, Bell, History, ScrollText, ShoppingBag, Store } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { Tab, TabList, TabPanel, Tabs } from '@/components/ui'
import { cn } from '@/utils/cn'
import { SectionIntro, StatusBadge } from '../../shared'
import { lanes, milestones, recordTypes } from '../content'

const byCode = Object.fromEntries(milestones.map((item) => [item.code, item]))

/** Timeline rail of milestones; each shows the history record its status change would create. */
export function HistoryExplorer() {
  const [selected, setSelected] = useState('FUNDED')
  const index = milestones.findIndex((item) => item.code === selected)
  const milestone = milestones[index]

  return (
    <section id="history" tabIndex={-1} aria-labelledby="history-title" className="scroll-mt-16 py-section focus:outline-none">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="history-title"
          eyebrow="Status history"
          title="A record for every change"
          lead="Pick a milestone to see the history record its status change creates. Each change gets a new version number."
        />

        <Reveal>
          <Tabs value={selected} onValueChange={setSelected} className="flex flex-col gap-8">
            <div className="-mx-gutter overflow-x-auto px-gutter">
              <TabList label="Milestones" className="relative mx-auto flex w-max min-w-full justify-between gap-2 pt-1">
                <span aria-hidden="true" className="absolute inset-x-6 top-[1.15rem] h-0.5 bg-border" />
                <span
                  aria-hidden="true"
                  className="absolute left-6 top-[1.15rem] h-0.5 bg-accent transition-[width] duration-(--duration-slow) ease-standard"
                  style={{ width: `calc((100% - 3rem) * ${index / (milestones.length - 1)})` }}
                />
                {milestones.map((item, i) => (
                  <Tab
                    key={item.code}
                    value={item.code}
                    className="group relative flex w-24 flex-col items-center gap-2 rounded-control px-1 pb-1 text-center"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative z-10 flex size-9 items-center justify-center rounded-full border-2 text-caption font-semibold transition-colors duration-(--duration-fast)',
                        i <= index ? 'border-accent bg-accent text-on-accent' : 'border-border-strong bg-surface text-fg-subtle',
                        'group-aria-selected:ring-4 group-aria-selected:ring-accent-soft',
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="text-caption font-medium text-fg-muted group-aria-selected:text-fg">{item.name}</span>
                  </Tab>
                ))}
              </TabList>
            </div>

            <TabPanel value={selected} className="mx-auto grid w-full max-w-3xl gap-6 rounded-dialog border border-border bg-surface p-6 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:p-8">
              <div className="flex flex-col gap-2">
                <h3 className="text-h3 text-fg">{milestone.name}</h3>
                <p className="text-body text-fg-muted">{milestone.meaning}</p>
              </div>
              <figure className="flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4">
                <figcaption className="flex items-center gap-2 text-caption font-semibold uppercase tracking-wide text-fg-subtle">
                  <History aria-hidden="true" className="size-3.5" />
                  Example history record
                </figcaption>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
                  <dt className="text-fg-subtle">Change</dt>
                  <dd className="flex flex-wrap items-center gap-1.5 font-medium text-fg">
                    {milestone.from ? byCode[milestone.from].name : 'None (new transaction)'}
                    <ArrowRight aria-label="to" className="size-3.5 text-accent-fg" />
                    {milestone.name}
                  </dd>
                  <dt className="text-fg-subtle">Changed by</dt>
                  <dd className="text-fg">The participant or system process that made it</dd>
                  <dt className="text-fg-subtle">Reason</dt>
                  <dd className="text-fg">Optional note</dd>
                  <dt className="text-fg-subtle">Time</dt>
                  <dd className="text-fg">When the change was recorded</dd>
                  <dt className="text-fg-subtle">Version</dt>
                  <dd className="font-mono text-fg">{index + 1}</dd>
                </dl>
              </figure>
            </TabPanel>
          </Tabs>
        </Reveal>
      </div>
    </section>
  )
}

const recordIcons = [History, Bell, ScrollText]

/** Three kinds of record, each shown as a field list. */
export function RecordTypes() {
  return (
    <section aria-labelledby="records-title" className="border-y border-border bg-surface-muted py-section">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="records-title"
          eyebrow="What gets recorded"
          title="Three records, three jobs"
          lead="Status history says what changed, notifications tell you about it, and the audit log keeps track of who did what."
        />
        <RevealGroup as="ul" className="grid gap-4 md:grid-cols-3">
          {recordTypes.map((record, i) => {
            const Icon = recordIcons[i]
            return (
              <RevealItem as="li" key={record.title} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-accent-soft text-accent-fg [&_svg]:size-5">
                    <Icon aria-hidden="true" />
                  </span>
                  <StatusBadge status="model" />
                </div>
                <h3 className="text-h4 text-fg">{record.title}</h3>
                <p className="text-body-sm text-fg-muted">{record.body}</p>
                <ul aria-label={`${record.title} fields`} className="mt-auto flex flex-wrap gap-1.5 border-t border-border pt-4">
                  {record.fields.map((field) => (
                    <li key={field} className="rounded-xs bg-surface-muted px-2 py-0.5 font-mono text-caption text-fg-muted">
                      {field}
                    </li>
                  ))}
                </ul>
              </RevealItem>
            )
          })}
        </RevealGroup>
      </div>
    </section>
  )
}

/** Swimlane: buyer and seller lanes either side of the shared transaction lane. */
export function TrackingSwimlane() {
  return (
    <section aria-labelledby="lanes-title" className="py-section">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="lanes-title"
          eyebrow="Both sides, one history"
          title="Buyer and seller follow the same timeline"
          lead="Each side’s actions produce the status changes the other side sees."
        />
        <Reveal className="overflow-x-auto" tabIndex={0} role="region" aria-label="Buyer and seller timeline table">
          <table className="w-full min-w-[44rem] border-separate border-spacing-2 text-left">
            <caption className="sr-only">What the buyer and seller do in each phase, and the status change it produces</caption>
            <thead>
              <tr>
                <td />
                {lanes.map((lane) => (
                  <th key={lane.phase} scope="col" className="px-3 pb-2 text-overline uppercase text-fg-subtle">
                    {lane.phase}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <LaneRow label="Buyer" Icon={ShoppingBag} cells={lanes.map((lane) => lane.buyer)} />
              <tr>
                <th scope="row" className="w-32 px-3 text-body-sm font-semibold text-accent-fg">
                  Transaction
                </th>
                {lanes.map((lane) => (
                  <td key={lane.phase} className="rounded-control border border-accent-border bg-accent-soft px-3 py-2.5 text-body-sm font-semibold text-accent-fg">
                    {lane.status}
                  </td>
                ))}
              </tr>
              <LaneRow label="Seller" Icon={Store} cells={lanes.map((lane) => lane.seller)} />
            </tbody>
          </table>
        </Reveal>
      </div>
    </section>
  )
}

function LaneRow({ label, Icon, cells }) {
  return (
    <tr>
      <th scope="row" className="w-32 px-3 text-body-sm font-semibold text-fg">
        <span className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-accent-fg">
          <Icon aria-hidden="true" />
          {label}
        </span>
      </th>
      {cells.map((cell, i) => (
        <td key={i} className="rounded-control border border-border bg-surface px-3 py-3 text-body-sm text-fg">
          {cell}
        </td>
      ))}
    </tr>
  )
}
