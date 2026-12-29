import { clearRoutine, forage, linkNeighbours, socialPause } from './ecosystem.js'
import { wildWindup } from './attacks.js'
import { cleaveReach } from './timing.js'
import { gates, radius, surface, mistfen, orchard, moonsail, cloudloom } from './valley.js'
import { insideFold, pasture } from './orchard-herd.js'
export { feedFlock, flockStage } from './orchard-herd.js'

// The endpoints follow existing paths, well clear of the bridge spawn,
// fast-travel landings and boss circles. Their midpoint is the map pin.
const routes = [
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
  ['colossus', -86, -278, 1, 5],
  ['colossus', -33, -260, -4, 4],
  ['colossus', -57, -321, 6, 1],
  ['scarab', 261, -21, -2, 5],
  ['scarab', 309, -36, 4, 3],
  ['scarab', 296, 29, 6, -2],
  ['scorpion', -180, 212, -2, 5],
  ['scorpion', -232, 176, -4, 4],
  ['scorpion', -217, 238, 6, 2],
  // Flat outer clearings, beyond aggro range of the new roads and arrivals.
  ['briar', -699, -74, 0, 3.7],
  ['briar', -699, -62, 0, 3.7],
  ['frost', 523, -567, 0, 4.6],
  ['storm', 523, -553, 0, 4.6],
  ['ember', 411, 588, 0, 6],
  ['storm', 0, -824, 0, 5],
  ['frost', -636, 613, 0, 3.7],
  ['frost', -636, 627, 0, 3.7],
  ['ember', 950, 29, 0, 4],
  ['briar', 26, 1103, 0, 3.5],
  ['briar', 26, 1115, 0, 3.5],
  // The pair ranges along the east wall, out of reach of the entry and seals.
  ['frost', -739, -998, 0, 3.6],
  ['frost', -739, -986, 0, 3.6],
  // Separate lanes to the water. The western tip of each trail is still
  // outside sight range of the blind and the fast travel pad.
  ['briar', mistfen.x + 26.8, mistfen.z - 3.6, 3.4, -0.9, 'pond'],
  ['briar', mistfen.x + 26.8, mistfen.z + 3.6, 3.4, 0.9, 'pond'],
  ['storm', orchard.x - 27, orchard.z - 3.5, 3, -0.42, 'fold'],
  ['storm', orchard.x - 27, orchard.z + 3.5, 3, 0.42, 'fold'],
  // The nearest point of the eastern prism's interaction zone is still
  // 18 m from either lane, beyond the wolves' 17 m detection radius.
  ['frost', moonsail.x + 31, moonsail.z - 6.4, 0, 3.2, 'moonrise'],
  ['frost', moonsail.x + 31, moonsail.z + 6.4, 0, 3.2, 'moonrise'],
  // Two narrow runs parallel to the silk road, each with a designated lookout.
  ['plume', 1234, 172, 3.7, 0.65, 'reed'],
  ['plume', 1246, 174, 3.7, 0.65, 'reed'],
  ['pangolin', 1794, 173, 3.3, 2.6, 'scree'],
  ['pangolin', 1806, 184, 3.3, 2.6, 'scree'],
  // The tower wards share their wild relatives’ rigs but never form a patrol.
  ['plume', cloudloom.x - 8.1, cloudloom.z + 9.8, 0, 2.1, 'loom'],
  ['pangolin', cloudloom.x + 8, cloudloom.z + 9.2, 0, 2.2, 'loom'],
]

const recovery = 1.36
const pounceLock = 0.55

