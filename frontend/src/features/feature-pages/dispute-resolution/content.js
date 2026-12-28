/*
 * Dispute Resolution copy. Sources: backend/prisma/schema.prisma (DisputeStatus, Dispute,
 * Evidence), DATABASE_DESIGN.md (Dispute/Evidence), BACKEND_BLUEPRINT.md (TB-BE-050 DISPUTED
 * transitions, TB-BE-062 "AI cannot authorize", TB-BE-080–082, TB-BE-092 advisory assistance) and
 * AI_ARCHITECTURE.md ("human decides"). Decisions are not automated and are not legal rulings.
 */

export const stages = [
  {
    code: 'OPEN',
    name: 'Open',
    actor: 'Buyer or seller',
    body: 'A participant opens a dispute on the transaction and chooses a category. The transaction moves to Disputed, and nothing is released while the dispute is open.',
  },
  {
    code: 'UNDER_REVIEW',
    name: 'Under review',
    actor: 'TrustBridge administrator',
    body: 'An administrator, signed in with two-step verification, reviews the case and the evidence from both sides.',
  },
  {
    code: 'RESOLVED',
    name: 'Resolved',
    actor: 'TrustBridge administrator',
    body: 'The administrator records a decision and the reason for it. The transaction then continues, or moves to release or refund.',
  },
  {
    code: 'CLOSED',
    name: 'Closed',
    actor: 'Platform',
    body: 'The dispute record is closed. Any release or refund that follows is a separate, verified payment operation.',
  },
]

export const evidenceRules = [
  { title: 'Stored privately', body: 'Each file is kept under an opaque private storage key, never at a public link.', status: 'model' },
  { title: 'Fingerprinted', body: 'A SHA-256 fingerprint, size and content type are recorded, so a changed file can be detected.', status: 'model' },
  { title: 'Checked before storage', body: 'Type, size and content checks run before a file is accepted.', status: 'planned' },
  { title: 'Access is signed and audited', body: 'Files are opened only through short-lived signed access, and every access is recorded.', status: 'planned' },
]

export const preparation = {
  buyer: {
    label: 'If you are the buyer',
    items: [
      'Photos or files showing what you received',
      'Correspondence about the agreed conditions',
      'A clear description of what does not match',
    ],
  },
  seller: {
    label: 'If you are the seller',
    items: [
      'Proof of shipping or delivery',
      'Records of the work against the agreed conditions',
      'Correspondence with the buyer',
    ],
  },
}

export const capabilities = [
  {
    title: 'Dispute and evidence records',
    detail: 'Disputes with category, status, resolution and reviewer; evidence metadata with a private storage key and SHA-256 fingerprint.',
    status: 'model',
  },
  {
    title: 'Opening and resolving disputes',
    detail: 'Participants open disputes; an administrator with two-step verification resolves them with a recorded reason.',
    status: 'planned',
  },
  {
    title: 'Private evidence storage with signed access',
    detail: 'Upload checks, private storage and audited, signed access to files.',
    status: 'planned',
  },
  {
    title: 'Coordination with release and refund',
    detail: 'The decision comes first; any release or refund is a separate, verified operation.',
    status: 'planned',
  },
  {
    title: 'Advisory dispute summaries',
    detail: 'Optional automated summaries or missing-evidence suggestions for the reviewer. Advisory only; a person decides.',
    status: 'planned',
  },
  {
    title: 'Automated or legally binding decisions',
    detail: 'Decisions are made by people and are platform decisions, not legal rulings.',
    status: 'excluded',
  },
]
