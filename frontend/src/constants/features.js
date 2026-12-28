/**
 * The six public feature pages. Each maps to a module in src/features/feature-pages/, which will
 * provide the page's own design and 3D scene in a later phase.
 */
export const FEATURE_PAGES = Object.freeze([
  Object.freeze({ key: 'escrow', path: '/features/escrow', title: 'Escrow protection', module: 'escrow-protection' }),
  Object.freeze({ key: 'wallet', path: '/features/wallet', title: 'Digital wallet', module: 'digital-wallet' }),
  Object.freeze({ key: 'payments', path: '/features/payments', title: 'Secure payments', module: 'secure-payments' }),
  Object.freeze({ key: 'disputes', path: '/features/disputes', title: 'Dispute resolution', module: 'dispute-resolution' }),
  Object.freeze({ key: 'tracking', path: '/features/tracking', title: 'Transaction tracking', module: 'transaction-tracking' }),
  Object.freeze({
    key: 'verification',
    path: '/features/verification',
    title: 'Identity verification',
    module: 'identity-verification',
  }),
])
