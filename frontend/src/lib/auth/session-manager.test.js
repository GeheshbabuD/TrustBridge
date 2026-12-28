import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/errors'
import { SESSION_END, SESSION_STATUS, createSessionManager } from './session-manager'
import { fail, ok, token, USER } from '@/test/mock-backend'

/**
 * A browser with several tabs: one shared store, message bus and lock, like the real thing. The
 * fake server applies the backend's rule: a used refresh token fails, and revokes the whole family.
 */
const createBrowser = () => {
  const stored = { value: null }
  const storageListeners = new Set()
  const storage = {
    read: () => stored.value,
    write: (value) => {
      stored.value = value
    },
    clear: () => {
      stored.value = null
    },
    subscribe: (listener) => {
      storageListeners.add(listener)
      return () => storageListeners.delete(listener)
    },
  }

  const tabs = new Set()
  const createChannel = () => {
    const tab = { listener: null }
    tabs.add(tab)
    return {
      available: true,
      post: (message) => {
        tabs.forEach((other) => {
          if (other !== tab) setTimeout(() => other.listener?.(message), 0)
        })
      },
      subscribe: (listener) => {
        tab.listener = listener
        return () => {}
      },
    }
  }

  let queue = Promise.resolve()
  const withLock = (task) => {
    const run = queue.then(task, task)
    queue = run.catch(() => {})
    return run
  }

  const server = {
    current: token('refresh-1'),
    family: 'live',
    generation: 1,
    refreshCalls: 0,
    reused: [],
    logouts: [],
    nextRefresh: null,
    user: USER,
  }

  const http = {
    post: async (url, body) => {
      if (url === '/auth/logout') {
        server.logouts.push(body.refreshToken)
        if (server.failLogout) throw new ApiError({ code: 'NETWORK_ERROR' })
        return { data: { data: { loggedOut: true } } }
      }
      server.refreshCalls += 1
      if (server.nextRefresh) {
        const planned = server.nextRefresh
        server.nextRefresh = null
        throw planned
      }
      await new Promise((resolve) => setTimeout(resolve, 5))
      if (body.refreshToken !== server.current || server.family !== 'live') {
        server.reused.push(body.refreshToken)
        server.family = 'revoked'
        throw new ApiError({ status: 401, code: 'INVALID_REFRESH_TOKEN' })
      }
      server.generation += 1
      server.current = token(`refresh-${server.generation}`)
      return { data: { data: { accessToken: `access-${server.generation}`, refreshToken: server.current, tokenType: 'Bearer' } } }
    },
    get: async () => ({ data: { data: { user: server.user } } }),
  }

  const openTab = () => createSessionManager({ http, storage, channel: createChannel(), withLock, peerReplyMs: 80, peerRotationMs: 150 })

  return { storage, server, openTab, stored }
}

const signedIn = async () => {
  const browser = createBrowser()
  const tab = browser.openTab()
  await tab.establish({ accessToken: 'access-1', refreshToken: browser.server.current })
  return { ...browser, tab }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 60))

