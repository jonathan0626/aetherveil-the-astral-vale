import { wildWindup } from './attacks.js'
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
  ['storm', 80, 80, 5, 2],
  ['crown', -51, -64, 5, 2],
].map(([id, x, z, dx, dz]) => ({ gate: gates.find((g) => g.id === id), x, z, dx, dz }))

const recovery = 1.36
const pounceLock = 0.55

const species = {
  briar: { en: 'Thorn stag', zh: '荊角鹿', health: 132, speed: 4.5, tell: 0.88, power: 19 },
  ember: { en: 'Cinder hound', zh: '熔火獵犬', health: 164, speed: 5.4, tell: 0.73, power: 23 },
  frost: { en: 'Rime wolf', zh: '霜原狼', health: 196, speed: 6.2, tell: 0.61, power: 25 },
  storm: {
    en: 'Thunder ram',
    zh: '雷紋岩羊',
    health: 232,
    speed: 4.6,
    tell: 1.15,
    power: 29,
    attack: 'pulse',
    reach: 4.5,
    radius: 5.2,
  },
  crown: {
    en: 'Eclipse lynx',
    zh: '蝕影猞猁',
    health: 212,
    speed: 6.3,
    tell: 1,
    power: 27,
    attack: 'dash',
    reach: 5.7,
    radius: 1.5,
    travel: 4.6,
  },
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
    lost: 0,
    speed: 0,
    stride: 0,
    charge: 0,
    lunge: 0,
    struck: false,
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

// Walking and pouncing share the same terrain, slope and collision rules.
function stride(e, world, yaw, step) {
  const x = e.x + Math.sin(yaw) * step,
    z = e.z + Math.cos(yaw) * step
  const y = surface(x, z)
  if (y <= 0.13 || Math.abs(y - e.floor) > 0.035 + step * 0.82 || world.blocked(x, y, z))
    return false
  e.floor = y
  e.x = x
  e.z = z
  e.y = y + 1.05
  e.stride += (step * Math.PI) / 0.85
  return true
}

// Test a small fan of headings when chasing or patrolling.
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
      if (!stride(e, world, a, step)) continue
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

// Keep the committed lane fixed. Sweep in short steps even on slow frames,
// stop at the first obstacle and spend the strike on first contact (including
// a roll or parry). A miss still gets a single impact at the end of the lane.
function pounce(e, world, p, eye, dt, trace, slash) {
  const remaining = Math.max(0, e.lunge - dt / 0.33)
  let left = (e.lunge - remaining) * e.kind.travel
  e.lunge = remaining
  while (left > 0.0001) {
    const step = Math.min(left, 0.21)
    if (!stride(e, world, e.yaw, step)) {
      e.lunge = 0
      break
    }
    left -= step
    if (
      !e.struck &&
      (p.x - e.x) ** 2 + (p.z - e.z) ** 2 <= e.kind.radius ** 2 &&
      Math.abs(p.y - e.floor) < 1.55 &&
      !trace(world, e, eye)
    ) {
      e.struck = true
      slash(e, true, eye)
      if (!e.alive) return
    }
  }
  if (!e.lunge && !e.struck) slash(e, false, eye)
}

function patrol(e, world, dt) {
  const { x, z, dx, dz } = e.home
  const ax = x + dx * e.side - e.x,
    az = z + dz * e.side - e.z
  e.stuck += dt
  const arrived = ax * ax + az * az < 1
  if (arrived || e.stuck > 13) {
    e.side *= -1
    e.stuck = 0
    if (arrived) e.returning = false
  }
  walk(e, world, Math.atan2(ax, az), dt, e.returning ? 3.6 : 1.34)
}

export function provoke(e) {
  if (e.hunting) return
  e.hunting = true
  e.lost = 0
  e.returning = false
  e.stuck = 0
}

export function freezeBeast(e) {
  e.speed = e.charge = e.lunge = 0
  e.timer = 0.8
}

// Distance from the animal, not the player's location relative to the
// encounter centre. An enemy outside its own territory turns back at once.
// A sprint, roll or short flight only loses aggro after a sustained gap.
export const sightRange = 48
// Above the vertical reach of a patrol's countershot neither side can
// lock on. A brief climb breaks aim without resetting the encounter.
export const withinWildReach = (e, p) => Math.abs(p.y - e.floor) <= 9
export function lostTrail(e, dt, gapSquared, radius, unreachable = false) {
  e.lost = gapSquared > sightRange ** 2 || unreachable ? e.lost + dt : 0
  return e.lost >= 3 || outsideTerritory(e, radius)
}
export function outsideTerritory(e, radius) {
  return (e.x - e.home.x) ** 2 + (e.z - e.home.z) ** 2 > radius ** 2
}

export function advanceBeast(e, world, p, eye, time, dt, protectedArea, trace, slash, countershot) {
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
  if (range2 > 74 ** 2 && !e.hunting) {
    // Off-screen only. Preserve damage if a returning animal is stranded
    // behind a wall or a shoreline on the way back to its patrol.
    if (e.returning && (p.x - e.home.x) ** 2 + (p.z - e.home.z) ** 2 > 74 ** 2) {
      const remaining = e.hp
      resetBeast(e)
      e.hp = remaining
    }
    if (!e.returning) return
  }
  e.hit = Math.max(0, e.hit - dt * 5)
  const homeRange = (e.x - e.home.x) ** 2 + (e.z - e.home.z) ** 2
  const high = Math.abs(p.y - e.floor)
  const reachable = withinWildReach(e, p)
  if (e.hunting && (protectedArea || lostTrail(e, dt, range2, 56, !reachable))) {
    e.hunting = false
    e.returning = true
    e.stuck = 0
    freezeBeast(e)
  }
  if (e.frozen > 0) {
    e.frozen = Math.max(0, e.frozen - dt)
    return
  }
  if (!e.hunting) {
    e.scan -= dt
    if (e.scan <= 0) {
      e.scan = 0.18
      if (
        !protectedArea &&
        !e.returning &&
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
    if (e.kind.attack === 'dash') return pounce(e, world, p, eye, dt, trace, slash)
    e.lunge = Math.max(0, e.lunge - dt / 0.33)
    e.speed = 0
  } else if (e.timer > recovery) {
    // A countershot holds the animal in place while the orb gathers.
    e.speed = 0
  } else if (e.kind.attack === 'dash' && e.timer > recovery - pounceLock) {
    // Plant the paws after the leap. The player has a brief opportunity
    // to counter without the lynx immediately veering back into them.
    e.speed = 0
  } else if (e.charge > 0) {
    // Commit to the telegraphed direction early enough to sidestep.
    if (e.charge < 0.42) turn(e, yaw, dt)
    e.charge += dt / e.kind.tell
    if (e.charge < 1) return
    e.charge = 0
    e.lunge = 1
    e.timer = recovery
    if (e.kind.attack === 'dash') {
      e.startX = e.x
      e.startZ = e.z
      e.struck = false
      return
    }
    const inZone =
      e.kind.attack === 'pulse'
        ? range2 <= e.kind.radius ** 2
        : range2 <= cleaveReach ** 2 && Math.cos(yaw - e.yaw) >= 0.5
    const hit = inZone && high < 1.55 && !trace(world, e, eye)
    slash(e, hit, eye)
  } else if (
    high >= 1.55 &&
    reachable &&
    range2 <= sightRange ** 2 &&
    e.timer === 0 &&
    !trace(world, e, eye) &&
    countershot(e, eye)
  ) {
    e.timer = recovery + wildWindup
    e.speed = 0
    e.yaw = yaw
  } else if (
    range2 < (e.kind.reach ?? 3.15) ** 2 &&
    high < 1.55 &&
    e.timer === 0 &&
    !trace(world, e, eye)
  ) {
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
