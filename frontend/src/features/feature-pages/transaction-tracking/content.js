/*
 * Transaction Tracking copy. Sources: DATABASE_DESIGN.md (TransactionStatusHistory: previous and
 * new status, optional actor, reason, timestamp, version; Notification; AuditLog), TB-BE-050
 * ("persist actor/reason/from/to history"), TB-BE-053 (owner history), TB-BE-110 (notifications)
 * and BLOCKCHAIN_ARCHITECTURE.md (optional, unselected tamper-evidence layer).
 */

/** Main-path milestones. `from` follows the designed state machine. */
export const milestones = [
  { code: 'CREATED', name: 'Created', from: null, meaning: 'The transaction and its terms are set up.' },
  { code: 'ACCEPTED', name: 'Accepted', from: 'CREATED', meaning: 'The other party agrees to the terms.' },
  { code: 'AWAITING_PAYMENT', name: 'Awaiting payment', from: 'ACCEPTED', meaning: 'Waiting for the buyer to pay into escrow.' },
  { code: 'FUNDED', name: 'Funded', from: 'AWAITING_PAYMENT', meaning: 'A verified payment is recorded in escrow.' },
  { code: 'IN_PROGRESS', name: 'In progress', from: 'FUNDED', meaning: 'The seller is fulfilling the order or work.' },
  { code: 'DELIVERED', name: 'Delivered', from: 'IN_PROGRESS', meaning: 'The delivery is marked complete for review.' },
  { code: 'RELEASE_PENDING', name: 'Release pending', from: 'DELIVERED', meaning: 'Release is authorized; the payout is being completed.' },
  { code: 'COMPLETED', name: 'Completed', from: 'RELEASE_PENDING', meaning: 'The payout is verified and the transaction is closed.' },
]

export const recordTypes = [
  {
    title: 'Status history',
    body: 'One record for every status change: the previous and new status, who or what made the change, an optional reason, the time and a version number.',
    fields: ['Previous status', 'New status', 'Changed by', 'Reason', 'Time', 'Version'],
  },
  {
    title: 'Notifications',
    body: 'Messages to a recipient with a type, title, optional message and read state. Duplicates are prevented, and notifications never contain credentials or evidence.',
    fields: ['Recipient', 'Type', 'Title', 'Message', 'Read at'],
  },
  {
    title: 'Audit log',
    body: 'Who did what, to which record, under which request. Designed to be append-only: entries are added, never changed.',
    fields: ['Actor', 'Action', 'Record', 'Request ID', 'Time'],
  },
]

/** Swimlane phases: what each side does, and the status change it produces. */
export const lanes = [
  { phase: 'Agree', buyer: 'Reviews and accepts the terms', status: 'Created → Accepted', seller: 'Sets out what will be delivered' },
  { phase: 'Fund', buyer: 'Pays into escrow', status: 'Awaiting payment → Funded', seller: 'Sees that the transaction is funded' },
  { phase: 'Deliver', buyer: 'Reviews the delivery', status: 'In progress → Delivered', seller: 'Delivers against the conditions' },
  { phase: 'Release', buyer: 'Confirms, or raises a dispute', status: 'Release pending → Completed', seller: 'Receives the payout once verified' },
]

export const capabilities = [
  {
    title: 'Status history records',
    detail: 'One record per status change with previous and new status, actor, reason, time and version.',
    status: 'model',
  },
  {
    title: 'Notification and audit records',
    detail: 'Recipient-owned notifications with de-duplication, and an audit log of actions.',
    status: 'model',
  },
  {
    title: 'Transaction history for participants',
    detail: 'Paginated history that only the transaction’s own participants can read.',
    status: 'planned',
  },
  {
    title: 'Notifications and preferences',
    detail: 'In-app notifications for status changes, with email delivery as a later addition.',
    status: 'planned',
  },
  {
    title: 'Optional tamper-evidence on a blockchain',
    detail: 'Under evaluation as an optional extra record of important events. No network has been chosen; no personal or payment data would go on-chain.',
    status: 'planned',
  },
]
