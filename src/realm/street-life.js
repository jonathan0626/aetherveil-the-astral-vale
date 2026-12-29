import { village, sunpost, mistfen, orchard, moonsail } from './valley.js'
import { fieldCrew } from './field-crew.js'

// One game minute is one second of play. Waypoints are minutes into a
// two-hour round, then metres east and south of the dial. A held waypoint
// describes the work at that stop and the direction its subject faces.
const west = -Math.PI / 2,
  east = Math.PI / 2
const rounds = [
  {
    id: 'pip',
    en: 'Pip',
    zh: '皮普',
    role: ['Courier', '郵差'],
    hue: 0xf1aa6d,
    start: 6,
    end: 22,
    path: [
      [0, 1.25, -24],
      [16, 1.25, -2],
      [19, 3.8, 0],
      [24, 7.15, 0, 'work', east],
      [35, 7.15, 0],
      [39, 3.8, 0],
      [44, 1.12, 4.6, 'chat', west],
      [62, 1.12, 4.6],
      [77, 1.25, 23, 'rest', 0],
      [85, 1.25, 23],
      [120, 1.25, -24],
    ],
  },
  {
    id: 'juniper',
    en: 'Juniper',
    zh: '杜松',
    role: ['Florist', '花匠'],
    hue: 0x97e1ad,
    start: 6,
    end: 20,
    path: [
      [0, -1.35, 23],
      [7, -3.6, 16, 'work', west],
      [17, -3.6, 16],
      [25, -2.5, 6],
      [34, -5.6, -3.3, 'work', west],
      [38, -5.6, -3.3],
      [45, -1.12, 4.6, 'chat', east],
      [62, -1.12, 4.6],
      [81, -1.35, -19, 'work', west],
      [88, -1.35, -19],
      [120, -1.35, 23],
    ],
  },
  {
    id: 'wick',
    en: 'Wick',
    zh: '燈芯',
    role: ['Lamplighter', '點燈人'],
    hue: 0xb8b2fc,
    start: 17,
    end: 7,
    path: [
      [0, 3.74, -22],
      [10, 3.74, -9.15, 'work', east],
      [16, 3.74, -9.15],
      [30, 3.74, 9.15, 'work', east],
      [41, 3.74, 9.15],
      [49, 3.74, 18.3, 'work', east],
      [56, 3.74, 18.3],
      [60, 3.74, 23, 'rest', 0],
      [65, 3.74, 23],
      [80, 3.74, 4.8, 'rest', west],
      [88, 3.74, 4.8],
      [106, 3.74, -18.3, 'work', east],
      [116, 3.74, -18.3],
      [120, 3.74, -22],
    ],
  },
]

