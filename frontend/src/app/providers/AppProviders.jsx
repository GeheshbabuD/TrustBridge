import { MotionProvider } from '@/components/motion'
import { AuthProvider } from './AuthProvider'

/** Global providers, composed once around the app in main.jsx. */
export function AppProviders({ children }) {
  return (
    <MotionProvider>
      <AuthProvider>{children}</AuthProvider>
    </MotionProvider>
  )
}
