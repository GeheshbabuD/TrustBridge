import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router'
import { RouteLoading } from '@/app/router/RouteLoading'
import { SiteFooter, SiteHeader } from '@/features/landing'
import { useAuth } from '@/lib/auth/useAuth'
import { cn } from '@/utils/cn'

const RecoveryCodesPage = lazy(() =>
  import('@/features/auth/pages/RecoveryCodesPage').then((module) => ({ default: module.RecoveryCodesPage })),
)

/**
 * Shell for public pages: skip link, site header, main landmark, footer and scroll handling.
 * React Router's <ScrollRestoration> scrolls to `#section` targets and restores positions on
 * back/forward; useHashFocus moves keyboard focus to the section the visitor navigated to.
 */
export function PublicLayout() {
  useHashFocus()
  useHashAlignment()
  const { recoveryCodes } = useAuth()
  useKeepFocusInPage(Boolean(recoveryCodes))
  // A lazily loaded page is downloading; the current page stays on screen meanwhile.
  const loading = useNavigation().state === 'loading'

  const skipToMain = (event) => {
    event.preventDefault()
    document.getElementById('main')?.focus()
  }

  return (
    <div className="flex min-h-svh flex-col">
      <div
        aria-hidden="true"
        className={cn(
          'fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-accent transition-[scale,opacity] duration-700 ease-standard',
          loading ? 'scale-x-75 opacity-100' : 'scale-x-0 opacity-0',
        )}
      />
      <a
        href="#main"
        onClick={skipToMain}
        className="sr-only rounded-control bg-primary px-4 py-2 text-body-sm font-medium text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60]"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} aria-busy={loading || undefined} className="flex-1 focus:outline-none">
        {/* Held codes replace the route, so no redirect or expired session can lose them. */}
        {recoveryCodes ? (
          <Suspense fallback={<RouteLoading />}>
            <RecoveryCodesPage />
          </Suspense>
        ) : (
          <Outlet />
        )}
      </main>
      <SiteFooter />
      <InstantRouteScroll />
      <ScrollRestoration />
    </div>
  )
}

/**
 * Route changes land at their scroll position at once; only moves within a page scroll smoothly.
 * Without this, the next page opens part-way down and animates up to the top. Must render before
 * <ScrollRestoration>: sibling layout effects run in order, and the router scrolls in its own.
 */
function InstantRouteScroll() {
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.scrollBehavior = 'auto'
    // Flush the change: Chromium skips its style update for scrollTo(0, 0), a position that can
    // never be clamped, and would otherwise still scroll with the old smooth behaviour.
    void getComputedStyle(root).scrollBehavior
    const frame = requestAnimationFrame(() => root.style.removeProperty('scroll-behavior'))
    return () => {
      cancelAnimationFrame(frame)
      root.style.removeProperty('scroll-behavior')
    }
  }, [pathname])

  return null
}

/**
 * A new screen often removes the control that had focus, which drops it to <body> and sends keyboard
 * users back to the top of the document. Focus moves to <main> only in that case: a parent's effect
 * runs after its children's, so a page that placed focus itself is left alone. `#section` links are
 * left to useHashFocus, because focusing here would stop their smooth scroll.
 */
function useKeepFocusInPage(holdingRecoveryCodes) {
  const { pathname, hash } = useLocation()
  const screen = `${pathname}|${holdingRecoveryCodes}`
  const previousScreen = useRef(screen)

  useEffect(() => {
    if (previousScreen.current === screen) return
    previousScreen.current = screen
    if (!hash && document.activeElement === document.body) {
      document.getElementById('main')?.focus({ preventScroll: true })
    }
  }, [screen, hash])
}

/** The element a `#id` hash points at, or null (a malformed hash must not throw during render). */
function findHashTarget(hash) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)))
  } catch {
    return null
  }
}

/**
 * A direct load scrolls to `#id` before Inter has arrived, and the reflow when it does pushes the
 * target down the page. Align it again then, unless the visitor has scrolled in the meantime.
 *
 * A parent's layout effect runs after its children's, so <ScrollRestoration> has already scrolled
 * here. A target that is not aligned yet has a smooth scroll on the way, or the router restored a
 * saved position instead, and both are left alone.
 */
function useHashAlignment() {
  const { hash, key } = useLocation()

  useLayoutEffect(() => {
    const target = findHashTarget(hash)
    if (!target) return
    const alignedTop = parseFloat(getComputedStyle(target).scrollMarginTop)
    if (Math.abs(target.getBoundingClientRect().top - alignedTop) > 1) return

    const { scrollY } = window
    document.fonts.ready.then(() => {
      if (window.scrollY === scrollY) target.scrollIntoView({ behavior: 'instant' })
    })
  }, [hash, key])
}

/**
 * After in-app navigation to `#id`, move keyboard focus to that element once scrolling has
 * finished. Focusing earlier would cancel a smooth scroll part-way in Chromium.
 */
function useHashFocus() {
  const { hash, key } = useLocation()
  const focusedTarget = useRef(null)

  useEffect(() => {
    if (!hash) {
      // Going Back out of a `#section`: leaving focus on it would make the next Tab pull the page
      // back down to a section the visitor has just left. Only that exact element is moved on from,
      // so focus a page set on purpose, such as a heading, is left alone.
      if (focusedTarget.current && document.activeElement === focusedTarget.current) {
        document.getElementById('main')?.focus({ preventScroll: true })
      }
      focusedTarget.current = null
      return
    }
    const cancel = () => {
      clearTimeout(fallback)
      window.removeEventListener('scrollend', focusTarget)
    }

    const focusTarget = () => {
      cancel()
      const target = findHashTarget(hash)
      if (!target) return
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
      focusedTarget.current = target
    }

    // `scrollend` fires when the (smooth or instant) scroll completes; the timeout covers
    // browsers without it and targets that needed no scrolling.
    const fallback = setTimeout(focusTarget, 1200)
    window.addEventListener('scrollend', focusTarget, { once: true })
    return cancel
  }, [hash, key])
}
