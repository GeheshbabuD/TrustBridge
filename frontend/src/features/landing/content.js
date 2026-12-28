import {
  BadgeCheck,
  CreditCard,
  Gauge,
  Handshake,
  History,
  KeyRound,
  ListChecks,
  LockKeyhole,
  PackageCheck,
  RefreshCw,
  Route,
  Scale,
  ScanFace,
  ShieldCheck,
  ShieldEllipsis,
  ShoppingBag,
  Store,
  UserCheck,
  Vault,
  Wallet,
} from 'lucide-react'
import { FEATURE_PAGES } from '@/constants/features'

/*
 * Homepage copy. Keep every claim accurate:
 * - no statistics, volumes, customer counts or ratings
 * - security items describe safeguards implemented in the TrustBridge backend (see backend docs:
 *   SECURITY_PLAN.md, API_DOCUMENTATION.md); add new items only when the capability exists
 * - escrow wording describes the transaction process, not legal custody, licensing or insurance
 */

/** Short safeguards strip below the hero. Platform rules, not numbers. */
export const safeguards = [
  {
    icon: ShieldCheck,
    title: 'Escrow-first payments',
    description: 'A payment is not released to the seller until the agreed conditions are met.',
  },
  {
    icon: ListChecks,
    title: 'Terms agreed upfront',
    description: 'Both parties confirm what is exchanged, the price and the release conditions.',
  },
  {
    icon: History,
    title: 'Every stage recorded',
    description: 'Each transaction moves through defined stages, with a history of status changes.',
  },
  {
    icon: Scale,
    title: 'A route for disputes',
    description: 'Either party can raise a dispute and share evidence for review.',
  },
]

/** The four-step transaction lifecycle, matching the backend transaction states. */
export const steps = [
  {
    icon: Handshake,
    title: 'Agree on the terms',
    description:
      'Buyer and seller set up the transaction: what is being exchanged, the price and the conditions for release. Both confirm before anything moves.',
  },
  {
    icon: Vault,
    title: 'Fund the escrow',
    description:
      'The buyer pays into escrow. The seller can see the transaction is funded before shipping or starting work.',
  },
  {
    icon: PackageCheck,
    title: 'Fulfil the conditions',
    description: 'The seller delivers, and the delivery is checked against the conditions both parties agreed.',
  },
  {
    icon: BadgeCheck,
    title: 'Release the funds',
    description:
      'Once the conditions are met, funds are released to the seller as agreed. If something is wrong, either party can raise a dispute first.',
  },
]

const featureDetails = {
  escrow: {
    icon: ShieldCheck,
    description: 'Payment stays in escrow until the conditions both parties agreed on are met.',
  },
  wallet: {
    icon: Wallet,
    description: 'One place to see your balance and the money moving through your transactions.',
  },
  payments: {
    icon: CreditCard,
    description: 'Fund a transaction through a guided payment flow, with every payment attempt tracked to its outcome.',
  },
  disputes: {
    icon: Scale,
    description: 'If something goes wrong, raise a dispute, add evidence and have the case reviewed before funds move.',
  },
  tracking: {
    icon: Route,
    description: 'Follow each transaction from agreement to completion, with a record of every status change.',
  },
  verification: {
    icon: ScanFace,
    description: 'Verification steps that help both sides confirm who they are dealing with.',
  },
}

/** Feature overview cards, in FEATURE_PAGES order. */
export const features = FEATURE_PAGES.map((page) => ({ ...page, ...featureDetails[page.key] }))

/** Buyer and seller pathways. Same structure and weight for both audiences. */
export const audiences = [
  {
    id: 'buyers',
    icon: ShoppingBag,
    label: 'For buyers',
    title: 'Pay with confidence',
    description:
      'Your payment goes into escrow, not straight to the seller. Payment is designed to remain in escrow until the agreed conditions are met.',
    journey: ['You fund the escrow', 'Seller delivers', 'Conditions met'],
    benefits: [
      'Review the agreed terms before you pay',
      'See the status of your transaction at every stage',
      'Raise a dispute if a delivery does not match what was agreed',
    ],
    cta: 'Start buying',
  },
  {
    id: 'sellers',
    icon: Store,
    label: 'For sellers',
    title: 'Deliver knowing the funds are committed',
    description:
      'See that the buyer has funded the escrow before you ship or start work. Funds are released to you once the agreed conditions are met.',
    journey: ['Buyer funds the escrow', 'You deliver', 'Funds released'],
    benefits: [
      'Confirm funding before you commit time or stock',
      'Release conditions agreed before work starts',
      'Evidence-based review if a dispute is raised',
    ],
    cta: 'Start selling',
  },
]

/** Account security safeguards implemented in the platform. */
export const securityItems = [
  {
    icon: KeyRound,
    title: 'Two-step verification',
    description: 'Add codes from an authenticator app to your sign-in. Administrator accounts are required to use it.',
  },
  {
    icon: ShieldEllipsis,
    title: 'Step-up checks',
    description: 'Sensitive account actions can ask for a fresh code that is valid only for that specific action.',
  },
  {
    icon: RefreshCw,
    title: 'Rotating sessions',
    description: 'Sign-in uses short-lived access tokens, and refresh tokens are replaced each time they are used.',
  },
  {
    icon: LockKeyhole,
    title: 'Hashed passwords',
    description: 'Passwords are stored only as bcrypt hashes, never as readable text.',
  },
  {
    icon: Gauge,
    title: 'Attempt limits',
    description: 'Repeated sign-in and verification attempts are rate-limited to slow down guessing.',
  },
  {
    icon: UserCheck,
    title: 'Role and ownership checks',
    description: 'Access to a record is checked against your account role and whether the record belongs to you.',
  },
]
