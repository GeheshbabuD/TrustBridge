// Browser tests: the production build in real Chrome, against a MOCKED backend (see mock-backend.mjs).
// Real here: Web Locks, BroadcastChannel, layout, focus, colour contrast. Not real: the API.
//
//   npm run build && npm run test:e2e [suite]
//
// Needs port 3000 free for the mock, and starts `vite preview` on 4319, which proxies /api to it.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, openPage } from './cdp.mjs'
import { startMockBackend } from './mock-backend.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const SHOTS = process.env.E2E_SHOTS ?? path.join(os.tmpdir(), 'trustbridge-e2e-shots')
const BASE = 'http://127.0.0.1:4319'
const PASSWORD = 'correct-horse-battery'
const NEW_PASSWORD = 'an-even-better-password'
const NOISE = [/THREE\.Clock: This module has been deprecated/, /GL Driver Message/]
const FEATURES = ['escrow', 'wallet', 'payments', 'disputes', 'tracking', 'verification'].map((name) => `/features/${name}`)
const AXE_SOURCE = readFileSync(path.join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')

const results = []
const check = (suite, name, ok, detail = '') => {
  results.push(Boolean(ok))
  const text = detail === '' ? '' : ` -> ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`
  console.log(`${ok ? 'PASS' : 'FAIL'} [${suite}] ${name}${text.slice(0, 300)}`)
}
const problems = (page, allow = []) =>
  page.consoleMessages.filter((m) => /error|exception|warn/i.test(m.type) && !NOISE.some((re) => re.test(m.text)) && !allow.some((re) => re.test(m.text)))
// A rejected login or an expected 401 is logged by Chrome as a failed resource, not by the app.
const EXPECTED_HTTP = [/Failed to load resource/]

const at = (pathname) => `location.pathname === ${JSON.stringify(pathname)}`
const heading = (text) => `[...document.querySelectorAll('h1')].some((h) => h.textContent.trim() === ${JSON.stringify(text)})`
const buttonByText = (text) => `[...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)})`

const clickButton = async (page, text) => {
  await page.waitFor(`!!${buttonByText(text)}`)
  await page.evaluate(`${buttonByText(text)}.setAttribute('data-e2e', 'target')`)
  await page.click('[data-e2e="target"]')
  await page.evaluate(`document.querySelector('[data-e2e="target"]')?.removeAttribute('data-e2e')`)
}

const register = async (page, email) => {
  await page.goto(`${BASE}/register`)
  await page.fill('input[name="displayName"]', 'Asha')
  await page.fill('input[name="email"]', email)
  await page.fill('input[name="password"]', PASSWORD)
  await page.fill('input[name="confirmation"]', PASSWORD)
  await clickButton(page, 'Create account')
  await page.waitFor(`${at('/login')} && document.body.textContent.includes('Your account is ready')`)
}

const signIn = async (page, email, password = PASSWORD) => {
  await page.goto(`${BASE}/login`)
  await page.fill('input[name="email"]', email)
  await page.fill('input[name="password"]', password)
  await clickButton(page, 'Log in')
}

const signedInAccount = async (page, email) => {
  await register(page, email)
  await signIn(page, email)
  await page.waitFor(`${at('/account')} && ${heading('Profile')}`)
}

// ---------------------------------------------------------------- A. Routes and regressions
async function routes({ mock }) {
  const S = 'routes'
  mock.reset()
  const browser = await launch()
  try {
    const page = await openPage(browser)
    await page.goto(`${BASE}/`, 1500)
    check(S, 'homepage renders', await page.evaluate(`document.querySelector('h1')?.textContent.includes('secure bridge')`))
    const authChunks = page.requests.filter((url) => /\/(LoginPage|RegisterPage|VerifyMfaPage|AccountLayout|SecurityPage|MfaSetupPage|ProfilePage|dist)-[A-Za-z0-9_-]+.js/.test(url))
    // uqr builds into a chunk named dist-*, so match that name or this check could never fail.
    check(S, 'homepage downloads no auth page or QR code', authChunks.length === 0, authChunks)
    check(S, 'an anonymous visitor makes no API calls', mock.stats().requests.length === 0, mock.stats().requests)

    for (const route of FEATURES) {
      await page.goto(`${BASE}${route}`, 700)
      const ok = await page.evaluate(`document.querySelectorAll('h1').length === 1 && !!document.querySelector('nav[aria-label="Feature pages"] [aria-current="page"]')`)
      check(S, `${route} still renders`, ok)
    }

    for (const [route, title] of [['/login', 'Log in'], ['/register', 'Create your account']]) {
      await page.goto(`${BASE}${route}`)
      check(S, `${route} renders the real form, not a placeholder`, await page.evaluate(`${heading(title)} && !!document.querySelector('form') && !document.body.textContent.includes('Coming soon')`))
    }

    await page.goto(`${BASE}/verify-mfa`)
    check(S, '/verify-mfa with no challenge goes to /login', await page.evaluate(at('/login')))

    await page.goto(`${BASE}/account/security`)
    const state = await page.evaluate(`({ path: location.pathname, from: history.state?.usr?.from?.pathname })`)
    check(S, 'a protected page goes to /login and keeps the destination', state.path === '/login' && state.from === '/account/security', state)

    await page.goto(`${BASE}/account/nope`)
    check(S, 'an unknown /account route is a plain 404', await page.evaluate(heading('Page not found')))
    await page.goto(`${BASE}/no-such-page`)
    check(S, 'unknown routes use the 404 page', await page.evaluate(heading('Page not found')))
    await page.goto(`${BASE}/legal/terms`)
    check(S, 'legal pages are still honest placeholders', await page.evaluate(`document.body.textContent.includes('Coming soon')`))

    const noise = problems(page)
    check(S, 'no console errors', noise.length === 0, noise)
  } finally {
    await browser.close()
  }
}

// ---------------------------------------------------------------- B. A whole account lifecycle
async function lifecycle({ mock }) {
  const S = 'lifecycle'
  mock.reset()
  const email = 'lifecycle@example.com'
  const browser = await launch()
  try {
    const page = await openPage(browser)
    await register(page, email)
    check(S, 'registration leads to login', await page.evaluate(at('/login')))

    await signIn(page, email)
    await page.waitFor(`${at('/account')} && ${heading('Profile')}`)
    check(S, 'login opens the account', true)

    const stored = await page.evaluate(`JSON.stringify({ ...localStorage })`)
    check(S, 'storage holds only the refresh token', Object.keys(JSON.parse(stored)).length === 1 && !stored.includes('access.'), Object.keys(JSON.parse(stored)))

    await page.fill('input[name="displayName"]', 'Asha R')
    await clickButton(page, 'Save changes')
    await page.waitFor(`document.body.textContent.includes('Your profile has been saved')`)
    check(S, 'profile saves', true)

    await page.goto(`${BASE}/account/security`, 400)
    await page.waitFor(`document.body.textContent.includes('Set up two-step verification')`)
    check(S, 'a full reload restores the session', await page.evaluate(at('/account/security')))

    await page.goto(`${BASE}/account/security/mfa`, 300)
    await clickButton(page, 'Start setup')
    await page.waitFor(`!!document.querySelector('main svg[role="img"] path[d]')`)
    await page.wait(200)
    check(S, 'starting setup moves focus to the new step', await page.evaluate(`document.activeElement?.tagName === 'H1'`), await page.evaluate(`document.activeElement?.tagName`))
    const qr = await page.evaluate(`(() => { const r = document.querySelector('main svg[role="img"]').getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height, scale: 2 } })()`)
    await page.evaluate(`scrollTo({ top: 0, behavior: 'instant' })`)
    const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: qr })
    await import('node:fs').then(({ mkdirSync, writeFileSync }) => {
      mkdirSync(SHOTS, { recursive: true })
      writeFileSync(path.join(SHOTS, 'qr-code.png'), Buffer.from(data, 'base64'))
    })
    const external = page.requests.filter((url) => !url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:'))
    check(S, 'the QR code is drawn locally: no external request', external.length === 0, external)
    check(S, 'the secret is not in the page URL', !(await page.evaluate('location.href')).includes('JBSW'))

    await page.fill('input[autocomplete="one-time-code"]', '123456')
    await clickButton(page, 'Turn on two-step verification')
    await page.waitFor(heading('Save your recovery codes'))
    const codes = await page.evaluate(`[...document.querySelectorAll('ul[aria-label="Recovery codes"] li')].map((li) => li.textContent)`)
    check(S, 'ten recovery codes are shown', codes.length === 10 && codes.every((code) => /^[A-F0-9]{32}$/.test(code)), codes.length)
    check(S, 'recovery codes are not in storage', !(await page.evaluate(`JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })`)).includes(codes[0]))
    check(S, 'focus moved to the recovery heading', await page.evaluate(`document.activeElement?.id === 'recovery-title'`))

    // Enabling MFA has just killed this session; a background call must not lose the codes.
    mock.revokeSessions()
    await page.evaluate(`dispatchEvent(new Event('focus'))`)
    await page.wait(200)
    check(S, 'codes stay on screen after the session dies', await page.evaluate(heading('Save your recovery codes')))
    await page.evaluate(`document.querySelector('main input[type="checkbox"]').click()`)
    await clickButton(page, 'Continue to sign in')
    await page.waitFor(`${at('/login')} && document.body.textContent.includes('Two-step verification is on')`)
    check(S, 'after saving codes the visitor signs in again', true)
    check(S, 'leaving the recovery screen does not lose focus', await page.evaluate(`document.activeElement !== document.body`), await page.evaluate(`document.activeElement?.tagName`))

    await page.fill('input[name="email"]', email)
    await page.fill('input[name="password"]', PASSWORD)
    await clickButton(page, 'Log in')
    await page.waitFor(`${at('/verify-mfa')} && ${heading('Two-step verification')}`)
    check(S, 'MFA login reaches the challenge', true)
    check(S, 'the challenge token is not in the URL or history', !(await page.evaluate(`location.href + JSON.stringify(history.state)`)).match(/[A-Za-z0-9_-]{43}/))

    await page.fill('input[autocomplete="one-time-code"]', '000000')
    await clickButton(page, 'Verify')
    await page.waitFor(`document.body.textContent.includes('not accepted')`)
    check(S, 'a wrong code keeps the visitor on the challenge', await page.evaluate(at('/verify-mfa')))

    await page.fill('input[autocomplete="one-time-code"]', '123456')
    await clickButton(page, 'Verify')
    await page.waitFor(`${at('/account')} && ${heading('Profile')}`)
    check(S, 'the right code signs in', true)

    await page.goto(`${BASE}/account/security/password`, 300)
    await page.fill('input[name="currentPassword"]', PASSWORD)
    await page.fill('input[name="newPassword"]', NEW_PASSWORD)
    await page.fill('input[name="confirmation"]', NEW_PASSWORD)
    await clickButton(page, 'Change password')
    await page.waitFor(`!!document.querySelector('dialog[open] input[autocomplete="one-time-code"]')`)
    check(S, 'a sensitive action opens step-up', await page.evaluate(`document.querySelector('dialog[open]').textContent.includes('to change your password')`))
    check(S, 'focus is inside the dialog', await page.evaluate(`document.querySelector('dialog[open]').contains(document.activeElement)`))
    await page.fill('dialog[open] input[autocomplete="one-time-code"]', '123456')
    await page.click('dialog[open] button[type="submit"]')
    await page.waitFor(`${at('/login')} && document.body.textContent.includes('Your password has changed')`)
    check(S, 'step-up retries the action, then asks for a new sign-in', true)

    const noise = problems(page, EXPECTED_HTTP)
    check(S, 'no console errors', noise.length === 0, noise)
    const everything = JSON.stringify(page.consoleMessages)
    check(S, 'no password or code in the console', !everything.includes(PASSWORD) && !everything.includes(NEW_PASSWORD) && !everything.includes(codes[0]))
  } finally {
    await browser.close()
  }
}

