import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/lib/api/errors'
import { SESSION_END, SESSION_STATUS, createSessionManager, fingerprint } from './session-manager'
import { token, USER } from '@/test/mock-backend'

/**
 * Tabs that share state the way Chrome tabs do, with every delay under the test's control:
 *
 * - Each tab reads its own view of localStorage. Another tab's write reaches it only when the test
 *   calls deliverStorage(), and a view never goes back past the tab's own latest write.
 * - BroadcastChannel messages reach other tabs only on deliverMessages().
 * - The cross-tab lock is granted the moment it is free: it does not wait for either of the above,
 *   because in Chrome the lock, storage and channel travel separately.
 * - With `server.park` on, requests wait until released, in the order the test chooses, so the
 *   server sees them in that order. The server follows the backend's rules: a rotated refresh token
 *   used again revokes its whole family; logout revokes only the token it is given.
 *
 * Peer waits use fake timers, so no test depends on how long anything really takes.
 */
const createBrowser = () => {
  let sequence = 0
  const shared = { value: null, sequence: 0 }
  const storageQueue = []
  const messageQueue = []
  const tabs = []

  const server = {
    family: new Map(), // refresh token -> { state: 'live' | 'rotated' | 'revoked' }
    current: null,
    generation: 1,
    refreshCalls: 0,
    reuse: 0,
    logouts: [],
    logoutFails: false,
    park: false,
    parked: [],
  }
  const issue = () => {
    server.generation += 1
    const refreshToken = token(`refresh-${server.generation}`)
    server.family.set(refreshToken, 'live')
    server.current = refreshToken
    return { accessToken: `access-${server.generation}`, refreshToken, tokenType: 'Bearer' }
  }
  server.family.set(token('refresh-1'), 'live')
  server.current = token('refresh-1')

  const handle = {
    refresh: ({ refreshToken }) => {
      server.refreshCalls += 1
      const known = server.family.get(refreshToken)
      if (known === 'rotated') {
        server.reuse += 1
        for (const key of server.family.keys()) server.family.set(key, 'revoked')
      }
      if (known !== 'live') throw new ApiError({ status: 401, code: 'INVALID_REFRESH_TOKEN' })
      server.family.set(refreshToken, 'rotated')
      return issue()
    },
    logout: ({ refreshToken }) => {
      server.logouts.push(refreshToken)
      if (server.logoutFails) throw new ApiError({ code: 'NETWORK_ERROR' })
      if (server.family.get(refreshToken) === 'live') server.family.set(refreshToken, 'revoked')
      return { loggedOut: true }
    },
  }
  const respond = (kind, body) => {
    const run = () => ({ data: { data: handle[kind](body) } })
    if (!server.park) return Promise.resolve().then(run)
    return new Promise((resolve, reject) => {
      server.parked.push({ kind, body, go: () => Promise.resolve().then(run).then(resolve, reject) })
    })
  }
  /** Processes the first parked request of this kind (or the first of any kind). */
  server.release = (kind) => {
    const index = server.parked.findIndex((entry) => !kind || entry.kind === kind)
    if (index === -1) throw new Error(`nothing parked: ${kind}`)
    const [entry] = server.parked.splice(index, 1)
    return entry.go()
  }
  server.live = () => [...server.family].filter(([, state]) => state === 'live').map(([key]) => key)

  const http = {
    post: (url, body) => respond(url === '/auth/logout' ? 'logout' : 'refresh', body),
    get: async () => ({ data: { data: { user: USER } } }),
  }

  // Web Locks: one holder at a time, granted in request order. With `lock.manual` on, the next
  // waiter is granted only on lock.grant(), so a test can deliver storage or messages first.
  const lock = { calls: 0, manual: false, held: false, waiting: [], markers: new Map() }
  const next = () => {
    const waiter = lock.waiting.shift()
    if (!waiter) return
    lock.held = true
    waiter()
  }
  lock.grant = () => {
    if (lock.held) throw new Error('lock is held')
    next()
  }
  const withLock = (task) => {
    lock.calls += 1
    return new Promise((resolve, reject) => {
      lock.waiting.push(() => {
        Promise.resolve()
          .then(task)
          .then(resolve, reject)
          .finally(() => {
            lock.held = false
            if (!lock.manual) next()
          })
      })
      if (!lock.held && !lock.manual) next()
    })
  }

  const openTab = (name, { lockFor } = {}) => {
    const tab = { name, view: shared.value, seen: shared.sequence, onStorage: null, onMessage: null }
    const put = (value) => {
      sequence += 1
      tab.view = value
      tab.seen = sequence
      shared.value = value
      shared.sequence = sequence
      storageQueue.push({ from: tab, value, sequence })
    }
    const storage = {
      read: () => tab.view,
      write: put,
      clear: () => put(null),
      subscribe: (listener) => {
        tab.onStorage = listener
        return () => {}
      },
    }
    const channel = {
      available: true,
      post: (message) => messageQueue.push({ from: tab, message: structuredClone(message) }),
      subscribe: (listener) => {
        tab.onMessage = listener
        return () => {}
      },
    }
    // Spent-token markers live in the lock manager, so every tab sees them at once (refresh-lock.js).
    const tabLock = (task) => withLock(task)
    tabLock.markSpent = async (refreshToken) => {
      for (const [print, owner] of lock.markers) if (owner === tab) lock.markers.delete(print)
      lock.markers.set(fingerprint(refreshToken), tab)
    }
    tabLock.wasSpent = async (refreshToken) => {
      const owner = lock.markers.get(fingerprint(refreshToken))
      return Boolean(owner) && owner !== tab
    }
    tab.session = createSessionManager({ http, storage, channel, withLock: lockFor?.(name) ?? tabLock, peerReplyMs: 200, peerRotationMs: 300, spentTokenWaitMs: 2000 })
    tabs.push(tab)
    return tab
  }

  /** Storage updates reach the other tabs, oldest first. */
  const deliverStorage = () => {
    while (storageQueue.length) {
      const { from, value, sequence: written } = storageQueue.shift()
      for (const tab of tabs) {
        if (tab === from || written <= tab.seen) continue
        tab.view = value
        tab.seen = written
        tab.onStorage?.(value)
      }
    }
  }
  /** Channel messages reach the other tabs, in the order they were posted. */
  const deliverMessages = () => {
    while (messageQueue.length) {
      const { from, message } = messageQueue.shift()
      for (const tab of tabs) if (tab !== from) tab.onMessage?.(message)
    }
  }
  const deliverAll = () => {
    deliverStorage()
    deliverMessages()
  }
  /** Stored session, as after a reload: every tab opened from now on starts dormant. */
  const storeSession = () => {
    shared.value = server.current
  }

  return { server, shared, openTab, deliverStorage, deliverMessages, deliverAll, messageQueue, lock, withLock, storeSession }
}

