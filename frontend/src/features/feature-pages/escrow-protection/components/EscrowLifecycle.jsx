import { useRef, useState } from 'react'
import { ArrowRight, CircleDot, Flag } from 'lucide-react'
import { Reveal } from '@/components/motion'
import { Badge, Tab, TabList, TabPanel, Tabs } from '@/components/ui'
import { cn } from '@/utils/cn'
import { SectionIntro } from '../../shared'
import { lifecycle, lifecycleByCode } from '../content'

/**
 * Interactive explorer for the designed transaction state machine. Each state lists the states
 * it can move to; choosing one jumps there, so visitors can walk any path through the graph.
 */
export function EscrowLifecycle() {
  const [selected, setSelected] = useState('CREATED')
  const containerRef = useRef(null)

  const goTo = (code) => {
    setSelected(code)
    // Keep keyboard focus on the matching tab instead of losing it with the replaced panel.
    requestAnimationFrame(() => containerRef.current?.querySelector(`[role="tab"][data-value="${code}"]`)?.focus())
  }

  const state = lifecycleByCode[selected]

  return (
    <section id="lifecycle" tabIndex={-1} aria-labelledby="lifecycle-title" className="scroll-mt-16 border-y border-border bg-surface-muted py-section focus:outline-none">
      <div className="page-container flex flex-col gap-12">
        <SectionIntro
          id="lifecycle-title"
          eyebrow="The escrow lifecycle"
          title="Every transaction follows a defined path"
          lead="Thirteen statuses and only the moves between them that the design allows. Pick a status to see what it means and where it can go next."
        />

        <Reveal ref={containerRef}>
          <Tabs value={selected} onValueChange={setSelected} orientation="vertical" className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
            <TabList label="Transaction statuses" className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:gap-1">
              {lifecycle.map((item, index) => {
                const firstException = item.path === 'exception' && lifecycle[index - 1]?.path === 'main'
                return (
                  <Tab
                    key={item.code}
                    value={item.code}
                    className={cn(
                      'flex items-center gap-2 rounded-control border px-3 py-2 text-left text-body-sm font-medium transition-colors duration-(--duration-fast)',
                      'border-border bg-surface text-fg-muted hover:text-fg',
                      'aria-selected:border-primary aria-selected:bg-primary aria-selected:text-on-primary',
                      item.path === 'exception' && 'border-dashed',
                      firstException && 'lg:mt-4',
                    )}
                  >
                    {item.path === 'main' ? (
                      <CircleDot aria-hidden="true" className="size-3.5 shrink-0" />
                    ) : (
                      <Flag aria-hidden="true" className="size-3.5 shrink-0" />
                    )}
                    {item.name}
                    {item.path === 'exception' && <span className="sr-only"> (exception path)</span>}
                  </Tab>
                )
              })}
            </TabList>

            <TabPanel value={selected} className="flex flex-col gap-6 self-start rounded-dialog border border-border bg-surface p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-h3 text-fg">{state.name}</h3>
                <Badge variant={state.path === 'main' ? 'accent' : 'warning'} size="sm">
                  {state.path === 'main' ? 'Main path' : 'Exception path'}
                </Badge>
                <code className="rounded-xs bg-surface-muted px-1.5 py-0.5 font-mono text-caption text-fg-subtle">{state.code}</code>
              </div>
              <p className="text-body-lg text-fg">{state.summary}</p>
              <p className="text-body-sm text-fg-muted">{state.actor}</p>

              <div className="flex flex-col gap-3 border-t border-border pt-5">
                <h4 className="text-overline uppercase text-fg-subtle">Can move to</h4>
                {state.next.length === 0 ? (
                  <p className="text-body-sm text-fg-muted">Nothing. This is a final status.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {state.next.map((code) => (
                      <li key={code}>
                        <button
                          type="button"
                          onClick={() => goTo(code)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-3 py-1.5 text-body-sm font-medium text-accent-fg transition-colors duration-(--duration-fast) hover:bg-accent-soft/60 [&_svg]:size-3.5"
                        >
                          {lifecycleByCode[code].name}
                          <ArrowRight aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p className="text-caption text-fg-subtle">From the platform’s state machine design. Enforcement is not built yet.</p>
            </TabPanel>
          </Tabs>
        </Reveal>
      </div>
    </section>
  )
}