describe('starting up', () => {
  it('is anonymous with nothing stored', () => {
    expect(createBrowser().openTab().getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })

  it('stays dormant and spends no refresh until a session is needed', () => {
    const browser = createBrowser()
    browser.stored.value = browser.server.current
    expect(browser.openTab().getState().status).toBe(SESSION_STATUS.DORMANT)
    expect(browser.server.refreshCalls).toBe(0)
  })

  it('restores a stored session and loads the user', async () => {
    const browser = createBrowser()
    browser.stored.value = browser.server.current
    const tab = browser.openTab()
    await tab.restore()
    expect(tab.getState()).toMatchObject({ status: SESSION_STATUS.AUTHENTICATED, user: { role: 'USER' } })
    expect(browser.server.refreshCalls).toBe(1)
  })

  it('reads the role from /users/me, because the login response has none', async () => {
    const { tab } = await signedIn()
    expect(tab.getState().user.role).toBe('USER')
  })
})

describe('refresh within a tab', () => {
  it('rotates once for many concurrent callers', async () => {
    const { tab, server } = await signedIn()
    const results = await Promise.all(Array.from({ length: 5 }, () => tab.refreshAccessToken()))
    expect(server.refreshCalls).toBe(1)
    expect(new Set(results).size).toBe(1)
    expect(server.reused).toEqual([])
  })

  it('stores the new refresh token and keeps the access token out of storage', async () => {
    const { tab, server, stored } = await signedIn()
    await tab.refreshAccessToken()
    expect(stored.value).toBe(server.current)
    expect(JSON.stringify(stored)).not.toContain('access-')
  })

  it('does not rotate for a token that was already replaced', async () => {
    const { tab, server } = await signedIn()
    await tab.refreshAccessToken()
    const calls = server.refreshCalls
    await expect(tab.refreshAccessToken('access-1')).resolves.toBe(tab.getAccessToken())
    expect(server.refreshCalls).toBe(calls)
  })

  it('makes requests wait for a rotation in progress instead of sending a dead token', async () => {
    const { tab } = await signedIn()
    const rotation = tab.refreshAccessToken()
    const [requestToken, rotated] = await Promise.all([tab.getRequestToken(), rotation])
    expect(requestToken).toBe(rotated)
  })
})

describe('refresh across tabs', () => {
  it('rotates once when two tabs refresh at the same moment, and both end up with the new token', async () => {
    const { tab: first, server, openTab } = await signedIn()
    const second = openTab()
    await second.restore()
    const calls = server.refreshCalls
    const failed = first.getAccessToken()

    const [a, b] = await Promise.all([first.refreshAccessToken(failed), second.refreshAccessToken(failed)])

    expect(server.refreshCalls).toBe(calls + 1)
    expect(a).toBe(b)
    expect(server.reused).toEqual([])
    expect(server.family).toBe('live')
  })

  it('gives a new tab a live token from a peer, with no refresh', async () => {
    const { tab, server, openTab } = await signedIn()
    const calls = server.refreshCalls
    const second = openTab()
    await second.restore()
    expect(server.refreshCalls).toBe(calls)
    expect(second.getAccessToken()).toBe(tab.getAccessToken())
    expect(second.getState().user.email).toBe(USER.email)
  })

  it('passes a rotation to peers, so they do not rotate in turn', async () => {
    const { tab, server, openTab } = await signedIn()
    const second = openTab()
    await second.restore()
    await tab.refreshAccessToken()
    await settle()
    const calls = server.refreshCalls
    expect(second.getAccessToken()).toBe(tab.getAccessToken())
    await second.getRequestToken()
    expect(server.refreshCalls).toBe(calls)
  })

  it('uses the newest stored token, never a stale one, when a peer rotated but its message is lost', async () => {
    const { tab, server, stored, openTab } = await signedIn()
    const second = openTab()
    await second.restore()
    const failed = tab.getAccessToken()
    // A peer rotates; no broadcast reaches this tab.
    server.generation += 1
    server.current = token(`refresh-${server.generation}`)
    stored.value = server.current

    await tab.refreshAccessToken(failed)

    expect(server.reused).toEqual([])
    expect(server.family).toBe('live')
  })

  it('signs every tab out together', async () => {
    const { tab, openTab } = await signedIn()
    const second = openTab()
    await second.restore()
    await tab.logout()
    await settle()
    expect(second.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
    expect(second.getAccessToken()).toBeNull()
  })

  it('tells other tabs when the session has expired', async () => {
    const { tab, server, openTab } = await signedIn()
    const second = openTab()
    await second.restore()
    server.family = 'revoked'
    await expect(tab.refreshAccessToken()).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    await settle()
    expect(second.getState()).toMatchObject({ status: SESSION_STATUS.ANONYMOUS, endedReason: SESSION_END.EXPIRED })
  })
})

describe('failed refreshes', () => {
  it('ends the session on an invalid refresh token', async () => {
    const { tab, server, stored } = await signedIn()
    server.family = 'revoked'
    await expect(tab.refreshAccessToken()).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    expect(tab.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
    expect(stored.value).toBeNull()
  })

  it('does not sign out on 429, and does not retry during the cooldown', async () => {
    const { tab, server, stored } = await signedIn()
    const refreshToken = stored.value
    server.nextRefresh = new ApiError({ status: 429, code: 'AUTH_SESSION_RATE_LIMITED', retryAfterSeconds: 30 })

    await expect(tab.refreshAccessToken()).rejects.toMatchObject({ code: 'AUTH_SESSION_RATE_LIMITED' })
    expect(tab.getState().status).toBe(SESSION_STATUS.AUTHENTICATED)
    expect(stored.value).toBe(refreshToken)

    const calls = server.refreshCalls
    await expect(tab.refreshAccessToken()).rejects.toMatchObject({ code: 'AUTH_SESSION_RATE_LIMITED' })
    expect(server.refreshCalls).toBe(calls)
  })

  it('keeps the session through a network failure and backs off', async () => {
    const { tab, server, stored } = await signedIn()
    server.nextRefresh = new ApiError({ code: 'NETWORK_ERROR' })
    await expect(tab.refreshAccessToken()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(stored.value).not.toBeNull()
    const calls = server.refreshCalls
    await expect(tab.refreshAccessToken()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(server.refreshCalls).toBe(calls)
  })

  it('reports a rate-limited restore as unavailable, keeping the stored session', async () => {
    const browser = createBrowser()
    browser.stored.value = browser.server.current
    browser.server.nextRefresh = new ApiError({ status: 429, code: 'AUTH_SESSION_RATE_LIMITED' })
    const tab = browser.openTab()
    await tab.restore()
    expect(tab.getState()).toMatchObject({ status: SESSION_STATUS.UNAVAILABLE, failure: { code: 'AUTH_SESSION_RATE_LIMITED' } })
    expect(browser.stored.value).not.toBeNull()
  })
})

describe('logout', () => {
  it('clears local state even when the request fails', async () => {
    const { tab, server, stored } = await signedIn()
    server.failLogout = true
    await tab.logout()
    expect(tab.getState()).toMatchObject({ status: SESSION_STATUS.ANONYMOUS, user: null })
    expect(tab.getAccessToken()).toBeNull()
    expect(stored.value).toBeNull()
  })

  it('revokes the newest token when a refresh is running', async () => {
    const { tab, server } = await signedIn()
    const refresh = tab.refreshAccessToken().catch(() => {})
    await tab.logout()
    await refresh
    expect(server.logouts).toEqual([server.current])
  })

  it('does not come back to life when a running refresh finishes', async () => {
    const { tab } = await signedIn()
    const refresh = tab.refreshAccessToken().catch(() => {})
    await tab.logout()
    await refresh
    expect(tab.getAccessToken()).toBeNull()
    expect(tab.getState().status).toBe(SESSION_STATUS.ANONYMOUS)
  })
})

describe('recovery codes', () => {
  it('survive the session ending, until they are acknowledged', async () => {
    const { tab } = await signedIn()
    tab.holdRecoveryCodes(['A'.repeat(32)], { reauthenticate: true })
    tab.endSession(SESSION_END.EXPIRED)
    expect(tab.getState().recoveryCodes.codes).toHaveLength(1)
    tab.acknowledgeRecoveryCodes()
    expect(tab.getState().recoveryCodes).toBeNull()
  })

  it('are never written to storage', async () => {
    const { tab, stored } = await signedIn()
    tab.holdRecoveryCodes(['B'.repeat(32)])
    expect(JSON.stringify(stored)).not.toContain('BBBB')
  })
})

describe('test fixtures', () => {
  it('build the documented response shapes', () => {
    expect(ok({ a: 1 }).body.success).toBe(true)
    expect(fail(429, 'X').body.error.code).toBe('X')
  })
})
