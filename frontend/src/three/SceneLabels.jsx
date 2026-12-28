import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import { cn } from '@/utils/cn'

const EDGE_PADDING = 8

/**
 * DOM labels for a 3D scene: crisp text in Inter, positioned over 3D anchor points.
 *
 * Render <SceneLabelLayer> next to the <SceneCanvas> (inside the scene's wrapper) and
 * <LabelProjector> inside the canvas, sharing one ref array:
 *
 *   const labelRefs = useRef([])
 *   <SceneCanvas><LabelProjector anchors={[[0, 1, 0]]} labelRefs={labelRefs} /></SceneCanvas>
 *   <SceneLabelLayer labels={[{ text: 'Buyer', Icon: ShoppingBag }]} labelRefs={labelRefs} />
 *
 * The layer is aria-hidden: describe the scene through SceneHost's `label` instead.
 */
export function SceneLabelLayer({ labels, labelRefs, className }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {labels.map(({ text, Icon, tone = 'neutral' }, index) => (
        <span
          key={text}
          ref={(node) => {
            labelRefs.current[index] = node
          }}
          className={cn(
            'absolute left-0 top-0 flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-caption font-semibold opacity-0 shadow-sm transition-[background-color,border-color] duration-(--duration-base) [&_svg]:size-3.5',
            tone === 'danger'
              ? 'border-danger-border bg-danger-soft text-danger-fg'
              : 'border-border bg-surface/95 text-fg data-[active=true]:border-accent-border data-[active=true]:bg-accent-soft [&_svg]:text-accent-fg',
          )}
        >
          {Icon && <Icon />}
          {text}
        </span>
      ))}
    </div>
  )
}

/**
 * Inside the canvas: projects each anchor to the screen and moves its label there, kept inside
 * the canvas edges. Writes a transform only when a label moves, so a still camera costs nothing.
 * Anchors may be static arrays or functions returning [x, y, z] for moving targets.
 */
export function LabelProjector({ anchors, labelRefs }) {
  const point = useMemo(() => new Vector3(), [])
  const last = useRef([])
  const halfWidths = useRef([])

  useFrame(({ camera, size, invalidate }) => {
    let moved = false
    // Positions snap to device pixels. A label between pixels only blurs, and every write restyles
    // the label, so a slow camera move (the homepage entrance) moves a label when it visibly moves
    // rather than on every frame.
    const ratio = window.devicePixelRatio || 1

    anchors.forEach((anchor, index) => {
      const label = labelRefs.current[index]
      if (!label) return
      // Measured once: label text never changes.
      halfWidths.current[index] ??= label.offsetWidth / 2 + EDGE_PADDING

      const [ax, ay, az] = typeof anchor === 'function' ? anchor() : anchor
      point.set(ax, ay, az).project(camera)
      const half = halfWidths.current[index]
      const rawX = ((point.x + 1) / 2) * size.width
      const x = Math.round(MathUtils.clamp(rawX, half, Math.max(half, size.width - half)) * ratio) / ratio
      const y = Math.round(((1 - point.y) / 2) * size.height * ratio) / ratio

      const previous = last.current[index]
      if (previous && previous[0] === x && previous[1] === y) return
      last.current[index] = [x, y]
      label.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
      label.style.opacity = point.z < 1 ? '1' : '0'
      moved = true
    })

    // This runs before the parent scene's useFrame, so anchors on moving parts lag by a frame. A
    // render-on-demand canvas (reduced motion) has no next frame to correct them, so ask for one
    // until the labels settle. An always-running canvas is unaffected.
    if (moved) invalidate()
  })

  return null
}
