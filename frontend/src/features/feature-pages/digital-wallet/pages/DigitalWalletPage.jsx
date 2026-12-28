import { CapabilityStatus, FeatureCta, FeatureSubnav, NextFeature } from '../../shared'
import { WalletBoundaries } from '../components/WalletBoundaries'
import { WalletHero } from '../components/WalletHero'
import { WalletLedger } from '../components/WalletLedger'
import { WalletViews } from '../components/WalletViews'
import { capabilities } from '../content'

/** /features/wallet: navy card hero, ledger explainer, buyer/seller views, explicit boundaries. */
export function DigitalWalletPage() {
  return (
    <div data-smooth-scroll>
      <title>Digital wallet · TrustBridge</title>
      <FeatureSubnav current="wallet" />
      <WalletHero />
      <WalletLedger />
      <WalletViews />
      <WalletBoundaries />
      <CapabilityStatus featureTitle="The digital wallet" items={capabilities} className="border-t border-border" />
      <FeatureCta
        tone="plain"
        title="Money that is always accounted for"
        body="Create an account to follow TrustBridge as the ledger and wallet are built. One account works for buying and selling."
      />
      <NextFeature current="wallet" />
    </div>
  )
}
