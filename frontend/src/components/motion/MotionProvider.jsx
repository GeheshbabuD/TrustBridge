import { MotionConfig } from 'framer-motion'
import { transitions } from './transitions'

/**
 * App-wide Framer Motion defaults. Mounted once in src/app/providers/AppProviders.jsx.
 *
 * reducedMotion="user": when the OS asks for reduced motion, Framer Motion skips transform and
 * layout animations (elements appear in place) and keeps opacity fades.
 */
export function MotionProvider({ children }) {
  return (
    <MotionConfig reducedMotion="user" transition={transitions.base}>
      {children}
    </MotionConfig>
  )
}
