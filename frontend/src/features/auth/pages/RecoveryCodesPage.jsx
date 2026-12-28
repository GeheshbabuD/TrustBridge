import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Check, Copy, Download, TriangleAlert } from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { SESSION_END } from '@/lib/auth/session-manager'
import { useAuth } from '@/lib/auth/useAuth'

/**
 * The one chance to save recovery codes. PublicLayout renders this in place of the current route
 * for as long as codes are held, whatever the route or session state, so a redirect or an expired
 * session cannot lose them. Only the confirmation below clears them.
 */
export function RecoveryCodesPage() {
  const { recoveryCodes, acknowledgeRecoveryCodes, logout, endSession } = useAuth()
  const navigate = useNavigate()
  const heading = useRef(null)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const { codes, reauthenticate } = recoveryCodes

  // This replaces the whole page with no route change, so nothing else resets the scroll position,
  // and the warning that these codes appear only once must not open behind the sticky header.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const allCodes = codes.join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(allCodes)
      setCopied(true)
      setCopyFailed(false)
    } catch {
      setCopyFailed(true)
    }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([`TrustBridge recovery codes\n\n${allCodes}\n`], { type: 'text/plain' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'trustbridge-recovery-codes.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  const finish = async () => {
    acknowledgeRecoveryCodes()
    if (!reauthenticate) return
    // Turning MFA on invalidates the password-only session, so a real sign-in has to follow.
    await logout()
    endSession(SESSION_END.MFA_ENABLED)
    navigate(ROUTES.login, { replace: true })
  }

  return (
    <section aria-labelledby="recovery-title" className="page-container py-8 sm:py-12">
      <title>Save your recovery codes · TrustBridge</title>
      <Card variant="elevated" padding="lg" className="mx-auto max-w-2xl gap-6">
        <div className="flex flex-col items-start gap-3">
          <Badge variant="warning" icon={<TriangleAlert />}>
            Shown only once
          </Badge>
          <h1 id="recovery-title" ref={heading} tabIndex={-1} className="text-h2 text-fg focus:outline-none">
            Save your recovery codes
          </h1>
          <p className="text-body text-fg-muted">
            Each code gets you into your account once if you lose your authenticator app. TrustBridge cannot show them
            again, so keep them somewhere safe and private.
          </p>
        </div>

        <ul aria-label="Recovery codes" className="grid gap-2 sm:grid-cols-2">
          {codes.map((code) => (
            <li key={code} className="rounded-control bg-surface-muted px-3 py-2 text-center font-mono text-caption break-all text-fg">
              {code}
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" leadingIcon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} onClick={copy}>
            {copied ? 'Copied' : 'Copy all'}
          </Button>
          <Button variant="outline" leadingIcon={<Download aria-hidden="true" />} onClick={download}>
            Download
          </Button>
        </div>
        {copyFailed && <Alert variant="warning">Copying is blocked in this browser. Download the codes or write them down instead.</Alert>}

        <label className="flex items-start gap-3 rounded-control border border-border p-3 text-body-sm text-fg">
          <input
            type="checkbox"
            checked={saved}
            onChange={(event) => setSaved(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-accent"
          />
          I have saved these codes somewhere safe.
        </label>

        <Button size="lg" fullWidth disabled={!saved} onClick={finish}>
          {reauthenticate ? 'Continue to sign in' : 'Done'}
        </Button>
      </Card>
    </section>
  )
}
