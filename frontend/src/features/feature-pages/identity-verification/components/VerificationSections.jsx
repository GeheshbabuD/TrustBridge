import { CircleSlash, ShoppingBag, Store } from 'lucide-react'
import { Reveal, RevealGroup, RevealItem } from '@/components/motion'
import { Alert } from '@/components/ui'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { cn } from '@/utils/cn'
import { SectionIntro, StatusBadge } from '../../shared'
import { layers, notIncluded, totpSteps } from '../content'

/** The three verification layers as an offset stack, with the production-readiness warning. */
export function VerificationLayers() {
  return (
    <section id="layers" tabIndex={-1} aria-labelledby="layers-title" className="scroll-mt-16 border-y border-border bg-surface-muted py-section focus:outline-none">
      <div className="page-container grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <SectionIntro
            id="layers-title"
            eyebrow="Layers of verification"
            title="Each layer covers the one before"
            lead="A stolen password alone is not enough to sign in to an account with two-step verification turned on."
            align="start"
          />
          <Alert variant="warning" role={undefined} title="Not production-ready">
            These layers are implemented and tested in the backend, but production key management, database concurrency
            testing, account-recovery governance and a security review are still outstanding.
          </Alert>
        </div>

        <RevealGroup as="ol" className="flex flex-col">
          {layers.map((layer, index) => (
            <RevealItem
              as="li"
              key={layer.key}
              className={cn(
                'relative flex flex-col gap-3 rounded-card border border-border bg-surface p-6 shadow-md',
                index > 0 && '-mt-3',
                index === 1 && 'sm:ml-6',
                index === 2 && 'sm:ml-12',
              )}
              style={{ zIndex: layers.length - index }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-overline uppercase text-accent-fg">
                  Layer {index + 1} · {layer.kind}
                </span>
                <StatusBadge status="built" />
              </div>
              <h3 className="text-h4 text-fg">{layer.title}</h3>
              <p className="text-body-sm text-fg-muted">{layer.body}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}

/** How authenticator codes work: an illustrative countdown ring beside the setup steps. */
export function TotpExplainer() {
  const reducedMotion = usePrefersReducedMotion()
  const radius = 54
  const circumference = 2 * Math.PI * radius

  return (
    <section aria-labelledby="totp-title" className="py-section">
      <div className="page-container grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16">
        <Reveal variant="scale" aria-hidden="true" className="mx-auto flex w-full max-w-xs flex-col items-center gap-5 rounded-dialog border border-border bg-surface p-8 shadow-lg">
          <span className="text-caption font-semibold uppercase tracking-wide text-fg-subtle">Authenticator app</span>
          <div className="relative size-40">
            <svg viewBox="0 0 128 128" className="size-full -rotate-90">
              <circle cx="64" cy="64" r={radius} fill="none" className="stroke-surface-muted" strokeWidth="8" />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                className="stroke-accent"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={reducedMotion ? circumference * 0.4 : 0}
              >
                {!reducedMotion && (
                  <animate attributeName="stroke-dashoffset" from="0" to={circumference} dur="30s" repeatCount="indefinite" />
                )}
              </circle>
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-mono text-h3 tracking-[0.2em] text-fg">••• •••</span>
          </div>
          <span className="text-center text-caption text-fg-subtle">Illustration. Codes come from your own app, never from this page.</span>
        </Reveal>

        <div className="flex flex-col gap-8">
          <SectionIntro
            id="totp-title"
            eyebrow="Authenticator codes"
            title="A new code every 30 seconds"
            lead="Two-step verification uses time-based one-time codes, the same standard most authenticator apps support."
            align="start"
          />
          <RevealGroup as="ol" className="flex flex-col gap-4">
            {totpSteps.map((step, index) => (
              <RevealItem as="li" key={step.title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-body-sm font-semibold text-on-primary">
                  {index + 1}
                </span>
                <div className="flex flex-col gap-1 pt-1">
                  <h3 className="text-body font-semibold text-fg">{step.title}</h3>
                  <p className="text-body-sm text-fg-muted">{step.body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  )
}

/** What identity verification does not include, so no one assumes more than exists. */
export function VerificationBoundaries() {
  return (
    <section aria-labelledby="not-included-title" className="pb-section">
      <div className="page-container grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <SectionIntro
            id="not-included-title"
            eyebrow="Not included yet"
            title="What identity verification does not do"
            lead="Verifying who a buyer or seller is in the real world is a product concept. None of the following exist in TrustBridge today."
            align="start"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <SideNote Icon={ShoppingBag} title="For buyers" body="Two-step verification protects your own account; it does not confirm the seller’s identity." />
            <SideNote Icon={Store} title="For sellers" body="Step-up checks protect sensitive actions on your account; they do not vet the buyer." />
          </div>
        </div>
        <RevealGroup as="ul" className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
          {notIncluded.map((item) => (
            <RevealItem as="li" key={item} className="flex items-start gap-3 p-4">
              <CircleSlash aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-fg-subtle" />
              <span className="flex-1 text-body-sm text-fg">{item}</span>
              <StatusBadge status="concept" />
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}

function SideNote({ Icon, title, body }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-card border border-border bg-surface-muted p-4">
      <h3 className="flex items-center gap-2 text-body-sm font-semibold text-fg [&_svg]:size-4 [&_svg]:text-accent-fg">
        <Icon aria-hidden="true" />
        {title}
      </h3>
      <p className="text-body-sm text-fg-muted">{body}</p>
    </div>
  )
}
