import { courtSolid } from './court.js'
import { bed } from './court-decor.js'
import { courtResidents } from './court-people.js'

// Stop on the visitor's side of each station. The final door mark is just
// inside the threshold, so following the trail never throws you outside.
const fronts = new Map([
  ['door', { x: 0, z: 15.6 }],
  ['bed', { x: bed.x - 2.5, z: bed.z }],
])
for (const { id, x, z, yaw } of courtResidents) {
  if (id === 'guide') continue
  const distance = id === 'orrery' ? 3 : 2.4
  fronts.set(id, { x: x + distance * Math.sin(yaw), z: z + distance * Math.cos(yaw) })
}

// Probe with the walking capsule plus half a sample of clearance. Taper
// that margin near the player so we can still leave a wall we're touching.
function visible(a, b, narrow = false) {
  const margin = narrow ? 0.004 : 0.02
  const dx = b.x - a.x,
    dz = b.z - a.z
  const steps = Math.ceil(Math.hypot(dx, dz) / (2 * margin))
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    if (courtSolid(a.x + t * dx, a.z + t * dz, 0.35 + margin * (narrow ? t : Math.min(1, i / 4))))
      return false
  }
  return true
}

// The hall is static. Lazily rasterize it once, then build a reverse
// breadth-first tree per destination. A route query only needs to join
// that tree near the walker. Zero is the unvisited outer guard cell.
const cell = 0.4,
  width = 99,
  height = 87,
  center = (width * height - 1) / 2
const indexOf = (x, z) => center + Math.round(x / cell) + width * Math.round(z / cell)
const point = (i) => ({
  x: ((i % width) - (width - 1) / 2) * cell,
  z: (Math.floor(i / width) - (height - 1) / 2) * cell,
})
const trees = new Map()
let open
function treeFor(target) {
  if (trees.has(target)) return trees.get(target)
  const size = width * height
  if (!open) {
    open = new Uint8Array(size)
    for (let i = 0; i < size; i++) {
      const { x, z } = point(i)
      open[i] = !courtSolid(x, z, 0.43)
    }
  }
  const next = new Uint16Array(size)
  const queue = new Uint16Array(size)
  const root = indexOf(target.x, target.z)
  queue[0] = next[root] = root
  let tail = 1
  for (let head = 0; head < tail; head++) {
    const current = queue[head]
    for (let dz = -width; dz <= width; dz += width) {
      if (!open[current + dz]) continue
      for (let dx = -1; dx <= 1; dx++) {
        const i = current + dz + dx
        // Never cross diagonally between solid corners.
        if (!open[i] || next[i] || !open[current + dx]) continue
        next[i] = current
        queue[tail++] = i
      }
    }
  }
  trees.set(target, next)
  return next
}

function joinTree(start, next) {
  const center = indexOf(start.x, start.z)
  let best = 0,
    distance = Infinity
  for (let dz = -2; dz <= 2; dz++)
    for (let dx = -2; dx <= 2; dx++) {
      const i = center + dz * width + dx
      if (!next[i]) continue
      const p = point(i)
      const d = (p.x - start.x) ** 2 + (p.z - start.z) ** 2
      if (d < distance && visible(start, p)) {
        distance = d
        best = i
      }
    }
  return best
}

export function courtRoute(player, spot) {
  const end = fronts.get(spot?.id ?? spot)
  if (!end || !player || player.court === false) return []
  const { x, z } = player
  if (!Number.isFinite(x) || !Number.isFinite(z) || courtSolid(x, z)) return []
  let anchor = { x, z }
  const result = [anchor]
  if (visible(anchor, end)) return [anchor, { ...end }]
  const next = treeFor(end)
  let i = joinTree(anchor, next)
  // The strip between the bed, pillar and wall narrows to 7 cm after
  // clearance. Two pivots let a player who walked in there back out
  // without routing other visitors through that gap or densifying the grid.
  if (!i && x > 6.9 && z > 12.3 && z < 13.13) {
    for (const waypoint of [
      { x: 7.88, z: 13.08 },
      { x: 7.88, z: 12.385 },
    ]) {
      if (!visible(anchor, waypoint, true)) continue
      anchor = waypoint
      result.push(waypoint)
      i = joinTree(anchor, next)
      if (i) break
    }
  }
  if (!i) return []
  // String-pull as we walk the tree. The renderer sees only actual turns,
  // not hundreds of evenly spaced breadcrumbs or shared mutable nodes.
  while (i !== next[i]) {
    const ahead = point(next[i])
    if (!visible(anchor, ahead)) {
      anchor = point(i)
      result.push(anchor)
    }
    i = next[i]
  }
  if (!visible(anchor, end)) result.push(point(i))
  result.push({ ...end })
  for (let j = result.length - 2; j > 0; j--) {
    if (visible(result[j - 1], result[j + 1])) result.splice(j, 1)
  }
  return result
}
