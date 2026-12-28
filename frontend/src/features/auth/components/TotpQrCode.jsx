import { useEffect, useState } from 'react'
import { Spinner } from '@/components/ui'

const QUIET_ZONE = 4 // Modules of clear space the QR specification requires around the code.

const toPath = (rows) => {
  let path = ''
  rows.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`
    }),
  )
  return path
}

/**
 * QR code drawn on this device. The URI contains the TOTP secret, so it must never go to a QR web
 * service. uqr is imported on demand, so only this screen downloads it, and the SVG is built from
 * React elements rather than injected markup. Always dark on white, even in dark themes, because
 * inverted codes do not scan reliably.
 */
export function TotpQrCode({ value }) {
  const [code, setCode] = useState({ value: null, matrix: null, failed: false })

  useEffect(() => {
    let active = true
    import('uqr')
      .then(({ encode }) => {
        if (active) setCode({ value, matrix: encode(value, { ecc: 'M', border: 0 }), failed: false })
      })
      .catch(() => {
        if (active) setCode({ value, matrix: null, failed: true })
      })
    return () => {
      active = false
    }
  }, [value])

  if (code.failed) {
    return <p className="text-body-sm text-fg-muted">The QR code could not be shown. Use the setup key below instead.</p>
  }

  const matrix = code.value === value ? code.matrix : null
  if (!matrix) {
    return (
      <div className="flex size-52 items-center justify-center rounded-card border border-border">
        <Spinner label="Preparing QR code" />
      </div>
    )
  }

  const span = matrix.size + QUIET_ZONE * 2
  return (
    <svg
      role="img"
      aria-label="QR code for your authenticator app. If you cannot scan it, use the setup key instead."
      viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${span} ${span}`}
      shapeRendering="crispEdges"
      className="size-52 rounded-card border border-border"
    >
      <rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={span} height={span} fill="#ffffff" />
      <path d={toPath(matrix.data)} fill="#000000" />
    </svg>
  )
}
