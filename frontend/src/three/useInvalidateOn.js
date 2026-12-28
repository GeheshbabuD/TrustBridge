import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'

/** Requests a frame when a value from outside the canvas changes (needed on a paused canvas). */
export function useInvalidateOn(value) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => invalidate(), [invalidate, value])
}
