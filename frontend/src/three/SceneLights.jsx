import { lightingPresets } from './lighting'

/**
 * Renders a lighting preset from lighting.js inside a <Canvas>.
 *
 *   <SceneLights preset="night" />
 *
 * `castShadow` enables shadows on the key light only; also set `shadows` on the canvas.
 */
export function SceneLights({ preset = 'night', castShadow = false }) {
  const { ambient, hemisphere, key, rim, fill } = lightingPresets[preset] ?? lightingPresets.night

  return (
    <>
      {ambient && <ambientLight color={ambient.color} intensity={ambient.intensity} />}
      {hemisphere && (
        <hemisphereLight args={[hemisphere.skyColor, hemisphere.groundColor, hemisphere.intensity]} />
      )}
      {key && (
        <directionalLight
          color={key.color}
          intensity={key.intensity}
          position={key.position}
          castShadow={castShadow}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
        />
      )}
      {rim && <directionalLight color={rim.color} intensity={rim.intensity} position={rim.position} />}
      {fill && <directionalLight color={fill.color} intensity={fill.intensity} position={fill.position} />}
    </>
  )
}
