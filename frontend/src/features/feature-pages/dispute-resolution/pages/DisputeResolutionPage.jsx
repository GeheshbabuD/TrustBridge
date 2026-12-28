import { CapabilityStatus, FeatureCta, FeatureSubnav, NextFeature } from '../../shared'
import { DisputeProcess, EvidenceHandling, HumanDecision, PrepareCase } from '../components/DisputeSections'
import { DisputesHero } from '../components/DisputesHero'
import { capabilities } from '../content'

/** /features/disputes: mirrored Balance hero, zig-zag process, evidence, who decides, preparation. */
export function DisputeResolutionPage() {
  return (
    <div data-smooth-scroll>
      <title>Dispute resolution · TrustBridge</title>
      <FeatureSubnav current="disputes" />
      <DisputesHero />
      <DisputeProcess />
      <EvidenceHandling />
      <HumanDecision />
      <PrepareCase />
      <CapabilityStatus featureTitle="Dispute resolution" items={capabilities} className="border-t border-border bg-surface-muted" />
      <FeatureCta
        tone="plain"
        title="A fair process for both sides"
        body="Create an account to be ready when disputes and escrow launch. One account works for buying and selling."
      />
      <NextFeature current="disputes" />
    </div>
  )
}
