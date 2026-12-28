import { useEffect } from 'react'

/**
 * Names the section at the middle of the viewport in <html data-home-section="...">, so the site
 * header can underline its link from CSS (see globals.css) without any scroll state of its own.
 */
export function useSectionSpy(ids) {
  useEffect(() => {
    const root = document.documentElement
    const sections = ids.map((id) => document.getElementById(id)).filter(Boolean)
    if (typeof IntersectionObserver === 'undefined' || sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) root.dataset.homeSection = entry.target.id
          else if (root.dataset.homeSection === entry.target.id) delete root.dataset.homeSection
        }
      },
      { rootMargin: '-45% 0px -50% 0px' }, // A thin band across the middle of the viewport.
    )
    for (const section of sections) observer.observe(section)

    return () => {
      observer.disconnect()
      delete root.dataset.homeSection
    }
  }, [ids])
}
