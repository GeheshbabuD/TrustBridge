import { describe, expect, it } from 'vitest'
import { createTokenStorage } from './token-storage'
import { token } from '@/test/mock-backend'

describe('token storage', () => {
  it('round-trips a valid refresh token', () => {
    const storage = createTokenStorage({ store: window.localStorage })
    storage.write(token('refresh'))
    expect(storage.read()).toBe(token('refresh'))
    storage.clear()
    expect(storage.read()).toBeNull()
  })

  it('ignores a malformed value rather than sending it to the server', () => {
    const store = { getItem: () => '<script>', setItem() {}, removeItem() {} }
    expect(createTokenStorage({ store }).read()).toBeNull()
  })

  it('keeps working in memory when storage is blocked', () => {
    const blocked = {
      getItem() { throw new Error('denied') },
      setItem() { throw new Error('denied') },
      removeItem() { throw new Error('denied') },
    }
    const storage = createTokenStorage({ store: blocked })
    storage.write(token('memory'))
    expect(storage.read()).toBe(token('memory'))
    storage.clear()
    expect(storage.read()).toBeNull()
  })
})
