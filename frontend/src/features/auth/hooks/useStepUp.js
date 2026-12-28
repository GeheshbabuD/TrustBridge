import { use } from 'react'
import { StepUpContext } from '../step-up'

/**
 * Protects an action that may need recent proof of MFA:
 *
 *   const { withStepUp } = useStepUp()
 *   await withStepUp({ purpose: STEP_UP_PURPOSE.USER_PASSWORD_CHANGE, resourceId: user.id }, () => changePassword(values))
 *
 * The action runs first. If the API answers 403 MFA_ASSURANCE_REQUIRED, the verification dialog
 * opens and the action is retried once. A proof works for one action and lasts five minutes.
 * Must be used inside <StepUpProvider>, which ProtectedRoute pages get from their layout.
 */
export function useStepUp() {
  const value = use(StepUpContext)
  if (!value) throw new Error('useStepUp must be used inside <StepUpProvider>.')
  return value
}
