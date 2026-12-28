import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * Moves a decorative layer slightly as its parent scrolls away, so it reads as further back.
 * `distance` is the travel in px across the parent's height. Keep it for backgrounds, never text.
 *
 * Written against a plain scroll listener rather than Framer Motion's useScroll, which would add
 * about 8 KB to the bundle every page loads for this one effect. The transform is written straight
 * to the element, at most once per frame, so scrolling causes no React renders.
 */
export function Parallax({ distance = 60, className, children, ...props }) {
  const ref = useRef(null)
  const frame = useRef(0)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const element = ref.current
    if (reducedMotion || !element?.parentElement) return

    const update = () => {
      frame.current = 0
      const { top, height } = element.parentElement.getBoundingClientRect()
      const progress = Math.min(Math.max(-top / Math.max(height, 1), 0), 1)
      element.style.transform = `translate3d(0, ${(progress * distance).toFixed(1)}px, 0)`
    }
    const onScroll = () => {
      if (!frame.current) frame.current = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      window.removeEventListener('scroll', onScroll)
      element.style.removeProperty('transform')
    }
  }, [distance, reducedMotion])

  return (
    <div ref={ref} className={className} {...props}>
      {children}
    </div>
  )
}
