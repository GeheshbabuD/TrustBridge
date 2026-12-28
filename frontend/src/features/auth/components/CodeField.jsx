import { Input } from '@/components/ui'
import { normalizeRecoveryCode, normalizeTotpCode } from '../validation'

/**
 * Input for an authenticator or recovery code. `value` is always normalized, so pasted spaces and
 * hyphens are dropped. `autoComplete="one-time-code"` lets phones offer the code directly.
 */
export function CodeField({ ref, kind = 'totp', label, value, onValueChange, ...props }) {
  const recovery = kind === 'recovery'

  return (
    <Input
      ref={ref}
      label={label ?? (recovery ? 'Recovery code' : '6-digit code')}
      size="lg"
      value={value}
      onChange={(event) => onValueChange((recovery ? normalizeRecoveryCode : normalizeTotpCode)(event.target.value))}
      inputMode={recovery ? 'text' : 'numeric'}
      autoComplete={recovery ? 'off' : 'one-time-code'}
      spellCheck={false}
      autoCapitalize={recovery ? 'characters' : 'none'}
      autoCorrect="off"
      inputClassName="font-mono tracking-[0.2em] [&:placeholder-shown]:tracking-normal"
      {...props}
    />
  )
}
