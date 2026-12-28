/*
 * Secure Payments copy. Sources: backend/prisma/schema.prisma (PaymentAttemptStatus),
 * DATABASE_DESIGN.md (PaymentAttempt, WebhookEvent, IdempotencyOperation, "Financial workflow
 * separation") and BACKEND_BLUEPRINT.md (TB-BE-070–075). No payment provider is selected or
 * integrated; nothing here processes payments today.
 */

/** The story the tunnel scene tells: one failed attempt, a retry, then a capture. Simulated. */
export const paymentJourney = [
  { key: 'created', label: 'Created', description: 'An attempt is recorded with its amount, currency and an idempotency key.' },
  { key: 'pending', label: 'Pending', description: 'The attempt waits for a verified outcome from the payment provider.' },
  { key: 'failed', label: 'Failed', description: 'The provider reports a failure. The attempt keeps a safe failure code, and the transaction itself does not change.' },
  { key: 'retry', label: 'Retry', description: 'A new attempt starts for the same transaction. Its own idempotency key stops it being counted twice.' },
  { key: 'captured', label: 'Captured', description: 'The server verifies the provider’s capture. Only then could escrow be recorded as funded.' },
]

export const attemptStates = [
  {
    code: 'CREATED',
    name: 'Created',
    tone: 'neutral',
    meaning: 'The attempt is recorded with its amount, currency and an idempotency key.',
  },
  {
    code: 'PENDING',
    name: 'Pending',
    tone: 'info',
    meaning: 'Waiting for a verified outcome from the payment provider.',
  },
  {
    code: 'CAPTURED',
    name: 'Captured',
    tone: 'success',
    meaning: 'The provider’s capture has been verified by the server. Only then can escrow be recorded as funded.',
  },
  {
    code: 'FAILED',
    name: 'Failed',
    tone: 'danger',
    meaning: 'The provider reported a failure. A safe failure code is stored, never card details.',
  },
  {
    code: 'CANCELLED',
    name: 'Cancelled',
    tone: 'neutral',
    meaning: 'The attempt was cancelled before it completed.',
  },
]

export const principles = [
  {
    title: 'Orders are created by the server',
    body: 'Each payment order is created server-side for a specific transaction, never assembled in the browser.',
    span: 'lg:col-span-2',
  },
  {
    title: 'A browser “success” is not trusted',
    body: 'A payment counts only after the server verifies the provider’s signature or a verified webhook, whatever the payment page says.',
    span: '',
  },
  {
    title: 'Webhooks are signed, stored, then acknowledged',
    body: 'Provider notifications are checked for signature and replay, written to a durable inbox, and acknowledged only after that.',
    span: '',
  },
  {
    title: 'Duplicates are recognised',
    body: 'Idempotency keys and unique provider event IDs mean a retried request or a repeated notification cannot be counted twice.',
    span: 'lg:col-span-2',
  },
  {
    title: 'No card data',
    body: 'The data model stores provider references and outcomes only. Card numbers and security codes are never stored.',
    span: '',
  },
  {
    title: 'Failures are recorded safely',
    body: 'Failed attempts keep a safe failure code and redacted, bounded references instead of raw provider payloads.',
    span: 'lg:col-span-2',
  },
]

/** Verbatim structure of the design's "Financial workflow separation" rules. */
export const separation = [
  { title: 'Creating a payment is not funding escrow', body: 'Opening a payment order or attempt does not mark anything as funded.' },
  { title: 'Capture must be verified', body: 'A provider capture is trusted only after server verification or a verified, durably stored webhook.' },
  { title: 'Escrow funding is an internal record', body: 'The escrow ledger entry and status are internal accounting, not legal custody.' },
  { title: 'Authorizing release or refund is a policy decision', body: 'It records approval only. No money moves at this step.' },
  { title: 'Payout and refund are separate operations', body: 'Each is an idempotent operation with the provider; a transaction completes only after a verified result.' },
  { title: 'Reconciliation catches mismatches', body: 'Provider events, attempts, journals and transaction states are compared; mismatches go to review, and ledger entries are never silently rewritten.' },
]

export const capabilities = [
  {
    title: 'Payment attempt, webhook inbox and idempotency records',
    detail: 'Attempt states, provider-neutral references, a durable webhook inbox and scoped idempotency keys exist in the schema.',
    status: 'model',
  },
  {
    title: 'Payment provider integration',
    detail: 'No provider has been selected or integrated. Provider eligibility is still being evaluated.',
    status: 'planned',
  },
  {
    title: 'Server-side orders and signature verification',
    detail: 'Creating orders on the server and verifying provider signatures before trusting any result.',
    status: 'planned',
  },
  {
    title: 'Signed webhook processing',
    detail: 'Signature and replay checks, durable inbox processing and safe retries.',
    status: 'planned',
  },
  {
    title: 'Financial reconciliation',
    detail: 'Comparing provider records with attempts, journals and transaction states.',
    status: 'planned',
  },
  {
    title: 'Storing card details',
    detail: 'TrustBridge’s design never stores card numbers or security codes.',
    status: 'excluded',
  },
]