function stops(path, origin = village) {
  let walked = 0
  return path.slice(1).map(([end, x, z], index) => {
    const [start, u, v, job, facing] = path[index]
    const span = Math.hypot(x - u, z - v)
    const leg = {
      start,
      end,
      x: u + origin.x,
      z: v + origin.z,
      dx: x - u,
      dz: z - v,
      yaw: facing ?? Math.atan2(x - u, z - v),
      activity: job ?? 'walk',
      stride: walked,
      span,
      speed: span / (end - start),
    }
    walked += span
    return leg
  })
}
const calendars = rounds.map(({ path, ...resident }) => ({ ...resident, legs: stops(path) }))
const postmaster = {
  id: 'lark',
  en: 'Lark',
  zh: '雲雀',
  role: ['Postmaster', '驛站長'],
  hue: 0xe69fcc,
  start: 5,
  end: 23,
  legs: stops(
    [
      [0, -2.8, 1.4, 'work', east],
      [23, -2.8, 1.4],
      [34, -2.8, 13, 'rest', 0],
      [55, -2.8, 13],
      [60, 2.8, 13, 'rest', 0],
      [68, 2.8, 13],
      [79, 2.8, 1.4, 'work', west],
      [108, 2.8, 1.4],
      [110, 2.8, 3.4],
      [116, -2.8, 3.4],
      [120, -2.8, 1.4],
    ],
    sunpost,
  ),
}
const ranger = {
  id: 'reed',
  en: 'Reed',
  zh: '鶴羽',
  role: ['Fen ranger', '巡澤員'],
  hue: 0x8de6ca,
  start: 5,
  end: 22,
  legs: stops(
    [
      [0, -3.25, 2, 'work', east],
      [24, -3.25, 2],
      [34, -3.25, 13, 'rest', 0],
      [46, -3.25, 13],
      [52, 3.25, 13, 'rest', east],
      [70, 3.25, 13],
      [80, 3.25, 2, 'work', east],
      [108, 3.25, 2],
      [110, 3.25, 4],
      [117, -3.25, 4],
      [120, -3.25, 2],
    ],
    mistfen,
  ),
}
const grower = {
  id: 'bram',
  en: 'Bram',
  zh: '伯朗',
  role: ['Orchard keeper', '果園主人'],
  hue: 0xffb269,
  start: 6,
  end: 20,
  legs: stops([
    [0, 0, 4.5, 'work', Math.PI],
    [4, 0, 4.5],
    [13, -11, 4.5, 'work', -2.45],
    [28, -11, 4.5],
    [33, -11, 10, 'rest', west],
    [45, -11, 10],
    [61, 9, 10],
    [66, 9, 4.5, 'work', Math.PI],
    [92, 9, 4.5],
    [100, 0, 4.5, 'work', Math.PI],
    [120, 0, 4.5],
  ], orchard)
}
// Luma's watch spans midnight. Both ends meet on the meridian so
// walking through the change of day doesn't snap her back to the door.
const astronomer = {
  id: 'luma',
  en: 'Luma',
  zh: '露瑪',
  role: ['Astronomer', '觀星師'],
  hue: 0x9dd4ff,
  start: 16,
  end: 8,
  legs: stops([
    [0, 0, 7, 'work', 0],
    [11, 0, 7],
    [19, -10, 7, 'work', Math.PI],
    [32, -10, 7],
    [36, -10, 11],
    [45, 0, 11, 'rest', 0],
    [68, 0, 11],
    [77, 10, 11],
    [81, 10, 7, 'work', Math.PI],
    [101, 10, 7],
    [110, 0, 7, 'work', 0],
    [120, 0, 7],
  ], moonsail),
}
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
const wrap = (n) => Math.atan2(Math.sin(n), Math.cos(n))
export const awakeAt = (a, hour) =>
  a.start < a.end ? hour >= a.start && hour < a.end : hour >= a.start || hour < a.end
export const shift = (a) =>
  String(a.start).padStart(2, '0') + ':00 – ' + String(a.end).padStart(2, '0') + ':00'
