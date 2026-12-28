import { lazy, useState } from 'react'
import { Pause, Play, ShoppingBag, ShieldCheck, Store } from 'lucide-react'
import { Button } from '@/components/ui'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { SceneHost } from '@/three'
import { cn } from '@/utils/cn'
import { BridgeIllustration } from './BridgeIllustration'

// Three.js, React Three Fiber and drei load only in this chunk, after the page has rendered.
const DigitalBridgeScene = lazy(() => import('../scene/DigitalBridgeScene'))

const SCENE_LABEL =
  'A transaction travels across a bridge from the buyer to the seller, passing through an escrow checkpoint with a security shield at the centre.'

const ROLES = [
  { key: 'buyer', Icon: ShoppingBag, title: 'Buyer', body: 'Pays into escrow once the terms are agreed.' },
  { key: 'escrow', Icon: ShieldCheck, title: 'Escrow checkpoint', body: 'Holds the payment until the conditions are met.' },
  { key: 'seller', Icon: Store, title: 'Seller', body: 'Is paid when the release is authorized.' },
]

/**
 * Hero visual: the static illustration renders immediately and the 3D Digital Bridge cross-fades
 * in on top once ready. Fallback rules (no WebGL, software rendering, Save-Data, load failure,
 * context loss) live in the shared SceneHost.
 *
 * The three roles below the scene are real controls, so everything the scene says is available
 * without it: hovering, focusing or pressing one lights that part of the bridge.
 */
export function HeroScene({ className }) {
  const reducedMotion = usePrefersReducedMotion()
  const [pinned, setPinned] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [paused, setPaused] = useState(false)
  const [sceneStatus, setSceneStatus] = useState('loading')
  const focus = hovered ?? pinned
  const canPause = sceneStatus === 'ready' && !reducedMotion

  return (
    <>
      <SceneHost
        scene={DigitalBridgeScene}
        fallback={<BridgeIllustration className="size-full" />}
        label={SCENE_LABEL}
        className={className}
        sceneProps={{ focus, onFocusParty: setHovered, paused }}
        onStatus={setSceneStatus}
      />

      <div className="page-container mt-2 flex flex-col gap-3 pb-20 sm:pb-24">
        <ul aria-label="Who does what" className="grid gap-2 sm:grid-cols-3">
          {ROLES.map(({ key, Icon, title, body }) => (
            <li key={key} className="flex">
              <button
                type="button"
                aria-pressed={pinned === key}
                data-active={focus === key}
                onClick={() => setPinned((current) => (current === key ? null : key))}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(key)}
                onPointerLeave={(event) => event.pointerType === 'mouse' && setHovered(null)}
                onFocus={() => setHovered(key)}
                onBlur={() => setHovered(null)}
                className="flex w-full items-start gap-3 rounded-card border border-border bg-surface p-3 text-left transition-[background-color,border-color,translate] duration-(--duration-base) ease-standard hover:border-border-strong data-[active=true]:border-accent-border data-[active=true]:bg-accent-soft motion-safe:data-[active=true]:-translate-y-0.5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-fg [&_svg]:size-4">
                  <Icon aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-body-sm font-semibold text-fg">{title}</span>
                  <span className="text-caption text-fg-muted">{body}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-center gap-2">
          <p className="text-center text-caption text-fg-muted">
            Simulated demonstration. TrustBridge is in development, so no real transactions or payments run here yet.
          </p>
          {canPause && (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              className={cn('size-7')}
              aria-label={paused ? 'Play the bridge animation' : 'Pause the bridge animation'}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play /> : <Pause />}
            </Button>
          )}
        </div>
      </div>
    </>
  )
}
