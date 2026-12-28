import { HOME_SECTIONS } from '@/constants/routes'
import { useSectionSpy } from '@/hooks/useSectionSpy'
import { AudiencePathways } from '../components/AudiencePathways'
import { FeatureOverview } from '../components/FeatureOverview'
import { FinalCta } from '../components/FinalCta'
import { HeroSection } from '../components/HeroSection'
import { HowItWorks } from '../components/HowItWorks'
import { SecuritySection } from '../components/SecuritySection'
import { TrustIndicators } from '../components/TrustIndicators'

// Buyers and sellers share a row on wide screens, so they cannot each be "the current section".
const SPIED_SECTIONS = [HOME_SECTIONS.howItWorks, HOME_SECTIONS.features, HOME_SECTIONS.security]

/** Public homepage at "/". Header and footer come from the public layout. */
export function HomePage() {
  useSectionSpy(SPIED_SECTIONS)

  return (
    // data-smooth-scroll: in-page anchor links scroll smoothly while this page is shown (see globals.css).
    <div data-smooth-scroll>
      <title>TrustBridge · Escrow-protected transactions for buyers and sellers</title>
      <HeroSection />
      <TrustIndicators />
      <HowItWorks />
      <FeatureOverview />
      <AudiencePathways />
      <SecuritySection />
      <FinalCta />
    </div>
  )
}
