import { CapabilityStatus, FeatureCta, FeatureSubnav, NextFeature } from '../../shared'
import { PaymentsHero } from '../components/PaymentsHero'
import { AttemptStates, MoneyFlowSeparation, VerificationPrinciples } from '../components/PaymentsSections'
import { capabilities } from '../content'

/** /features/payments: dark pipeline hero, attempt states, verification bento, separated steps. */
export function SecurePaymentsPage() {
  return (
    <div data-smooth-scroll>
      <title>Secure payments · TrustBridge</title>
      <FeatureSubnav current="payments" />
      <PaymentsHero />
      <AttemptStates />
      <VerificationPrinciples />
      <MoneyFlowSeparation />
      <CapabilityStatus featureTitle="Secure payments" items={capabilities} className="border-t border-border bg-surface-muted" />
      <FeatureCta
        tone="navy"
        title="Payments that count only when they are real"
        body="Create an account to be ready when payments into escrow launch. One account works for buying and selling."
      />
      <NextFeature current="payments" />
    </div>
  )
}
