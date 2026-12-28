import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from './Button'

const sizeStyles = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

// Enter: fade, rise and scale in via @starting-style. Exit plays where the browser supports
// transitioning `overlay` and `display`; elsewhere the dialog closes instantly. Reduced motion
// removes both through the global rule in globals.css.
const panelMotion = [
  'opacity-0 translate-y-2 scale-[0.98]',
  'open:opacity-100 open:translate-y-0 open:scale-100',
  'starting:open:opacity-0 starting:open:translate-y-2 starting:open:scale-[0.98]',
  'transition-[opacity,translate,scale,overlay,display] transition-discrete',
  'duration-(--duration-base) ease-emphasized',
].join(' ')

const backdropMotion = [
  'backdrop:bg-overlay backdrop:opacity-0',
  'open:backdrop:opacity-100 starting:open:backdrop:opacity-0',
  'backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete',
  'backdrop:duration-(--duration-base) backdrop:ease-standard',
].join(' ')

/**
 * Modal dialog on the native <dialog> element: the browser provides focus containment, an inert
 * background, Escape handling and top-layer stacking. Focus returns to the trigger on close.
 *
 * Controlled: keep it rendered and toggle `open`. `onOpenChange(false)` fires on Escape, on a
 * backdrop click and from the close button. Content stays mounted while closed so the closing
 * transition can play; reset form state in your onOpenChange handler when needed.
 *
 * - `title` (required): labels the dialog; `description`: optional, linked via aria-describedby
 * - `footer`: actions, stacked on mobile and right-aligned from the sm breakpoint
 * - `size`: sm | md | lg | xl
 * - `dismissible`: when false, Escape, backdrop clicks and the close button are disabled; the
 *   footer must then offer an explicit way out
 * - `initialFocusRef`: element to focus on open (e.g. the least destructive action); by default
 *   the browser focuses the first focusable element
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  footer,
  size = 'md',
  dismissible = true,
  closeLabel = 'Close dialog',
  initialFocusRef,
  className,
  children,
  ...props
}) {
  const dialogRef = useRef(null)
  const returnFocusRef = useRef(null)
  const pressStartedOnBackdrop = useRef(false)
  const titleId = useId()
  const descriptionId = useId()

  if (import.meta.env.DEV && !title) {
    console.warn('Dialog: a title is required to give the dialog an accessible name.')
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      returnFocusRef.current = document.activeElement
      dialog.showModal()
      initialFocusRef?.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open, initialFocusRef])

  // Escape key or Android back gesture. Cancel the native close so `open` stays the source of truth.
  const handleCancel = (event) => {
    event.preventDefault()
    if (dismissible) onOpenChange?.(false)
  }

  // Fires after every close, including ones the browser forces. Keep state in sync and restore focus.
  const handleClose = () => {
    if (open) onOpenChange?.(false)
    const previous = returnFocusRef.current
    returnFocusRef.current = null
    if (previous?.isConnected && typeof previous.focus === 'function') previous.focus()
  }

  // A click lands on the <dialog> element itself only over the backdrop, because the inner panel
  // fills the dialog box. Require the press to start there too, so a text selection dragged out of
  // the panel does not close it.
  const handlePointerDown = (event) => {
    pressStartedOnBackdrop.current = event.target === event.currentTarget
  }

  const handleClick = (event) => {
    if (dismissible && pressStartedOnBackdrop.current && event.target === event.currentTarget) {
      onOpenChange?.(false)
    }
    pressStartedOnBackdrop.current = false
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancel}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-hidden p-0',
        'rounded-dialog border border-border bg-surface text-fg shadow-xl',
        sizeStyles[size] ?? sizeStyles.md,
        panelMotion,
        backdropMotion,
        className,
      )}
      {...props}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="flex items-start gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 id={titleId} className="text-h4 text-fg">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-body-sm text-fg-muted">
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={closeLabel}
              onClick={() => onOpenChange?.(false)}
              className="-me-2 -mt-1"
            >
              <X />
            </Button>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 text-body-sm sm:px-6">
          {children}
        </div>

        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  )
}
