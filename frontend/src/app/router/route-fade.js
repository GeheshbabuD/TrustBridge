import { durations, mediaQueries } from '@/styles/tokens'

/**
 * Fades the page in when the route changes. Installed from outside the route tree, for two reasons:
 * no element is keyed on the path, so account pages and route guards are never remounted, and the
 * shell components stay free of animation code.
 *
 * Opacity only, on purpose: a transform would shift the positions PublicLayout measures to align
 * `#section` targets. The first load is not faded, so the headline paints immediately.
 *
 * Returns the unsubscribe function.
 */
export function installRouteFade(router) {
  let pathname = router.state.location.pathname

  return router.subscribe(({ location }) => {
    if (location.pathname === pathname) return
    pathname = location.pathname
    if (window.matchMedia(mediaQueries.reducedMotion).matches) return
    document.getElementById('main')?.animate?.([{ opacity: 0 }, { opacity: 1 }], {
      duration: durations.slow * 1000,
      easing: 'ease-out',
    })
  })
}
