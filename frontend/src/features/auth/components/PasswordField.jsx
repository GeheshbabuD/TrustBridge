import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button, Input } from '@/components/ui'

/**
 * Password input with a show/hide control. `autoComplete` matters: "current-password" for sign-in
 * and "new-password" for setting one, so password managers offer the right thing.
 */
export function PasswordField({ ref, label, ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <Input
      ref={ref}
      label={label}
      type={visible ? 'text' : 'password'}
      spellCheck={false}
      autoCapitalize="none"
      autoCorrect="off"
      trailing={
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      }
      {...props}
    />
  )
}
