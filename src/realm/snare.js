import { Vector3 } from 'three'
import { recruit } from './bond.js'
import { visibleInWild } from './encounters.js'
import { stats } from './progression.js'
import { clamp, surface } from './valley.js'
import { snareArt } from './snare-art.js'

const tiers = ['common', 'uncommon', 'rare', 'epic', 'legendary']
const rank = { lumen: 0, fox: 1, owl: 2, ray: 2, hare: 3, ember: 3, hart: 4, silkmoth: 2 }
export const spiritTier = (id) => tiers[rank[id]]
export const snareRange = 18
export const returnDelay = 25
const vitality = (den) => 48 + rank[den.id] * 16

// Sweep a narrow line from hand height. Camera offset must not let a player
// throw through a wall in third person. The same test applies to aimed bolts.
function clear(world, start, end) {
  if (!world) return true
  const n = Math.ceil(start.distanceTo(end) / 0.18)
  for (let i = 1; i < n; i++) {
    const f = i / n
    const x = start.x + (end.x - start.x) * f
    const y = start.y + (end.y - start.y) * f
    const z = start.z + (end.z - start.z) * f
    if (y < surface(x, z) || world.barrier(x, y, z, 0.04, 0.04)) return false
    const near = world.nearby(x, z)
    for (let j = 0; j < near.length; j++) {
      const b = near[j]
      if (
        y < b.top &&
        y > (b.bottom ?? -Infinity) &&
        (x - b.x) ** 2 + (z - b.z) ** 2 <= (b.r + 0.04) ** 2
      )
        return false
    }
  }
  return true
}

