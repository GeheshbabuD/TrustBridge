import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { transitions } from '@/components/motion'
import { Button, buttonVariants } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { useScrolled } from '@/hooks/useScrolled'
import { useAuth } from '@/lib/auth/useAuth'
import { cn } from '@/utils/cn'
import { Logo } from './Logo'
import { primaryNav } from './navigation'

const navLinkClass =
  'rounded-control px-3 py-2 text-body-sm font-medium text-fg-muted transition-colors duration-(--duration-fast) hover:bg-fg/5 hover:text-fg'

/**
 * Sticky site header with the primary navigation. Below the lg breakpoint the links move into a
 * disclosure menu: the toggle exposes aria-expanded, Escape closes it and returns focus to the
 * toggle, tapping the dimmed page closes it, and choosing a link closes it.
 */
export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { hasSession, logout } = useAuth()
  const scrolled = useScrolled()
  const toggleRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      toggleRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)
  const elevated = scrolled || menuOpen

  return (
    <>
      {/* Page dim behind the open menu. Rendered outside <header>: the header's backdrop-filter
          would otherwise become the containing block of this fixed element. */}
      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.div
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 top-16 z-40 bg-navy-950/20 lg:hidden"
            onClick={closeMenu}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: transitions.base }}
            exit={{ opacity: 0, transition: transitions.exit }}
          />
        )}
      </AnimatePresence>

      <header
        className={cn(
          'sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-(--duration-base)',
          elevated ? 'border-border bg-canvas/90 shadow-xs backdrop-blur-md' : 'border-transparent bg-canvas',
        )}
      >
        <div className="page-container flex h-16 items-center gap-6">
          <Link to={ROUTES.home} aria-label="TrustBridge home" className="shrink-0 rounded-control" onClick={closeMenu}>
            <Logo />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {primaryNav.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={navLinkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ms-auto flex items-center gap-2">
            {/* max-sm:hidden (a variant) reliably overrides the button's base inline-flex; plain `hidden` would not. */}
            {hasSession ? (
              <>
                <Button variant="ghost" size="sm" className="max-sm:hidden" onClick={logout}>
                  Log out
                </Button>
                <Link to={ROUTES.account} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                  Account
                </Link>
              </>
            ) : (
              <>
                <Link to={ROUTES.login} className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'max-sm:hidden' })}>
                  Log in
                </Link>
                <Link to={ROUTES.register} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                  Get started
                </Link>
              </>
            )}
            <Button
              ref={toggleRef}
              variant="ghost"
              iconOnly
              className="lg:hidden"
              aria-label="Main menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {/* The menu overlays the page instead of pushing it down, so opening or closing it never
            shifts content (which would also throw off scrolling to a section link). */}
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.nav
              id={menuId}
              aria-label="Main"
              className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-border bg-canvas shadow-lg lg:hidden"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0, transition: transitions.base }}
              exit={{ opacity: 0, y: -8, transition: transitions.exit }}
            >
              <ul className="page-container flex flex-col py-3">
                {primaryNav.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={closeMenu}
                      className="flex h-12 items-center rounded-control px-3 text-body font-medium text-fg hover:bg-fg/5"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li className="mt-2 border-t border-border pt-3 sm:hidden">
                  {hasSession ? (
                    <Button
                      variant="outline"
                      size="lg"
                      fullWidth
                      onClick={() => {
                        closeMenu()
                        logout()
                      }}
                    >
                      Log out
                    </Button>
                  ) : (
                    <Link
                      to={ROUTES.login}
                      onClick={closeMenu}
                      className={buttonVariants({ variant: 'outline', size: 'lg', fullWidth: true })}
                    >
                      Log in
                    </Link>
                  )}
                </li>
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  )
}
