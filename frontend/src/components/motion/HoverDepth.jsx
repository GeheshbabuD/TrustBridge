import { useEffect, useRef } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { mediaQueries } from '@/styles/tokens'
import { cn } from '@/utils/cn'

/**
 * Tilts its child a few degrees towards a fine pointer. Writes two custom properties (see
 * .hover-depth in globals.css), at most once per frame, so a hover causes no React renders.
 * Touch devices and prefers-reduced-motion get the plain, flat element.
 */
export function HoverDepth({ depth = 4, className, children, ...props }) {
  const element = useRef(null)
  const frame = useRef(0)
  const canHover = useMediaQuery(mediaQueries.canHover)
  const reducedMotion = usePrefersReducedMotion()
  const enabled = canHover && !reducedMotion

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const onPointerMove = (event) => {
    const { clientX, clientY } = event
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const node = element.current
      if (!node) return
      const { left, top, width, height } = node.getBoundingClientRect()
      const x = (clientX - left) / width - 0.5
      const y = (clientY - top) / height - 0.5
      node.style.setProperty('--depth-x', `${(x * depth * 2).toFixed(2)}deg`)
      node.style.setProperty('--depth-y', `${(-y * depth * 2).toFixed(2)}deg`)
      node.dataset.depth = 'on'
    })
  }

  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current)
    element.current?.style.setProperty('--depth-x', '0deg')
    element.current?.style.setProperty('--depth-y', '0deg')
  }

  return (
    <div
      ref={element}
      className={cn('hover-depth', className)}
      onPointerMove={enabled ? onPointerMove : undefined}
      onPointerLeave={enabled ? onPointerLeave : undefined}
      {...props}
    >
      {children}
    </div>
  )
}
