import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui'

// Each line is true of the backend today. Do not add claims here that it does not implement.
const assurances = [
  { Icon: LockKeyhole, title: 'Passwords stay private', body: 'Stored only as bcrypt hashes, never as readable text.' },
  { Icon: KeyRound, title: 'Two-step verification', body: 'Add codes from an authenticator app to your sign-in.' },
  { Icon: ShieldCheck, title: 'Sessions you control', body: 'Changing your password signs out every device.' },
]

/**
 * Layout for the signed-out screens: a navy brand panel beside the form card. The panel appears
 * from the lg breakpoint; smaller screens get the form first, with nothing to scroll past.
 */
export function AuthShell({ title, description, children, footer }) {
  return (
    <section aria-labelledby="auth-title" className="page-container py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-5xl items-stretch gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <aside
          data-theme="dark"
          className="relative isolate hidden flex-col justify-between gap-10 overflow-hidden rounded-dialog bg-canvas p-10 shadow-xl lg:flex"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_20%_0%,rgb(45_212_191/0.16),transparent_70%)]"
          />
          <div className="flex flex-col gap-3">
            <p className="text-overline uppercase text-accent-fg">TrustBridge</p>
            <p className="text-h3 text-fg">The secure bridge between buyers and sellers</p>
          </div>
          <ul className="flex flex-col gap-5">
            {assurances.map(({ Icon, title: heading, body }) => (
              <li key={heading} className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-fg [&_svg]:size-4">
                  <Icon aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-body-sm font-semibold text-fg">{heading}</span>
                  <span className="text-body-sm text-fg-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <Card variant="elevated" padding="lg" className="gap-6">
          <div className="flex flex-col gap-2">
            <h1 id="auth-title" className="text-h2 text-fg">
              {title}
            </h1>
            {description && <p className="text-body text-fg-muted">{description}</p>}
          </div>
          {children}
          {footer && <div className="border-t border-border pt-5 text-body-sm text-fg-muted">{footer}</div>}
        </Card>
      </div>
    </section>
  )
}
