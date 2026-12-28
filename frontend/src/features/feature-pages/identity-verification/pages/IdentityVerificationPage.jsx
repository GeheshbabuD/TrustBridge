import { CapabilityStatus, FeatureCta, FeatureSubnav, NextFeature } from '../../shared'
import { TotpExplainer, VerificationBoundaries, VerificationLayers } from '../components/VerificationSections'
import { VerificationHero } from '../components/VerificationHero'
import { capabilities } from '../content'

/** /features/verification: circular Shield hero, layered stack, code explainer, boundaries. */
export function IdentityVerificationPage() {
  return (
    <div data-smooth-scroll>
      <title>Identity verification · TrustBridge</title>
      <FeatureSubnav current="verification" />
      <VerificationHero />
      <VerificationLayers />
      <TotpExplainer />
      <VerificationBoundaries />
      <CapabilityStatus featureTitle="Identity verification" items={capabilities} className="border-t border-border bg-surface-muted" />
      <FeatureCta
        tone="navy"
        title="Protection that starts with your own account"
        body="Create an account to be ready when sign-in and two-step verification open. One account works for buying and selling."
      />
      <NextFeature current="verification" />
    </div>
  )
}
