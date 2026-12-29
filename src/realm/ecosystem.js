import { surface } from './valley.js'
import { homeGrid } from './patrol-grid.js'

// Hours are local solar time. The field guide and locomotion share these
// windows, including hunts that start before midnight and end after dawn.
const ground = {
  briar: [5, 18, 'Grazing', '啃食嫩草', 'graze'],
  storm: [7, 17, 'Browsing', '山坡覓食', 'graze'],
  ember: [16, 4, 'Following scents', '循味追蹤', 'sniff'],
  frost: [18, 7, 'Hunting', '巡獵', 'sniff'],
  crown: [19, 6, 'Stalking', '伏身潛獵', 'stalk'],
  colossus: [4, 13, 'Patrolling', '沿山巡視', 'survey'],
  scarab: [8, 17, 'Foraging', '探土覓食', 'burrow'],
  scorpion: [20, 5, 'Ambushing', '埋伏獵物', 'stalk'],
  plume: [5, 19, 'Pecking reed seeds', '啄食葦穗', 'peck'],
  pangolin: [16, 8, 'Digging for grubs', '掘土尋蟲', 'dig'],
}
const flight = {
  mirror: [5, 17],
  briar: [6, 19],
  ember: [11, 22],
  frost: [17, 6],
  storm: [14, 2],
  crown: [20, 7],
  gale: [5, 18],
}
const active = ([start, end], hour) => (hour - start + 24) % 24 < (end - start + 24) % 24
const label = (h) => String(h).padStart(2, '0') + ':00'

export function routineHint(entry, hour, zh) {
  const hours = (entry.ground ? ground : flight)[entry.id]
  if (!hours) return ''
  const habit = entry.ground
    ? hours[zh ? 3 : 2]
    : entry.tag?.startsWith('boss:')
      ? zh
        ? '高空警戒'
        : 'Keeping watch'
      : zh
        ? '盤旋覓食'
        : 'Foraging in flight'
  const resting = Number.isFinite(hour) && !active(hours, hour)
  const status = !resting ? '' : zh ? ' · 休息中' : ' · At rest'
  return habit + ' ' + label(hours[0]) + '–' + label(hours[1]) + status
}

// Keep neighbours local and stable. Link once when the herd is made,
// never sweep nearby actors in a frame or keep circular actor references.
export function linkNeighbours(herd) {
  const query = homeGrid(herd, 24, (a) => a)
  for (const e of herd) {
    let best = 24 ** 2
    e.neighbour = -1
    query(e, 24, (other, i) => {
      if (other === e) return
      const d = (other.x - e.x) ** 2 + (other.z - e.z) ** 2
      if (d > best || (d === best && i >= e.neighbour)) return
      e.neighbour = i
      best = d
    })
  }
}

export function clearRoutine(e) {
  e.meal = null
  e.mealTime = 0
  e.ranger = null
  e.response = 0
  e.pause = e.lower = e.look = 0
  e.attention = 0
  e.noticed = e.inspected = false
  e.activity = null
}

// Listen once on approach. A second startle needs a real departure and
// return. The combat scan always runs first, including during a pack call.
export function socialPause(e, neighbour, p, distance2, hour, time, dt, sound) {
  if (distance2 > 30 ** 2) e.noticed = false
  if (
    !e.noticed &&
    distance2 < 23 ** 2 &&
    distance2 >= 17 ** 2 &&
    Math.abs(p.y - e.floor) < 3.5 &&
    e.activity !== 'flee' &&
    !neighbour?.hunting
  ) {
    e.noticed = true
    e.attention = 1.35
  }
  let other = p,
    pose = 'listen'
  if (e.response > 0) {
    other = e.ranger
    e.response = Math.max(0, e.response - dt)
    if (e.home.habitat === 'moonrise') {
      // The northern wolf leads as the rays descend. Its neighbour
      // answers two seconds later unless the encounter was interrupted.
      if (!neighbour?.alive || neighbour.hunting || neighbour.returning || neighbour.frozen) {
        clearRoutine(e)
        return false
      }
      const remaining = e.response - (e.reply ? 2 : 0)
      if (remaining < 2.3 && remaining > 1.1) pose = 'call'
    } else if (e.reply && e.response < 1.26 && e.response > 0.28) pose = 'call'
    if (e.response === 0) e.ranger = null
  } else if (e.attention > 0) e.attention = Math.max(0, e.attention - dt)
  else if (
    (e.species === 'frost' || e.species === 'plume') &&
    neighbour?.species === e.species &&
    neighbour.alive &&
    !neighbour.hunting &&
    !neighbour.returning &&
    !neighbour.frozen &&
    active(ground[e.species], hour) &&
    (e.x - neighbour.x) ** 2 + (e.z - neighbour.z) ** 2 < 22 ** 2
  ) {
    // Both members hear the same beat even on east-west runs. The
    // southern animal answers the call after a short silence.
    const beat = (time + Math.abs(Math.min(e.home.x, neighbour.home.x)) * 0.37) % 31
    if (beat >= 4.1) return false
    other = neighbour
    const lead = e.home.z < other.home.z
    if (lead ? beat < 1.45 : beat >= 2.05 && beat < 3.5) pose = 'call'
  } else return false
  if (pose === 'call' && e.activity !== 'call') sound?.('call', e)
  e.activity = pose
  const angle = Math.atan2(other.x - e.x, other.z - e.z) - e.yaw
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
  const ease = 1 - Math.exp(-dt * 5)
  e.yaw += delta * ease
  e.look += (-Math.max(-1, Math.min(1, delta)) - e.look) * ease
  e.lower *= 1 - ease
  e.speed *= 1 - ease
  return true
}