export function activityName(a, zh) {
  if (a.activity === 'sleep') return zh ? '已休息' : 'Off duty'
  if (a.loom) {
    if (a.feeding) return a.id === 'iri'
      ? zh ? '餵緋翎雉吃穀子' : 'Scattering grain'
      : zh ? '餵鏡甲穿山獸' : 'Feeding the pangolin'
    if (a.activity === 'chat') return zh ? '交接風箏' : 'Changing the watch'
    if (a.activity === 'work') return a.duty[+zh]
    if (a.activity === 'look') return zh ? '觀察塔頂風向' : 'Reading the wind'
    if (a.activity === 'walk') return zh ? '巡視塔前廣場' : 'Crossing the forecourt'
    return zh ? '在塔下歇腳' : 'Resting by the spire'
  }
  if (a.keeper) {
    if (a.activity === 'work') return a.keeper.duty[+zh]
    if (a.activity === 'walk') return zh ? '沿路巡看' : 'On rounds'
    if (a.activity === 'look') return zh ? '觀測天象' : 'Watching the sky'
    return zh ? '稍事歇息' : 'Taking a break'
  }
  if (a.field) {
    if (a.offDuty) return zh ? '在營地歇腳' : 'Resting at camp'
    if (a.activity === 'chat') return zh ? '交換花種' : 'Trading seeds'
    return a.duty[+zh]
  }
  if (a.id === 'luma') {
    if (a.activity === 'walk') return zh ? '巡查觀星臺' : 'On her rounds'
    if (a.activity === 'rest') return zh ? '觀察星海魟' : 'Watching the rays'
    return Math.abs(a.x - moonsail.x) > 5
      ? (zh ? '調校稜鏡' : 'Checking a prism')
      : (zh ? '繪製星圖' : 'Charting the sky')
  }
  if (a.id === 'bram') {
    if (a.activity === 'walk') return zh ? '巡視果園' : 'Checking the orchard'
    if (a.activity === 'rest') return zh ? '照看羊群' : 'Watching the flock'
    if (a.x < orchard.x - 5) return zh ? '檢查食槽' : 'Tending the trough'
    return a.x > orchard.x + 5 ? (zh ? '採集果實' : 'Gathering apples') : (zh ? '榨果汁' : 'At the press')
  }
  if (a.id === 'reed') {
    if (a.activity === 'walk') return zh ? '巡視澤畔' : 'Walking the bank'
    return a.activity === 'work'
      ? zh
        ? '吹哨喚鹿'
        : 'Calling the herd'
      : zh
        ? '觀察水岸'
        : 'Watching the water'
  }
  if (a.activity === 'chat') return zh ? '在廣場聊天' : 'In conversation'
  if (a.activity === 'rest') return zh ? '在街邊歇腳' : 'Taking a break'
  if (a.activity === 'walk') return zh ? '沿街散步' : 'On the move'
  if (a.id === 'pip') return zh ? '替旅店送信' : 'Inn delivery'
  if (a.id === 'wick') return zh ? '巡查街燈' : 'Tending lamps'
  if (a.id === 'lark') return zh ? '整理郵件' : 'Sorting letters'
  return zh ? '照料花草' : 'Tending flowers'
}

// During a close pass yield to the visitor, rather than pushing a hero
// off the path. The offset is cosmetic and never moves the save position.
function sidestep(a, p, world, dt) {
  const dx = p.x - a.x,
    dz = p.z - a.z
  const distance = Math.hypot(dx, dz)
  const approaching = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)
  if (distance > 2 || approaching < -0.9) a.side = 0
  if (!a.side && distance < 1.8 && approaching > 0) {
    const cross = dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)
    a.side = cross > 0 ? -1 : 1
  }
  const amount = a.side * clamp((1.85 - distance) * 1.15, 0, a.id === 'nori' ? 0.48 : 0.95)
  const rate = 1 - Math.exp(-dt * 7)
  a.offsetX += (amount * Math.cos(a.yaw) - a.offsetX) * rate
  a.offsetZ += (-amount * Math.sin(a.yaw) - a.offsetZ) * rate
  const x = a.x + a.offsetX,
    z = a.z + a.offsetZ
  if (!world?.blocked(x, a.y, z)) {
    a.x = x
    a.z = z
  }
}

