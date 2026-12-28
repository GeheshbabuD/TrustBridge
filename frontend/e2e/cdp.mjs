// Minimal Chrome DevTools Protocol driver (needs Node's global WebSocket). No browser library is
// installed. Set CHROME_PATH if Chrome is not in the default Windows location.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let nextPort = 9400 + Math.floor(Math.random() * 300)

export async function launch() {
  const port = nextPort++
  // Always a new, empty profile. A run that is killed never removes its profile, and reusing one
  // (they used to be named after the port) brought back its stored session: the first page then
  // spent a refresh nobody asked for, and "a public page in a new tab spends no refresh" failed.
  const profileDir = mkdtempSync(path.join(os.tmpdir(), 'trustbridge-e2e-'))
  const proc = spawn(
    CHROME,
    [
      '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`,
      '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
      // Background tabs must keep running, or cross-tab tests would only measure throttling.
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )

  let version
  for (let i = 0; i < 60 && !version; i++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()
    } catch {
      await sleep(200)
    }
  }
  if (!version) {
    proc.kill()
    throw new Error('Chrome did not start. Set CHROME_PATH to your Chrome executable.')
  }

  const ws = new WebSocket(version.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })

  let nextId = 1
  const pending = new Map()
  const listeners = new Set()
  ws.onmessage = (message) => {
    const data = JSON.parse(message.data)
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id)
      pending.delete(data.id)
      if (data.error) reject(new Error(data.error.message))
      else resolve(data.result)
    } else if (data.method) {
      listeners.forEach((listener) => listener(data))
    }
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
    })

  return {
    send,
    on: (listener) => listeners.add(listener),
    off: (listener) => listeners.delete(listener),
    async close() {
      await send('Browser.close').catch(() => {})
      ws.close()
      proc.kill()
      await sleep(400)
      try {
        rmSync(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
      } catch {
        // Windows can hold Chrome's files briefly. A leftover temp folder must not fail a test run.
      }
    },
  }
}

const KEY_CODES = { Tab: 9, Escape: 27, Enter: 13, ' ': 32 }

/**
 * `newTab`: a new tab in the same window, which becomes the window's active tab; Chrome then runs
 * the other tabs' work and network requests behind it. `newWindow`: a tab in a window of its own,
 * so it stays the active tab there and nothing else in the browser outranks it.
 */
export async function openPage(browser, { width = 1440, height = 900, mobile = false, scale = 1, reducedMotion = false, newTab = false, newWindow = false } = {}) {
  const { targetInfos } = await browser.send('Target.getTargets')
  const existing = targetInfos.find((target) => target.type === 'page')
  const { targetId } = newTab || newWindow || !existing ? await browser.send('Target.createTarget', { url: 'about:blank', ...(newWindow ? { newWindow: true } : {}) }) : existing
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => browser.send(method, params, sessionId)

  const consoleMessages = []
  const requests = []
  browser.on((event) => {
    if (event.sessionId !== sessionId) return
    if (event.method === 'Runtime.consoleAPICalled') {
      consoleMessages.push({ type: event.params.type, text: event.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ') })
    } else if (event.method === 'Runtime.exceptionThrown') {
      consoleMessages.push({ type: 'exception', text: event.params.exceptionDetails.exception?.description ?? event.params.exceptionDetails.text })
    } else if (event.method === 'Log.entryAdded') {
      consoleMessages.push({ type: `log:${event.params.entry.level}`, text: `${event.params.entry.text} ${event.params.entry.url ?? ''}` })
    } else if (event.method === 'Network.requestWillBeSent') {
      requests.push(event.params.request.url)
    }
  })

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Log.enable')
  await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile })
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' }] })

  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
    return result.result.value
  }

  const waitFor = async (expression, timeout = 6000) => {
    const start = Date.now()
    let value
    while (Date.now() - start < timeout) {
      value = await evaluate(expression).catch(() => null)
      if (value) return value
      await sleep(60)
    }
    throw new Error(`Timed out waiting for: ${expression.slice(0, 120)}`)
  }

  const press = async (key) => {
    const code = KEY_CODES[key]
    const base = { key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code }
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base })
    if (key === 'Enter' || key === ' ') await send('Input.dispatchKeyEvent', { type: 'char', text: key === 'Enter' ? '\r' : ' ', ...base })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
    await sleep(40)
  }

  return {
    send,
    evaluate,
    waitFor,
    press,
    wait: sleep,
    consoleMessages,
    requests,
    async goto(url, settleMs = 500) {
      const loaded = new Promise((resolve) => {
        const listener = (event) => {
          if (event.sessionId === sessionId && event.method === 'Page.loadEventFired') {
            browser.off(listener)
            resolve()
          }
        }
        browser.on(listener)
      })
      await send('Page.navigate', { url })
      await Promise.race([loaded, sleep(15000)])
      await sleep(settleMs)
    },
    /** Trusted click, once the element has stopped moving and is really under the pointer. */
    async click(selector) {
      const target = `document.querySelector(${JSON.stringify(selector)})`
      const read = `(async () => { const el = ${target}; if (!el) return null; el.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d))); const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, onTarget: !!hit && (hit === el || el.contains(hit)) } })()`
      let box
      for (let i = 0; i < 80 && !box?.onTarget; i++) {
        box = await evaluate(read)
        if (!box?.onTarget) await sleep(40)
      }
      if (!box?.onTarget) throw new Error(`click: nothing clickable at ${selector}`)
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
      }
    },
    /** Types into an input through React's value tracking, without the text reaching any log. */
    async fill(selector, value) {
      await waitFor(`!!document.querySelector(${JSON.stringify(selector)})`)
      await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.focus(); document.execCommand('selectAll'); document.execCommand('insertText', false, ${JSON.stringify(value)}); })()`)
    },
    async screenshot(file, { fullPage = false } = {}) {
      let params = { format: 'png' }
      if (fullPage) {
        const { cssContentSize } = await send('Page.getLayoutMetrics')
        params = { ...params, captureBeyondViewport: true, clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 } }
      }
      const { data } = await send('Page.captureScreenshot', params)
      mkdirSync(path.dirname(file), { recursive: true })
      writeFileSync(file, Buffer.from(data, 'base64'))
    },
  }
}