export const species = {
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
    duration: 0.33,
  },
  colossus: {
    en: 'Rime colossus',
    zh: '霜岩巨像',
    region: 'crown',
    hue: 0x8af5ff,
    elite: true,
    height: 1.95,
    health: 344,
    speed: 3.82,
    tell: 1.24,
    power: 42,
    attack: 'quake',
    reach: 7.5,
    radius: 8.4,
    duration: 0.78,
  },
  scarab: {
    en: 'Jade scarab',
    zh: '翡翠鍬甲',
    region: 'frost',
    hue: 0x87efb4,
    elite: true,
    height: 1.02,
    health: 260,
    speed: 5.5,
    tell: 1.1,
    power: 34,
    attack: 'charge',
    reach: 11.5,
    radius: 1.65,
    travel: 11,
    duration: 0.63,
  },
  scorpion: {
    en: 'Cinder scorpion',
    zh: '燼尾蠍',
    region: 'storm',
    hue: 0xff9057,
    elite: true,
    height: 0.81,
    health: 285,
    speed: 4.65,
    tell: 1,
    power: 31,
    attack: 'sting',
    reach: 17,
    fan: [-0.26, 0, 0.26],
    tip: 1.92,
  },
  plume: {
    en: 'Scarlet pheasant',
    zh: '緋翎雉',
    region: 'storm',
    hue: 0xff7360,
    elite: true,
    height: 1.2,
    health: 218,
    speed: 5.2,
    tell: 1.24,
    power: 23,
    attack: 'sting',
    reach: 13.5,
    fan: [-0.32, 0, 0.32],
    tip: 1.53,
  },
  pangolin: {
    en: 'Mirror pangolin',
    zh: '鏡甲穿山獸',
    region: 'frost',
    hue: 0x8ddded,
    elite: true,
    height: 0.88,
    health: 308,
    speed: 4.2,
    tell: 1.3,
    power: 31,
    attack: 'charge',
    reach: 10.8,
    radius: 1.5,
    travel: 10.5,
    duration: 0.72,
  },
}

// Elite species use an existing region's reward table, never its gate or
// patrol model. Keep this distinction on the map as well as in battle.
const homes = routes.map(([id, x, z, dx, dz, habitat]) => {
  const kind = species[id]
  const gate = gates.find((g) => g.id === (kind.region ?? id))
  return { species: id, hue: kind.hue ?? gate.hue, gate, x, z, dx, dz, habitat }
})

export const wildlifeCapacity = homes.length
export const territories = homes.filter((t) => t.habitat !== 'loom')
export const isLoomWard = (e) => e.home?.habitat === 'loom'

export function createWildlife() {
  const herd = homes.map((home, i) => {
    const kind = species[home.species]
    const e = {
      ground: true,
      boss: false,
      home,
      gate: home.gate,
      species: home.species,
      kind,
      maxHp: kind.health,
      deadUntil: 0,
      side: i % 2 ? 1 : -1,
    }
    resetBeast(e)
    return e
  })
  linkNeighbours(herd)
  return herd
}

const procession = { x: moonsail.x, z: moonsail.z + 12 }

// Called once when the astrolabe lights. The same patrol that hunts
// after dark turns to the southern avenue when the rays descend.
export function moonCall(herd) {
  const pair = herd.filter((e) => e.home.habitat === 'moonrise')
  if (
    pair.length !== 2 ||
    pair.some(
      (e) => !e.alive || e.hunting || e.returning || e.frozen || e.charge || e.lunge || e.response,
    )
  )
    return false
  for (const e of pair) {
    e.ranger = procession
    e.reply = e.home.z < moonsail.z
    e.response = 7
  }
  return true
}

export function resetBeast(e) {
  clearRoutine(e)
  const { x, z, dx, dz } = e.home
  const floor = surface(x, z)
  Object.assign(e, {
    x,
    z,
    y: floor + (e.kind.height ?? 1.05),
    floor,
    yaw: Math.atan2(dx * e.side, dz * e.side),
    hp: e.maxHp,
    alive: true,
    arrival: 0,
    hunting: false,
    returning: false,
    lost: 0,
    speed: 0,
    stride: 0,
    charge: 0,
    lunge: 0,
    struck: false,
    waveGap: 0,
    shotPitch: 0,
    hit: 0,
    frozen: 0,
    timer: 0,
    stuck: 0,
    scan: 0,
    trail: null,
    deadUntil: 0,
  })
}

function turn(e, yaw, step) {
  const delta = yaw - e.yaw
  e.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-step * 11))
}

