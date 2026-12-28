import { ApiError } from '@/lib/api/errors'
import { fingerprint } from './fingerprint'

export const LOCK_NAME = 'trustbridge.session.refresh'
/** Prefix of the marker locks that say a refresh token has been spent. See createRefreshLock. */
export const SPENT_PREFIX = 'trustbridge.session.spent.'
const LEASE_KEY = 'trustbridge.session.refresh-lease'
const LOCK_TIMEOUT_MS = 20_000
const LEASE_TTL_MS = 18_000 // Longer than one refresh request, including its timeout.
const SETTLE_MS = 40

const lockUnavailable = () => new ApiError({ code: 'REFRESH_LOCK_UNAVAILABLE', message: 'The session lock could not be acquired' })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Lease in localStorage, for browsers without Web Locks (or insecure origins, where they are
 * hidden). localStorage has no compare-and-swap, so this writes, waits, then confirms it still
 * owns the lease. That narrows the race but cannot close it. See README.md.
 */
const createLeaseLock = ({ store, now, tabId, wait }) => {
  const readLease = () => {
    try {
      return JSON.parse(store.getItem(LEASE_KEY))
    } catch {
      return null
    }
  }

  const acquire = async () => {
    const deadline = now() + LOCK_TIMEOUT_MS
    while (now() < deadline) {
      const lease = readLease()
      if (!lease || lease.expiresAt <= now() || lease.owner === tabId) {
        store.setItem(LEASE_KEY, JSON.stringify({ owner: tabId, expiresAt: now() + LEASE_TTL_MS }))
        await wait(SETTLE_MS)
        if (readLease()?.owner === tabId) return true
      }
      await wait(SETTLE_MS + Math.random() * 60)
    }
    return false
  }

  const release = () => {
    if (readLease()?.owner === tabId) store.removeItem(LEASE_KEY)
  }

  return async (task) => {
    if (!(await acquire())) throw lockUnavailable()
    try {
      return await task()
    } finally {
      release()
    }
  }
}

/**
 * Runs a task while no other tab can run one. Web Locks are preferred: the browser arbitrates
 * atomically and releases the lock if a tab crashes.
 *
 * With Web Locks the returned function also has `markSpent(token)` and `wasSpent(token)`. The lock
 * says only that no one else is refreshing now, not that this tab has caught up: Chrome delivers
 * the lock, the previous holder's storage write and its broadcast separately, so a tab can be granted
 * the lock while it still reads the token the previous holder just spent. Spending that token again
 * would revoke the whole session family. So before spending a token, a tab holds a marker lock named
 * after the token's fingerprint, and the next holder asks the lock manager, the one party that orders
 * all of this, whether its token is marked. A tab keeps its latest marker until it spends another
 * token or closes. The fallback lease has no such check; its limits are in README.md.
 */
export const createRefreshLock = ({
  locks = globalThis.navigator?.locks,
  store = (() => {
    try {
      return globalThis.localStorage ?? null
    } catch {
      return null
    }
  })(),
  now = Date.now,
  wait = sleep,
  tabId = Math.random().toString(36).slice(2),
} = {}) => {
  if (typeof locks?.request === 'function') {
    const withLock = async (task) => {
      const timeout = typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(LOCK_TIMEOUT_MS) : undefined
      try {
        return await locks.request(LOCK_NAME, { mode: 'exclusive', ...(timeout ? { signal: timeout } : {}) }, task)
      } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw lockUnavailable()
        throw error
      }
    }

    const markerName = (token) => `${SPENT_PREFIX}${fingerprint(token)}`
    let marker = { name: null, release: null }
    withLock.markSpent = (token) =>
      new Promise((marked) => {
        const name = markerName(token)
        if (marker.name === name) return marked() // Already this tab's marker: never wait on ourselves.
        const previous = marker
        // ifAvailable: never queue behind another tab's marker while holding the refresh lock.
        locks
          .request(name, { ifAvailable: true }, (lock) => {
            if (!lock) return marked()
            previous.release?.()
            marked()
            return new Promise((release) => {
              marker = { name, release }
            })
          })
          .catch(() => marked()) // A marker that cannot be taken only loses this safeguard.
      })
    /** True when another tab has marked the token spent. This tab's own marker does not count. */
    withLock.wasSpent = async (token) => {
      const name = markerName(token)
      if (marker.name === name || typeof locks.query !== 'function') return false
      try {
        const { held = [] } = await locks.query()
        return held.some((lock) => lock.name === name)
      } catch {
        return false
      }
    }
    return withLock
  }
  if (store) return createLeaseLock({ store, now, tabId, wait })
  return (task) => task() // No shared storage: tabs cannot share a session, so there is nothing to race.
}