export function snare(engine, settings, wild, notify = () => {}) {
  const art = snareArt(engine)
  const recovering = new Set()
  // The journal serializes enumerable properties. Respawn belongs to the
  // current session only, including when an unrelated save occurs mid-hunt.
  Object.defineProperty(settings, 'recovering', { value: recovering, configurable: true })
  const wake = []
  const origin = new Vector3(),
    ray = new Vector3(),
    aim = new Vector3(),
    offset = new Vector3()
  let tether = null,
    wounded = null,
    hp = 0,
    heal = 0,
    shot = 0
  let age = 0,
    duration = 0,
    loose = 0,
    pass = 0,
    cached = null,
    clearFor = 0,
    open = false
  const hunt = {
    phase: 'idle',
    equipped: false,
    locked: false,
    target: null,
    health: 1,
    distance: Infinity,
    progress: 0,
    zoneStart: 0,
    zoneEnd: 0,
    toggle,
    fire,
    update,
    cancel,
  }
  function toggle() {
    if (hunt.equipped) cancel()
    else hunt.equipped = true
    return hunt.equipped
  }
  function cancel() {
    hunt.phase = 'idle'
    hunt.equipped = false
    hunt.progress = 0
    tether = null
    wild.tether(false)
    art.hide()
  }
  // Use the pose from which the next frame will be drawn. Keep line-of-sight
  // checks at 12 Hz while tracking, and check again at either button press.
  function scan(p, aiming, touch, press) {
    const den = wild.den
    hunt.target = null
    hunt.locked = false
    hunt.distance = Infinity
    hunt.health = 1
    if (!den || !visibleInWild(settings, den)) return false
    const point = wild.position
    origin.set(p.x, p.y + 1.68, p.z)
    const range = point.distanceTo(origin)
    if (range > 25) return false
    const chase = p.third && !aiming
    const pitch = chase ? clamp(p.pitch - 0.18, -1.25, 1.07) : p.pitch
    const cp = Math.cos(pitch)
    ray.set(Math.sin(p.yaw) * cp, Math.sin(pitch), -Math.cos(p.yaw) * cp)
    offset.subVectors(point, origin)
    if (chase) offset.y -= 0.72
    const ahead = offset.dot(ray)
    if (ahead < 0 || ahead < offset.length() * 0.65) return false
    if (press || cached !== den || clearFor <= 0) {
      open = clear(engine.world, origin, point)
      clearFor = 0.08
      cached = den
    }
    if (!open) return false
    hunt.target = den
    hunt.distance = range
    hunt.health = den === wounded ? hp / vitality(den) : 1
    const margin = 0.64 + range * (touch ? 0.056 : 0.026)
    hunt.locked = range <= snareRange && offset.lengthSq() - ahead * ahead <= margin * margin
    return true
  }
  function cooling(seconds) {
    tether = null
    wild.tether(false)
    hunt.phase = 'cooldown'
    age = 0
    duration = seconds
    hunt.progress = 0
  }
  function fail(kind) {
    const den = tether
    if (den && den === wild.den) wild.startle(origin)
    art.retract()
    cooling(0.48)
    notify(kind, den)
  }
  function cast(p, aiming) {
    const pitch = p.third && !aiming ? p.pitch - 0.18 : p.pitch
    tether = hunt.locked ? hunt.target : null
    if (tether) aim.copy(wild.position)
    else {
      const cp = Math.cos(pitch)
      aim.set(Math.sin(p.yaw) * cp, Math.sin(pitch), -Math.cos(p.yaw) * cp)
      aim.multiplyScalar(Math.min(12, hunt.distance)).add(origin.set(p.x, p.y + 1.68, p.z))
    }
    age = loose = 0
    duration = tether ? 0.19 + hunt.distance * 0.012 : 0.31
    hunt.phase = 'cast'
    hunt.progress = 0
    art.throwTo(aim, tether)
    notify('cast', tether)
  }
  function hook(touch) {
    const level = rank[tether.id]
    // A wounded spirit is easier to bind. Attacking is always optional.
    const width = 0.38 - 0.052 * level + (touch ? 0.06 : 0) + (1 - hunt.health) * 0.12
    const center = 0.52 + 0.17 * Math.sin((pass++ + level) * 2.4)
    hunt.zoneStart = center - width / 2
    hunt.zoneEnd = center + width / 2
    hunt.phase = 'reel'
    hunt.progress = 0
    duration = 2.18 - level * 0.15 + (touch ? 0.35 : 0)
    age = 0
    wild.tether(true)
    notify('hook', tether)
  }
  function attached() {
    return hunt.target === tether && hunt.distance <= snareRange + 4
  }
  function seal() {
    if (!attached() || hunt.progress < hunt.zoneStart || hunt.progress > hunt.zoneEnd)
      return fail('escape')
    const den = tether
    const friend = recruit(settings, den.id)
    if (!friend) return fail('escape')
    delete settings.tasks[den.id]
    if (wounded === den) wounded = null
    art.burst(wild.position, den)
    wild.hide()
    cooling(0.52)
    hunt.equipped = false
    hunt.target = null
    hunt.locked = false
    notify('capture', den)
  }
  function shoot(den) {
    if (shot > 0) return
    shot = 0.31
    if (wounded !== den) {
      hp = vitality(den)
      wounded = den
    }
    heal = 10
    const amount = Math.min(hp, Math.round(16 * (1 + stats(settings).attack / 100)))
    hp -= amount
    hunt.health = hp / vitality(den)
    art.strike(wild.position, den, hp === 0)
    if (hp > 0) {
      wild.startle(origin)
      notify('hit', den, amount)
      return
    }
    wounded = null
    recovering.add(den.id)
    wake.push({ den, left: returnDelay })
    hunt.target = null
    hunt.locked = false
    wild.hide()
    notify('kill', den, amount)
  }
  function fire(p, aiming, touch) {
    if (!hunt.equipped && !aiming) return false
    scan(p, aiming, touch, true)
    if (hunt.equipped) {
      if (hunt.phase === 'idle') cast(p, aiming)
      else if (hunt.phase === 'reel') seal()
      return true
    }
    if (!hunt.locked) return false
    shoot(hunt.target)
    return true
  }
  function update(p, dt, aiming, touch) {
    shot = Math.max(0, shot - dt)
    clearFor -= dt
    if (wounded && (heal -= dt) <= 0 && !tether) wounded = null
    for (let i = wake.length - 1; i >= 0; i--) {
      const entry = wake[i]
      entry.left -= dt
      if (entry.left > 0) continue
      wake.splice(i, 1)
      recovering.delete(entry.den.id)
      notify('return', entry.den)
    }
    scan(p, aiming, touch, false)
    if (hunt.phase !== 'idle') {
      age += dt
      if (hunt.phase === 'cooldown') {
        if (age >= duration) hunt.phase = 'idle'
      } else {
        hunt.progress = clamp(age / duration, 0, 1)
        if (hunt.phase === 'cast') {
          if (age >= duration) {
            if (!tether || !attached()) fail('miss')
            else hook(touch)
          }
        } else {
          loose = attached() ? 0 : loose + dt
          if (loose > 0.25 || age >= duration) fail('escape')
        }
      }
    }
    art.draw(hunt, dt, tether && wild.den === tether ? wild.position : null)
  }
  return hunt
}
