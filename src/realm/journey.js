import { village, falls, landmarks, surface, radius, home, seals, gates } from './valley.js'
import { stalls } from './market-stalls.js'

const waypoints = [...landmarks, ...gates]
export const padRadius = 3.4

// Only canonical travel destinations qualify. In particular, a spirit,
// chest or tracking pin can share an id with a gate but is never a portal.
export function canTravel(settings, site) {
  if (site === home) return true
  if (seals.includes(site)) return settings.found.has(site.id)
  return waypoints.includes(site) && settings.places.has(site.id)
}

function arrive(settings, p) {
  if (p.flying || p.landing || p.onGround === false) return null
  for (const site of waypoints) {
    if (settings.places.has(site.id) || Math.abs(p.y - site.y) > 1.2) continue
    const reach = landmarks.includes(site) ? 14 : padRadius
    // A deep forecourt can put the arrival pad beyond the central landmark.
    // Keep the old discovery radius and let the pad itself count as a visit.
    const dx = p.x - site.x, dz = p.z - site.z
    if (dx ** 2 + dz ** 2 <= reach * reach ||
        (site.entry > reach && dx ** 2 + (dz - site.entry) ** 2 <= padRadius ** 2)) {
      settings.places.add(site.id)
      return site
    }
  }
  return null
}

export const spellbook = { blink: 2.4, bloom: 6, nova: 3.8 }
export const attunedBlink = 0.42
const gems = stalls.find((s) => s.id === 'gem')
// A visitor can approach the same spot the storyteller frames and the
// renderer populates. Mica leans over her counter, unlike Fennel outside it.
export const hosts = [
  {
    id: 'owl', x: 79.6, y: village.y, z: 164, facing: -1, eyeLevel: 1.365,
    zh: '旅店主人・梟爺', en: 'Rowan the innkeeper',
  },
  {
    id: 'fox', x: 58.5, y: village.y, z: 160.7, facing: 1, eyeLevel: 1.202,
    zh: '藥草師・茴香', en: 'Fennel the herbalist',
  },
  {
    id: 'hare', x: village.x + gems.x - 1.32, y: village.y, z: village.z + gems.z,
    facing: 1, eyeLevel: 1.574, zh: '寶石匠・雲母', en: 'Mica the jeweller',
  },
]
export const echoes = [
  ['bridge', 0, 66, '長橋的雙旗之間', 'The twin banners'],
  ['lantern', 66, 154, '市集北街', 'Lamplight High Street'],
  ['waterfall', falls.x, falls.z - 12, '月瀑的水簾後', 'Behind Moonveil Falls'],
  ['summit', 35, -162, '王庭後山的山徑', 'North ridge trail'],
  ['sundial', -107, 146, '日晷西側的彎道', 'West of the Sun Dial'],
  ['lake', 103, 12, '湖東的林間小徑', 'East lake trail'],
].map(([id, x, z, zh, en]) => ({ id, x, z, y: surface(x, z), zh, en }))
export const range = (p, s) => Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z)
export const hostNear = (p) => hosts.find((n) => range(n, p) < 3.5)

// Sweep the dash in short steps. Walking uses the same collision constraints
// as normal locomotion, including the bridge walls. Never teleport through a door.
export function blink(p, world) {
  const q = { ...p, vx: 0, vy: 0, vz: 0 }
  const dx = Math.sin(p.yaw),
    dz = -Math.cos(p.yaw)
  let length = 0
  for (let i = 0; i < 60; i++) {
    const x = q.x + dx * 0.2,
      z = q.z + dz * 0.2
    const floor = surface(x, z)
    const y = q.flying || q.landing ? Math.max(q.y, floor) : Math.max(floor, q.y - 0.18)
    if (Math.hypot(x, z) >= radius || Math.abs(y - q.y) > 0.36 || world.blocked(x, y, z)) break
    if (z >= -60 && z <= 54 && Math.abs(x) > 3.8 && Math.abs(x) < 5 && y < surface(0, z) + 1.1)
      break
    Object.assign(q, { x, y, z })
    length += 0.2
  }
  if (length < 0.8) return false
  q.onGround = !p.flying && Math.abs(q.y - surface(q.x, q.z)) < 0.01
  Object.assign(p, q)
  return true
}

export function journey(settings) {
  const ready = { blink: 0, bloom: 0, nova: 0 }
  const revealed = new Map(),
    span = { ...spellbook }
  let boost = 0
  const collected = settings.chimes
  function next(p) {
    return echoes.filter((s) => !collected.has(s.id)).sort((a, b) => range(a, p) - range(b, p))[0]
  }
  function cast(kind, p, world, clock) {
    if (!Object.hasOwn(ready, kind) || clock < ready[kind]) return null
    if (kind === 'blink' && !blink(p, world)) return { blocked: true }
    let nearby = 0
    if (kind === 'nova') {
      for (const e of echoes)
        if (!collected.has(e.id) && range(e, p) <= 22) {
          revealed.set(e, clock + 25)
          nearby++
        }
    }
    if (kind === 'bloom') {
      boost = clock + 5
    }
    span[kind] =
      kind === 'blink' && collected.size === echoes.length ? attunedBlink : spellbook[kind]
    ready[kind] = clock + span[kind]
    return { revealed: kind === 'nova' ? nearby : revealed.size }
  }
  function tick(p, clock) {
    for (const [note, end] of revealed) if (clock >= end) revealed.delete(note)
    const site = arrive(settings, p)
    if (site) return { site }
    for (const note of revealed.keys()) {
      if (range(p, note) < 2.85) {
        revealed.delete(note)
        collected.add(note.id)
        return { note }
      }
    }
    return null
  }
  return {
    tick,
    cast,
    ready,
    span,
    next,
    boosted: (clock) => clock < boost,
    visible: (s) => revealed.has(s),
    done: () => collected.size === echoes.length,
  }
}
