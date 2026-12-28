import { HOME_SECTIONS, homeSectionPath } from '@/constants/routes'

/** Primary navigation: homepage sections, reachable from every public route. */
export const primaryNav = [
  { label: 'Features', to: homeSectionPath(HOME_SECTIONS.features) },
  { label: 'How it works', to: homeSectionPath(HOME_SECTIONS.howItWorks) },
  { label: 'For buyers', to: homeSectionPath(HOME_SECTIONS.buyers) },
  { label: 'For sellers', to: homeSectionPath(HOME_SECTIONS.sellers) },
  { label: 'Security', to: homeSectionPath(HOME_SECTIONS.security) },
]