function move(a, hour, dt, p, world, snap) {
  const active = awakeAt(a, hour)
  const circuit = a.field || a.keeper || a.loom
  if (circuit) a.offDuty = !active
  if (!active && !circuit) {
    a.activity = 'sleep'
    a.greeting = a.speed = 0
    a.x = a.legs[0].x
    a.z = a.legs[0].z
    a.lookX = a.lookY = a.lookZ = undefined
    return
  }
  snap ||= a.activity === 'sleep'
  const t = (hour * 60) % (circuit ? 60 : 120)
  const legs = a.offDuty ? a.camp : a.legs
  let leg = legs[0]
  for (let i = 1; i < legs.length && t >= leg.end; i++) leg = legs[i]
  const f = (t - leg.start) / (leg.end - leg.start)
  a.x = leg.x + leg.dx * f
  a.z = leg.z + leg.dz * f
  a.stride = leg.stride + leg.span * f
  a.activity = leg.activity
  a.speed = leg.speed
  a.y = a.home.y + 0.055
  a.lookX = a.lookY = a.lookZ = undefined
  if (snap) {
    a.offsetX = a.offsetZ = a.side = a.greeting = 0
    a.waveAge = 2
    a.met = false
    a.yaw = leg.yaw
  }
  let heading = leg.yaw
  const close = p && !p.court && !p.flying && Math.abs(p.y - a.home.y) < 2
  if (close) {
    const x = p.x - a.x,
      z = p.z - a.z,
      d = x * x + z * z
    if (d > 25) a.met = false
    // Don't swivel away mid-exchange or point a working tool at a passerby.
    // Starting dialogue still turns the speaker towards the portrait lens.
    const busy = circuit && (leg.activity === 'chat' || leg.activity === 'work')
    if (!busy && d < 12.25) {
      if (!a.met) {
        a.met = true
        a.waveAge = 0
      }
      a.lookX = p.x
      a.lookZ = p.z
      a.lookY = p.y + 1.52
      if (!leg.speed && d > 0.3) heading = Math.atan2(x, z)
    }
    if (leg.speed && (d < 5 || a.offsetX || a.offsetZ)) sidestep(a, p, world, dt)
  }
  a.waveAge += dt
  a.greeting = a.waveAge < 1.4 ? Math.sin((Math.PI * a.waveAge) / 1.4) ** 2 : 0
  a.yaw += wrap(heading - a.yaw) * (1 - Math.exp(-dt * 9))
  // A portrait lens across the width of the street keeps façades behind the subject.
  a.facing = a.x > a.home.x ? -1 : 1
  // The outdoor artisans stand beside the vista, facing down the approach.
  if (a.keeper || a.loom) a.facing *= a.id === 'nori' ? 0.09 : 0.17
}

