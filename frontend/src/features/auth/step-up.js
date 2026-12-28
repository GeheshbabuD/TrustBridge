import { createContext } from 'react'
import { ApiError } from '@/lib/api/errors'

/** Purposes the backend accepts. Every one requires a resourceId, even though the schema marks it optional. */
export const STEP_UP_PURPOSE = Object.freeze({
  ESCROW_RELEASE: 'ESCROW_RELEASE',
  ESCROW_REFUND: 'ESCROW_REFUND',
  USER_PASSWORD_CHANGE: 'USER_PASSWORD_CHANGE',
  USER_ACCOUNT_DEACTIVATE: 'USER_ACCOUNT_DEACTIVATE',
  MFA_DISABLE: 'MFA_DISABLE',
  MFA_RECOVERY_CODES_REGENERATE: 'MFA_RECOVERY_CODES_REGENERATE',
  ADMIN_USER_STATUS_UPDATE: 'ADMIN_USER_STATUS_UPDATE',
})

export const STEP_UP_PROMPTS = Object.freeze({
  ESCROW_RELEASE: 'to release this escrow payment',
  ESCROW_REFUND: 'to refund this escrow payment',
  USER_PASSWORD_CHANGE: 'to change your password',
  USER_ACCOUNT_DEACTIVATE: 'to deactivate your account',
  MFA_DISABLE: 'to turn off two-step verification',
  MFA_RECOVERY_CODES_REGENERATE: 'to create new recovery codes',
  ADMIN_USER_STATUS_UPDATE: 'to change this user’s status',
})

export const stepUpCancelled = () => new ApiError({ code: 'STEP_UP_CANCELLED', message: 'Verification was cancelled' })

export const StepUpContext = createContext(null)
