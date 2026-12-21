// World coordinates are metres, +Y is up, and the south gate is at +Z.
// Both the mesher and the flight controller use these same footprints.
export const parkBounds = { minX: -12.1, maxX: 12.1, minZ: -11.6, maxZ: 12.3 }
export const parkGate = { x: 0, z: 12.35, arrivalZ: 9.7 }
export const parkFountain = { x: 0, z: 0, radius: 3.05, height: 3.5 }

export const parkLamps = [
  [-1.83, 6.11],
  [5.68, -2.17],
  [-5.68, -2.17],
  [1.92, -7.46],
]
export const parkTrees = [
  [-10.6, -10.7],
  [-11.8, -0.27],
  [-7.1, 10.81],
  [10.66, -7.74],
  [10.71, 9.67],
]
export const parkBenches = [-4.9, 4.9].map((x) => ({ x, z: 1.6, face: Math.atan2(-x, -1.6) }))
export const gardenBeds = [
  [0.42, 1.06],
  [1.99, 2.61],
  [3.7, 4.28],
  [5.18, 5.82],
].map(([start, end]) => ({ inner: 5.85, outer: 7.02, start, end }))

export const gardenSites = [
  { id: 'chimes', x: -4.6, z: -10.22, r: 1.83, top: 6.87, face: 0.47 },
  { id: 'hothouse', x: 5.78, z: -9.32, r: 2.26, top: 4.42, face: -0.28 },
  { id: 'pool', x: 9.77, z: 2.93, r: 2.12, top: 0.65, face: -1.08 },
  { id: 'aerial', x: -9.46, z: 4.56, r: 1.51, top: 3.96, face: 1.09 },
  { id: 'gate', x: -10.26, z: -4.36, r: 1.43, top: 4.56, face: 1.09 },
]

export function localParkPoint(p, x, z) {
  const c = Math.cos(p.face || 0),
    s = Math.sin(p.face || 0)
  return [p.x + c * x + s * z, p.z - s * x + c * z]
}

export function bedOutline(bed) {
  const points = []
  for (let i = 0; i <= 16; i++) {
    const angle = bed.start + ((bed.end - bed.start) * i) / 16
    const point = (r) => [Math.sin(angle) * r, Math.cos(angle) * r]
    points.push(point(bed.outer))
    points.unshift(point(bed.inner))
  }
  return points
}

const landmarks = [
  { x: 0, z: 0, r: 2.1, top: 4.37 },
  ...gardenSites,
  ...parkTrees.map(([x, z]) => ({ x, z, r: 1.45, top: z > 9 ? 3.84 : 4.77 })),
  ...parkLamps.map(([x, z]) => ({ x, z, r: 0.25, top: 2.9 })),
  ...[-1, 1].map((side) => ({ x: side * 1.61, z: parkGate.z + 0.41, r: 0.39, top: 2.3 })),
]

const low = 1.26

// C2-continuous approach to the canopy keeps the broom level at either end.
// Taller landmarks need an earlier climb to avoid excessive vertical motion.
export function clearance(x, z) {
  let floor = low
  for (const o of landmarks) {
    const d = Math.hypot(x - o.x, z - o.z) - o.r
    const t = Math.min(1, Math.max(0, (d - 0.55) / (o.top * 0.56 + 0.5)))
    const u = t ** 3 * (10 + t * (-15 + 6 * t))
    floor = Math.max(floor, low + (o.top + 0.48 - low) * (1 - u))
  }
  return floor
}

export function canLand(x, z) {
  const { minX, minZ, maxX, maxZ } = parkBounds
  if (!(x > minX + 0.26 && x < maxX - 0.26 && z > minZ + 0.26 && z < maxZ - 0.26)) return false
  const r = Math.hypot(x, z)
  if (r < parkFountain.radius + 0.49) return false
  if (landmarks.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.91)) return false
  if (parkBenches.some((o) => Math.hypot(x - o.x, z - o.z) < 1.36)) return false
  // Pad the annular flowerbeds by half a metre in both directions.
  const a = (Math.atan2(x, z) + Math.PI * 2) % (Math.PI * 2)
  return !gardenBeds.some(
    (b) => r >= b.inner - 0.5 && r <= b.outer + 0.5 && a >= b.start - 0.1 && a <= b.end + 0.1,
  )
}

// Spiral out from the player. Prefer the direction of travel when tied.
export function landingPoint(x, z, yaw = 0) {
  if (canLand(x, z)) return [x, z]
  for (let r = 0.22; r < 6.1; r += 0.22) {
    for (let i = 0; i < 40; i++) {
      const a = yaw + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 20
      const u = x + r * Math.sin(a),
        v = z + r * Math.cos(a)
      if (canLand(u, v)) return [u, v]
    }
  }
  return [parkGate.x, parkGate.arrivalZ]
}
