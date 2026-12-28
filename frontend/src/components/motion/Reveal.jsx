import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { revealVariants, staggerContainer } from './variants'

// Trigger slightly before the element is fully on screen. `amount` stays at its default ("some")
// so elements taller than the viewport still reveal.
const VIEWPORT_MARGIN = '0px 0px -10% 0px'

/**
 * Fades an element in (with a short rise by default) the first time it scrolls into view.
 *
 *   <Reveal as="section" variant="up" delay={0.1}>...</Reveal>
 *
 * - `as`: HTML tag name (div, section, li ...)
 * - `variant`: fade | up | down | scale
 * - `delay`: seconds
 * - `once`: false replays the animation every time the element re-enters the viewport
 */
export function Reveal({ as = 'div', variant = 'up', delay = 0, once = true, children, ...props }) {
  const Component = motion[as]

  return (
    <Component
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: VIEWPORT_MARGIN }}
      variants={revealVariants[variant] ?? revealVariants.up}
      custom={delay}
      {...props}
    >
      {children}
    </Component>
  )
}

/**
 * Reveals its <RevealItem> children in sequence when the group scrolls into view.
 *
 *   <RevealGroup as="ul" interval={0.08}>
 *     <RevealItem as="li">...</RevealItem>
 *   </RevealGroup>
 */
export function RevealGroup({ as = 'div', interval = 0.06, delay = 0, once = true, children, ...props }) {
  const Component = motion[as]
  const variants = useMemo(() => staggerContainer({ interval, delay }), [interval, delay])

  return (
    <Component
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: VIEWPORT_MARGIN }}
      variants={variants}
      {...props}
    >
      {children}
    </Component>
  )
}

/** Child of <RevealGroup>; inherits the group's timing. */
export function RevealItem({ as = 'div', variant = 'up', children, ...props }) {
  const Component = motion[as]

  return (
    <Component variants={revealVariants[variant] ?? revealVariants.up} {...props}>
      {children}
    </Component>
  )
}
