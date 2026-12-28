/*
 * Digital Bridge layout, in scene units. The bridge runs along the x axis, buyer at -x and
 * seller at +x, with the deck centred on the origin. components/BridgeIllustration.jsx draws the
 * same layout in 2D; keep the two in step.
 */

export const DECK_HALF_LENGTH = 4
export const DECK_WIDTH = 0.62
export const DECK_THICKNESS = 0.08
export const DECK_TOP = DECK_THICKNESS / 2

export const TOWER_X = 2.3
export const TOWER_TOP = 1.95
export const TOWER_BASE = -0.42
export const TOWER_Z = 0.34
export const TOWER_LEG = 0.085

const CABLE_LOW = 0.82 // main-span cable height at mid-span, clear of the escrow checkpoint
const ANCHOR_Y = DECK_TOP + 0.02
const SIDE_SAG = 0.16

export const PLATFORM_X = 4.75
export const PLATFORM_RADIUS = 0.72

/** Height at which the transaction travels; the escrow checkpoint is centred on it. */
export const PATH_Y = 0.34
export const GATE_RADIUS = 0.28
/** The checkpoint is a hexagonal prism this deep (along z), facing the camera. */
export const GATE_DEPTH = 0.32

/** Glass pavilion standing on each platform; the transaction starts and ends inside it. */
export const PAVILION_RADIUS = 0.46
export const PAVILION_HEIGHT = 0.56

/** How far below their place the platforms start, rising into position during the entrance. */
export const PLATFORM_RISE = 0.3

/** The escrow portal's four pylons, at the corners of the checkpoint. */
export const PORTAL_X = 0.36
export const PORTAL_Z = 0.25
export const PORTAL_HEIGHT = 0.74

/** Buyer and seller label anchors, above each platform. */
export const ENDPOINT_ANCHORS = Object.freeze([
  Object.freeze([-PLATFORM_X, 0.92, 0]),
  Object.freeze([PLATFORM_X, 0.92, 0]),
])

/** Camera framing bounds: the whole bridge including platforms and tower lights. */
export const SCENE_BOUNDS = Object.freeze({ minX: -5.55, maxX: 5.55, minY: TOWER_BASE, maxY: 2.1, minZ: -0.9, maxZ: 0.9 })

/** Main cable height at x: a parabola between the towers, sagging side spans to the anchors. */
export function cableHeight(x) {
  const ax = Math.abs(x)
  if (ax <= TOWER_X) {
    const u = ax / TOWER_X
    return CABLE_LOW + (TOWER_TOP - CABLE_LOW) * u * u
  }
  const t = Math.min((ax - TOWER_X) / (DECK_HALF_LENGTH - TOWER_X), 1)
  return TOWER_TOP + (ANCHOR_Y - TOWER_TOP) * t - SIDE_SAG * Math.sin(Math.PI * t)
}

/** Points along one main cable at depth z, with exact vertices at the tower tops. */
export function cablePoints(z, segments = 96) {
  const xs = new Set([-TOWER_X, TOWER_X])
  for (let i = 0; i <= segments; i++) xs.add(-DECK_HALF_LENGTH + (2 * DECK_HALF_LENGTH * i) / segments)
  return [...xs].sort((a, b) => a - b).map((x) => [x, cableHeight(x), z])
}

/**
 * Vertical suspender cables as segment pairs ([top, bottom, top, bottom ...]) for both cable
 * planes, leaving a gap around the checkpoint at mid-span.
 */
export function suspenderSegments() {
  const offsets = []
  for (let i = 2; i * 0.3 < TOWER_X - 0.1; i++) offsets.push(i * 0.3) // main span: 0.6 ... 2.1
  for (let i = 1; TOWER_X + i * 0.3 < DECK_HALF_LENGTH - 0.15; i++) offsets.push(TOWER_X + i * 0.3) // side spans

  const points = []
  for (const z of [-TOWER_Z, TOWER_Z]) {
    for (const offset of offsets) {
      for (const x of [-offset, offset]) points.push([x, cableHeight(x), z], [x, DECK_TOP, z])
    }
  }
  return points
}

/** World x of the transaction at progress p (0 = above the buyer, 1 = above the seller). */
export function pathX(progress) {
  return -PLATFORM_X + 2 * PLATFORM_X * progress
}
