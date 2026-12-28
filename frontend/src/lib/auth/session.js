import { http } from '@/lib/api/http'
import { createRefreshLock } from './refresh-lock'
import { createSessionManager } from './session-manager'
import { createTabChannel } from './tab-channel'
import { createTokenStorage } from './token-storage'

/** The one session manager for this tab. */
export const session = createSessionManager({
  http,
  storage: createTokenStorage(),
  channel: createTabChannel(),
  withLock: createRefreshLock(),
})