/** Lets every promise chain that can run without a timer or a delivery run. */
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve()
}

/** One tab signed in with refresh-1, and (optionally) a second tab that adopted its session. */
const signedIn = async ({ second = false } = {}) => {
  const browser = createBrowser()
  const a = browser.openTab('a')
  await a.session.establish({ accessToken: 'access-1', refreshToken: token('refresh-1') })
  browser.deliverAll()
  let b = null
  if (second) {
    b = browser.openTab('b')
    const restored = b.session.restore()
    await settle()
    browser.deliverMessages() // token-request reaches a
    await settle()
    browser.deliverMessages() // token-response reaches b
    await restored
  }
  return { ...browser, a, b }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('logout: the refresh token leaves storage at once', () => {
  it('clears storage and memory before anything waits, even while another tab holds the lock', async () => {
    const browser = await signedIn()
    const { a, shared, server, withLock } = browser
    withLock(() => new Promise(() => {})) // another tab's refresh that never finishes
    const callsBefore = browser.lock.calls

    const done = a.session.logout()

    expect(shared.value).toBeNull()
    expect(a.session.hasStoredSession()).toBe(false)
    expect(a.session.getAccessToken()).toBeNull()
    expect(a.session.getState()).toMatchObject({ status: SESSION_STATUS.ANONYMOUS, endedReason: SESSION_END.SIGNED_OUT })
    expect(browser.messageQueue.at(-1).message).toEqual({ type: 'ended', reason: SESSION_END.SIGNED_OUT, revoking: fingerprint(token('refresh-1')) })

    await expect(done).resolves.toEqual({ confirmed: true })
    expect(browser.lock.calls).toBe(callsBefore) // logout never queued behind the lock
    expect(server.logouts).toEqual([token('refresh-1')])
    expect(server.live()).toEqual([])
  })

  it('leaves nothing behind if the tab closes right after the click', async () => {
    const browser = await signedIn()
    browser.server.park = true
    browser.a.session.logout() // the tab is gone before the request completes

    const reopened = browser.openTab('reopened')
    expect(reopened.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
    expect(reopened.session.hasStoredSession()).toBe(false)
  })

  it('does not claim the server revoked anything when the request fails', async () => {
    const { a, server, shared } = await signedIn()
    server.logoutFails = true
    await expect(a.session.logout()).resolves.toEqual({ confirmed: false })
    expect(shared.value).toBeNull()
    expect(a.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('needs no lock, so an unavailable lock cannot hold it up', async () => {
    const browser = createBrowser()
    const failingLock = () => Promise.reject(new ApiError({ code: 'REFRESH_LOCK_UNAVAILABLE' }))
    const tab = createSessionManager({
      http: { post: async () => ({ data: { data: { loggedOut: true } } }), get: async () => ({ data: { data: { user: USER } } }) },
      storage: { read: () => browser.shared.value, write: (v) => (browser.shared.value = v), clear: () => (browser.shared.value = null), subscribe: () => () => {} },
      channel: { available: false, post() {}, subscribe: () => () => {} },
      withLock: failingLock,
    })
    await tab.establish({ accessToken: 'access-1', refreshToken: token('refresh-1') })
    await expect(tab.logout()).resolves.toEqual({ confirmed: true })
    expect(browser.shared.value).toBeNull()
  })
})

describe('logout: nothing that was already running can bring the session back', () => {
  it('blocks new requests and refreshes once logout starts, without contacting the server', async () => {
    const { a, server } = await signedIn()
    server.park = true
    a.session.logout()
    const calls = server.refreshCalls

    await expect(a.session.getRequestToken()).resolves.toBeNull()
    await expect(a.session.refreshAccessToken()).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    expect(server.refreshCalls).toBe(calls)
  })

  it('revokes, and never stores, the token from a refresh in this tab that the server rotated first', async () => {
    const { a, server, shared } = await signedIn()
    server.park = true
    const refresh = a.session.refreshAccessToken().catch((error) => error)
    await settle()
    a.session.logout()

    await server.release('refresh') // the server rotates refresh-1 into refresh-2 ...
    await server.release('logout') // ... then logs out refresh-1, which no longer matters
    await expect(refresh).resolves.toMatchObject({ code: 'SESSION_EXPIRED' })
    await settle()
    await server.release('logout') // this tab revokes refresh-2, the token only it ever saw

    expect(server.logouts).toEqual([token('refresh-1'), token('refresh-2')])
    expect(server.live()).toEqual([])
    expect(shared.value).toBeNull()
    expect(a.session.getAccessToken()).toBeNull()
    expect(a.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('ends cleanly when the server logs the token out before the refresh arrives', async () => {
    const { a, server, shared } = await signedIn()
    server.park = true
    const refresh = a.session.refreshAccessToken().catch((error) => error)
    await settle()
    a.session.logout()

    await server.release('logout')
    await server.release('refresh') // refresh-1 is already revoked: 401, no new token at all
    await expect(refresh).resolves.toMatchObject({ code: 'SESSION_EXPIRED' })

    expect(server.reuse).toBe(0)
    expect(server.live()).toEqual([])
    expect(shared.value).toBeNull()
    expect(a.session.getState()).toMatchObject({ status: SESSION_STATUS.ANONYMOUS, endedReason: SESSION_END.SIGNED_OUT })
  })

  it("revokes another tab's in-flight rotation when the logout notice reaches it first", async () => {
    const { a, b, server, shared, deliverAll } = await signedIn({ second: true })
    server.park = true
    const refresh = b.session.refreshAccessToken().catch((error) => error)
    await settle()

    a.session.logout()
    deliverAll() // b hears about the logout while its request is still out
    expect(b.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)

    await server.release('refresh')
    await expect(refresh).resolves.toMatchObject({ code: 'SESSION_EXPIRED' })
    await settle()
    while (server.parked.length) await server.release()
    deliverAll()

    expect(server.live()).toEqual([])
    expect(shared.value).toBeNull()
    expect(b.session.getAccessToken()).toBeNull()
    expect(a.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('cleans up when the other tab stored its rotation just after this tab cleared storage', async () => {
    const { a, b, server, shared, deliverStorage, deliverMessages } = await signedIn({ second: true })
    server.park = true
    const refresh = b.session.refreshAccessToken()
    await settle()

    a.session.logout() // clears storage; neither the clear nor the notice has reached b yet
    await server.release('refresh')
    await refresh // b stored refresh-2 over a's clear, as Chrome can when the writes cross
    expect(shared.value).toBe(token('refresh-2'))

    deliverStorage()
    deliverMessages() // b's rotation broadcast reaches a; a's notice reaches b
    await settle()
    while (server.parked.length) await server.release()
    deliverStorage()
    deliverMessages()

    expect(shared.value).toBeNull()
    expect(server.live()).toEqual([]) // b revoked refresh-2: a only knew refresh-1
    expect(a.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS) // b's broadcast did not revive a
    expect(a.session.getAccessToken()).toBeNull()
    expect(b.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('does not let a peer answer revive a restore that was waiting when logout started', async () => {
    const browser = await signedIn()
    const reloaded = browser.openTab('reloaded') // has the stored token, no access token yet
    const restoring = reloaded.session.restore()
    await settle()

    reloaded.session.logout() // the visitor signs out while the restore waits for a peer
    browser.deliverMessages() // the peer answers the request, then hears the sign-out
    await settle()
    browser.deliverMessages() // the answer reaches the tab that has already signed out
    await restoring

    expect(reloaded.session.getState()).toMatchObject({ status: SESSION_STATUS.ANONYMOUS, endedReason: SESSION_END.SIGNED_OUT })
    expect(reloaded.session.getAccessToken()).toBeNull()
    expect(browser.a.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('never revokes a newer session that signed in while the logout request was out', async () => {
    const browser = await signedIn()
    const { a, server, shared } = browser
    server.park = true
    a.session.logout()

    const c = browser.openTab('c')
    server.park = false
    await c.session.establish({ accessToken: 'access-new', refreshToken: token('fresh-login') })
    server.family.set(token('fresh-login'), 'live')
    await server.release('logout')

    expect(server.logouts).toEqual([token('refresh-1')])
    expect(shared.value).toBe(token('fresh-login'))
    expect(c.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
  })
})

/**
 * Two tabs reloading together with expired access tokens: the `tabs > reload both tabs` scenario.
 * Each case is an ordering that real Chrome produced (see the Phase 4.1 report): the tab that wins
 * the lock rotates once, and the other must take its access token instead of rotating again.
 */
describe('two tabs reloading together', () => {
  const reloadBoth = (options) => {
    const browser = createBrowser()
    browser.storeSession()
    const a = browser.openTab('a', options)
    const b = browser.openTab('b', options)
    return { ...browser, a, b }
  }
  const expectOneSharedSession = ({ a, b, server }) => {
    expect(server.refreshCalls).toBe(1)
    expect(server.reuse).toBe(0)
    expect(a.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(b.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(a.session.getAccessToken()).toBe(b.session.getAccessToken())
  }

  it('starts dormant in both tabs and spends nothing before a session is needed', () => {
    const { a, b, server } = reloadBoth()
    expect(a.session.getState().status).toBe(SESSION_STATUS.DORMANT)
    expect(b.session.getState().status).toBe(SESSION_STATUS.DORMANT)
    expect(server.refreshCalls).toBe(0)
  })

  it('a tab that starts after the other rotated takes its token without the lock (12 of 13 rounds under load)', async () => {
    const browser = reloadBoth()
    const { a, b, lock } = browser
    const leader = b.session.restore()
    await settle()
    browser.deliverMessages() // b's token-request: a is dormant and cannot answer
    await vi.advanceTimersByTimeAsync(200) // b's peer wait ends; b rotates
    await leader
    const locksTaken = lock.calls

    browser.deliverAll() // b's new token and its rotation broadcast reach a, which then starts
    await a.session.restore()

    expectOneSharedSession(browser)
    expect(lock.calls).toBe(locksTaken)
  })

  it('a queued tab that sees the new token before the broadcast waits for the broadcast (3 of 29 rounds)', async () => {
    const browser = reloadBoth()
    const { a, b, lock } = browser
    lock.manual = true
    const restores = [b.session.restore(), a.session.restore()]
    await settle()
    browser.deliverMessages()
    await vi.advanceTimersByTimeAsync(200) // neither tab can answer the other; both queue for the lock
    lock.grant() // b rotates
    await settle()

    browser.deliverStorage() // a sees refresh-2 in storage ...
    lock.grant() // ... is granted the lock, but b's broadcast has not arrived
    await vi.advanceTimersByTimeAsync(100)
    browser.deliverMessages() // it arrives while a waits for it
    await Promise.all(restores)

    expectOneSharedSession(browser)
  })

  it('a queued tab that has both the new token and the broadcast does not rotate', async () => {
    const browser = reloadBoth()
    const { a, b, lock } = browser
    lock.manual = true
    const restores = [b.session.restore(), a.session.restore()]
    await settle()
    browser.deliverMessages()
    await vi.advanceTimersByTimeAsync(200)
    lock.grant()
    await settle()
    browser.deliverAll()
    lock.grant()
    await Promise.all(restores)

    expectOneSharedSession(browser)
  })

  it('works the same with the localStorage lease used where Web Locks are unavailable', async () => {
    const leaseStore = new Map()
    const store = { getItem: (k) => leaseStore.get(k) ?? null, setItem: (k, v) => leaseStore.set(k, v), removeItem: (k) => leaseStore.delete(k) }
    const { createRefreshLock } = await import('./refresh-lock')
    const browser = reloadBoth({ lockFor: (name) => createRefreshLock({ locks: null, store, tabId: name }) })
    const { a, b } = browser
    const restores = [b.session.restore(), a.session.restore()]
    for (let step = 0; step < 40; step++) {
      browser.deliverAll()
      await vi.advanceTimersByTimeAsync(25)
    }
    await Promise.all(restores)

    expectOneSharedSession(browser)
    expect(leaseStore.size).toBe(0) // the lease is released
  })
})

/**
 * The ordering not seen in Chrome during Phase 4.1 testing, but which Chrome's architecture allows:
 * the lock reaches the waiting tab before both the previous holder's new token and its broadcast.
 * Without the spent-token marker the waiting tab spends the old token again, the server sees reuse
 * and revokes the whole family, and every tab is signed out.
 */
describe('the lock arriving before the new token and the broadcast', () => {
  const queuedBehindRotation = async () => {
    const browser = createBrowser()
    browser.storeSession()
    const a = browser.openTab('a')
    const b = browser.openTab('b')
    browser.lock.manual = true
    const restores = [b.session.restore(), a.session.restore()]
    await settle()
    browser.deliverMessages()
    await vi.advanceTimersByTimeAsync(200) // both queue for the lock
    browser.lock.grant() // b rotates refresh-1 into refresh-2
    await settle()
    browser.lock.grant() // a holds the lock with neither refresh-2 nor the broadcast delivered
    await settle()
    return { ...browser, a, b, restores }
  }

  it('does not spend the token again: it waits for the broadcast and takes that token', async () => {
    const browser = await queuedBehindRotation()
    expect(browser.a.session.hasStoredSession()).toBe(true)
    await vi.advanceTimersByTimeAsync(500)
    browser.deliverAll() // the broadcast arrives during the wait
    await Promise.all(browser.restores)

    expect(browser.server.refreshCalls).toBe(1)
    expect(browser.server.reuse).toBe(0)
    expect(browser.a.session.getAccessToken()).toBe(browser.b.session.getAccessToken())
    expect(browser.a.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
  })

  it('keeps the session and offers a retry if the broadcast never comes', async () => {
    const browser = await queuedBehindRotation()
    await vi.advanceTimersByTimeAsync(2000)
    await Promise.all(browser.restores)

    expect(browser.server.refreshCalls).toBe(1)
    expect(browser.server.reuse).toBe(0)
    expect(browser.a.session.getState()).toMatchObject({ status: SESSION_STATUS.UNAVAILABLE, failure: { code: 'REFRESH_LOCK_UNAVAILABLE' } })
    expect(browser.a.session.hasStoredSession()).toBe(true)

    browser.lock.manual = false
    browser.deliverAll() // later, refresh-2 and the broadcast arrive; "Try again" restores the session
    await browser.a.session.restore()
    expect(browser.a.session.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(browser.server.refreshCalls).toBe(1)
    expect(browser.server.reuse).toBe(0)
  })

  it('still spends a token this tab marked itself, so a lost response ends safely as before', async () => {
    const browser = createBrowser()
    browser.storeSession()
    const a = browser.openTab('a')
    // An earlier refresh from this tab reached the server, which rotated refresh-1, but the response
    // never came back. The marker for refresh-1 is this tab's own.
    browser.server.family.set(token('refresh-1'), 'rotated')
    browser.server.family.set(token('refresh-lost'), 'live')
    browser.lock.markers.set(fingerprint(token('refresh-1')), a)

    await expect(a.session.refreshAccessToken(null)).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    expect(browser.server.reuse).toBe(1) // the documented limitation: reuse ends the session safely
    expect(a.session.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })
})
