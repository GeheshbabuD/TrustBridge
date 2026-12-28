import { lazy } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Wallet } from 'lucide-react'
import { AnimatedNumber } from '@/components/motion'
import { Badge, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SceneHost } from '@/three'
import { ConceptNotice, SceneStepper, useSceneDemo } from '../../shared'
import { demoLedger, walletViews } from '../content'
import { LedgerIllustration } from './LedgerIllustration'

const LedgerScene = lazy(() => import('../scene/LedgerScene'))

/** Card hero: one navy panel holding the copy and the Ledger scene, like the wallet it describes. */
export function WalletHero() {
  const demo = useSceneDemo('buyer')

  return (
    <section aria-labelledby="wallet-title" className="py-8 sm:py-12">
      <div className="page-container">
        <div
          data-theme="dark"
          className="relative isolate grid overflow-hidden rounded-dialog bg-canvas shadow-xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(45_212_191/0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_70%_at_75%_50%,black,transparent)]"
          />
          <div className="flex flex-col items-start gap-6 p-6 sm:p-10 lg:p-14">
            <Badge variant="accent" icon={<Wallet />}>
              Digital wallet
            </Badge>
            <h1 id="wallet-title" className="text-h1 text-fg">
              One view of the money in your transactions
            </h1>
            <p className="text-body-lg text-fg-muted">
              The Digital Wallet is a planned way to see what you have paid into escrow, what has been released to you
              and what has been refunded. It is designed to sit on an append-only, double-entry ledger.
            </p>
            <ConceptNotice>
              The wallet is a product concept. There are no wallet balances, deposits, withdrawals or transfers today.
            </ConceptNotice>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link to="#ledger" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                See how the ledger works
                <ArrowRight />
              </Link>
              <Link to={ROUTES.register} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                Get started
              </Link>
            </div>
          </div>

          <div className="flex flex-col border-t border-border lg:border-t-0 lg:border-l">
            <SceneHost
              scene={LedgerScene}
              fallback={<LedgerIllustration className="size-full p-8" />}
              label="A wallet floats above a ledger journal. Debit and credit entries land in equal pairs so both columns stay level and the journal balances to zero."
              className="h-[clamp(18rem,70vw,26rem)] lg:h-[26rem]"
              sceneProps={demo.sceneProps}
              {...demo.hostProps}
            />
            <div className="flex flex-col gap-4 border-t border-border p-5 sm:p-6">
              <SceneStepper
                demo={demo}
                steps={walletViews}
                label="Wallet view"
                note="Demonstration data only. These are not real balances, and the wallet is not built."
              />
              <DemoLedger view={demo.active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Invented figures in invented units, so they cannot be read as an account or a currency. */
function DemoLedger({ view }) {
  const { balanceLabel, balance, entries } = demoLedger[view]

  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-caption font-medium text-fg-muted">{balanceLabel}</span>
        <Badge variant="warning" size="sm">
          Demonstration data
        </Badge>
      </div>
      <p className="flex items-baseline gap-2 text-fg">
        <AnimatedNumber value={balance} className="font-mono text-h3" />
        <span className="text-caption text-fg-muted">demo units</span>
      </p>
      <ul className="flex flex-col divide-y divide-border">
        {entries.map(({ label, amount }) => (
          <li key={label} className="flex items-center justify-between gap-3 py-2 text-body-sm">
            <span className="text-fg-muted">{label}</span>
            <span className="shrink-0 font-mono text-fg">{amount}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
