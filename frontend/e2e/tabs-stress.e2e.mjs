// Two-tab reload stress, for investigating `tabs > reload both tabs`. Real Chrome and real Web Locks,
// against the MOCKED backend. It repeats the same scenario with the same 6 second limit as the tabs
// suite, and adds what that suite cannot show: what each tab was doing when a round failed.
//
//   node e2e/tabs-stress.e2e.mjs --sessions 20 --label normal
//   node e2e/tabs-stress.e2e.mjs --sessions 20 --label burn --burn 18 --throttle 4
//
// --burn N starts N busy-loop processes; --throttle R slows both renderers by R (CDP). Each burner
// stops by itself, so an interrupted run cannot leave the machine loaded. Tokens are never printed:
// they are reduced to the mock's sequence numbers before anything is logged.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, openPage } from './cdp.mjs'
import { startMockBackend } from './mock-backend.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const BASE = 'http://127.0.0.1:4319'
const PASSWORD = 'correct-horse-battery'
const READY = 'Set up two-step verification'
const ROUND_LIMIT_MS = 6000 // The default waitFor limit the tabs suite uses. Do not raise it here.
const OBSERVE_MS = 12000
const SESSION_KEY = 'trustbridge.session.v1'

const flag = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}
const SESSIONS = Number(flag('sessions', 10))
const ROUNDS = Number(flag('rounds', 3))
const LABEL = flag('label', 'run')
const BURNERS = Number(flag('burn', 0))
const THROTTLE = Number(flag('throttle', 1))
const LOG_DIR = flag('out', path.join(os.tmpdir(), 'trustbridge-stress'))
const BURN_LIMIT_MS = Number(flag('burn-limit-ms', 9 * 60 * 1000))

const at = (pathname) => `location.pathname === ${JSON.stringify(pathname)}`
const heading = (text) => `[...document.querySelectorAll('h1')].some((h) => h.textContent.trim() === ${JSON.stringify(text)})`
const buttonByText = (text) => `[...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)})`
const ready = `document.body.textContent.includes(${JSON.stringify(READY)})`

// Installed before the app loads. It only records: every call passes straight through.
const PROBE = `(() => {
  const start = performance.now()
  const events = (window.__probe = [])
  const log = (kind, detail) => { if (events.length < 400) events.push([Math.round(performance.now() - start), kind, detail]) }
  const Native = window.BroadcastChannel
  window.BroadcastChannel = class extends Native {
    constructor(name) {
      super(name)
      this.addEventListener('message', (event) => log('bc-in', event.data?.type))
    }
    postMessage(message) {
      log('bc-out', message?.type)
      super.postMessage(message)
    }
  }
  const request = LockManager.prototype.request
  LockManager.prototype.request = function (name, options, task) {
    log('lock-request', name)
    return request.call(this, name, options, async (lock) => {
      log('lock-granted', name)
      try {
        return await task(lock)
      } finally {
        log('lock-released', name)
      }
    })
  }
  const setItem = Storage.prototype.setItem
  const removeItem = Storage.prototype.removeItem
  Storage.prototype.setItem = function (key, value) {
    log('store-write', key)
    return setItem.call(this, key, value)
  }
  Storage.prototype.removeItem = function (key) {
    log('store-remove', key)
    return removeItem.call(this, key)
  }
  addEventListener('storage', (event) => log('store-event', event.key))
})()`

// The session lives in a closure, so read it where React holds it, not through the DOM.
const READ_SESSION = `(() => {
  const root = document.getElementById('root')
  const key = root && Object.keys(root).find((name) => name.startsWith('__reactContainer$'))
  if (!key) return null
  const first = root[key]
  const stack = [first?.stateNode?.current ?? first]
  while (stack.length) {
    const fiber = stack.pop()
    if (!fiber) continue
    const value = fiber.memoizedProps?.value
    if (value && typeof value === 'object' && 'hasSession' in value) {
      return { status: value.status, endedReason: value.endedReason, failure: value.failure, hasUser: Boolean(value.user) }
    }
    stack.push(fiber.sibling, fiber.child)
  }
  return null
})()`

