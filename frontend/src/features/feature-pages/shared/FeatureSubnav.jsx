import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { FEATURE_PAGES } from '@/constants/features'
import { HOME_SECTIONS, homeSectionPath, ROUTES } from '@/constants/routes'

/**
 * Top bar on every feature page: breadcrumb trail plus a switcher to jump between the six
 * feature pages. The switcher scrolls horizontally inside its own box on narrow screens.
 */
export function FeatureSubnav({ current }) {
  const page = FEATURE_PAGES.find((item) => item.key === current)
  const listRef = useRef(null)

  // Bring the current page into view inside the switcher. Only the list scrolls, never the page.
  // Inter can arrive after the first layout and widen the pills, so centre again once it has.
  useLayoutEffect(() => {
    const list = listRef.current
    const centre = () => {
      const link = list.querySelector('[aria-current="page"]')
      const offset = link.getBoundingClientRect().left - list.getBoundingClientRect().left
      list.scrollLeft += offset - (list.clientWidth - link.offsetWidth) / 2
    }
    centre()
    document.fonts.ready.then(centre)
  }, [current])

  return (
    <div className="border-b border-border bg-surface">
      {/* Breadcrumb and switcher stack: with the longest titles they never fit on one row. */}
      <div className="page-container flex flex-col gap-1 py-3">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1 text-body-sm text-fg-muted">
            <li>
              <Link to={ROUTES.home} className="inline-flex min-h-6 items-center rounded-xs hover:text-fg">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-4 text-fg-subtle" />
            </li>
            <li>
              <Link to={homeSectionPath(HOME_SECTIONS.features)} className="inline-flex min-h-6 items-center rounded-xs hover:text-fg">
                Features
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-4 text-fg-subtle" />
            </li>
            <li aria-current="page" className="truncate font-medium text-fg">
              {page.title}
            </li>
          </ol>
        </nav>

        <nav aria-label="Feature pages" className="-mx-gutter min-w-0 lg:mx-0">
          <ul ref={listRef} className="flex gap-1 overflow-x-auto px-gutter pb-1 lg:-ms-3 lg:px-0 lg:pb-0">
            {FEATURE_PAGES.map((item) => (
              <li key={item.key} className="shrink-0">
                <Link
                  to={item.path}
                  aria-current={item.key === current ? 'page' : undefined}
                  className="inline-flex h-8 items-center rounded-full px-3 text-body-sm font-medium whitespace-nowrap text-fg-muted transition-colors duration-(--duration-fast) hover:bg-fg/5 hover:text-fg aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  )
}
