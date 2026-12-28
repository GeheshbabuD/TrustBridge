# Session design

How the frontend keeps a user signed in, and the limits of that design. The backend has no cookie
authentication, so every token passes through JavaScript.

## Where each secret lives

| Secret | Location | Lifetime |
| --- | --- | --- |
| Access token | Memory in `session-manager.js`; passed between tabs over `BroadcastChannel` | 15 minutes, or until its session rotates |
| Refresh token | `localStorage`, key `trustbridge.session.v1` | 7 days, single use |
| MFA challenge token | Memory | About 5 minutes |
| TOTP secret during setup | Component state in `MfaSetupPage` | Until the page closes |
| Recovery codes | Memory, until the visitor confirms they saved them | Shown once |
| Passwords | Form state, sent once | Never stored |

### Why the refresh token is in localStorage

It has to survive a reload and be visible to every tab, which rules out memory and `sessionStorage`
(duplicating a tab copies `sessionStorage`, so two tabs would hold the same single-use token). With
no cookie support, `localStorage` is what remains.

**The trade-off is real: any script running on this origin can read that token.** The defence is
preventing XSS: React escapes output, the app uses no `dangerouslySetInnerHTML`, and it loads no
third-party scripts. The damage is also limited, because tokens rotate, reuse revokes the whole
family and the lifetime is 7 days. An HttpOnly cookie would be stronger, but that needs backend work.

## Refreshing

Refresh tokens are single-use: reusing one revokes the whole session family. Rotating also kills the
previous access token immediately, even if it has not expired. That produces four rules:

1. **Rotate under a cross-tab lock**, using the token read *inside* the lock. A token read before
   queuing may already be spent.
2. **Share the result.** The new access token goes to other tabs over `BroadcastChannel`. If each tab
   rotated for itself, each rotation would kill the other tab's token, and they would invalidate one
   another until they hit the rate limit.
3. **Only one rotation per tab.** Concurrent callers share one promise, and a request that failed with
   a token that has since been replaced simply retries with the current one.
4. **Refresh only when needed.** The API allows 10 refresh and logout calls per 15 minutes per IP, so
   a stored session stays `dormant` on public pages and wakes only for a protected route.

### Failure handling

| Refresh result | What happens |
| --- | --- |
| 401 | Session ended everywhere; login shows an explanation and keeps the destination |
| 429 | Session kept; no retries until `Retry-After` passes (60 seconds if unknown) |
| Network or 5xx | Session kept; no retries for 5 seconds |

A failed refresh is never retried in a loop, and only `401 AUTHENTICATION_REQUIRED` triggers one.
Other 401s are real answers: a wrong step-up code is `401 INVALID_MFA_CHALLENGE`.

## Signing out

`logout()` does everything local before it waits for anything, in this order:

1. Reads the stored refresh token, then removes it from `localStorage`.
2. Clears the access token and user from memory, and marks every piece of work already running in
   this tab (a refresh, a restore, a sign-in loading its user) as belonging to an ended session.
3. Posts `ended` to the other tabs with a fingerprint of the token it is about to revoke. They drop
   the session from memory and mark their own running work the same way.
4. Sends `POST /auth/logout` with the token it read. It takes no lock, so a refresh stuck in another
   tab cannot delay any of this, and closing the tab a moment later leaves no usable token behind.

A refresh can still be on the network when the session ends. When its response comes back, the tab
that sent it sees that the session ended (or that storage no longer holds the token it spent), never
stores or uses the new token, and revokes it instead. Two narrower cases are covered too:

- Chrome can apply another tab's rotation to storage just after this tab cleared it. That tab knows
  which token it issued: when the `ended` notice arrives and its fingerprint does not match, it
  clears its token from storage, revokes it, and tells the other tabs.
- A tab that is signed out ignores rotation broadcasts (`tokens` messages that spent a token), so a
  late one cannot sign it back in. A fresh sign-in in another tab, which spends no token, still
  reaches it.

`logout()` resolves `{ confirmed }`: true only when the server answered `loggedOut: true`. The local
sign-out stands either way. The backend answers `loggedOut: true` even when the token was unknown or
already revoked, so `confirmed` means "the server accepted the request", not "a live session ended".

A logout reads its token when it starts, so it can never revoke a session someone signs in to while
its request is still out.

## Locking