// ---------------------------------------------------------------- C. Real tabs, real Web Locks
async function tabs({ mock }) {
  const S = 'tabs'
  mock.reset()
  const browser = await launch()
  try {
    const first = await openPage(browser)
    await signedInAccount(first, 'tabs@example.com')
    check(S, 'Web Locks and BroadcastChannel exist here', await first.evaluate(`!!navigator.locks && typeof BroadcastChannel === 'function'`))

    // The second tab gets a window of its own. It shares the profile, so storage, BroadcastChannel and
    // Web Locks behave exactly as between two tabs. But a tab behind the active one in the same
    // window has its code and requests held back by Chrome for seconds when both load at once (Phase
    // 4.1 report: 13 of 13 timeouts were that tab, with the auth logic correct every time). With a
    // window each, both tabs are active and these checks measure the session logic, not Chrome's
    // scheduling.
    const second = await openPage(browser, { newWindow: true })
    await second.goto(`${BASE}/legal/terms`, 400)
    check(S, 'a public page in a new tab spends no refresh', mock.stats().refreshCalls === 0, mock.stats().refreshCalls)

    // That tab is dormant and cannot answer for itself, so any reply came from the first tab.
    const handedOver = await second.evaluate(`new Promise((resolve) => {
      const channel = new BroadcastChannel('trustbridge.session')
      const timer = setTimeout(() => resolve(false), 3000)
      channel.onmessage = (event) => {
        if (event.data?.type !== 'token-response' || event.data.requestId !== 'e2e-probe') return
        clearTimeout(timer)
        channel.close()
        resolve(typeof event.data.accessToken === 'string')
      }
      channel.postMessage({ type: 'token-request', requestId: 'e2e-probe' })
    })`)
    check(S, 'a signed-in tab hands its token to a peer over a real BroadcastChannel', handedOver === true)

    // Asking peers is an optimisation with a time limit, so a loaded machine may rotate instead. That
    // costs one refresh and nothing more; the first tab must keep working on the shared token.
    await second.goto(`${BASE}/account`, 300)
    await second.waitFor(`${at('/account')} && ${heading('Profile')}`)
    await second.wait(400)
    const opening = { refreshes: mock.stats().refreshCalls, reuse: mock.stats().reuseDetected }
    console.log(`INFO [tabs] the new tab ${opening.refreshes === 0 ? 'used its peer' : 'missed the peer window and rotated'}`)
    check(S, 'a new tab opens signed in with at most one rotation and no reuse', opening.refreshes <= 1 && opening.reuse === 0, opening)
    await first.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account/security"]').click()`)
    await first.waitFor(`document.body.textContent.includes('Set up two-step verification')`)
    check(S, 'the first tab keeps working with no further rotation', mock.stats().refreshCalls === opening.refreshes, mock.stats().refreshCalls)
    await first.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account"]').click()`)
    await first.waitFor(heading('Profile'))

    for (const round of [1, 2, 3]) {
      mock.expireAccessTokens()
      const before = mock.stats().refreshCalls
      await Promise.all([first, second].map((tab) => tab.goto(`${BASE}/account/security`, 0)))
      // Each tab's own time from its page load to ready, so any scheduling effect stays visible.
      const ready = await Promise.all(
        [first, second].map((tab) =>
          tab.waitFor(`document.body.textContent.includes('Set up two-step verification')`).then(() => tab.evaluate('Math.round(performance.now())')),
        ),
      )
      console.log(`INFO [tabs] round ${round}: each tab ready ${ready.join(' / ')} ms after its own page load`)
      check(S, `reload both tabs together, round ${round}: no token reuse`, mock.stats().reuseDetected === 0, { reuse: mock.stats().reuseDetected, refreshes: mock.stats().refreshCalls - before })
    }

    // Both tabs act at once with expired tokens, without reloading.
    await Promise.all([first, second].map((tab) => tab.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account"]').click()`)))
    await Promise.all([first, second].map((tab) => tab.waitFor(heading('Profile'))))
    mock.expireAccessTokens()
    const before = mock.stats().refreshCalls
    await Promise.all([first, second].map((tab) => tab.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account/security"]').click()`)))
    await Promise.all([first, second].map((tab) => tab.waitFor(`document.body.textContent.includes('Set up two-step verification')`)))
    await first.wait(300)
    const rotated = mock.stats().refreshCalls - before
    check(S, 'simultaneous expiry in two open tabs rotates exactly once', rotated === 1 && mock.stats().reuseDetected === 0, { rotated, reuse: mock.stats().reuseDetected })

    await clickButton(first, 'Log out')
    await second.waitFor(`${at('/login')}`)
    check(S, 'signing out in one tab signs out the other', true)
    check(S, 'storage is empty afterwards', (await second.evaluate(`localStorage.length`)) === 0)
    await second.wait(200)
    check(S, 'neither tab has console errors', problems(first, EXPECTED_HTTP).length === 0 && problems(second, EXPECTED_HTTP).length === 0, [...problems(first, EXPECTED_HTTP), ...problems(second, EXPECTED_HTTP)])
  } finally {
    await browser.close()
  }
}

// ---------------------------------------------------------------- C2. Logout while another tab holds the lock
// The refresh token must leave storage the moment logout starts, not after the refresh lock frees up.
// Another tab holds the lock and never lets go, as a refresh stuck on a slow network would.
async function logoutRace({ mock }) {
  const S = 'logout race'
  mock.reset()
  const browser = await launch()
  try {
    const first = await openPage(browser)
    await signedInAccount(first, 'logout-race@example.com')
    const second = await openPage(browser, { newTab: true })
    await second.goto(`${BASE}/account`, 300)
    await second.waitFor(`${at('/account')} && ${heading('Profile')}`)
    const stored = await first.evaluate(`localStorage.getItem('trustbridge.session.v1')`)

    await second.evaluate(`new Promise((granted) => navigator.locks.request('trustbridge.session.refresh', () => { granted(true); return new Promise(() => {}) }))`)
    const refreshLocks = await first.evaluate(`navigator.locks.query().then((s) => s.held.filter((l) => l.name === 'trustbridge.session.refresh').length)`)
    check(S, 'the other tab now holds the refresh lock', refreshLocks === 1, refreshLocks)

    const atClick = await first.evaluate(`(() => {
      ${buttonByText('Log out')}.click();
      return { stored: localStorage.getItem('trustbridge.session.v1') !== null, keys: localStorage.length };
    })()`)
    // Reports whether a token is present, never the token itself.
    check(S, 'the refresh token is gone from storage within the click itself', !atClick.stored && atClick.keys === 0, atClick)

    await first.waitFor(`${at('/login')} && document.body.textContent.includes('You have signed out')`)
    await second.waitFor(at('/login'))
    check(S, 'both tabs sign out although the lock is still held', true)
    check(S, 'the server was asked to revoke the session', mock.describeToken(stored)?.revoked === true, mock.describeToken(stored))

    await first.goto(`${BASE}/account`, 300)
    await first.waitFor(at('/login'))
    check(S, 'a reload stays signed out', (await first.evaluate('localStorage.length')) === 0)
    check(S, 'no console errors', problems(first, EXPECTED_HTTP).length === 0 && problems(second, EXPECTED_HTTP).length === 0, [...problems(first, EXPECTED_HTTP), ...problems(second, EXPECTED_HTTP)])
  } finally {
    await browser.close()
  }
}

// ---------------------------------------------------------------- D. When refresh fails
async function failures({ mock }) {
  const S = 'failures'
  mock.reset()
  const browser = await launch()
  try {
    const page = await openPage(browser)
    await signedInAccount(page, 'failures@example.com')

    mock.failRefresh({ status: 429, code: 'AUTH_SESSION_RATE_LIMITED', headers: { 'retry-after': '120' } })
    await page.goto(`${BASE}/account`, 300)
    await page.waitFor(heading('We could not confirm your session'))
    check(S, '429 on refresh shows a retry, not a sign-out', await page.evaluate(`localStorage.length === 1`))
    check(S, 'it gives retry guidance', await page.evaluate(`document.body.textContent.includes('about 2 minutes')`))
    const attempts = mock.stats().refreshCalls
    await page.wait(600)
    check(S, 'it does not keep retrying by itself', mock.stats().refreshCalls === attempts)

    mock.failRefresh(null)
    await page.goto(`${BASE}/account`, 300)
    await page.waitFor(heading('Profile'))
    check(S, 'the session recovers once the limit passes', true)

    mock.revokeSessions()
    mock.expireAccessTokens()
    await page.evaluate(`document.querySelector('nav[aria-label="Account"] a[href="/account/security"]').click()`)
    await page.waitFor(`${at('/login')} && document.body.textContent.includes('Your session ended')`)
    check(S, 'a revoked session goes to login with an explanation', true)
    check(S, 'it keeps the destination', (await page.evaluate(`history.state?.usr?.from?.pathname`)) === '/account/security')
    check(S, 'it clears storage', (await page.evaluate(`localStorage.length`)) === 0)
  } finally {
    await browser.close()
  }
}

// ---------------------------------------------------------------- E. Responsive
const layoutProbe = `(() => {
  const vw = document.documentElement.clientWidth;
  const visible = [...document.querySelectorAll('main *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('.sr-only') });
  const scrollable = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { if (['auto', 'scroll', 'hidden'].includes(getComputedStyle(p).overflowX)) return true } return false };
  const small = [...document.querySelectorAll('main a, main button, main input[type="checkbox"], header a, header button')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && !el.classList.contains('sr-only') && (el.type !== 'checkbox') && (r.height < 24 || r.width < 24) });
  const focused = document.activeElement;
  const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const placed = focused !== document.body && focused.id !== 'main';
  return { focusHidden: placed && focused.getBoundingClientRect().top < headerBottom, overflow: document.documentElement.scrollWidth - vw, beyond: visible.filter((el) => { const r = el.getBoundingClientRect(); return r.right > vw + 1 && !scrollable(el) }).length, small: small.map((el) => el.textContent.trim() || el.getAttribute('aria-label')), h1: document.querySelectorAll('h1').length, submitVisible: (() => { const b = document.querySelector('main form button[type="submit"]'); if (!b) return null; const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= vw })() };
})()`

async function responsive({ mock }) {
  mock.reset()
  const viewports = [
    { name: '390', width: 390, height: 844, mobile: true, scale: 2 },
    { name: '820', width: 820, height: 1180, mobile: true, scale: 2 },
    { name: '1024', width: 1024, height: 768 },
    { name: '1440', width: 1440, height: 900 },
  ]
  for (const vp of viewports) {
    const browser = await launch()
    try {
      const page = await openPage(browser, vp)
      const verifyLayout = async (label) => {
        const m = await page.evaluate(layoutProbe)
        check(`${vp.name} ${label}`, 'no overflow, one h1, targets at least 24px, focus not hidden', m.overflow <= 0 && m.beyond === 0 && m.small.length === 0 && m.h1 === 1 && m.submitVisible !== false && !m.focusHidden, m)
        await page.evaluate(`scrollTo({ top: 0, behavior: 'instant' })`) // Otherwise the sticky header lands mid-capture.
        await page.screenshot(path.join(SHOTS, `${label}-${vp.name}.png`), { fullPage: true })
      }

      for (const [label, route] of [['login', '/login'], ['register', '/register']]) {
        await page.goto(`${BASE}${route}`)
        await verifyLayout(label)
      }

      const email = `responsive-${vp.name}@example.com`
      await signedInAccount(page, email)
      await verifyLayout('profile')
      for (const [label, route, ready] of [
        ['security', '/account/security', 'Set up two-step verification'],
        ['password', '/account/security/password', 'Current password'],
        ['deactivate', '/account/security/deactivate', 'Type DEACTIVATE'],
      ]) {
        await page.goto(`${BASE}${route}`, 300)
        await page.waitFor(`document.body.textContent.includes(${JSON.stringify(ready)})`)
        await verifyLayout(label)
      }

      await page.goto(`${BASE}/account/security/mfa`, 300)
      await clickButton(page, 'Start setup')
      await page.waitFor(`!!document.querySelector('main svg[role="img"] path[d]')`)
      await verifyLayout('mfa-setup')
      await page.fill('input[autocomplete="one-time-code"]', '123456')
      await clickButton(page, 'Turn on two-step verification')
      await page.waitFor(heading('Save your recovery codes'))
      await verifyLayout('recovery-codes')

      await page.evaluate(`document.querySelector('main input[type="checkbox"]').click()`)
      await clickButton(page, 'Continue to sign in')
      await page.waitFor(at('/login'))
      await page.fill('input[name="email"]', email)
      await page.fill('input[name="password"]', PASSWORD)
      await clickButton(page, 'Log in')
      await page.waitFor(at('/verify-mfa'))
      await verifyLayout('verify-mfa')
    } catch (error) {
      check(vp.name, 'suite crashed', false, error.stack)
    } finally {
      await browser.close()
    }
  }
}

// ---------------------------------------------------------------- F. Reduced motion, keyboard, axe
async function accessibility({ mock }) {
  mock.reset()
  const S = 'accessibility'
  const browser = await launch()
  try {
    const page = await openPage(browser, { reducedMotion: true })
    const audit = async (label) => {
      await page.evaluate(AXE_SOURCE)
      const violations = await page.evaluate(`axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }).then((r) => r.violations.map((v) => v.id + ': ' + v.nodes.length + ' ' + v.nodes[0].target))`)
      check(S, `${label}: no WCAG A/AA violations, including colour contrast`, violations.length === 0, violations)
    }
    const stillness = async (label) => {
      const running = await page.evaluate(`document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getTiming?.().duration ?? 0) > 1 && !a.effect?.target?.closest?.('[data-motion="essential"]')).length`)
      check('reduced motion', `${label}: nothing animates`, running === 0, running)
      check('reduced motion', `${label}: scrolling is not smooth`, (await page.evaluate(`getComputedStyle(document.documentElement).scrollBehavior`)) === 'auto')
    }

    await page.goto(`${BASE}/login`)
    await audit('login')
    await stillness('login')

    await page.press('Tab')
    const firstStop = await page.evaluate(`document.activeElement?.textContent`)
    check(S, 'the first Tab stop is the skip link', firstStop === 'Skip to main content', firstStop)
    await page.evaluate(`document.querySelector('input[name="email"]').focus()`)
    const order = []
    for (let i = 0; i < 3; i++) {
      await page.press('Tab')
      order.push(await page.evaluate(`document.activeElement.getAttribute('aria-label') ?? document.activeElement.getAttribute('name') ?? document.activeElement.textContent.trim()`))
    }
    check(S, 'keyboard order is email, password, show password, submit', order.join('|') === 'password|Show password|Log in', order)
    await page.press(' ')
    await page.waitFor(`document.body.textContent.includes('Enter your email address')`)
    check(S, 'Space activates the focused submit button', true)

    await page.goto(`${BASE}/login`)
    await page.evaluate(`document.querySelector('input[name="password"]').focus()`)
    await page.press('Enter')
    await page.waitFor(`document.body.textContent.includes('Enter your email address')`)
    const invalid = await page.evaluate(`(() => { const a = document.activeElement; return { name: a.name, invalid: a.getAttribute('aria-invalid'), described: document.getElementById(a.getAttribute('aria-describedby'))?.textContent } })()`)
    check(S, 'Enter submits; focus moves to the first invalid field, which names its error', invalid.name === 'email' && invalid.invalid === 'true' && invalid.described?.includes('Enter your email'), invalid)

    await page.goto(`${BASE}/register`)
    await audit('register')
    await signedInAccount(page, 'a11y@example.com')
    await audit('profile')
    await stillness('profile')
    for (const [label, route, ready] of [
      ['security', '/account/security', 'Set up two-step verification'],
      ['password', '/account/security/password', 'Current password'],
      ['deactivate', '/account/security/deactivate', 'Type DEACTIVATE'],
    ]) {
      await page.goto(`${BASE}${route}`, 300)
      await page.waitFor(`document.body.textContent.includes(${JSON.stringify(ready)})`)
      await audit(label)
      await stillness(label)
    }

    await page.goto(`${BASE}/account/security/mfa`, 300)
    await clickButton(page, 'Start setup')
    await page.waitFor(`!!document.querySelector('main svg[role="img"] path[d]')`)
    await audit('MFA setup')
    await page.fill('input[autocomplete="one-time-code"]', '123456')
    await clickButton(page, 'Turn on two-step verification')
    await page.waitFor(heading('Save your recovery codes'))
    await audit('recovery codes')
    await stillness('recovery codes')
    await page.evaluate(`document.querySelector('main input[type="checkbox"]').click()`)
    await clickButton(page, 'Continue to sign in')
    await page.waitFor(at('/login'))

    await page.fill('input[name="email"]', 'a11y@example.com')
    await page.fill('input[name="password"]', PASSWORD)
    await clickButton(page, 'Log in')
    await page.waitFor(at('/verify-mfa'))
    await audit('MFA challenge')
    await page.fill('input[autocomplete="one-time-code"]', '123456')
    await clickButton(page, 'Verify')
    await page.waitFor(heading('Profile'))

    await page.goto(`${BASE}/account/security/password`, 300)
    await page.fill('input[name="currentPassword"]', PASSWORD)
    await page.fill('input[name="newPassword"]', NEW_PASSWORD)
    await page.fill('input[name="confirmation"]', NEW_PASSWORD)
    await clickButton(page, 'Change password')
    await page.waitFor(`!!document.querySelector('dialog[open] input[autocomplete="one-time-code"]')`)
    await audit('step-up dialog')
    await page.press('Escape')
    await page.waitFor(`!document.querySelector('dialog[open]')`)
    check(S, 'Escape closes step-up without a false error', await page.evaluate(`!document.querySelector('main [role="alert"]')`))
    const returnedTo = await page.evaluate(`document.activeElement?.textContent.trim()`)
    check(S, 'focus returns to the button that opened the dialog', returnedTo === 'Change password', returnedTo)
  } catch (error) {
    check(S, 'suite crashed', false, error.stack)
  } finally {
    await browser.close()
  }
}

const suites = { routes, lifecycle, tabs, logoutRace, failures, responsive, accessibility }
const only = process.argv[2]
const mock = await startMockBackend()
const preview = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--host', '127.0.0.1', '--port', '4319', '--strictPort'], { cwd: root, stdio: 'ignore' })
try {
  for (let i = 0; i < 60; i++) {
    const up = await fetch(`${BASE}/`).then((r) => r.ok).catch(() => false)
    if (up) break
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  for (const [name, run] of Object.entries(suites)) {
    if (only && only !== name) continue
    try {
      await run({ mock })
    } catch (error) {
      check(name, 'suite crashed', false, error.stack)
    }
  }
} finally {
  preview.kill()
  await mock.close()
}
const failed = results.filter((ok) => !ok).length
console.log(`\n${results.length - failed}/${results.length} browser checks passed (mocked backend)`)
process.exitCode = failed ? 1 : 0
process.exit()
