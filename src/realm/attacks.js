import { clamp, surface } from './valley.js'

export const orbCapacity = 24

// Lateral range, beat, vertical range and preferred distance.
const motion = {
  mirror: [1.28, 0.9, 0.34, 11],
  ember: [1.7, 1.1, 1.18, 9],
  crown: [2.6, 0.9, 0.64, 16],
  briar: [0.42, 0.7, 0.22, 14],
  frost: [1.45, 1.95, 0.3, 12],
  storm: [3.6, 1.45, 0.9, 14],
  gale: [4.3, 1.13, 1.04, 15],
}

// Pursuit is player-relative. The encounter tracks each guardian's own
// travel from home, so no invisible arena wall blocks a pursuing formation.
export function pursue(e, eye, time, dt, world) {
  const id = e.gate.id
  const [range, beat, height, spacing] = motion[id]
  const phase = time * beat + e.index * 2
  const dx = e.x - eye.x,
    dz = e.z - eye.z
  const d = Math.max(0.1, Math.hypot(dx, dz))
  const radial = Math.atan2(dx, dz)
  const pounce = id === 'frost' ? e.charge : 0
  const spread = e.boss ? -0.72 : e.index === 1 ? 0.76 : -0.08
  const axis = Math.atan2(e.gate.x - eye.x, e.gate.z - 12 - eye.z)
  const ideal = axis + spread + Math.sin(phase * 0.78) * (0.18 + range * 0.09)
  const diff = Math.atan2(Math.sin(ideal - radial), Math.cos(ideal - radial))
  const distance = Math.max(4.5, spacing + (e.boss ? 2 : 0) + Math.sin(phase) * 1.65 - pounce * 6)
  const angle = radial + clamp(diff, -0.72, 0.72)
  const gx = eye.x + Math.sin(angle) * distance,
    gz = eye.z + Math.cos(angle) * distance
  const tx = gx - e.x,
    tz = gz - e.z
  const pace =
    (5.3 + range + (e.enraged ? 2 : 0) + pounce * 8) *
    (e.charge > 0.55 && id !== 'frost' ? 0.55 : 1)
  const f = Math.min(1 - Math.exp(-dt * 2.15), (dt * pace) / Math.max(0.01, Math.hypot(tx, tz)))
  const x = e.x + tx * f,
    z = e.z + tz * f
  const lift = id === 'ember' ? 1.2 - 1.8 * e.charge : 0
  const rest = e.home.y + Math.sin(phase * 2) * height + lift
  const y = Math.max(rest, Math.min(eye.y + 0.5, e.home.y + 18))
  const floor = surface(x, z) + (e.minLift ?? (e.boss ? 3.85 : 2.35))
  const targetY = Math.max(floor, e.y + (1 - Math.exp(-dt * 2.4)) * (y - e.y))
  if (!world.blocked(x, targetY - 0.8, z)) {
    e.x = x
    e.z = z
    e.y = targetY
  } else
    e.y = Math.max(
      surface(e.x, e.z) + (e.minLift ?? (e.boss ? 3.85 : 2.35)),
      Math.min(e.home.y + 18, e.y + dt * 3),
    )
}

// Follow the same terrain and obstacles on the return flight. Only land
// at the exact home altitude once the horizontal distance closes.
export function flyHome(e, dt, world) {
  const dx = e.home.x - e.x,
    dz = e.home.z - e.z
  const fraction = Math.min(1, (9 * dt) / Math.max(0.001, Math.hypot(dx, dz)))
  const x = e.x + dx * fraction,
    z = e.z + dz * fraction
  const floor = surface(x, z) + (e.minLift ?? (e.boss ? 3.85 : 2.35))
  const target = Math.max(floor, e.home.y)
  let y = Math.max(floor, e.y + clamp(target - e.y, -8 * dt, 8 * dt))
  if (world.blocked(x, y - 0.8, z)) {
    y = Math.max(e.y, floor)
    if (world.blocked(x, y - 0.8, z)) {
      e.y += 6 * dt
      return false
    }
  }
  e.x = x
  e.z = z
  e.y = y
  return fraction === 1 && Math.abs(y - target) < 0.01
}

// Commit to a single aim point before firing. The visible orb hovers
// during the tell, so a rider can move out of its path or interrupt it.
export const wildWindup = 0.75
export function prepareWildShot(orbs, e, eye) {
  const o = orbs.find((orb) => !orb.alive)
  if (!o) return false
  const dx = eye.x - e.x,
    dy = eye.y - e.y,
    dz = eye.z - e.z
  const eta = Math.max(0.38, Math.hypot(dx, dy, dz) / 18)
  Object.assign(o, {
    alive: true,
    source: e,
    windup: wildWindup,
    life: eta + 0.4,
    x: e.x,
    y: e.y,
    z: e.z,
    vx: dx / eta,
    vy: dy / eta,
    vz: dz / eta,
    ax: 0,
    az: 0,
    hue: e.kind.hue ?? e.gate.hue,
    damage: e.kind.power,
  })
  return true
}

