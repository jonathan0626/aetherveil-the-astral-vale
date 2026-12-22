import { cleaveReach } from './timing.js'
import { gates, surface } from './valley.js'

// The endpoints follow existing paths, well clear of the bridge spawn,
// fast-travel landings and boss circles. Their midpoint is the map pin.
export const territories = [
  ['briar', -29, 89, 6, -2],
  ['briar', 37, 75, 6, -2],
  ['briar', -105, -43, 2, -6],
  ['briar', -139, -12, 4, 4],
  ['ember', -58, 110, 4, -5],
  ['ember', -126, 122, 4, 5],
  ['ember', 134, 128, 3, -6],
  ['ember', 110, 19, 4, 5],
  ['frost', 102, -36, 2, -6],
  ['frost', 20, -160, 7, -1],
  ['frost', -97, -107, 3, -5],
  ['frost', 84, -110, 6, -4],
].map(([id, x, z, dx, dz]) => ({ gate: gates.find((g) => g.id === id), x, z, dx, dz }))

const species = {
  briar: { en: 'Thorn stag', zh: '荊角鹿', health: 104, speed: 4.5, tell: 0.88, power: 16 },
  ember: { en: 'Cinder hound', zh: '熔火獵犬', health: 128, speed: 5.4, tell: 0.73, power: 19 },
  frost: { en: 'Rime wolf', zh: '霜原狼', health: 152, speed: 6.2, tell: 0.61, power: 21 },
}
export function createWildlife() {
  return territories.map((home, i) => {
    const kind = species[home.gate.id]
    const e = {
      ground: true,
      boss: false,
      home,
      gate: home.gate,
      kind,
      maxHp: kind.health,
      deadUntil: 0,
      side: i % 2 ? 1 : -1,
    }
    resetBeast(e)
    return e
  })
}
export function resetBeast(e) {
  const { x, z, dx, dz } = e.home
  const floor = surface(x, z)
  Object.assign(e, {
    x,
    z,
    y: floor + 1.05,
    floor,
    yaw: Math.atan2(dx * e.side, dz * e.side),
    hp: e.maxHp,
    alive: true,
    hunting: false,
    returning: false,
    speed: 0,
    stride: 0,
    charge: 0,
    lunge: 0,
    hit: 0,
    frozen: 0,
    timer: 0,
    stuck: 0,
    scan: 0,
    deadUntil: 0,
  })
}

function turn(e, yaw, step) {
  const delta = yaw - e.yaw
  e.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-step * 11))
}

// Test a small fan of headings around the desired movement. Short substeps
// keep a leaping animal from passing through narrow props at low frame rates.
const fan = [0, 0.68, -0.68, 1.34, -1.34]
function walk(e, world, yaw, dt, pace) {
  e.speed += (pace - e.speed) * (1 - Math.exp(-dt * 10))
  let left = e.speed * dt
  const direction = e.side
  while (left > 0.0001) {
    const step = Math.min(left, 0.21)
    let moved = false
    for (const angle of fan) {
      const a = yaw + angle * direction
      const x = e.x + Math.sin(a) * step,
        z = e.z + Math.cos(a) * step
      const y = surface(x, z)
      if (y <= 0.13 || Math.abs(y - e.floor) > 0.035 + step * 0.82 || world.blocked(x, y, z))
        continue
      e.floor = y
      e.x = x
      e.z = z
      e.y = y + 1.05
      e.stride += (step * Math.PI) / 0.85
      turn(e, a, step / e.speed)
      moved = true
      break
    }
    if (!moved) {
      e.speed = 0
      break
    }
    left -= step
  }
}

function patrol(e, world, dt) {
  const { x, z, dx, dz } = e.home
  const ax = x + dx * e.side - e.x,
    az = z + dz * e.side - e.z
  e.stuck += dt
  if (ax * ax + az * az < 1 || e.stuck > 13) {
    e.side *= -1
    e.stuck = 0
    e.returning = false
  }
  walk(e, world, Math.atan2(ax, az), dt, e.returning ? 3.6 : 1.34)
}

export function provoke(e) {
  e.hunting = true
  e.returning = false
  e.stuck = 0
}

export function freezeBeast(e) {
  e.speed = e.charge = e.lunge = 0
  e.timer = 0.8
}

export function advanceBeast(e, world, p, eye, time, dt, protectedArea, trace, slash) {
  const dx = p.x - e.x,
    dz = p.z - e.z
  const range2 = dx * dx + dz * dz
  if (!e.alive) {
    if (
      time >= e.deadUntil &&
      range2 > 22 ** 2 &&
      (p.x - e.home.x) ** 2 + (p.z - e.home.z) ** 2 > 22 ** 2
    )
      resetBeast(e)
    return
  }
  if (range2 > 68 ** 2) {
    if (e.hunting || e.returning) resetBeast(e)
    return
  }
  e.hit = Math.max(0, e.hit - dt * 5)
  if (e.frozen > 0) {
    e.frozen = Math.max(0, e.frozen - dt)
    return
  }
  const homeRange = (e.x - e.home.x) ** 2 + (e.z - e.home.z) ** 2
  const high = Math.abs(p.y - e.floor)
  if (e.hunting && (protectedArea || range2 > 31 ** 2 || homeRange > 29 ** 2 || high > 8)) {
    e.hunting = false
    e.returning = true
    e.stuck = 0
    freezeBeast(e)
  }
  if (!e.hunting) {
    e.scan -= dt
    if (e.scan <= 0) {
      e.scan = 0.18
      if (
        !protectedArea &&
        range2 < 17 ** 2 &&
        high < 4 &&
        homeRange < 19 ** 2 &&
        !trace(world, e, eye)
      )
        provoke(e)
    }
    if (!e.hunting) {
      if (dt > 0) patrol(e, world, dt)
      return
    }
  }
  const yaw = Math.atan2(dx, dz)
  e.timer = Math.max(0, e.timer - dt)
  if (e.lunge > 0) {
    e.lunge = Math.max(0, e.lunge - dt / 0.33)
    e.speed = 0
  } else if (e.charge > 0) {
    // Commit to the telegraphed direction early enough to sidestep.
    if (e.charge < 0.42) turn(e, yaw, dt)
    e.charge += dt / e.kind.tell
    if (e.charge < 1) return
    e.charge = 0
    e.lunge = 1
    e.timer = 1.55
    const facing = Math.cos(yaw - e.yaw)
    const hit = range2 <= cleaveReach ** 2 && facing >= 0.5 && high < 1.55 && !trace(world, e, eye)
    slash(e, hit, eye)
  } else if (range2 < 3.15 ** 2 && high < 1.6 && e.timer === 0 && !trace(world, e, eye)) {
    e.charge = 0.001
    e.speed = 0
    e.yaw = yaw
  } else if (range2 > 2.1 ** 2) {
    walk(e, world, yaw, dt, e.kind.speed)
  } else {
    turn(e, yaw, dt)
    e.speed = 0
  }
}
