const CHANNEL_NAME = 'trustbridge.session'

/**
 * Same-origin messaging between tabs. Messages stay in memory and are never written to disk, which
 * is why the access token may pass through here but not through localStorage. Without
 * BroadcastChannel this is a no-op and `available` is false.
 */
export const createTabChannel = ({ Channel = globalThis.BroadcastChannel, name = CHANNEL_NAME } = {}) => {
  let channel = null
  try {
    if (typeof Channel === 'function') channel = new Channel(name)
  } catch {
    channel = null
  }
  const listeners = new Set()
  if (channel) channel.onmessage = (event) => listeners.forEach((listener) => listener(event.data))

  return Object.freeze({
    available: Boolean(channel),
    post(message) {
      try {
        channel?.postMessage(message)
      } catch {
        /* a closed channel only costs a cross-tab update */
      }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    close() {
      listeners.clear()
      channel?.close()
    },
  })
}
