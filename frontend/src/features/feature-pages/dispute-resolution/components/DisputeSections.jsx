import { Bot, FileImage, Gavel, ShoppingBag, Store, UserRoundCheck } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { Badge } from '@/components/ui'
import { cn } from '@/utils/cn'
import { SectionIntro, StatusBadge } from '../../shared'
import { evidenceRules, preparation, stages } from '../content'

/** The four dispute statuses as a zig-zag timeline down a central line. */
export function DisputeProcess() {
  return (
    <section id="process" tabIndex={-1} aria-labelledby="process-title" className="scroll-mt-16 py-section focus:outline-none">
      <div className="page-container flex flex-col gap-12">
        <SectionIntro
          id="process-title"
          eyebrow="The process"
          title="Four statuses, one person accountable"
          lead="A dispute pauses the transaction. It moves on only when an administrator records a decision."
        />
        <RevealGroup as="ol" className="relative mx-auto flex w-full max-w-4xl flex-col gap-8">
          <span aria-hidden="true" className="absolute inset-y-0 left-5 w-px bg-border md:left-1/2" />
          {stages.map((stage, index) => (
            <RevealItem
              as="li"
              key={stage.code}
              className={cn('relative grid gap-3 pl-14 md:w-1/2 md:pl-0', index % 2 === 0 ? 'md:pr-12' : 'md:ml-auto md:pl-12')}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 left-0 flex size-10 items-center justify-center rounded-full border-2 border-canvas bg-primary text-body-sm font-semibold text-on-primary',
                  index % 2 === 0 ? 'md:left-auto md:-right-5' : 'md:-left-5',
                )}
              >
                {index + 1}
              </span>
              <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-5 shadow-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-h4 text-fg">{stage.name}</h3>
                  <Badge variant="neutral" size="sm">
                    {stage.actor}
                  </Badge>
                </div>
                <p className="text-body-sm text-fg-muted">{stage.body}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}

/** Evidence handling: an example evidence record beside the rules that govern it. */
export function EvidenceHandling() {
  return (
    <section aria-labelledby="evidence-title" className="border-y border-border bg-surface-muted py-section">
      <div className="page-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
        <Reveal variant="scale" aria-hidden="true" className="relative mx-auto w-full max-w-sm">
          <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-dialog border border-border bg-surface" />
          <div className="relative flex flex-col gap-5 rounded-dialog border border-border bg-surface p-6 shadow-lg">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-lg bg-accent-soft text-accent-fg">
                <FileImage className="size-5" />
              </span>
              <div className="flex flex-col">
                <span className="text-body-sm font-semibold text-fg">Evidence record</span>
                <span className="text-caption text-fg-subtle">Example · metadata only</span>
              </div>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-body-sm">
              {[
                ['Category', 'Delivery photo'],
                ['Type', 'image/jpeg'],
                ['Uploaded by', 'Buyer'],
                ['Stored at', 'Private key, no public link'],
                ['Fingerprint', 'SHA-256 recorded'],
              ].map(([term, value]) => (
                <div key={term} className="contents">
                  <dt className="text-fg-subtle">{term}</dt>
                  <dd className="font-medium text-fg">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>

        <div className="flex flex-col gap-8">
          <SectionIntro
            id="evidence-title"
            eyebrow="Evidence"
            title="Evidence handled with care"
            lead="Both sides can support their case. Files are treated as sensitive from the moment they arrive."
            align="start"
          />
          <RevealGroup as="ul" className="flex flex-col gap-3">
            {evidenceRules.map((rule) => (
              <RevealItem as="li" key={rule.title} className="flex flex-col gap-1.5 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-start sm:gap-4">
                <div className="sm:w-28 sm:shrink-0">
                  <StatusBadge status={rule.status} />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-body-sm font-semibold text-fg">{rule.title}</h3>
                  <p className="text-body-sm text-fg-muted">{rule.body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  )
}

const decisionFacts = [
  { Icon: UserRoundCheck, title: 'A person decides', body: 'Every resolution is made by an administrator, who records the reason for it.' },
  { Icon: Bot, title: 'Automation only assists', body: 'If automated analysis is added, it can only summarise a case or suggest missing evidence. It cannot decide a dispute or authorize a release or refund.' },
  { Icon: Gavel, title: 'Not a legal ruling', body: 'A resolution is a platform decision about how the transaction proceeds. It is not an arbitration award or a court judgment.' },
]

/** Large statement block on who decides, and what a decision is (and is not). */
export function HumanDecision() {
  return (
    <section aria-labelledby="decision-title" className="py-section">
      <div className="page-container">
        <Reveal className="grid gap-10 rounded-dialog border border-border bg-surface p-6 shadow-sm sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14 lg:p-14">
          <div className="flex flex-col gap-4">
            <p className="text-overline uppercase text-accent-fg">Who decides</p>
            <h2 id="decision-title" className="text-h2 text-fg">
              People decide disputes, not algorithms
            </h2>
          </div>
          <ul className="flex flex-col gap-6">
            {decisionFacts.map(({ Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted text-accent-fg [&_svg]:size-5">
                  <Icon aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-body font-semibold text-fg">{title}</h3>
                  <p className="text-body-sm text-fg-muted">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

const partyIcons = { buyer: ShoppingBag, seller: Store }

/** What helps each side's case. Generic guidance, the same weight for both. */
export function PrepareCase() {
  return (
    <section aria-labelledby="prepare-title" className="pb-section">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro id="prepare-title" eyebrow="Be prepared" title="What helps your side of the story" />
        <RevealGroup className="grid gap-4 md:grid-cols-2">
          {Object.entries(preparation).map(([key, party]) => {
            const Icon = partyIcons[key]
            return (
              <RevealItem key={key} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-6 shadow-xs">
                <h3 className="flex items-center gap-2 text-h4 text-fg [&_svg]:size-5 [&_svg]:text-accent-fg">
                  <Icon aria-hidden="true" />
                  {party.label}
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {party.items.map((item) => (
                    <li key={item} className="flex gap-3 text-body-sm text-fg">
                      <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                      {item}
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
