/*
 * Digital Wallet copy. The wallet is a product concept: the backend has no wallet, stored
 * balance, deposit, withdrawal or transfer functionality. What exists is the ledger design
 * (backend/docs/DATABASE_DESIGN.md: append-only double-entry journals, positive integer amounts in
 * minor units with a currency code, zero-sum journals, compensating corrections; enforcement is
 * TB-BE-060, pending).
 */
import { ShoppingBag, Store } from 'lucide-react'

/** The two sides of the hero scene. */
export const walletViews = [
  {
    key: 'buyer',
    label: 'Buyer view',
    Icon: ShoppingBag,
    description: 'What you have paid into escrow, order by order. Each line would trace back to its ledger journal.',
  },
  {
    key: 'seller',
    label: 'Seller view',
    Icon: Store,
    description: 'What has been released to you, and what is funded and waiting for your delivery.',
  },
]

/**
 * Invented for the hero demonstration and always labelled as such. "Demo units" are deliberately
 * not a currency: nothing here is a balance, an order or a payment.
 */
export const demoLedger = {
  buyer: {
    balanceLabel: 'Example: paid into escrow',
    balance: 2400,
    entries: [
      { label: 'Demo order A', amount: '1,500' },
      { label: 'Demo order B', amount: '900' },
    ],
  },
  seller: {
    balanceLabel: 'Example: released to you',
    balance: 1500,
    entries: [
      { label: 'Demo order A, released', amount: '1,500' },
      { label: 'Demo order B, awaiting delivery', amount: '900' },
    ],
  },
}

export const ledgerViews = [
  { value: 'record', label: 'Recording a movement' },
  { value: 'correct', label: 'Correcting a mistake' },
  { value: 'format', label: 'How amounts are stored' },
]

/** Concept views per party. Nothing here is built; shown so each side can see the intent. */
export const perspectives = {
  buyer: {
    label: 'As a buyer',
    rows: [
      'Payments you have made into escrow, grouped by transaction',
      'Refunds returned to you after a cancellation or a dispute',
      'Each line traced back to its transaction and ledger journal',
    ],
  },
  seller: {
    label: 'As a seller',
    rows: [
      'Funded transactions waiting for your delivery',
      'Releases authorized for you and payouts in progress',
      'Completed payouts, each traced to its transaction',
    ],
  },
}

export const notOffered = [
  { title: 'A spendable stored balance', detail: 'Money is not held in a TrustBridge account you can spend from.' },
  { title: 'Deposits or top-ups', detail: 'There is no way to add money outside a transaction.' },
  { title: 'Withdrawals', detail: 'There is no withdrawal to a bank account or card.' },
  { title: 'Transfers between users', detail: 'Money does not move between accounts outside the escrow process.' },
  { title: 'Interest or returns', detail: 'Nothing earns interest, yield or rewards.' },
]

export const capabilities = [
  {
    title: 'Ledger accounts, journals and entries',
    detail: 'A ledger account per transaction and currency, journals of entries, and debit or credit direction per entry.',
    status: 'model',
  },
  {
    title: 'Positive amounts and non-negative escrow balances',
    detail: 'Enforced by database checks on the stored records.',
    status: 'model',
  },
  {
    title: 'Balanced, append-only journals',
    detail: 'Journals that always balance to zero, with corrections only through compensating journals.',
    status: 'planned',
  },
  {
    title: 'Wallet views for buyers and sellers',
    detail: 'The views described on this page. Not yet designed in the backend.',
    status: 'concept',
  },
  {
    title: 'Payouts and refunds',
    detail: 'Separate, verified operations with a payment provider. Mock-only until a provider is integrated.',
    status: 'planned',
  },
  {
    title: 'Stored balances, deposits, withdrawals and transfers',
    detail: 'TrustBridge does not offer any of these.',
    status: 'excluded',
  },
]
