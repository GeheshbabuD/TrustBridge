import { useEffect, useRef } from 'react'
import { Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/utils/cn'

/**
 * The controls for a feature page's scene: one button per step, a pause control and the words for
 * what the scene is showing. Everything here is real DOM, so nothing depends on WebGL, and the
 * description is what a screen reader or a visitor on the static fallback relies on.
 *
 * - `demo`: from useSceneDemo()
 * - `steps`: [{ key, label, Icon?, description }]
 * - `label`: names the group of buttons
 * - `note`: shown under the description; say plainly that this is a simulation
 *
 * Buttons report "pressed" only for a step the visitor chose. A step the animation reached is
 * shown visually, and the description is only announced after a choice, so a playing scene never
 * talks over a screen reader.
 *
 * Every description occupies the same grid cell, invisibly, so the block is always as tall as the
 * longest one. Otherwise the page below would jump each time a playing scene changed step.
 */
export function SceneStepper({ demo, steps, label, note = 'Simulated demonstration.', className }) {
  const row = useRef(null)
  const current = steps.find((step) => step.key === demo.active) ?? steps[0]

  // Keeps the active step in view where the row scrolls. Only the row moves, never the page.
  useEffect(() => {
    const list = row.current
    const chip = list?.querySelector('[data-active="true"]')
    if (!chip || list.scrollWidth <= list.clientWidth) return
    const offset = chip.getBoundingClientRect().left - list.getBoundingClientRect().left
    list.scrollLeft += offset - (list.clientWidth - chip.offsetWidth) / 2
  }, [current.key])

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-start gap-2">
        {/* One scrolling row on phones: wrapped buttons would change height when Inter arrives or the
            pause button appears, and that shift can send a #section link past its target. w-0 keeps
            the row's full width out of its parents' sizing, or it would widen the whole hero column
            on a phone. The padding keeps focus rings clear of the overflow clipping. */}
        <div
          ref={row}
          role="group"
          aria-label={label}
          className="-m-1 flex w-0 flex-1 gap-1.5 overflow-x-auto p-1 motion-safe:scroll-smooth sm:flex-wrap sm:overflow-x-visible"
        >
          {steps.map(({ key, label: stepLabel, Icon }) => {
            const active = key === current.key
            return (
              <button
                key={key}
                type="button"
                aria-pressed={demo.pinned === key}
                data-active={active}
                onClick={() => demo.select(key)}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-body-sm font-medium whitespace-nowrap transition-colors duration-(--duration-base) [&_svg]:size-3.5 [&_svg]:shrink-0',
                  active ? 'border-accent-border bg-accent-soft text-accent-fg' : 'border-border text-fg-muted hover:border-border-strong hover:text-fg',
                )}
              >
                {Icon && <Icon aria-hidden="true" />}
                {stepLabel}
              </button>
            )
          })}
        </div>
        {demo.canPlay && (
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            className="size-9"
            aria-label={demo.playing ? 'Pause the animation' : 'Play the animation'}
            onClick={demo.togglePlay}
          >
            {demo.playing ? <Pause /> : <Play />}
          </Button>
        )}
      </div>

      <div className="grid">
        {steps.map((step) => (
          <p key={step.key} aria-hidden="true" className="invisible text-body-sm [grid-area:1/1]">
            <StepWords step={step} />
          </p>
        ))}
        <p aria-live={demo.pinned ? 'polite' : 'off'} className="text-body-sm text-fg-muted [grid-area:1/1]">
          <StepWords step={current} />
        </p>
      </div>
      <p className="text-caption text-fg-subtle">{note}</p>
    </div>
  )
}

function StepWords({ step }) {
  return (
    <>
      <span className="font-semibold text-fg">{step.label}.</span> {step.description}
    </>
  )
}
