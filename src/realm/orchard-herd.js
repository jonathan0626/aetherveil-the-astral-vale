import { orchard } from './valley.js'
import { clearRoutine } from './ecosystem.js'

// The orchard's working aisle and trough remain safe for visitors. An
// attack still provokes a ram anywhere, including during a feeding round.
export const insideFold = (p) =>
  p.x > orchard.x - 33 && p.x < orchard.x - 20 && Math.abs(p.z - orchard.z) < 6

const unavailable = (e) =>
  !e?.alive || e.hunting || e.returning || e.frozen > 0 || e.lunge > 0 || e.charge > 0
const north = (e) => e.home.habitat === 'fold' && e.home.z < orchard.z
const south = (e) => e.home.habitat === 'fold' && e.home.z > orchard.z

// The full wildlife list is needed only on the two interaction edges. A
// walking ram uses the neighbour index that the ecosystem already maintains.
export function flockStage(herd) {
  const first = herd.find(north)
  const second = herd.find(south)
  if (unavailable(first) || unavailable(second)) return 'away'
  if (first.meal === 'departing' || second.meal === 'departing') return 'departing'
  if (first.meal === 'feeding' && second.meal === 'feeding') return 'feeding'
  return first.meal || second.meal ? 'approach' : 'idle'
}

export function feedFlock(herd) {
  if (flockStage(herd) !== 'idle') return false
  for (const e of herd) {
    if (e.home.habitat !== 'fold') continue
    clearRoutine(e)
    e.meal = 'approach'
    e.mealTime = 0
    e.stuck = 0
  }
  return true
}

// A workday is paced by the local solar clock. At 07:23, 11:23 and 15:23
// the rams face one another, scrape the soil and briefly lock their horns.
// Neither the windup nor the contact is a combat attack.
function spar(e, other, world, dt, hour, sound, walk, turn) {
  if (!Number.isFinite(hour) || hour < 7 || hour >= 16 || unavailable(other) || other.meal)
    return false
  const beat = (((hour - 7) * 60) % 240) - 23
  if (beat < 0 || beat >= 9) return false
  const side = Math.sign(e.home.z - orchard.z)
  const yaw = side < 0 ? 0 : Math.PI
  const rush = beat >= 5.4 && beat < 7.25
  const dx = e.home.x - e.x
  const dz = orchard.z + side * (rush ? 1.55 : 3.5) - e.z
  e.pause = e.stuck = e.look = 0
  const ease = 1 - Math.exp(-dt * 8)
  if (dx * dx + dz * dz > (rush ? 0.000225 : 0.0144)) {
    e.activity = 'walk'
    e.lower += ((rush ? 0.5 : 0) - e.lower) * ease
    const pace = rush ? 3.8 : 1.95
    // Decelerate at contact even at the lowest supported update rate.
    const limit = Math.hypot(dx, dz) / dt
    e.speed = Math.min(e.speed, limit)
    // Back out of the clash still facing the other ram.
    walk(e, world, Math.atan2(dx, dz), dt, Math.min(pace, limit), beat >= 7.25)
  } else {
    e.speed *= 1 - ease
    turn(e, yaw, dt)
    const touching = rush && Math.abs(other.z - e.z) < 3.14
    const pawing = beat > 3.4 && beat < 5.4
    if (touching && e.activity !== 'clash' && side < 0) sound?.('clash', e)
    e.activity = touching ? 'clash' : pawing ? 'paw' : 'listen'
    e.lower += ((rush ? 0.52 : pawing ? 0.28 : 0) - e.lower) * ease
  }
  return true
}

export function pasture(e, other, world, dt, hour, time, sound, walk, turn) {
  if (!e.meal) return spar(e, other, world, dt, hour, sound, walk, turn)
  const side = Math.sign(e.home.z - orchard.z)
  const previous = e.mealTime
  e.mealTime += dt
  const delay = side < 0 ? 0 : 0.95
  if (unavailable(other) || (e.meal === 'approach' && e.mealTime > 9)) {
    // A blocked lane, a fight or a loss ends this routine. The regular
    // return path can handle a player blocking the gate or leaving sight.
    if (e.meal !== 'departing') {
      e.meal = 'departing'
      e.mealTime = 0
    }
  }
  if (e.meal === 'approach' && e.mealTime < 0.8 + delay) {
    if (previous <= delay && e.mealTime > delay) sound?.('call', e)
    e.activity = e.mealTime < delay ? 'listen' : 'call'
    turn(e, Math.PI / 2, dt)
    const fade = Math.exp(-dt * 7)
    e.lower *= fade
    e.look *= fade
    e.speed *= fade
    return true
  }
  if (e.meal === 'feeding') {
    const beat = time * 4.25 + side * 1.37
    const ease = 1 - Math.exp(-dt * 5)
    e.speed *= 1 - ease
    e.lower += (0.958 + 0.042 * Math.sin(beat) - e.lower) * ease
    e.look += (Math.cos(beat * 0.31) * 0.15 - e.look) * ease
    turn(e, Math.PI / 2 + side * 0.29, dt)
    if (e.mealTime >= 16) {
      e.meal = 'departing'
      e.mealTime = 0
    }
    return true
  }
  const returning = e.meal === 'departing'
  const dx = (returning ? e.home.x : orchard.x - 15.6) - e.x
  const dz = (returning ? e.home.z : orchard.z + 2.4 * side) - e.z
  if (dx * dx + dz * dz < 0.105 || (returning && e.mealTime > 9)) {
    if (returning) {
      clearRoutine(e)
      e.stuck = 0
      e.returning = dx * dx + dz * dz >= 0.105
    } else {
      e.meal = 'feeding'
      e.activity = 'feed'
      e.mealTime = 0
    }
    e.speed = 0
    return true
  }
  e.activity = 'walk'
  e.lower *= Math.exp(-dt * 6)
  walk(e, world, Math.atan2(dx, dz), dt, returning ? 2 : 2.75)
  return true
}
