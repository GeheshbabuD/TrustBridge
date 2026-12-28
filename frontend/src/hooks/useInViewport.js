import { useEffect, useState } from 'react'

/**
 * True while the referenced element intersects the viewport (plus `rootMargin`).
 * Starts as `initial` and stays `true` where IntersectionObserver is unavailable.
 *
 *   const ref = useRef(null)
 *   const visible = useInViewport(ref, { rootMargin: '200px' })
 */
export function useInViewport(ref, { rootMargin = '0px', initial = true } = {}) {
  const [inViewport, setInViewport] = useState(initial)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => setInViewport(entry.isIntersecting), {
      rootMargin,
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, rootMargin])

  return inViewport
}
