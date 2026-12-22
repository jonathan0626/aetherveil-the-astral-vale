import { canLand, clearance, landingPoint, parkBounds } from '../garden/layout.js'

const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const delta = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const cruise = 4.0
const sprint = 6.7
const ceiling = 8.5
const hover = 2.6
const parked = 0.65

// Within this radius the hands-off assist centres on the target's altitude.
// Beyond it, blend back to cruising height so the rider sees the scenery.
function guidance(f) {
  if (!f.target) return hover
  const d = Math.hypot(f.target.x - f.x, f.target.z - f.z)
  return mix(f.target.y, hover, ease(clamp((d - 2.4) / 5, 0, 1)))
}

function climb(f, dt, vertical) {
  const floor = clearance(f.x, f.z)
  // At full boost the tower approach needs nearly two metres of lead
  // for the broom to climb smoothly before the safety floor catches up.
  const lookahead = 0.28
  const ahead = clearance(f.x + f.vx * lookahead, f.z + f.vz * lookahead)
  const desired = vertical ? f.y + vertical * dt * 4.5 : guidance(f)
  const goal = Math.max(desired, floor, ahead)
  const response = goal > f.y ? 8 : 6
  const change = (goal - f.y) * (vertical ? 1 : 1 - Math.exp(-response * dt))
  f.y = clamp(f.y + clamp(change, -7 * dt, 8 * dt), floor, ceiling)
}

export function fly(f, dt, { x, z, vertical, boost }) {
  const magnitude = Math.hypot(x, z)
  const steering = magnitude > 0.04
  const turbo = boost && steering && !f.exhausted
  const speed = steering ? (turbo ? sprint : cruise) / Math.max(1, magnitude) : 0
  const drag = 1 - Math.exp(-(steering ? 8 : 11) * dt)
  f.vx = mix(f.vx, x * speed, drag)
  f.vz = mix(f.vz, z * speed, drag)

  // Resolve the two axes independently to let a glancing turn slide along
  // a boundary. Holding the stick straight out of bounds costs no energy.
  const { minX, maxX, minZ, maxZ } = parkBounds
  f.x = clamp(f.x + f.vx * dt, minX, maxX)
  f.z = clamp(f.z + f.vz * dt, minZ, maxZ)
  if (f.x === minX || f.x === maxX) f.vx = 0
  if (f.z === minZ || f.z === maxZ) f.vz = 0
  f.speed = Math.hypot(f.vx, f.vz)

  // Lean into the shortest turn. The heading remains stable when hovering.
  const angle = steering ? delta(Math.atan2(x, z) - f.yaw) : 0
  const turn = clamp(angle * 11, -9, 9)
  f.yaw = delta(f.yaw + turn * dt)
  f.bank = mix(f.bank, (-turn * 0.065 * f.speed) / sprint, 1 - Math.exp(-9 * dt))
  climb(f, dt, vertical)

  f.boosting = turbo && f.speed > 0.05
  f.energy = clamp(f.energy + (f.boosting ? -0.37 : 0.23) * dt, 0, 1)
  // Hysteresis keeps a held boost from pulsing on each regeneration tick.
  if (!f.energy) {
    f.exhausted = true
    f.boosting = false
  } else if (f.energy >= 0.36) {
    f.exhausted = false
  }
}

export function toggleLanding(f) {
  if (f.transition) return ''
  const [x, z] = f.landed ? [f.x, f.z] : landingPoint(f.x, f.z, f.yaw)
  if (!canLand(x, z)) return 'blocked'
  const distance = Math.hypot(x - f.x, z - f.z)
  f.transition = {
    x,
    z,
    fromX: f.x,
    fromZ: f.z,
    fromY: f.y,
    elapsed: 0,
    glide: distance / 3.8,
    duration: f.landed ? 0.55 : 0.5 + f.y * 0.105,
  }
  f.landed = !f.landed
  f.boosting = false
  f.speed = f.vx = f.vz = 0
  return f.landed ? 'land' : 'takeoff'
}

export function dock(f, dt) {
  f.bank *= Math.exp(-9 * dt)
  f.energy = Math.min(1, f.energy + 0.4 * dt)
  if (f.energy >= 0.36) f.exhausted = false
  const t = f.transition
  if (!t) return
  t.elapsed += dt

  // Clear the footprint first, then descend vertically over a safe spot.
  if (t.elapsed < t.glide) {
    const u = ease(t.elapsed / t.glide)
    f.x = mix(t.fromX, t.x, u)
    f.z = mix(t.fromZ, t.z, u)
    f.y = Math.max(f.y, clearance(f.x, f.z))
    t.fromY = f.y
    return
  }
  f.x = t.x
  f.z = t.z
  const u = clamp((t.elapsed - t.glide) / t.duration, 0, 1)
  const height = f.landed ? parked : Math.max(guidance(f), clearance(f.x, f.z))
  f.y = mix(t.fromY, height, ease(u))
  if (u === 1) f.transition = null
}
