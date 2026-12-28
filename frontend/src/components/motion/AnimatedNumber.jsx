import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { durations } from '@/styles/tokens'

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const easeOutCubic = (u) => 1 - (1 - u) ** 3

/**
 * A whole number that counts smoothly to each new `value`; under reduced motion it just changes.
 * The text is written straight to the element, so counting causes no React renders. A small frame
 * loop rather than Framer Motion's animate(), which would add to the bundle every page loads.
 */
export function AnimatedNumber({ value, className }) {
  const element = useRef(null)
  const shown = useRef(value)
  const frame = useRef(0)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const write = (number) => {
      shown.current = number
      if (element.current) element.current.textContent = format.format(Math.round(number))
    }
    if (reducedMotion) {
      write(value)
      return
    }

    const from = shown.current
    const started = performance.now()
    const duration = durations.slower * 1000
    const step = (now) => {
      const u = Math.min((now - started) / duration, 1)
      write(from + (value - from) * easeOutCubic(u))
      if (u < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame.current)
  }, [reducedMotion, value])

  return (
    <span ref={element} className={className}>
      {format.format(value)}
    </span>
  )
}
