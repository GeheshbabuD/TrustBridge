import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api/errors'
import { createRefreshLock } from './refresh-lock'
import { SESSION_STATUS, createSessionManager } from './session-manager'
import { token, USER } from '@/test/mock-backend'

const TOKEN_KEY = 'trustbridge.session.v1'
const LEASE_KEY = 'trustbridge.session.refresh-lease'

/**
 * The localStorage lease, used where Web Locks are unavailable (plain HTTP, old browsers), with the
 * real lease code from refresh-lock.js. Both the refresh token and the lease live in ONE storage
 * area, as they do in the browser. Each tab reads its own copy; another tab's change reaches it
 * `delayMs` later, in the order the changes were made, which is how Chrome applies one origin's
 * localStorage changes. A tab's own later write to a key is never overwritten by an older one.
 * Channel messages take the same delay. Everything runs on fake timers.
 */
const createBrowser = ({ delayMs, channel: withChannel = true }) => {
  let sequence = 0
  const latest = new Map() // key -> { value, sequence }: what a newly opened tab would read
  const tabs = []

  const server = { current: token('refresh-1'), generation: 1, family: 'live', spent: new Set(), refreshCalls: 0, reuse: 0 }
  const http = {
    post: async (url, body) => {
      if (url === '/auth/logout') return { data: { data: { loggedOut: true } } }
      server.refreshCalls += 1
      if (server.spent.has(body.refreshToken)) {
        server.reuse += 1
        server.family = 'revoked'
      }
      if (body.refreshToken !== server.current || server.family !== 'live') throw new ApiError({ status: 401, code: 'INVALID_REFRESH_TOKEN' })
      server.spent.add(body.refreshToken)
      server.generation += 1
      server.current = token(`refresh-${server.generation}`)
      return { data: { data: { accessToken: `access-${server.generation}`, refreshToken: server.current, tokenType: 'Bearer' } } }
    },
    get: async () => ({ data: { data: { user: USER } } }),
  }

  const openTab = (name) => {
    const tab = { name, values: new Map(), seen: new Map(), onStorage: null, onMessage: null }
    for (const [key, { value, sequence: written }] of latest) {
      if (value !== null) tab.values.set(key, value)
      tab.seen.set(key, written)
    }
    const apply = (target, key, value, written) => {
      if (written <= (target.seen.get(key) ?? 0)) return
      if (value === null) target.values.delete(key)
      else target.values.set(key, value)
      target.seen.set(key, written)
      if (key === TOKEN_KEY) target.onStorage?.(target.values.get(TOKEN_KEY) ?? null)
    }
    const put = (key, value) => {
      sequence += 1
      const written = sequence
      apply(tab, key, value, written)
      latest.set(key, { value, sequence: written })
      for (const other of tabs) if (other !== tab) setTimeout(() => apply(other, key, value, written), delayMs)
    }
    const area = {
      getItem: (key) => tab.values.get(key) ?? null,
      setItem: (key, value) => put(key, String(value)),
      removeItem: (key) => put(key, null),
    }
    const storage = {
      read: () => tab.values.get(TOKEN_KEY) ?? null,
      write: (value) => put(TOKEN_KEY, value),
      clear: () => put(TOKEN_KEY, null),
      subscribe: (listener) => {
        tab.onStorage = listener
        return () => {}
      },
    }
    const channel = {
      available: withChannel,
      post: (message) => {
        if (!withChannel) return
        const copy = structuredClone(message)
        for (const other of tabs) if (other !== tab) setTimeout(() => other.onMessage?.(copy), delayMs)
      },
      subscribe: (listener) => {
        tab.onMessage = listener
        return () => {}
      },
    }
    const withLock = createRefreshLock({ locks: null, store: area, tabId: name, wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) })
    tab.session = createSessionManager({ http, storage, channel, withLock })
    tabs.push(tab)
    return tab
  }

  latest.set(TOKEN_KEY, { value: token('refresh-1'), sequence: 0 })
  return { server, openTab, stored: () => latest.get(TOKEN_KEY)?.value ?? null, lease: () => latest.get(LEASE_KEY)?.value ?? null }
}

/** Both tabs reload together and need the session at the same moment. */
const reloadTogether = async (browser) => {
  const a = browser.openTab('a')
  const b = browser.openTab('b')
  const restores = [a.session.restore(), b.session.restore()]
  await vi.advanceTimersByTimeAsync(10_000)
  await Promise.all(restores)
  return { a, b }
}

beforeEach(() => {
  vi.useFakeTimers()
  let seed = 7
  vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 9301 + 49297) % 233280) / 233280)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('localStorage lease fallback', () => {
  it('serialises a simultaneous refresh in two tabs: one rotation, no reuse', async () => {
    const browser = createBrowser({ delayMs: 5 })
    const { a, b } = await reloadTogether(browser)

    expect(browser.server.refreshCalls).toBe(1)
    expect(browser.server.reuse).toBe(0)
    expect(a.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(b.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(a.session.getAccessToken()).toBe(b.session.getAccessToken())
    expect(browser.lease()).toBeNull()
  })

  it('never hands over a stale token: the lease frees up only after the new token arrives', async () => {
    // No channel, so the second tab cannot take the first tab's access token and must read
    // storage. The lease and the token travel in order, so it reads refresh-2, never the spent
    // refresh-1: two rotations, but no reuse. (Web Locks travel separately; see session-races.)
    const browser = createBrowser({ delayMs: 25, channel: false })
    const { a, b } = await reloadTogether(browser)

    expect(browser.server.refreshCalls).toBe(2)
    expect(browser.server.reuse).toBe(0)
    expect(a.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(b.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(browser.stored()).toBe(browser.server.current)
  })

  it('known limit: if storage takes longer than the 40 ms settle check, both tabs can take the lease', async () => {
    // localStorage has no compare-and-swap, so no lease built on it can rule this out. The server
    // then sees the same token twice and revokes the family: the session ends, and none survives.
    const browser = createBrowser({ delayMs: 100 })
    await reloadTogether(browser)

    expect(browser.server.refreshCalls).toBe(2)
    expect(browser.server.reuse).toBe(1)
    expect(browser.server.family).toBe('revoked')
  })
})