`refresh-lock.js` prefers the Web Locks API, where the browser arbitrates atomically and releases the
lock if a tab crashes. Web Locks need a secure context, so plain-HTTP deployments fall back to a lease
in `localStorage`.

The lock alone does not mean a tab has caught up. Chrome delivers the lock, the previous holder's
`localStorage` write and its `BroadcastChannel` message along separate paths, so a tab can hold the
lock while it still reads the token the previous holder just spent. Spending it again would look like
reuse to the server and revoke the whole session family. So, with Web Locks:

- Before spending a refresh token, a tab takes a marker lock named
  `trustbridge.session.spent.<fingerprint>` and holds it until it spends another token or closes.
- Before spending, the lock holder asks the lock manager, which orders all of this, whether its
  token carries another tab's marker. If so, it waits up to 2 seconds for that tab's broadcast and
  takes its access token. If nothing arrives, it reports `REFRESH_LOCK_UNAVAILABLE` ("busy in another
  tab", with a retry) and keeps the session.

A tab's own marker never blocks it, so a lost refresh response still ends the session safely, as
described below.

## Known limitations

- **Lost refresh responses.** If the server rotates and the response never arrives, the client still
  holds the old token. Its next refresh counts as reuse and ends the session. This is inherent to
  strict rotation and fails safely: the user signs in again. Closing a tab mid-refresh has the same
  effect.
- **The fallback lease is not atomic.** It needs no spent-token markers: the lease and the token sit
  in the same `localStorage` area, and the browser delivers one origin's changes in order. So a tab
  cannot see the lease freed before it sees the new token (`lease-fallback.test.js`). But
  `localStorage` has no compare-and-swap. If a change takes longer than the 40 ms settle check to
  reach the other tab, both can take the lease and spend the same token. The server then sees reuse
  and revokes the family: the session ends, and none survives. Closing this needs an atomic primitive
  such as an IndexedDB transaction. Every browser TrustBridge targets has Web Locks on HTTPS, so this
  applies only to plain HTTP or very old browsers.
- **A marker disappears with its tab.** If a tab spends a token and closes in the same instant,
  another tab that has not yet seen the new token can spend the old one. This is the lost-response
  case again, and it ends the session safely.
- **Logout without `BroadcastChannel`.** Tabs still sign out through the `storage` event, and a refresh
  in flight still revokes its result. The case where another tab's rotation lands in storage just
  after the clear is covered only by the `ended` message, so without the channel that token can stay
  in storage until it is next used or expires.
- **An inactive tab can load seconds late.** When two tabs load at once, Chrome favours the active
  one: the other tab's code and its requests (route chunks, `/users/me`) can be held back by several
  seconds, with or without the HTTP cache, and more often when the CPU is busy. The session logic in
  that tab is unaffected: it takes the active tab's token and spends no refresh. This caused the
  intermittent `tabs > reload both tabs` timeout (see the Phase 4.1 report). The suite now gives the
  second tab its own window, so both tabs are active and the check measures the session logic.
- **Without BroadcastChannel**, tabs cannot share access tokens. They stay correct through the
  `storage` event, but each tab refreshes for itself, which uses up the rate limit faster.
- **A new tab may spend a refresh** if no peer answers within 200 ms. It is needed when no other tab
  is open, and safe otherwise, because the peer adopts the new token. It does count against the rate
  limit. Replies usually take under 50 ms, but took up to about 350 ms in Chrome on a machine short
  of memory. A longer wait would slow every single-tab reload, so the limit stays short.
- **Reloads spend a refresh** when no other tab is open, because the access token is memory-only.
  More than 10 reloads in 15 minutes from one IP shows a retry screen, not a sign-out. Raise
  `AUTH_LOGIN_RATE_LIMIT_MAX` in the backend's local `.env` during development.
- **`Retry-After` is unreadable cross-origin**, because the backend's CORS config exposes only
  `X-Request-Id`. Same-origin deployments and the Vite proxy are fine; otherwise the client falls
  back to generic wording and a 60-second cooldown.

## Adding step-up to a new action

Wrap the call, and render the screen under `StepUpProvider`, as `/account` pages already are:

```js
const { withStepUp } = useStepUp()
await withStepUp({ purpose: STEP_UP_PURPOSE.ESCROW_RELEASE, resourceId: transactionId }, () => releaseEscrow(transactionId))
```

Always pass `resourceId`: the API schema marks it optional, but every registered purpose requires it.
Step-up proves recent MFA only, so each screen still applies its own role and ownership rules.
