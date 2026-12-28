import { createBrowserRouter } from 'react-router'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { FEATURE_PAGES } from '@/constants/features'
import { ROUTES } from '@/constants/routes'
import { GuestRoute } from '@/features/auth/components/RouteGuards'
import { HomePage } from '@/features/landing'
import { NotFoundPage } from './NotFoundPage'
import { PlannedRoutePage } from './PlannedRoutePage'
import { RouteErrorPage } from './RouteErrorPage'
import { RouteLoading } from './RouteLoading'

/*
 * Each feature page is its own chunk, loaded when its route is first visited, so the homepage
 * bundle carries none of them. (Static import paths keep Vite's code splitting analysable.)
 */
const featurePageLoaders = {
  escrow: () =>
    import('@/features/feature-pages/escrow-protection').then((module) => ({ Component: module.EscrowProtectionPage })),
  wallet: () => import('@/features/feature-pages/digital-wallet').then((module) => ({ Component: module.DigitalWalletPage })),
  payments: () =>
    import('@/features/feature-pages/secure-payments').then((module) => ({ Component: module.SecurePaymentsPage })),
  disputes: () =>
    import('@/features/feature-pages/dispute-resolution').then((module) => ({ Component: module.DisputeResolutionPage })),
  tracking: () =>
    import('@/features/feature-pages/transaction-tracking').then((module) => ({ Component: module.TransactionTrackingPage })),
  verification: () =>
    import('@/features/feature-pages/identity-verification').then((module) => ({
      Component: module.IdentityVerificationPage,
    })),
}

/** Auth pages are separate chunks too: the homepage should not pay for forms it does not show. */
const authPages = {
  login: () => import('@/features/auth/pages/LoginPage').then((module) => ({ Component: module.LoginPage })),
  register: () => import('@/features/auth/pages/RegisterPage').then((module) => ({ Component: module.RegisterPage })),
  verifyMfa: () => import('@/features/auth/pages/VerifyMfaPage').then((module) => ({ Component: module.VerifyMfaPage })),
  account: () => import('@/features/auth/pages/AccountLayout').then((module) => ({ Component: module.AccountLayout })),
  profile: () => import('@/features/auth/pages/ProfilePage').then((module) => ({ Component: module.ProfilePage })),
  security: () => import('@/features/auth/pages/SecurityPage').then((module) => ({ Component: module.SecurityPage })),
  mfaSetup: () => import('@/features/auth/pages/MfaSetupPage').then((module) => ({ Component: module.MfaSetupPage })),
  password: () => import('@/features/auth/pages/ChangePasswordPage').then((module) => ({ Component: module.ChangePasswordPage })),
  deactivate: () => import('@/features/auth/pages/DeactivateAccountPage').then((module) => ({ Component: module.DeactivateAccountPage })),
}

/*
 * React Router saves scroll positions by history entry, but the entry a document loads into has no
 * key yet, so every direct load shares "default" and inherits the previous load's position: a new
 * page opens part-way down and a `#section` in the URL is ignored. Giving that entry its own key
 * fixes both. The key survives a reload, which still restores the visitor's position.
 */
if (!window.history.state?.key) {
  window.history.replaceState({ ...window.history.state, key: Math.random().toString(36).slice(2, 10) }, '')
}

/**
 * Route table.
 *
 * Implemented:   /                         homepage
 *                /features/<feature>       feature pages (src/features/feature-pages/*)
 *                /login, /register, /verify-mfa   sign-in, guests only
 *                /account/*                profile and security, signed-in only (src/features/auth)
 * Planned:       /legal/terms, /legal/privacy
 * Planned routes render PlannedRoutePage until their phase replaces the element.
 */
export const routes = [
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorPage />,
    HydrateFallback: RouteLoading,
    children: [
      {
        // Errors inside a page keep the header and footer.
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          ...FEATURE_PAGES.map((page) => ({ path: page.path, lazy: featurePageLoaders[page.key] })),
          {
            element: <GuestRoute />,
            children: [
              { path: ROUTES.login, lazy: authPages.login },
              { path: ROUTES.register, lazy: authPages.register },
              { path: ROUTES.verifyMfa, lazy: authPages.verifyMfa },
            ],
          },
          {
            path: ROUTES.account,
            lazy: authPages.account,
            children: [
              { index: true, lazy: authPages.profile },
              { path: 'security', lazy: authPages.security },
              { path: 'security/mfa', lazy: authPages.mfaSetup },
              { path: 'security/password', lazy: authPages.password },
              { path: 'security/deactivate', lazy: authPages.deactivate },
            ],
          },
          { path: ROUTES.terms, element: <PlannedRoutePage title="Terms of service" kind="legal" /> },
          { path: ROUTES.privacy, element: <PlannedRoutePage title="Privacy policy" kind="legal" /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