export function streetLife() {
  const resident = (a, home) => ({
    ...a,
    resident: true,
    activity: 'sleep',
    home,
    y: home.y,
    x: home.x,
    z: home.z,
  })
  const actors = calendars.map((a) => resident(a, village))
  const staff = [resident(postmaster, sunpost), resident(ranger, mistfen), resident(grower, orchard), resident(astronomer, moonsail)]
  const observer = staff.at(-1)
  const crew = fieldCrew(stops, resident, move)
  const vacant = []
  let team
  let flight = 0
  const walkers = [...actors, ...staff, ...crew.all]
  let lastHour,
    visitor,
    caller,
    near = false
  function update(hour, p, dt = 0, world, force = false, habitat) {
    const previousHour = lastHour
    const elapsedHours = (hour - lastHour + 24) % 24
    const jump = !Number.isFinite(lastHour) || Math.min(elapsedHours, 24 - elapsedHours) > 0.1
    lastHour = hour
    team = crew.update(hour, p, dt, world, jump, habitat)
    let active
    caller = undefined
    if (p && !p.court) {
      for (const a of staff) {
        if ((p.x - a.home.x) ** 2 + (p.z - a.home.z) ** 2 >= 85 ** 2) continue
        move(a, hour, dt, p, world, visitor !== a || jump)
        if (a.id === 'bram') {
          const start = Math.floor((hour-2)/4)*240 + 135
          const elapsed = hour * 60 - start
          a.pour = a.activity === 'work' && a.lookX == null
            ? clamp(Math.min(elapsed+0.55,1.6-elapsed)*2,0,1) : 0
          if (a.pour && !jump && visitor === a && dt > 0 && elapsed >= 0 && previousHour * 60 < start)
            caller = a
        }
        if (a.id === 'reed') {
          // Two short calls per round. Crossing the cue matters, so
          // waiting at the inn or arriving mid-note never plays it twice.
          const start = Math.floor(hour / 2) * 120 + (a.x < mistfen.x ? 11 : 91)
          const elapsed = hour * 60 - start
          const working = a.activity === 'work' && a.lookX == null
          a.whistle = working ? clamp(Math.min(elapsed, 1.75 - elapsed) * 3, 0, 1) : 0
          if (
            working &&
            !jump &&
            visitor === a &&
            dt > 0 &&
            elapsed >= 0.6 &&
            previousHour * 60 - start < 0.6 &&
            (p.x - a.x) ** 2 + (p.z - a.z) ** 2 < 24 ** 2 &&
            Math.abs(p.y - a.y) < 6
          )
            caller = a
        }
        active = a
        break
      }
    }
    // The sky creatures follow the globe once per watch, even if the
    // player is just passing through. Skip missed calls after fast travel.
    if (active === observer && observer.activity !== 'sleep') {
      const minute = (hour * 60) % 120
      if (!jump && visitor === observer && dt > 0 && minute >= 47 &&
          (previousHour * 60) % 120 < 47 && observer.activity === 'rest')
        flight = 17
    }
    if (!active || active !== observer || jump) flight = 0
    flight = Math.max(0, flight - dt)
    observer.signal = flight > 0 && observer.activity !== 'sleep'
      ? Math.min(1, flight, 17 - flight) : 0
    if (observer.signal && observer.lookX == null) {
      observer.lookX = moonsail.x + Math.sin(flight * 0.61) * 4
      observer.lookZ = moonsail.z + 15
      observer.lookY = moonsail.y + 6
    }
    visitor = active
    const local = !!p && !p.court && (p.x - village.x) ** 2 + (p.z - village.z) ** 2 < 85 ** 2
    if (!local && !force) {
      near = false
      return !!visitor || !!team
    }
    const snap = !near || jump
    near = local
    for (const a of actors) move(a, hour, dt, p, world, snap)
    const [pip, juniper] = actors
    for (let i = 0; i < 2; i++) {
      const a = actors[i]
      if (a.activity !== 'chat') continue
      const other = a === pip ? juniper : pip
      if (other.activity !== 'chat') {
        a.activity = 'rest'
      } else if (a.lookX == null) {
        a.lookX = other.x
        a.lookY = other.y + 1.3
        a.lookZ = other.z
        // Take turns while swapping stories in the square.
        const beat = (hour * 60) % 6
        a.greeting = Math.max(
          a.greeting,
          (a === pip ? beat < 3 : beat >= 3) ? Math.sin((beat * Math.PI) / 3) ** 2 * 0.68 : 0,
        )
      }
    }
    return true
  }
  function nearby(p, tracked) {
    if (
      (!near && !visitor && !team) ||
      p.court ||
      p.flying ||
      p.landing ||
      !p.onGround ||
      Math.abs(p.y - (team?.[0].home ?? visitor?.home ?? village).y) > 1.3
    )
      return
    let best,
      score = -Infinity
    for (const a of team ?? (visitor ? staff : actors)) {
      if (visitor && a !== visitor) continue
      if (a.activity === 'sleep') continue
      const dx = a.x - p.x,
        dz = a.z - p.z,
        d = Math.hypot(dx, dz)
      const facing = (dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / Math.max(d, 0.05)
      if (d > 3.25 || (tracked !== a && facing < 0.72)) continue
      const weight = (tracked === a ? 4 : 0) + facing - d * 0.2
      if (weight > score) {
        score = weight
        best = a
      }
    }
    return best
  }
  return {
    actors,
    walkers,
    get present() { return team ?? (visitor ? staff : near ? actors : vacant) },
    update,
    nearby,
    get observer() {
      return visitor === observer && observer.activity !== 'sleep' ? observer : undefined
    },
    callRays() { flight = 17 },
    get skyFlight() { return flight > 0 },
    get caller() {
      return caller
    },
  }
}

// South to north on Wick's evening round, reversed on his final morning
// pass. Resolve from the clock so waiting at an inn also resets the lights.
const lampRows = [
  [9, 46],
  [16, 30],
  [38, 10],
  [46, 3],
]
export function tendLamps(hour, levels) {
  const t = hour * 60
  for (let i = 0; i < 4; i++) {
    const [on, off] = lampRows[i]
    levels[i] = t >= 720 ? clamp((t - 1020 - on) * 1.2, 0, 1) : clamp((360 + off - t) * 1.2, 0, 1)
  }
}