// The three needles follow the lanes drawn during the entire wind-up.
// Firing uses the stored angles even if the player has since moved.
export function fireStings(orbs, e) {
  const speed = 20
  const horizontal = speed * Math.cos(e.shotPitch)
  let count = 0
  for (const angle of e.kind.fan) {
    const o = orbs.find((orb) => !orb.alive)
    if (!o) break
    Object.assign(o, {
      alive: true,
      source: e,
      windup: 0,
      life: 1.2,
      x: e.x,
      y: e.floor + e.kind.tip,
      z: e.z,
      vx: horizontal * Math.sin(e.yaw + angle),
      vy: speed * Math.sin(e.shotPitch),
      vz: horizontal * Math.cos(e.yaw + angle),
      ax: 0,
      az: 0,
      hue: e.kind.hue,
      damage: e.kind.power,
    })
    count++
  }
  return count
}

export function fireVolley(orbs, e, eye, p) {
  const id = e.gate.id
  const first = !e.remaining
  const tier = e.enraged ? 2 : e.boss ? 1 : 0
  let speed = 8.5 + e.level * 1.7 + 2 * tier
  if (id === 'mirror' && e.boss) speed *= first ? 0.85 : 1.35
  let dx = eye.x - e.x,
    dz = eye.z - e.z
  const dy = eye.y - e.y
  if (id === 'storm') {
    // Lead at release only. Reversing direction still dodges the volley.
    const lead = Math.min(0.65, Math.hypot(dx, dz) / speed)
    dx += clamp(p.vx ?? 0, -10, 10) * lead
    dz += clamp(p.vz ?? 0, -10, 10) * lead
  }
  const span = Math.hypot(dx, dz)
  const rightX = span ? dz / span : 1,
    rightZ = span ? -dx / span : 0
  const eta = Math.max(0.1, Math.hypot(dx, dy, dz) / speed)
  let count = 0
  function shoot(side = 0, lift = 0, curve = false) {
    const o = orbs.find((orb) => !orb.alive)
    if (!o) return
    const lateral = side * speed
    // Crossfire arcs meet at the original target at t = eta, then dissipate.
    const a = curve ? (-2 * lateral) / eta : 0
    Object.assign(o, {
      alive: true,
      source: e,
      windup: 0,
      life: Math.min(5, eta + (curve ? 0.2 : 1)),
      x: e.x,
      y: e.y,
      z: e.z,
      vx: dx / eta + rightX * lateral,
      vy: dy / eta + lift * speed,
      vz: dz / eta + rightZ * lateral,
      ax: rightX * a,
      az: rightZ * a,
      hue: id === 'gale' && !first ? 0xffcc6e : e.gate.hue,
      damage: (e.boss ? 28 : 18) + e.level * 2,
    })
    count++
  }
  if (id === 'gale') {
    // A fork of turquoise threads leaves a seam. The queen closes it
    // with a fresh golden shot after a full second wind-up.
    if (!e.boss) {
      shoot()
      shoot(e.index ? -0.23 : 0.23)
    } else if (first) {
      for (let wing = -1; wing <= 1; wing += 2) {
        shoot(wing * 0.18)
        shoot(wing * 0.37)
        if (e.enraged) shoot(wing * 0.56)
      }
    } else shoot()
  } else if (id === 'crown') {
    for (let i = 0; i <= tier; i++) {
      shoot(0.42 + i * 0.4, 0, true)
      shoot(-0.42 - i * 0.4, 0, true)
    }
  } else {
    shoot()
    if (id === 'briar') {
      const n = 4 + 2 * tier
      for (let i = 0; i < n; i++) {
        const theta = (i * 2 * Math.PI) / n
        shoot(Math.cos(theta) * 0.24, Math.sin(theta) * 0.14)
      }
    } else {
      const wings = id === 'ember' ? 1 + tier : id === 'storm' ? tier : e.enraged && first ? 1 : 0
      for (let i = 1; i <= wings; i++) {
        shoot(-0.21 * i)
        shoot(0.21 * i)
      }
    }
  }
  // Follow-ups use the same timer as normal volleys. No callbacks survive
  // an interruption, a defeat or a transfer to another gate.
  if (!first) e.remaining--
  else if ((id === 'mirror' || id === 'gale') && e.boss) e.remaining = 1
  else if (id === 'frost') e.remaining = 1 + tier
  return count
}

export function nextAttack(e) {
  if (e.gate.id === 'gale' && e.boss) return e.remaining ? 1.36 : e.enraged ? 2.05 : 2.55
  if (e.remaining) return e.gate.id === 'frost' ? 0.62 : 1.12
  return Math.max(1.62, (e.boss ? 3.1 : 4.02) - 0.24 * e.level - (e.enraged ? 0.65 : 0))
}
