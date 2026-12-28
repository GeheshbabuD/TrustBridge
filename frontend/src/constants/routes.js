/**
 * Application route paths. Import these instead of writing path strings in components.
 * Routes still marked "coming soon" are listed in src/app/router/router.jsx.
 */
export const ROUTES = Object.freeze({
  home: '/',
  login: '/login',
  register: '/register',
  verifyMfa: '/verify-mfa',
  account: '/account',
  accountSecurity: '/account/security',
  accountMfa: '/account/security/mfa',
  accountPassword: '/account/security/password',
  accountDeactivate: '/account/security/deactivate',
  terms: '/legal/terms',
  privacy: '/legal/privacy',
})

/** Section ids on the homepage, used for in-page navigation (`/#how-it-works`). */
export const HOME_SECTIONS = Object.freeze({
  features: 'features',
  howItWorks: 'how-it-works',
  buyers: 'buyers',
  sellers: 'sellers',
  security: 'security',
})

/** Link target for a homepage section that works from any route. */
export function homeSectionPath(sectionId) {
  return `${ROUTES.home}#${sectionId}`
}
