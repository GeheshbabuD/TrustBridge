/*
 * Capability status vocabulary for the feature pages. Every capability shown on a feature page
 * carries exactly one of these, so visitors can tell product concepts from built functionality.
 * Assign statuses only from the backend's documented progress (backend/docs/PROGRESS_REPORT.md,
 * BACKEND_BLUEPRINT.md); update them as the roadmap moves.
 */
export const CAPABILITY_STATUS = Object.freeze({
  built: Object.freeze({
    label: 'Built in backend',
    badge: 'accent',
    description: 'Code and tests exist in the TrustBridge backend. Not yet available in the web app.',
  }),
  model: Object.freeze({
    label: 'Data model',
    badge: 'info',
    description: 'Defined in the database schema. The behaviour around it is not built yet.',
  }),
  planned: Object.freeze({
    label: 'Planned',
    badge: 'neutral',
    description: 'On the backend roadmap. Not built yet.',
  }),
  concept: Object.freeze({
    label: 'Product concept',
    badge: 'warning',
    description: 'Described here as a product direction. Not yet designed in the backend.',
  }),
  excluded: Object.freeze({
    label: 'Not offered',
    badge: 'danger',
    description: 'Not part of TrustBridge.',
  }),
})

/** Shown with every capability list. */
export const STATUS_AS_OF = 'Based on the backend’s documented progress, November 2026.'
