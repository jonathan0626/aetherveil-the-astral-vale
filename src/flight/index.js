import { courses, scatterStars, start } from './routes.js'
import { fly, dock, toggleLanding } from './motion.js'

export { courses, medal } from './routes.js'

const tick = 1 / 120
const poseKeys = ['x', 'y', 'z', 'vx', 'vz', 'speed', 'bank', 'elapsed']
const axis = (value) => (Number.isFinite(value) ? Math.max(-1, Math.min(value, 1)) : 0)

function closestStar(f) {
  let closest = null
  let best = Infinity
  for (const star of f.stars) {
    if (star.collected) continue
    const distance = (star.x - f.x) ** 2 + (star.z - f.z) ** 2
    if (distance < best) {
      closest = star
      best = distance
    }
  }
  return closest
}

// Closest approach on the full 3D segment. A graze between two samples
// counts, but a high pass over the same map coordinates does not.
export function crossed(x, y, z, to, target, radius) {
  const dx = to.x - x,
    dy = to.y - y,
    dz = to.z - z
  const rx = target.x - x,
    ry = target.y - y,
    rz = target.z - z
  const lengthSq = dx * dx + dy * dy + dz * dz
  const dot = rx * dx + ry * dy + rz * dz
  const u = lengthSq ? Math.max(0, Math.min(1, dot / lengthSq)) : 0
  return (rx - dx * u) ** 2 + (ry - dy * u) ** 2 + (rz - dz * u) ** 2 <= radius ** 2
}

class Flight {
  x = start.x
  y = start.y
  z = start.z
  bank = 0
  vx = 0
  vz = 0
  speed = 0
  energy = 1
  boosting = false
  exhausted = false
  elapsed = 0
  splits = []
  index = 0
  done = false
  landed = false
  transition = null
  #nextTrick = 0
  #remainder = 0
  #ticks = 0
  #previous = {}
  #pose = {}

  constructor(id, found) {
    this.id = id
    this.course = courses.find((c) => c.id === id)
    if (!this.course && id !== 'free') throw new RangeError('Unknown flight course')
    this.stars = this.course ? [] : scatterStars()
    if (this.course) this.target = this.course.rings[0]
    else this.includeStars(found)
    this.yaw = this.target ? Math.atan2(this.target.x - this.x, this.target.z - this.z) : 0
  }

  // The same star can be found in two tabs. Count it only once and guide
  // the pilot toward a remaining star, even before the first frame.
  includeStars(found) {
    if (this.course) return
    for (const i of found) {
      if (!Number.isInteger(i)) continue
      const star = this.stars[i]
      if (star && !star.collected) {
        star.collected = true
        this.index++
      }
    }
    this.target = closestStar(this)
  }

  // Interpolate only the visible pose between completed simulation ticks.
  // Discrete events (pickups, the next target and medals) always use the live state.
  pose() {
    if (!this.#ticks || this.done || this.landed) return this
    const pose = this.#pose,
      previous = this.#previous
    const alpha = Math.max(0, this.#remainder)
    for (const k of poseKeys) pose[k] = previous[k] + (this[k] - previous[k]) * alpha
    const turn = this.yaw - previous.yaw
    pose.yaw = previous.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha
    pose.target = this.target
    pose.course = this.course
    pose.stars = this.stars
    pose.boosting = this.boosting
    pose.landed = this.landed
    return pose
  }

  get trickCooldown() {
    return Math.max(0, this.#nextTrick - this.#ticks) * tick
  }

  trick() {
    if (this.done || this.landed || this.transition || this.trickCooldown > 0) return ''
    this.#nextTrick = this.#ticks + 2 / tick
    this.energy = Math.min(1, this.energy + 0.18)
    return 'trick'
  }

  action() {
    return this.course ? this.trick() : toggleLanding(this)
  }

  #advance(input, events) {
    this.elapsed = ++this.#ticks * tick
    if (this.landed || this.transition) {
      dock(this, tick)
      return
    }
    const { x, y, z } = this
    fly(this, tick, input)
    if (!this.course) this.target = closestStar(this)
    const goal = this.target
    if (!goal || !crossed(x, y, z, this, goal, this.course ? 1.25 : 1.07)) return

    this.index++
    if (!this.course) {
      goal.collected = true
      this.energy = 1
      this.target = closestStar(this)
      events.push('star')
      return
    }
    // Timestamp inside the physics tick, even if this frame still has ticks to run.
    this.splits.push(Math.round(this.elapsed * 100))
    this.energy = Math.min(1, this.energy + 0.16)
    this.target = this.course.rings[this.index] ?? null
    events.push('ring')
    if (!this.target) {
      // Award and store the same hundredth of a second shown at the line.
      this.elapsed = this.splits.at(-1) / 100
      this.done = true
      this.boosting = false
      events.push('finish')
    }
  }

  step(dt, input = {}) {
    const events = []
    if (this.done || !Number.isFinite(dt) || dt <= 0) return events
    const axes = {
      x: axis(input.x),
      z: axis(input.z),
      vertical: axis(input.vertical),
      boost: Boolean(input.boost),
    }
    // A fixed simulation tick makes gamepad, touch and keyboard steering
    // independent of display refresh. Discard long background-tab gaps.
    this.#remainder += Math.min(1, dt) / tick
    const count = Math.floor(this.#remainder + 1e-9)
    this.#remainder -= count
    for (let i = 0; i < count && !this.done; i++) {
      if (i === count - 1) {
        for (const k of poseKeys) this.#previous[k] = this[k]
        this.#previous.yaw = this.yaw
      }
      this.#advance(axes, events)
    }
    return events
  }
}

export function createFlight(id = courses[0].id, found = []) {
  return new Flight(id, found)
}
