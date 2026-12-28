import { stagger } from 'framer-motion'
import { distances, transitions } from './transitions'

/*
 * Entrance variants use only opacity and transforms, so they never cause layout shift.
 * Each `visible` state accepts an optional delay through the `custom` prop:
 *   <motion.div variants={fadeInUp} initial="hidden" animate="visible" custom={0.1} />
 * Under prefers-reduced-motion, <MotionProvider> drops the transforms and keeps the fade.
 */

const withDelay = (transition, delay = 0) => (delay ? { ...transition, delay } : transition)

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: (delay) => ({ opacity: 1, transition: withDelay(transitions.entrance, delay) }),
}

export const fadeInUp = {
  hidden: { opacity: 0, y: distances.md },
  visible: (delay) => ({ opacity: 1, y: 0, transition: withDelay(transitions.entrance, delay) }),
}

export const fadeInDown = {
  hidden: { opacity: 0, y: -distances.md },
  visible: (delay) => ({ opacity: 1, y: 0, transition: withDelay(transitions.entrance, delay) }),
}

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: (delay) => ({ opacity: 1, scale: 1, transition: withDelay(transitions.entrance, delay) }),
}

/** Lookup used by <Reveal variant="..."> and <RevealItem variant="...">. */
export const revealVariants = {
  fade: fadeIn,
  up: fadeInUp,
  down: fadeInDown,
  scale: scaleIn,
}

/** Parent variant that reveals its children one after another. */
export function staggerContainer({ interval = 0.06, delay = 0 } = {}) {
  return {
    hidden: {},
    visible: { transition: { delayChildren: stagger(interval, { startDelay: delay }) } },
  }
}

/*
 * Hover and press presets: spread onto a motion component.
 *   <motion.a {...hoverLift} href="...">...</motion.a>
 * Framer Motion only fires hover for real pointers, so touch devices get the press feedback only.
 */
export const hoverLift = {
  whileHover: { y: -2 },
  whileTap: { y: 0, scale: 0.99 },
  transition: transitions.spring,
}

export const hoverScale = {
  whileHover: { scale: 1.02 },
  whileTap: { scale: 0.98 },
  transition: transitions.spring,
}

export const pressable = {
  whileTap: { scale: 0.97 },
  transition: transitions.spring,
}
