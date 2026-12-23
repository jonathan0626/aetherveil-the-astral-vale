import { clamp, gates, move, newPilot, radius, sites, surface } from './valley.js'

export const courtSpawn = { court: true, x: -0.16, y: 0, z: 12.2, yaw: 0, pitch: 0.17 }
export const courtSite = { id: 'court', en: 'Starclock Hall', zh: '星鐘大殿' }
const destinations = [...sites, ...gates]

function inBounds(p) {
  return (
    Number.isFinite(p?.x) &&
    Number.isFinite(p.z) &&
    Number.isFinite(p.y) &&
    p.y >= 0 &&
    p.y <= 115 &&
    // Normalizing a diagonal at the boundary can leave a few extra ulps.
    Math.hypot(p.x, p.z) <= radius + 1e-8
  )
}

// Only persist the pose. Input, dodge impulses and collision state belong
// to the running simulation, never to a new instance loading the journal.
export function checkpoint(p) {
  if (!inBounds(p)) return null
  const flying = p.flying === true
  return {
    ...(p.court === true ? { court: true } : {}),
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: Number.isFinite(p.yaw) ? p.yaw % (2 * Math.PI) : 0,
    pitch: Number.isFinite(p.pitch) ? clamp(p.pitch, -1.43, 1.43) : 0,
    third: p.third === true,
    front: p.third === true && p.front === true,
    flying,
    landing: !flying && p.landing === true,
    onGround: p.onGround !== false,
  }
}

export function checkpointSite(raw) {
  if (!inBounds(raw)) return null
  if (raw.court === true) return courtSite
  let nearest = null,
    distance = Infinity
  for (const site of destinations) {
    const d = (raw.x - site.x) ** 2 + (raw.y - site.y) ** 2 + (raw.z - site.z) ** 2
    if (d < distance) {
      nearest = site
      distance = d
    }
  }
  return nearest
}

function place(p, pose, world, x, z) {
  if (Math.hypot(x, z) > radius + 1e-8) return false
  // Preserve the level a player was standing on, including arch roofs.
  // A removed chest or changed terrain should settle the player locally.
  const floor = world.support(x, pose.y, z, surface(x, z))
  const grounded = pose.onGround && !pose.flying && !pose.landing
  let y = grounded ? floor : Math.max(floor, pose.y)
  if (world.blocked(x, y, z)) {
    // Flight can stop exactly against a ceiling. Clear that contact by
    // one millimetre before considering any horizontal displacement.
    y -= 0.001
    if (y < floor || world.blocked(x, y, z)) return false
  }

  // A stationary hover runs the same parapet and capsule resolution as
  // actual movement without gravity or a takeoff impulse.
  const probe = { ...newPilot(), x, y, z, flying: true }
  move(probe, {}, 0.01, world)
  if (!inBounds(probe) || world.blocked(probe.x, probe.y, probe.z)) return false
  const onGround = probe.clearance <= 0.01
  Object.assign(p, probe, {
    yaw: pose.yaw,
    pitch: pose.pitch,
    third: pose.third,
    front: pose.front,
    flying: pose.flying,
    landing: pose.landing && !onGround,
    onGround,
    stride: 0,
  })
  return true
}

export function restoreCheckpoint(p, raw, world) {
  const pose = checkpoint(raw)
  if (!pose || pose.court) return false
  if (place(p, pose, world, pose.x, pose.z)) return true
  // Scenery can differ across quality presets. Search outward only on a
  // blocked load. A failed search leaves the caller's safe spawn intact.
  for (const r of [0.25, 0.5, 1, 1.5, 2, 3, 5, 8, 12, 18, 24]) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      if (place(p, pose, world, pose.x + Math.cos(a) * r, pose.z + Math.sin(a) * r)) return true
    }
  }
  return false
}