const safely = (promise, fallback = null) => promise.catch((error) => fallback ?? { unreadable: error.message.slice(0, 120) })

const capture = async (page, tabName, mock) => {
  const summary = await safely(page.evaluate(`(async () => ({
    route: location.pathname,
    readyState: document.readyState,
    headings: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()),
    retryScreen: ${heading('We could not confirm your session')},
    checkingSession: !!document.querySelector('[aria-busy="true"]'),
    securityRetry: !!${buttonByText('Try again')},
    text: document.querySelector('main')?.innerText.slice(0, 200),
    session: ${READ_SESSION},
    locks: await navigator.locks.query().then((state) => ({ held: state.held.map((l) => l.name), pending: state.pending.map((l) => l.name) })),
    probe: (window.__probe ?? []).slice(-60),
  }))()`))
  const stored = await safely(page.evaluate(`localStorage.getItem(${JSON.stringify(SESSION_KEY)})`), 'unreadable')
  return { tab: tabName, ...summary, storedToken: mock.describeToken(stored), failedRequests: page.requests.length }
}

const whenReady = async (page, limit) => {
  const start = Date.now()
  try {
    await page.waitFor(ready, limit)
    return { ok: true, ms: Date.now() - start }
  } catch {
    return { ok: false, ms: Date.now() - start }
  }
}

const clickButton = async (page, text) => {
  await page.waitFor(`!!${buttonByText(text)}`)
  await page.evaluate(`${buttonByText(text)}.setAttribute('data-e2e', 'target')`)
  await page.click('[data-e2e="target"]')
  await page.evaluate(`document.querySelector('[data-e2e="target"]')?.removeAttribute('data-e2e')`)
}

const signUp = async (page, email) => {
  await page.goto(`${BASE}/register`)
  await page.fill('input[name="displayName"]', 'Asha')
  await page.fill('input[name="email"]', email)
  await page.fill('input[name="password"]', PASSWORD)
  await page.fill('input[name="confirmation"]', PASSWORD)
  await clickButton(page, 'Create account')
  await page.waitFor(`${at('/login')} && document.body.textContent.includes('Your account is ready')`, 15000)
  await page.goto(`${BASE}/login`)
  await page.fill('input[name="email"]', email)
  await page.fill('input[name="password"]', PASSWORD)
  await clickButton(page, 'Log in')
  await page.waitFor(`${at('/account')} && ${heading('Profile')}`, 15000)
}

/** After a failed round: does it clear alone, and does the retry the user would see work? */
const observeFailure = async (pages, failed, mock) => {
  const outcome = {}
  for (const { page, name } of failed) {
    const recovered = await whenReady(page, OBSERVE_MS)
    if (recovered.ok) {
      outcome[name] = { recovered: 'by itself', afterMs: recovered.ms }
      continue
    }
    const hadRetry = await page.evaluate(`!!${buttonByText('Try again')}`).catch(() => false)
    if (!hadRetry) {
      outcome[name] = { recovered: false, retry: 'not offered', state: await capture(page, name, mock) }
      continue
    }
    await clickButton(page, 'Try again')
    const retried = await whenReady(page, ROUND_LIMIT_MS)
    outcome[name] = { recovered: retried.ok ? 'through Try again' : false, retry: 'offered', afterMs: retried.ms }
  }
  return outcome
}

