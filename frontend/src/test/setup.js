import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Lazy routes load real modules on first use, which takes a moment under test.
configure({ asyncUtilTimeout: 8000 })

// Browser APIs jsdom does not provide. These tests use mocked API responses only.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function close() {
  this.open = false
  this.dispatchEvent(new Event('close'))
}

window.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
})

globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Answers "no WebGL", so pages render their static fallbacks.
HTMLCanvasElement.prototype.getContext = () => null

window.scrollTo = () => {}
Element.prototype.scrollIntoView ??= () => {}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
