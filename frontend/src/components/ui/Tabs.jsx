import { createContext, use, useId, useRef, useState } from 'react'
import { cn } from '@/utils/cn'

const TabsContext = createContext(null)

function useTabs() {
  const context = use(TabsContext)
  if (!context) throw new Error('Tab, TabList and TabPanel must be used inside <Tabs>.')
  return context
}

const toId = (value) => String(value).replace(/[^a-zA-Z0-9_-]/g, '-')

/**
 * Accessible tabs (WAI-ARIA tabs pattern) for switching between views of related content.
 *
 *   <Tabs defaultValue="buyer">
 *     <TabList label="Perspective"><Tab value="buyer">Buyer</Tab><Tab value="seller">Seller</Tab></TabList>
 *     <TabPanel value="buyer">...</TabPanel>
 *   </Tabs>
 *
 * Keyboard: arrow keys move between tabs (Left/Right, or Up/Down when vertical) and select them;
 * Home and End jump to the first and last tab; Tab moves into the panel. Only the selected tab is
 * in the tab order.
 *
 * Unstyled by design: style the selected tab with `aria-selected:` utilities so each page can
 * present tabs as a stepper, a segmented control or a timeline.
 * Controlled (`value` + `onValueChange`) or uncontrolled (`defaultValue`).
 */
export function Tabs({ value, defaultValue, onValueChange, orientation = 'horizontal', className, children }) {
  const [internal, setInternal] = useState(defaultValue)
  const baseId = useId()
  const current = value ?? internal

  const select = (next) => {
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }

  return (
    <TabsContext value={{ current, select, orientation, baseId }}>
      <div data-orientation={orientation} className={className}>
        {children}
      </div>
    </TabsContext>
  )
}

export function TabList({ label, className, children }) {
  const { orientation } = useTabs()
  const listRef = useRef(null)

  // Both arrow axes are accepted: a vertical tab list may wrap into rows on narrow screens.
  const handleKeyDown = (event) => {
    const tabs = [...listRef.current.querySelectorAll('[role="tab"]:not(:disabled)')]
    const index = tabs.indexOf(document.activeElement)
    if (index === -1) return

    let target
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target = tabs[(index - 1 + tabs.length) % tabs.length]
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target = tabs[(index + 1) % tabs.length]
    else if (event.key === 'Home') target = tabs[0]
    else if (event.key === 'End') target = tabs.at(-1)
    if (!target) return

    event.preventDefault()
    target.focus()
    target.click()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      aria-orientation={orientation}
      onKeyDown={handleKeyDown}
      className={className}
    >
      {children}
    </div>
  )
}

export function Tab({ value, className, children, ...props }) {
  const { current, select, baseId } = useTabs()
  const selected = current === value

  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${toId(value)}`}
      aria-selected={selected}
      aria-controls={`${baseId}-panel-${toId(value)}`}
      tabIndex={selected ? 0 : -1}
      data-value={value}
      onClick={() => select(value)}
      // Scroll margins keep a tab that receives focus clear of the sticky site header.
      className={cn('scroll-mt-20 scroll-mb-4', className)}
      {...props}
    >
      {children}
    </button>
  )
}

/** Rendered only while its tab is selected. Focusable so keyboard users can reach plain-text panels. */
export function TabPanel({ value, className, children }) {
  const { current, baseId } = useTabs()
  if (current !== value) return null

  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${toId(value)}`}
      aria-labelledby={`${baseId}-tab-${toId(value)}`}
      tabIndex={0}
      className={cn('focus-visible:outline-offset-4', className)}
    >
      {children}
    </div>
  )
}