const runSession = async (mock, index, tally, failures) => {
  mock.reset()
  const email = `stress-${index}@example.com`
  const browser = await launch()
  try {
    const first = await openPage(browser)
    const second = await openPage(browser, { newTab: true })
    const pages = [{ page: first, name: 'first' }, { page: second, name: 'second' }]
    for (const { page } of pages) {
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: PROBE })
      if (THROTTLE > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE })
    }

    await signUp(first, email)
    await second.goto(`${BASE}/legal/terms`, 400)
    await second.goto(`${BASE}/account`, 300)
    await second.waitFor(`${at('/account')} && ${heading('Profile')}`, 15000)
    await second.wait(400)
    await first.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account/security"]').click()`)
    await first.waitFor(ready, 15000)
    await first.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account"]').click()`)
    await first.waitFor(heading('Profile'), 15000)

    for (let round = 1; round <= ROUNDS; round++) {
      mock.expireAccessTokens()
      const before = { refreshes: mock.stats().refreshCalls, reuse: mock.stats().reuseDetected }
      const started = Date.now()
      await Promise.all(pages.map(({ page }) => page.goto(`${BASE}/account/security`, 0)))
      const loadMs = Date.now() - started
      const results = await Promise.all(pages.map(({ page }) => whenReady(page, ROUND_LIMIT_MS)))
      const rotations = mock.stats().refreshCalls - before.refreshes
      const reuse = mock.stats().reuseDetected - before.reuse
      const failed = pages.filter((_, i) => !results[i].ok)
      tally.rounds += 1
      tally.rotations[rotations] = (tally.rotations[rotations] ?? 0) + 1
      tally.reuse += reuse
      tally.slowestMs = Math.max(tally.slowestMs, ...results.map((result) => result.ms + loadMs))
      if (failed.length) {
        tally.failedRounds += 1
        const states = await Promise.all(pages.map(({ page, name }) => capture(page, name, mock)))
        const server = mock.stats().timeline.slice(-30)
        const outcome = await observeFailure(pages, failed, mock)
        failures.push({ session: index, round, loadMs, rotations, reuse, results, states, server, outcome, consoleErrors: pages.flatMap(({ page, name }) => page.consoleMessages.filter((m) => /error|exception/i.test(m.type) && !/Failed to load resource|THREE|GL Driver/.test(m.text)).map((m) => `${name}: ${m.text.slice(0, 200)}`)) })
        console.log(`FAIL session ${index} round ${round} ${JSON.stringify({ loadMs, rotations, reuse, results })}`)
        for (const state of states) console.log(`  ${state.tab}: ${JSON.stringify({ route: state.route, status: state.session?.status, failure: state.session?.failure, retryScreen: state.retryScreen, checking: state.checkingSession, securityRetry: state.securityRetry, locks: state.locks, stored: state.storedToken })}`)
        console.log(`  outcome: ${JSON.stringify(outcome, (key, value) => (key === 'state' ? undefined : value))}`)
        return // This session may be dead: the next one starts clean, as a fresh suite run would.
      }
    }
  } catch (error) {
    tally.crashes += 1
    console.log(`CRASH session ${index}: ${error.message.slice(0, 200)}`)
  } finally {
    await browser.close()
  }
}

const burners = []
const startBurners = () => {
  for (let i = 0; i < BURNERS; i++) {
    burners.push(spawn(process.execPath, ['-e', `const end = Date.now() + ${BURN_LIMIT_MS}; while (Date.now() < end) {}`], { stdio: 'ignore' }))
  }
}
const stopBurners = () => burners.forEach((burner) => burner.kill())
process.on('exit', stopBurners)

const mock = await startMockBackend()
const preview = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4319', '--strictPort'], { cwd: root, stdio: 'ignore' })
const tally = { label: LABEL, sessions: 0, rounds: 0, failedRounds: 0, crashes: 0, reuse: 0, rotations: {}, slowestMs: 0, burners: BURNERS, throttle: THROTTLE }
const failures = []
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${BASE}/`).then((r) => r.ok).catch(() => false)) break
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  startBurners()
  for (let index = 1; index <= SESSIONS; index++) {
    tally.sessions += 1
    await runSession(mock, index, tally, failures)
  }
} finally {
  stopBurners()
  preview.kill()
  await mock.close()
}
mkdirSync(LOG_DIR, { recursive: true })
writeFileSync(path.join(LOG_DIR, `${LABEL}.json`), JSON.stringify({ tally, failures }, null, 2))
console.log(`SUMMARY ${JSON.stringify(tally)}`)
process.exitCode = failures.length || tally.crashes ? 1 : 0
process.exit()
