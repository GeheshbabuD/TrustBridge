import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry } from 'three'

// Fixed seed: the scene composes the same way on every visit.
function seeded(seed) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

/**
 * Subtle depth: slow motes of light and two banks of mist behind the subject. The motes are one
 * draw call and drift as a group, so nothing is written per vertex.
 *
 * `levelRef` (optional) holds 0..1 and is read each frame, so an entrance can fade this in.
 */
export function Atmosphere({
  color,
  texture,
  count = 40,
  size = [14, 4, 5],
  center = [0, 1, -1],
  opacity = 0.4,
  animate = true,
  mist = true,
  levelRef,
}) {
  const motes = useRef(null)
  const banks = useRef([])
  const time = useRef(0)
  const [width, height, depth] = size

  const geometry = useMemo(() => {
    const random = seeded(7919)
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * width
      positions[i * 3 + 1] = (random() - 0.5) * height
      positions[i * 3 + 2] = (random() - 0.5) * depth
    }
    const buffer = new BufferGeometry()
    buffer.setAttribute('position', new BufferAttribute(positions, 3))
    return buffer
  }, [count, width, height, depth])
  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    const level = levelRef?.current ?? 1
    if (animate) time.current += Math.min(delta, 0.05)
    const t = time.current
    motes.current.position.x = center[0] + Math.sin(t * 0.07) * 0.22
    motes.current.position.y = center[1] + Math.sin(t * 0.12) * 0.14
    motes.current.material.opacity = opacity * level
    banks.current.forEach((bank, index) => {
      if (!bank) return
      bank.position.x = center[0] + (index === 0 ? -1 : 1) * (2.4 + Math.sin(t * 0.05 + index) * 0.5)
      bank.material.opacity = (index === 0 ? 0.1 : 0.075) * level
    })
  })

  return (
    <group>
      <points ref={motes} geometry={geometry} position={center}>
        <pointsMaterial map={texture} color={color} size={0.07} sizeAttenuation transparent opacity={opacity} depthWrite={false} toneMapped={false} />
      </points>
      {mist &&
        [0, 1].map((index) => (
          <sprite
            key={index}
            ref={(node) => {
              banks.current[index] = node
            }}
            position={[center[0], center[1] - 0.5, center[2] - depth / 2 - 0.6]}
            scale={[width * 0.8, height * 1.1, 1]}
          >
            <spriteMaterial map={texture} color={color} transparent opacity={0.08} depthWrite={false} toneMapped={false} fog={false} />
          </sprite>
        ))}
    </group>
  )
}
