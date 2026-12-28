const STORAGE_KEY = 'trustbridge.session.v1'
const REFRESH_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

const defaultStore = () => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null // Storage can be blocked by browser settings.
  }
}

/**
 * Holds the refresh token, the only credential that outlives a page. See README.md in this folder
 * for why it is in localStorage. Access tokens, passwords, MFA secrets and recovery codes are never
 * written here. If storage is unavailable the session lasts until the page closes.
 */
export const createTokenStorage = ({ store = defaultStore(), target = typeof window === 'undefined' ? null : window } = {}) => {
  let fallback = null

  const read = () => {
    let value = fallback
    try {
      if (store) value = store.getItem(STORAGE_KEY)
    } catch {
      /* fall through to the in-memory value */
    }
    return typeof value === 'string' && REFRESH_TOKEN_PATTERN.test(value) ? value : null
  }

  const write = (token) => {
    fallback = token
    try {
      store?.setItem(STORAGE_KEY, token)
    } catch {
      /* the in-memory value keeps this tab working */
    }
  }

  const clear = () => {
    fallback = null
    try {
      store?.removeItem(STORAGE_KEY)
    } catch {
      /* nothing else can be done */
    }
  }

  /** Fires when another tab changes the token: the fallback for browsers without BroadcastChannel. */
  const subscribe = (listener) => {
    if (!target?.addEventListener) return () => {}
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) listener(read())
    }
    target.addEventListener('storage', onStorage)
    return () => target.removeEventListener('storage', onStorage)
  }

  return Object.freeze({ read, write, clear, subscribe })
}
