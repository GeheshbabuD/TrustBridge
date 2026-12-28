import { describe, expect, it, vi } from 'vitest'
import { LOCK_NAME, SPENT_PREFIX, createRefreshLock } from './refresh-lock'

const memoryStore = () => {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

const noWait = (ms) => new Promise((resolve) => setTimeout(resolve, Math.min(ms, 1)))

describe('with Web Locks', () => {
  it('uses an exclusive named lock', async () => {
    const request = vi.fn(async (_name, _options, task) => task())
    const lock = createRefreshLock({ locks: { request } })
    await expect(lock(async () => 'done')).resolves.toBe('done')
    expect(request.mock.calls[0][0]).toBe(LOCK_NAME)
    expect(request.mock.calls[0][1].mode).toBe('exclusive')
  })

  it('reports a timeout as a retryable error, not a sign-out', async () => {
    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' })
    const lock = createRefreshLock({ locks: { request: async () => { throw timeout } } })
    await expect(lock(async () => {})).rejects.toMatchObject({ code: 'REFRESH_LOCK_UNAVAILABLE' })
  })
})

describe('fallback lease', () => {
  it('runs one tab at a time', async () => {
    const store = memoryStore()
    const events = []
    const tab = (name) => createRefreshLock({ locks: null, store, tabId: name, wait: noWait })
    const work = (name) => async () => {
      events.push(`${name}:start`)
      await new Promise((resolve) => setTimeout(resolve, 5))
      events.push(`${name}:end`)
    }
    await Promise.all([tab('a')(work('a')), tab('b')(work('b'))])
    const [first] = events[0].split(':')
    expect(events[1]).toBe(`${first}:end`)
  })

  it('takes over a lease left by a crashed tab', async () => {
    const store = memoryStore()
    store.setItem('trustbridge.session.refresh-lease', JSON.stringify({ owner: 'crashed', expiresAt: Date.now() - 1 }))
    const lock = createRefreshLock({ locks: null, store, tabId: 'me', wait: noWait })
    await expect(lock(async () => 'ok')).resolves.toBe('ok')
  })

  it('gives up with a retryable error while another tab holds the lease', async () => {
    const store = memoryStore()
    let clock = 0
    store.setItem('trustbridge.session.refresh-lease', JSON.stringify({ owner: 'other', expiresAt: 1_000_000 }))
    const lock = createRefreshLock({
      locks: null,
      store,
      tabId: 'me',
      now: () => (clock += 5000),
      wait: noWait,
    })
    await expect(lock(async () => 'never')).rejects.toMatchObject({ code: 'REFRESH_LOCK_UNAVAILABLE' })
  })

  it('releases the lease when the task fails', async () => {
    const store = memoryStore()
    const lock = createRefreshLock({ locks: null, store, tabId: 'me', wait: noWait })
    await expect(lock(async () => { throw new Error('boom') })).rejects.toThrow('boom')
    expect(store.getItem('trustbridge.session.refresh-lease')).toBeNull()
  })
})

it('runs directly when no shared storage exists, because tabs cannot share a session then', async () => {
  const lock = createRefreshLock({ locks: null, store: null })
  await expect(lock(async () => 'solo')).resolves.toBe('solo')
})

/** A lock manager shared by several tabs: exclusive names, granted in request order, with query(). */
const sharedLocks = () => {
  const held = new Map()
  const queues = new Map()
  const grant = (name) => {
    const next = queues.get(name)?.shift()
    if (!next) return
    held.set(name, true)
    Promise.resolve()
      .then(() => next.callback({ name }))
      .then(next.resolve, next.reject)
      .finally(() => {
        held.delete(name)
        grant(name)
      })
  }
  return {
    request(name, options, callback) {
      const task = typeof options === 'function' ? options : callback
      if (options?.ifAvailable && held.has(name)) return Promise.resolve().then(() => task(null))
      return new Promise((resolve, reject) => {
        if (!queues.has(name)) queues.set(name, [])
        queues.get(name).push({ callback: task, resolve, reject })
        if (!held.has(name)) grant(name)
      })
    },
    query: async () => ({ held: [...held.keys()].map((name) => ({ name })) }),
  }
}

describe('spent-token markers', () => {
  const twoTabs = () => {
    const locks = sharedLocks()
    return [createRefreshLock({ locks }), createRefreshLock({ locks })]
  }

  it('lets every other tab see that a token was spent, but a tab ignores its own marker', async () => {
    const [a, b] = twoTabs()
    await a.markSpent('token-one')
    await expect(b.wasSpent('token-one')).resolves.toBe(true)
    await expect(a.wasSpent('token-one')).resolves.toBe(false)
    await expect(b.wasSpent('token-two')).resolves.toBe(false)
  })

  it('releases its previous marker once it holds the next one', async () => {
    const [a, b] = twoTabs()
    await a.markSpent('token-one')
    await a.markSpent('token-two')
    await new Promise((resolve) => setTimeout(resolve, 0)) // let the release settle, as a browser would
    await expect(b.wasSpent('token-one')).resolves.toBe(false)
    await expect(b.wasSpent('token-two')).resolves.toBe(true)
  })

  it('never waits on its own marker when the same token is marked again', async () => {
    const [a] = twoTabs()
    await a.markSpent('token-one')
    await expect(a.markSpent('token-one')).resolves.toBeUndefined()
  })

  it('names markers by fingerprint, never by the token itself', async () => {
    const locks = sharedLocks()
    const lock = createRefreshLock({ locks })
    await lock.markSpent('the-actual-refresh-token-value')
    const { held } = await locks.query()
    expect(held.map((entry) => entry.name).join()).not.toContain('the-actual-refresh-token-value')
    expect(held[0].name.startsWith(SPENT_PREFIX)).toBe(true)
  })

  it("never queues behind another tab's marker for the same token", async () => {
    const [a, b] = twoTabs()
    await a.markSpent('token-one')
    await expect(b.markSpent('token-one')).resolves.toBeUndefined() // resolves at once, holding nothing
    await expect(b.wasSpent('token-one')).resolves.toBe(true)
  })

  it('reports nothing spent where the lock manager cannot be queried', async () => {
    const lock = createRefreshLock({ locks: { request: async (_name, _options, task) => (typeof _options === 'function' ? _options() : task()) } })
    await expect(lock.wasSpent('token-one')).resolves.toBe(false)
  })

  it('has no markers on the fallback lease, which keeps its documented limits', () => {
    const lock = createRefreshLock({ locks: null, store: memoryStore() })
    expect(lock.markSpent).toBeUndefined()
    expect(lock.wasSpent).toBeUndefined()
  })
})
