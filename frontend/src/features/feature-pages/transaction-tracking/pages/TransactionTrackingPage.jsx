import { CapabilityStatus, FeatureCta, FeatureSubnav, NextFeature } from '../../shared'
import { HistoryExplorer, RecordTypes, TrackingSwimlane } from '../components/TrackingSections'
import { TrackingHero } from '../components/TrackingHero'
import { capabilities } from '../content'

/** /features/tracking: overlay ribbon hero, milestone rail, record types, buyer/seller swimlane. */
export function TransactionTrackingPage() {
  return (
    <div data-smooth-scroll>
      <title>Transaction tracking · TrustBridge</title>
      <FeatureSubnav current="tracking" />
      <TrackingHero />
      <HistoryExplorer />
      <RecordTypes />
      <TrackingSwimlane />
      <CapabilityStatus featureTitle="Transaction tracking" items={capabilities} className="border-t border-border bg-surface-muted" />
      <FeatureCta
        tone="soft"
        title="One shared history, no guesswork"
        body="Create an account to be ready when tracking launches. One account works for buying and selling."
      />
      <NextFeature current="tracking" />
    </div>
  )
}