// Walking and pouncing share the same terrain, slope and collision rules.
function stride(e, world, yaw, step, backward = false) {
  const x = e.x + Math.sin(yaw) * step,
    z = e.z + Math.cos(yaw) * step
  const y = surface(x, z)
  if (
    x * x + z * z > radius * radius ||
    y <= 0.13 ||
    Math.abs(y - e.floor) > 0.035 + step * 0.82 ||
    world.blocked(x, y, z)
  )
    return false
  e.floor = y
  e.x = x
  e.z = z
  e.y = y + (e.kind.height ?? 1.05)
  e.stride += ((backward ? -step : step) * Math.PI) / 0.85
  return true
}

// Test a small fan of headings when chasing or patrolling.
const fan = [0, 0.68, -0.68, 1.34, -1.34]
function walk(e, world, yaw, dt, pace, backward = false) {
  e.speed += (pace - e.speed) * (1 - Math.exp(-dt * 10))
  let left = e.speed * dt
  const direction = e.side
  while (left > 0.0001) {
    const step = Math.min(left, 0.21)
    let moved = false
    for (const angle of fan) {
      const a = yaw + angle * direction
      if (!stride(e, world, a, step, backward)) continue
      turn(e, backward ? a + Math.PI : a, step / e.speed)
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
  const remaining = Math.max(0, e.lunge - dt / e.kind.duration)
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

// The active edge moves out over the landscape. Its spent interior stays
// safe. Test the signed gap so a roll or a slow frame cannot cross the edge
// without resolving that single contact, even if a shield blocks it.
function quake(e, world, p, eye, dt, trace, slash) {
  e.lunge = Math.max(0, e.lunge - dt / e.kind.duration)
  if (e.struck) return
  const range = Math.hypot(p.x - e.x, p.z - e.z)
  const gap = range - e.kind.radius * (1 - e.lunge)
  if (gap <= 0 && e.waveGap >= 0) {
    e.struck = true
    const hit = p.y - surface(p.x, p.z) < 0.72 && !trace(world, e, eye)
    slash(e, hit, eye)
  }
  e.waveGap = gap
}

export const isArmored = (e) => e.kind?.attack === 'charge' && (e.charge > 0 || e.lunge > 0)

// The lookout draws the actual pair to separate water access points. It
// never spawns stand-ins, revives a slain stag or moves through a collider.
export function approachBank(e, world, dt, calling, answered) {
  const bank = e.home
  const dx = bank.x - bank.dx - e.x,
    dz = bank.z - bank.dz - e.z
  if (dx * dx + dz * dz > 0.15) {
    e.activity = 'walk'
    e.lower *= Math.exp(-dt * 6)
    e.look = 0
    walk(e, world, Math.atan2(dx, dz), dt, 2.25)
    return false
  }
  const ease = 1 - Math.exp(-dt * 6)
  const side = Math.sign(bank.dz)
  turn(e, -Math.PI / 2 - side * (answered ? 0.58 : 0.32), dt)
  e.activity = calling ? 'call' : answered ? 'drink' : 'listen'
  e.speed *= 1 - ease
  e.look += (side * (calling ? 0.27 : -0.12) - e.look) * ease
  e.lower += ((!calling && answered ? 1 : 0) - e.lower) * ease
  return true
}

export function resetAfterWatch(e) {
  clearRoutine(e)
  e.stuck = 0
  e.speed = 0
  e.side = 1
}

// Use the same solar minutes as the weaver and the courier. Each ward
// approaches before the food is scattered and leaves when its keeper does.
const meals = {
  iri: { start: 5, end: 19, from: 12, to: 24, z: 5.8 },
  kestrel: { start: 16, end: 8, from: 45, to: 55, z: 4.7 },
}

export function loomMeal(id, hour, lead = 0) {
  const shift = meals[id]
  if (!shift || !Number.isFinite(hour)) return false
  const { start, end, from, to } = shift
  if (start < end ? hour < start || hour >= end : hour < start && hour >= end) return false
  const minute = (hour - Math.floor(hour)) * 60 + 1e-8
  return minute >= from - lead && minute < to
}

function feedWard(e, world, dt, hour, time) {
  const bird = e.species === 'plume'
  const id = bird ? 'iri' : 'kestrel'
  if (!loomMeal(id, hour, 4)) return false
  const dx = e.home.x - e.x, dz = cloudloom.z + meals[id].z - e.z
  const ease = 1 - Math.exp(-dt * 8)
  e.pause = e.stuck = 0
  e.side = 1
  if (dx * dx + dz * dz > 0.24 ** 2) {
    e.activity = 'walk'
    e.lower *= 1 - ease
    e.look *= 1 - ease
    walk(e, world, Math.atan2(dx, dz), dt, 2.12)
  } else {
    const eating = loomMeal(id, hour)
    e.activity = !eating ? 'listen' : bird ? 'peck' : 'dig'
    // Face the scatter just in front of the keeper, instead of clipping
    // the long beak or muzzle through their hands.
    turn(e, (bird ? 1 : -1) * 2.85, dt)
    e.speed *= 1 - ease
    const bite = bird ? 0.82 + 0.18 * Math.sin(time * 9) : 0.86 + 0.14 * Math.sin(time * 4)
    e.lower += ((eating ? bite : 0) - e.lower) * ease
    e.look += (0.36 * Math.sin(time * 2.7) - e.look) * ease
  }
  return true
}

function patrol(e, world, dt, hour, time, neighbour, visitor, range2, monster) {
  const ward = isLoomWard(e)
  if (ward && feedWard(e, world, dt, hour, time)) return
  const { x, z, dx, dz } = e.home
  if (
    !e.returning &&
    e.home.habitat === 'fold' &&
    pasture(e, neighbour, world, dt, hour, time, monster, walk, turn)
  )
    return
  if (
    !e.returning &&
    !ward &&
    Number.isFinite(hour) &&
    socialPause(e, neighbour, visitor, range2, hour, time, dt, monster)
  )
    return
  const ax = x + dx * e.side - e.x,
    az = z + dz * e.side - e.z
  if (!e.pause) e.stuck += dt
  const arrived = !e.pause && ax * ax + az * az < 1
  if (arrived || e.stuck > 13) {
    e.side *= -1
    e.stuck = 0
    if (arrived) e.returning = false
  }
  if (!e.returning && Number.isFinite(hour)) {
    const pace = forage(e, neighbour, hour, time, dt, arrived)
    if (pace) {
      let heading = Math.atan2(x + dx * e.side - e.x, z + dz * e.side - e.z)
      // Follow a scent or browse along a shallow arc. Straighten out
      // at the trail ends and keep penned animals on their marked lanes.
      if (e.activity === 'walk' && !e.home.habitat) {
        const along = ((e.x - x) * dx + (e.z - z) * dz) / (dx * dx + dz * dz)
        const sweep = Math.max(0, 1 - along * along)
        heading += 0.29 * sweep * Math.sin(0.82 * time + x * 0.77 + z)
      }
      walk(e, world, heading, dt, pace)
    } else if (e.activity === 'drink') turn(e, -Math.PI / 2, dt)
  } else walk(e, world, Math.atan2(ax, az), dt, e.returning ? 3.6 : 1.34)
}

export function provoke(e, monster) {
  if (e.hunting || isLoomWard(e)) return
  e.trail = null
  clearRoutine(e)
  e.hunting = true
  e.lost = 0
  e.returning = false
  e.stuck = 0
  monster?.('aggro', e)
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

// Keep a small margin for the chase camera. Current and home coordinates
// must both be out of view before a stranded animal can return offscreen.
export const wildlifeDistance = (low) => (low ? 124 : 164)
const dormant = (wildlifeDistance(false) + 8) ** 2

// Distant feet still use the ordinary collision and terrain checks.
// Stagger the probes across the herd, then let the renderer interpolate
// between two validated poses. No target scans, attacks or audio here.
function distantPatrol(e, world, dt, hour, time, neighbour, p, range2) {
  const trail = (e.trail ??= {
    age: 0,
    period: 0.013 + 0.08 * Math.abs(Math.sin(e.home.x + e.home.z)),
    stride: e.stride,
    x: e.x,
    z: e.z,
    yaw: e.yaw,
    speed: e.speed,
    lower: e.lower,
    look: e.look,
  })
  trail.age += dt
  if (trail.age < trail.period) return
  trail.x = e.x
  trail.z = e.z
  trail.yaw = e.yaw
  trail.speed = e.speed
  trail.stride = e.stride
  trail.lower = e.lower
  trail.look = e.look
  patrol(e, world, trail.age, hour, time, neighbour, p, range2)
  trail.age = 0
  // Shorten the delay continuously on approach, down to one frame
  // before switching back to the full-rate simulation.
  const interval = Math.min(0.132, 0.1 + (range2 - 80 ** 2) / 180000)
  trail.period = Math.max(dt, Math.min(interval, (range2 - 62 ** 2) / 16000))
}

export function advanceBeast(
  e,
  world,
  p,
  eye,
  time,
  dt,
  protectedArea,
  trace,
  slash,
  countershot,
  monster,
  hour,
  neighbour,
) {
  const dx = p.x - e.x,
    dz = p.z - e.z
  const range2 = dx * dx + dz * dz
  if (!e.alive) {
    if (
      time >= e.deadUntil &&
      range2 > 22 ** 2 &&
      (p.x - e.home.x) ** 2 + (p.z - e.home.z) ** 2 > 22 ** 2
    ) {
      resetBeast(e)
      e.arrival = 1
    }
    return
  }
  if (e.arrival) {
    e.arrival = Math.max(0, e.arrival - dt / 0.85)
    if (e.arrival && !e.hunting) return
  }
  if (range2 > 74 ** 2 && !e.hunting) {
    if (e.noticed || e.response) clearRoutine(e)
    if (e.meal) {
      clearRoutine(e)
      e.returning = true
    }
    // Off-screen only. Preserve damage if a returning animal is stranded
    // behind a wall or a shoreline on the way back to its patrol.
    if (range2 > dormant) {
      e.trail = null
      if (!e.returning) return
      if ((p.x - e.home.x) ** 2 + (p.z - e.home.z) ** 2 > dormant) {
        const remaining = e.hp
        resetBeast(e)
        e.hp = remaining
        return
      }
    }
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
  if (!e.hunting && range2 > 62 ** 2 && !e.response && !e.meal) {
    if (dt > 0) distantPatrol(e, world, dt, hour, time, neighbour, p, range2)
    return
  }
  e.trail = null
  const pack = e.species === 'frost' && neighbour?.species === 'frost' &&
    neighbour.alive && neighbour.hunting && !neighbour.returning && !neighbour.frozen &&
    (e.x - neighbour.x) ** 2 + (e.z - neighbour.z) ** 2 < 21 ** 2
  if (!e.hunting) {
    e.scan -= dt
    if (e.scan <= 0) {
      e.scan = 0.18
      if (
        !protectedArea &&
        !isLoomWard(e) &&
        !e.returning &&
        (e.home.habitat !== 'fold' || (!e.meal && insideFold(p))) &&
        range2 < (pack ? 20 : 17) ** 2 &&
        high < 4 &&
        homeRange < 19 ** 2 &&
        !trace(world, e, eye)
      )
        provoke(e, monster)
    }
    if (!e.hunting) {
      if (dt > 0) patrol(e, world, dt, hour, time, neighbour, p, range2, monster)
      return
    }
  }
  const yaw = Math.atan2(dx, dz)
  const attack = e.kind.attack
  const lineDash = attack === 'dash' || attack === 'charge'
  // A rider on the uphill shoulder of the eastern road can be several
  // metres above a pangolin. Reserve its countershot for airborne targets.
  e.timer = Math.max(0, e.timer - dt)
  const grounded =
    high < 1.55 ||
    (e.species === 'pangolin' &&
      high < 4 &&
      range2 < sightRange ** 2 &&
      !e.timer && !e.charge && !e.lunge &&
      Math.abs(p.y - surface(p.x, p.z)) < 1.55)
  // On the silk road, one hunter holds the lane while the other warns.
  // Never place two overlapping volleys or armoured charges in the same tell.
  const yielding =
    (e.species === 'plume' || e.species === 'pangolin') &&
    neighbour?.species === e.species &&
    neighbour.alive && neighbour.hunting && !neighbour.frozen &&
    (neighbour.charge || neighbour.lunge || neighbour.timer > recovery)
  if (e.lunge > 0) {
    if (lineDash) return pounce(e, world, p, eye, dt, trace, slash)
    if (attack === 'quake') return quake(e, world, p, eye, dt, trace, slash)
    e.lunge = Math.max(0, e.lunge - dt / 0.33)
    e.speed = 0
  } else if (e.timer > recovery || ((attack === 'charge' || attack === 'quake') && e.timer > 0)) {
    // A countershot holds the animal in place while the orb gathers.
    e.speed = 0
  } else if (e.kind.attack === 'dash' && e.timer > recovery - pounceLock) {
    // Plant the paws after the leap. The player has a brief opportunity
    // to counter without the lynx immediately veering back into them.
    e.speed = 0
  } else if (e.charge > 0) {
    // Commit to the telegraphed direction early enough to sidestep.
    if (e.charge < 0.42 && attack !== 'sting') turn(e, yaw, dt)
    e.charge += dt / e.kind.tell
    if (e.charge < 1) return
    e.charge = 0
    e.lunge = 1
    e.timer = e.kind.elite ? 1.8 : recovery
    if (attack === 'sting') {
      countershot(e, eye, true)
      return
    }
    // A leap or shockwave is audible at release, before contact or a miss.
    monster?.('attack', e)
    if (attack === 'quake') {
      e.waveGap = Math.sqrt(range2)
      e.struck = false
      return
    }
    if (lineDash) {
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
  } else if (yielding && !e.timer) {
    turn(e, yaw, dt)
    e.speed = 0
  } else if (pack && !e.timer && (neighbour.charge || neighbour.lunge ||
      neighbour.timer > recovery - 0.53)) {
    // One visible warning at a time. The second wolf arcs across the
    // escape route, never through the attacking wolf or into a blind hit.
    const flank = e.home.z < neighbour.home.z ? 1 : -1
    if (range2 > 4.2 ** 2) walk(e, world, yaw + flank * 0.68, dt, e.kind.speed * 0.8)
    else if (range2 > 2.45 ** 2) walk(e, world, yaw + flank * 1.47, dt, 2.25)
    else {
      turn(e, yaw, dt)
      e.speed = 0
    }
  } else if (
    !grounded &&
    attack !== 'sting' &&
    reachable &&
    range2 <= sightRange ** 2 &&
    e.timer === 0 &&
    !trace(world, e, eye) &&
    countershot(e, eye)
  ) {
    e.timer = recovery + wildWindup
    e.speed = 0
    e.yaw = yaw
    monster?.('windup', e)
  } else if (
    range2 < (e.kind.reach ?? 3.15) ** 2 &&
    (attack === 'sting' ? reachable : grounded) &&
    e.timer === 0 &&
    !trace(world, e, eye)
  ) {
    e.charge = 0.001
    e.speed = 0
    e.yaw = yaw
    if (attack === 'sting')
      e.shotPitch = Math.atan2(eye.y - e.floor - e.kind.tip, Math.sqrt(range2))
    monster?.('windup', e)
  } else if (e.species === 'plume' && e.timer > 0) {
    // Circle the rider in the same direction to preserve the angle
    // between volleys. Close birds peel outward to keep a clear shot.
    const crowded = neighbour?.alive && (e.x - neighbour.x) ** 2 + (e.z - neighbour.z) ** 2 < 4 ** 2
    const heading = crowded
      ? Math.atan2(e.x - neighbour.x, e.z - neighbour.z)
      : yaw + (range2 < 8 ** 2 ? 2.46 : 1.31)
    walk(e, world, heading, dt, 3.35)
  } else if (attack === 'sting' && e.timer > 0 && range2 < 6 ** 2) {
    // The scorpion backs away after releasing a volley to reopen the fan.
    walk(e, world, yaw + Math.PI, dt, 2.8)
    e.yaw = yaw
  } else if (range2 > 2.1 ** 2) {
    const arc = pack && range2 > 4.5 ** 2 && range2 < 14 ** 2
      ? (e.home.z < neighbour.home.z ? 0.48 : -0.48) : 0
    walk(e, world, yaw + arc, dt, e.kind.speed)
  } else {
    turn(e, yaw, dt)
    e.speed = 0
  }
}
