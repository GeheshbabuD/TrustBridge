import { CapabilityStatus, FeatureCta, FeatureSubnav, NextFeature } from '../../shared'
import { EscrowHero } from '../components/EscrowHero'
import { EscrowLifecycle } from '../components/EscrowLifecycle'
import { EscrowMeaning } from '../components/EscrowMeaning'
import { EscrowParties } from '../components/EscrowParties'
import { capabilities } from '../content'

/** /features/escrow: split hero with the Vault, an interactive lifecycle, both parties, limits. */
export function EscrowProtectionPage() {
  return (
    <div data-smooth-scroll>
      <title>Escrow protection · TrustBridge</title>
      <FeatureSubnav current="escrow" />
      <EscrowHero />
      <EscrowLifecycle />
      <EscrowParties />
      <EscrowMeaning />
      <CapabilityStatus featureTitle="Escrow protection" items={capabilities} className="border-t border-border bg-surface-muted" />
      <FeatureCta
        tone="soft"
        title="Agree the conditions once. Let escrow hold everyone to them."
        body="Create an account to be ready when escrow transactions launch. One account works for buying and selling."
      />
      <NextFeature current="escrow" />
    </div>
  )
}
