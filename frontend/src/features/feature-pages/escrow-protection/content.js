/*
 * Escrow Protection copy. Sources: backend/docs/BACKEND_BLUEPRINT.md (TB-BE-050 transaction state
 * machine, TB-BE-061 funding records, TB-BE-062 release/refund authorization) and
 * DATABASE_DESIGN.md ("Financial workflow separation"). Escrow status is an internal record and
 * does not establish legal custody.
 */
import { BadgeCheck, LockKeyhole, Vault } from 'lucide-react'

/** The three moments the Vault scene shows, with words for each so the scene is never required. */
export const heroPhases = [
  {
    key: 'funded',
    label: 'Funded',
    Icon: LockKeyhole,
    description: 'The payment is recorded in escrow. The lock rings keep turning: nothing can be released yet.',
  },
  {
    key: 'conditions',
    label: 'Conditions met',
    Icon: BadgeCheck,
    description: 'The agreed conditions are met. The rings align and the checkpoint arms, ready for an authorized release.',
  },
  {
    key: 'released',
    label: 'Released',
    Icon: Vault,
    description: 'Release has been authorized. The vault opens and the transaction moves on to the seller’s payout.',
  },
]

/** Transaction states and permitted next states, as designed in TB-BE-050 (not yet enforced). */
export const lifecycle = [
  {
    code: 'CREATED',
    name: 'Created',
    path: 'main',
    summary: 'One party sets up the transaction: what is being exchanged, the price and the conditions for release.',
    actor: 'The other party accepts or declines. The transaction can also be cancelled.',
    next: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  },
  {
    code: 'ACCEPTED',
    name: 'Accepted',
    path: 'main',
    summary: 'Both parties have agreed to the same terms and release conditions.',
    actor: 'The transaction moves on to payment.',
    next: ['AWAITING_PAYMENT'],
  },
  {
    code: 'AWAITING_PAYMENT',
    name: 'Awaiting payment',
    path: 'main',
    summary: 'The transaction is waiting for the buyer to pay into escrow.',
    actor: 'The buyer pays, or the transaction is cancelled before funding.',
    next: ['FUNDED', 'CANCELLED'],
  },
  {
    code: 'FUNDED',
    name: 'Funded',
    path: 'main',
    summary:
      'The payment is recorded in escrow. Funding is recorded only after the payment provider’s capture has been verified by the server.',
    actor: 'The seller starts work, or a dispute or refund is raised.',
    next: ['IN_PROGRESS', 'DISPUTED', 'REFUND_PENDING'],
  },
  {
    code: 'IN_PROGRESS',
    name: 'In progress',
    path: 'main',
    summary: 'The seller is fulfilling the order or carrying out the work.',
    actor: 'The seller delivers, or either party raises a dispute.',
    next: ['DELIVERED', 'DISPUTED'],
  },
  {
    code: 'DELIVERED',
    name: 'Delivered',
    path: 'main',
    summary: 'The delivery has been marked complete and is checked against the agreed conditions.',
    actor: 'The buyer confirms, or either party raises a dispute.',
    next: ['RELEASE_PENDING', 'DISPUTED'],
  },
  {
    code: 'RELEASE_PENDING',
    name: 'Release pending',
    path: 'main',
    summary:
      'Release has been authorized, by the buyer’s confirmation or a reviewed dispute resolution, and the payout to the seller is being completed.',
    actor: 'Completes only after the provider payout is verified.',
    next: ['COMPLETED'],
  },
  {
    code: 'COMPLETED',
    name: 'Completed',
    path: 'main',
    summary: 'The payout to the seller has been verified. The transaction is closed.',
    actor: 'Final state.',
    next: [],
  },
  {
    code: 'DISPUTED',
    name: 'Disputed',
    path: 'exception',
    summary: 'A party has raised a dispute. Nothing is released while it is being reviewed.',
    actor: 'Leaves this state only through an authorized dispute resolution.',
    next: ['IN_PROGRESS', 'RELEASE_PENDING', 'REFUND_PENDING'],
  },
  {
    code: 'REFUND_PENDING',
    name: 'Refund pending',
    path: 'exception',
    summary: 'A refund to the buyer has been authorized and is being completed.',
    actor: 'Completes only after the refund is verified.',
    next: ['REFUNDED'],
  },
  {
    code: 'REFUNDED',
    name: 'Refunded',
    path: 'exception',
    summary: 'The refund to the buyer has been verified. The transaction is closed.',
    actor: 'Final state.',
    next: [],
  },
  {
    code: 'CANCELLED',
    name: 'Cancelled',
    path: 'exception',
    summary: 'The transaction was cancelled before it was funded.',
    actor: 'Final state.',
    next: [],
  },
  {
    code: 'REJECTED',
    name: 'Rejected',
    path: 'exception',
    summary: 'The other party declined the proposed terms.',
    actor: 'Final state.',
    next: [],
  },
]

export const lifecycleByCode = Object.fromEntries(lifecycle.map((state) => [state.code, state]))

/** What each party does at each stage. Same rows for both, so neither side reads as secondary. */
export const partyStages = [
  {
    stage: 'Before funding',
    buyer: 'Review what you are buying, the price and exactly what has to happen before release.',
    seller: 'Set out what you will deliver and the conditions for being paid.',
  },
  {
    stage: 'While in escrow',
    buyer: 'Your payment is recorded as funded and is not released to the seller.',
    seller: 'See that the transaction is funded before you ship or start work.',
  },
  {
    stage: 'At release',
    buyer: 'Confirm the delivery, or raise a dispute if it does not match what was agreed.',
    seller: 'Release follows the buyer’s confirmation or a reviewed dispute decision.',
  },
]

export const capabilities = [
  {
    title: 'Transaction and escrow records',
    detail: 'Transactions, participants and one escrow record per transaction, with balances in integer minor units.',
    status: 'model',
  },
  {
    title: 'Transaction status vocabulary',
    detail: 'The thirteen statuses shown in the lifecycle above exist in the database schema.',
    status: 'model',
  },
  {
    title: 'Enforced state machine',
    detail: 'Rejecting any transition outside the designed graph, with a recorded history of every change.',
    status: 'planned',
  },
  {
    title: 'Release and refund authorization',
    detail: 'Only the buyer’s confirmation or a reviewed dispute resolution can authorize a release, per policy.',
    status: 'planned',
  },
  {
    title: 'Payouts and refunds through a provider',
    detail: 'Separate, verified operations after authorization. No payment provider is integrated yet.',
    status: 'planned',
  },
  {
    title: 'Legal custody, insurance or guarantees',
    detail: 'Escrow status is an internal workflow record. It does not establish legal custody, and funds are not insured or guaranteed.',
    status: 'excluded',
  },
]