// Stop at the end of a familiar trail. A grazing herd always leaves a sentry.
// Once combat starts, the normal scanner owns turning, speed and attack poses.
export function forage(e, neighbour, hour, time, dt, arrived) {
  const habits = ground[e.species]
  const awake = active(habits, hour)
  const type = habits[4]
  const phase = time + e.home.z * 1.27
  const separation = neighbour?.alive
    ? (neighbour.x - e.x) ** 2 + (neighbour.z - e.z) ** 2
    : Infinity
  // The scree patrol spans a wider trench. Keep its lookout on duty
  // even when the two animals have reached opposite ends of their runs.
  const nearby = separation < (type === 'dig' ? 25 : 18) ** 2
  const prey = type === 'graze'
  const threat =
    nearby &&
    prey &&
    ground[neighbour.species][4] === 'sniff' &&
    (neighbour.hunting || active(ground[neighbour.species], hour)) &&
    (separation < 11 ** 2 || (e.activity === 'flee' && !arrived))
  if (threat) {
    // Retreat along the known walkable trail, never through obstacles.
    // The predator can displace a grazer but cannot farm kills or rewards.
    const { x, z, dx, dz } = e.home
    e.side = (neighbour.x - x) * dx + (neighbour.z - z) * dz < 0 ? 1 : -1
    e.pause = 0
    if ((x + e.side * dx - e.x) ** 2 + (z + e.side * dz - e.z) ** 2 < 1) e.pause = 1
  } else if (arrived) {
    const jitter = 1.5 + 1.4 * Math.sin(phase)
    e.pause = (awake ? (prey ? 4 : type === 'stalk' ? 5 : 2) : 14) + jitter
  }
  if (awake && e.activity === 'rest') e.pause = Math.min(e.pause, 0.6)
  const stopped = e.pause > 0
  const sentry =
    nearby &&
    (neighbour.hunting ||
      ((type === 'peck' || type === 'dig') && neighbour.activity === type) ||
      (prey &&
        (neighbour.activity === 'graze' ||
          neighbour.activity === 'rest' ||
          neighbour.activity === 'drink')))
  if (!stopped) e.activity = threat ? 'flee' : 'walk'
  else if (sentry || threat) e.activity = 'watch'
  else if (
    awake &&
    e.home.habitat === 'pond' &&
    e.x < e.home.x &&
    (!nearby || neighbour.activity !== 'drink')
  )
    e.activity = 'drink'
  else if (awake && type === 'sniff' && !neighbour?.hunting && e.pause < 1.6 && e.side === 1)
    e.activity = 'groom'
  else e.activity = awake ? type : 'rest'
  let lower = 0,
    look = 0
  switch (e.activity) {
    case 'drink':
      lower = 0.97 + 0.03 * Math.cos(phase * 3.2)
      break
    case 'groom':
      lower = 0.52 + 0.11 * Math.sin(phase * 5)
      look = 0.82 + 0.14 * Math.cos(phase * 3)
      break
    case 'graze':
      lower = 0.9 + 0.1 * Math.sin(phase * 3.5)
      look = 0.54 * Math.sin(phase * 1.3)
      // Lift the muzzle to chew before moving to another patch.
      if (e.pause < 0.92) lower *= 0.38 + (0.62 * e.pause) / 0.92
      break
    case 'rest':
      lower = 0.57 + 0.045 * Math.sin(phase * 1.5)
      look = 0.22 * Math.sin(phase * 0.69)
      break
    case 'peck':
      lower = 0.86 + 0.14 * Math.sin(phase * 9)
      look = 0.26 * Math.cos(phase * 2.5)
      break
    case 'dig':
      lower = 0.84 + 0.16 * Math.cos(phase * 4)
      look = 0.38 * Math.sin(phase * 3)
      break
    case 'sniff':
    case 'burrow':
      lower = 0.75 + 0.22 * Math.sin(phase * 5.3)
      look = 0.62 * Math.sin(phase * 2)
      break
    case 'watch':
    case 'survey':
    case 'stalk':
      look = Math.sin(phase * 1.2)
      lower = type === 'stalk' ? 0.35 : 0
      break
    case 'walk':
      look = 0.32 * Math.sin(phase * 1.48)
      if (awake && type === 'sniff') lower = 0.47 + 0.29 * Math.sin(phase * 2.44)
      else if (awake && prey) lower = 0.29 * Math.max(0, Math.cos(phase * 0.94))
  }
  const ease = 1 - Math.exp(-dt * 4.5)
  e.lower += (lower - e.lower) * ease
  e.look += (look - e.look) * ease
  if (!stopped) return threat ? 3.8 : awake ? 1.34 : 1.04
  e.pause = Math.max(0, e.pause - dt)
  // A brief, head-down step links adjacent tufts rather than holding
  // the same footprint through the entire feeding or tracking pause.
  if (!e.home.habitat && e.pause > 1.66 && e.pause < 2.44) {
    if (e.activity === 'graze') return 0.51
    if (e.activity === 'sniff') return 0.68
  }
  e.speed *= 1 - ease
  return 0
}

