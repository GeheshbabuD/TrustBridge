import { CircleCheck, Fingerprint, Inbox, KeyRound, RefreshCcw, ServerCog, ShieldOff, ShoppingBag, Store } from 'lucide-react'
import { RevealGroup, RevealItem } from '@/components/motion'
import { cn } from '@/utils/cn'
import { SectionIntro } from '../../shared'
import { attemptStates, principles, separation } from '../content'

const toneStyles = {
  neutral: 'border-border bg-surface',
  info: 'border-info-border bg-info-soft',
  success: 'border-success-border bg-success-soft',
  danger: 'border-danger-border bg-danger-soft',
}
const toneText = { neutral: 'text-fg-muted', info: 'text-info-fg', success: 'text-success-fg', danger: 'text-danger-fg' }

/** The five attempt states as cards, plus the rule that attempts are separate from transactions. */
export function AttemptStates() {
  return (
    <section aria-labelledby="attempts-title" className="py-section">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="attempts-title"
          eyebrow="Payment attempts"
          title="Each attempt has a status of its own"
          lead="A transaction can have more than one payment attempt. A failed attempt stays a payment-attempt status; it never changes the transaction itself."
        />
        <RevealGroup as="ol" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {attemptStates.map((state, index) => (
            <RevealItem as="li" key={state.code} className={cn('flex flex-col gap-2 rounded-card border p-5', toneStyles[state.tone])}>
              <span className={cn('text-caption font-semibold uppercase tracking-wide', toneText[state.tone])}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="text-h4 text-fg">{state.name}</h3>
              <p className="text-body-sm text-fg-muted">{state.meaning}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}

const principleIcons = [ServerCog, ShieldOff, Inbox, KeyRound, Fingerprint, RefreshCcw]

/** Verification principles as a bento grid of uneven tiles. */
export function VerificationPrinciples() {
  return (
    <section id="principles" tabIndex={-1} aria-labelledby="principles-title" className="scroll-mt-16 border-y border-border bg-surface-muted py-section focus:outline-none">
      <div className="page-container flex flex-col gap-10">
        <SectionIntro
          id="principles-title"
          eyebrow="Trust the server, not the browser"
          title="How a payment is meant to be verified"
          lead="These rules are part of the payment design. They are planned, not yet built."
          align="start"
        />
        <RevealGroup as="ul" className="grid gap-4 lg:grid-cols-3">
          {principles.map((item, index) => {
            const Icon = principleIcons[index]
            return (
              <RevealItem
                as="li"
                key={item.title}
                className={cn('flex flex-col gap-3 rounded-card border border-border bg-surface p-6 shadow-xs', item.span)}
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-on-primary [&_svg]:size-5">
                  <Icon aria-hidden="true" />
                </span>
                <h3 className="text-h4 text-fg">{item.title}</h3>
                <p className="text-body-sm text-fg-muted">{item.body}</p>
              </RevealItem>
            )
          })}
        </RevealGroup>
      </div>
    </section>
  )
}

/** "Payment is not release": the six workflow-separation rules as one vertical sequence. */
export function MoneyFlowSeparation() {
  return (
    <section aria-labelledby="separation-title" className="py-section">
      <div className="page-container grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)] lg:gap-16">
        <div className="flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">
          <SectionIntro
            id="separation-title"
            eyebrow="Separation of steps"
            title="Paying is not the same as funding, or releasing"
            lead="Each step of the money flow is its own record, so no single message can move money from one end to the other."
            align="start"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <PartyNote Icon={ShoppingBag} title="For buyers" body="Your payment counts only once it is verified, so a page that glitches cannot mark something as paid when it was not." />
            <PartyNote Icon={Store} title="For sellers" body="A transaction shows as funded only after server-side verification, not on the strength of a message or a screenshot." />
          </div>
        </div>
        <RevealGroup as="ol" className="relative flex flex-col gap-4 border-l border-accent-border pl-8">
          {separation.map((step, index) => (
            <RevealItem as="li" key={step.title} className="relative flex flex-col gap-1.5 rounded-card border border-border bg-surface p-5 shadow-xs">
              <span className="absolute -left-[2.7rem] top-5 flex size-7 items-center justify-center rounded-full border border-accent-border bg-accent-soft text-caption font-semibold text-accent-fg">
                {index + 1}
              </span>
              <h3 className="text-body font-semibold text-fg">{step.title}</h3>
              <p className="text-body-sm text-fg-muted">{step.body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}

function PartyNote({ Icon, title, body }) {
  return (
    <div className="flex gap-3 rounded-card border border-border bg-surface-muted p-4">
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent-fg" />
      <div className="flex flex-col gap-1">
        <h3 className="flex items-center gap-1.5 text-body-sm font-semibold text-fg">
          {title}
          <CircleCheck aria-hidden="true" className="size-3.5 text-accent-fg" />
        </h3>
        <p className="text-body-sm text-fg-muted">{body}</p>
      </div>
    </div>
  )
}