// The home point can be several metres behind a visible guardian. Start
// steering before it comes into view. The combat perimeter is independent.
export const skyRange = (low) => (low ? 96 : 119)
const skyWake = (skyRange(false) + 9) ** 2

export function soar(e, p, world, time, dt, hour) {
  const range = (p.x - e.home.x) ** 2 + (p.z - e.home.z) ** 2
  if (range > skyWake || dt <= 0) {
    e.glide = null
    return
  }
  // Test a short section of the trail at a time for distant flocks. Render
  // every frame along that section. Never feed a long catch-up step to AI.
  const far = range > 57 ** 2
  if (!far) e.glide = null
  if (far && e.glide?.left > 0) {
    const g = e.glide
    const f = Math.min(1, dt / g.left)
    e.x += (g.x - e.x) * f
    e.y += (g.y - e.y) * f
    e.z += (g.z - e.z) * f
    g.left = Math.max(0, g.left - dt)
    return
  }
  e.roost = !active(flight[e.gate.id], hour)
  // At the feeding grounds the two scouts take turns making a low pass.
  // Their larger companion stays above them on lookout, then they climb
  // together. During the off shift a brief stretch ripples through the group.
  const cycle = (time + 3.4 * e.level - 4.5 * e.index + 32) % 32
  const pass = cycle > 9 && cycle < 18 ? Math.sin(((cycle - 9) * Math.PI) / 9) ** 2 : 0
  const gaze = e.roost ? pass * 0.95 : 0
  const feeding = e.roost || e.boss ? 0 : pass
  e.activity = e.roost
    ? gaze > 0.08
      ? 'stretch'
      : 'roost'
    : feeding > 0.26
      ? 'forage'
      : e.boss
        ? 'watch'
        : 'circle'
  const beat = time * 0.23 + e.level
  const thermal = Math.sin(beat)
  const phase = time * 0.51 + e.index * 2.094 + e.level + 0.32 * thermal
  const span = e.roost
    ? 0.25 + gaze
    : (e.boss ? 1.95 : 2.62) + 0.18 * Math.cos(beat - e.index) + 2.3 * feeding
  const period = far ? Math.max(dt, 0.105 + e.index * 0.014) : dt
  const step = 1 - Math.exp(-period * 1.7)
  const dx = (e.home.x + Math.sin(phase) * span - e.x) * step
  const dz = (e.home.z + Math.cos(phase) * span * 0.72 - e.z) * step
  const x = e.x + dx,
    z = e.z + dz
  const lift = e.roost
    ? -0.62 + 0.19 * thermal + gaze
    : 0.95 + 0.72 * Math.cos(phase * 2) + 0.41 * thermal - 2.3 * feeding
  const y = Math.max(surface(x, z) + (e.minLift ?? (e.boss ? 3.85 : 2.35)), e.y + (e.home.y + lift - e.y) * step)
  const blocked = world.blocked(x, y - 0.8, z)
  const tx = blocked ? e.x : x,
    tz = blocked ? e.z : z
  const ty = blocked ? e.y : y
  if (far) {
    const g = (e.glide ??= {})
    g.x = tx
    g.y = ty
    g.z = tz
    g.left = period - dt
  }
  const blend = dt / period
  e.x += (tx - e.x) * blend
  e.y += (ty - e.y) * blend
  e.z += (tz - e.z) * blend
  e.idleYaw = e.roost ? 0.36 * Math.sin(phase) : Math.atan2(dx, dz)
}
