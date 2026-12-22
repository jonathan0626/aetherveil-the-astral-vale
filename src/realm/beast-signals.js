import * as T from 'three'
import { surface, ease } from './valley.js'

const { PI, sin, cos } = Math
const danger = new T.Color(0xff3614),
  amber = new T.Color(0xffb743),
  violet = new T.Color(0xbb6bff),
  ice = new T.Color(0x8af5ff),
  jade = new T.Color(0x87efb4)

// The ground warning and the impact read the same dimensions as the hit
// test. Every point enters the existing spell buffers in world coordinates.
export function beastSignals({ line, glow, low, motion }) {
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3()
  function point(out, x, z) {
    out.set(x, surface(x, z) + 0.15, z)
  }

  // A fixed rim is the limit of the stomp. An advancing ring is a clock,
  // and the tall warning sparks are legible even looking across a slope.
  function pulse(at, radius, charge, hit = false) {
    const n = low ? 24 : 40
    const tint = hit ? amber : danger
    const power = hit ? 1 - charge : 0.57 + charge
    const wave = motion ? (hit ? ease(0, 0.66, charge) : charge) : 1
    const floor = surface(at.x, at.z)
    for (let i = 0; i <= n; i++) {
      const phase = (i * PI * 2) / n
      point(b, at.x + radius * cos(phase), at.z + radius * sin(phase))
      d.set(at.x, floor + 0.15, at.z).lerp(b, wave)
      if (i) {
        line(a, b, tint, power, 0.056)
        if (motion) line(c, d, tint, power * 0.58, hit ? 0.17 : 0.08)
      }
      a.copy(b)
      c.copy(d)
      if (hit && i % 2 === 0) {
        b.copy(d)
        b.y += (1.23 + 0.55 * sin(5 * phase)) * power
        line(d, b, amber, 1.5 * power, 0.12, 0)
        glow(b, amber, power, 0.54)
      } else if (!hit && i % 3 === 0) {
        d.copy(b)
        d.y += 0.19 + charge * 0.59
        line(b, d, danger, power, 0.062, 0)
        glow(b, danger, power, 0.59)
      }
    }
  }

  // The colossus deals damage at the moving front, unlike the ram's
  // instant stomp. The front is gameplay information even in reduced motion.
  function quake(e) {
    const active = e.lunge > 0
    const r = e.kind.radius * (active ? 1 - e.lunge : 1)
    const n = low ? 24 : 40
    const power = active ? 1.7 : 0.45 + e.charge
    for (let i = 0; i <= n; i++) {
      const angle = (i * 2 * PI) / n
      point(b, e.x + r * sin(angle), e.z + r * cos(angle))
      if (i) line(a, b, danger, power, active ? 0.16 : 0.051)
      a.copy(b)
      if (i === n || i % 2) continue
      const height = active ? 0.65 : 0.17 + e.charge * 0.49
      c.copy(b)
      c.y += height
      line(b, c, ice, power, active ? 0.18 : 0.065, 0)
      glow(c, ice, power, 0.61)
      if (!active) {
        d.set(e.x, e.floor + 0.08, e.z).lerp(b, 0.9 - e.charge * 0.46)
        line(b, d, danger, power, 0.056, 0)
      }
    }
  }

  // Three tapered, stationary aim lines mirror the tail's locked angles.
  function sting(e) {
    const power = 0.62 + e.charge
    a.set(e.x, e.floor + e.kind.tip, e.z)
    glow(a, amber, power * 2, 1.2)
    const span = e.kind.reach * cos(e.shotPitch)
    for (const angle of e.kind.fan) {
      b.set(
        a.x + span * sin(e.yaw + angle),
        a.y + e.kind.reach * sin(e.shotPitch),
        a.z + span * cos(e.yaw + angle),
      )
      line(a, b, danger, power, 0.047, 0.012)
      c.lerpVectors(a, b, 0.17 + (motion ? 0.73 * e.charge : 0))
      glow(c, amber, power, 0.51)
    }
  }

  function lane(e) {
    const { radius, travel } = e.kind
    const sx = sin(e.yaw),
      sz = cos(e.yaw)
    const power = 0.52 + e.charge
    const steps = low ? 4 : 8
    // The swept disk has semicircular ends. Keep both rails planted through
    // turns, including the time before the lynx commits to a direction.
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i <= steps; i++) {
        const z = (travel * i) / steps
        point(b, e.x + sx * z + side * sz * radius, e.z + sz * z - side * sx * radius)
        if (i) line(a, b, danger, power, 0.055)
        if (i % 2 === 0) glow(b, danger, power, 0.52)
        a.copy(b)
        const angle = e.yaw + (i / steps - 0.5) * PI
        const end = side > 0 ? travel : 0
        point(
          d,
          e.x + sx * end + side * radius * sin(angle),
          e.z + sz * end + side * radius * cos(angle),
        )
        if (i) line(c, d, danger, power, 0.055)
        c.copy(d)
      }
    }
    for (let i = 0; i < 3; i++) {
      const z = (travel * (0.9 + i + (motion ? e.charge : 0))) / 4
      point(a, e.x + sx * z, e.z + sz * z)
      for (let side = -1; side <= 1; side += 2) {
        point(b, a.x + sz * side * 0.58 - sx * 0.52, a.z - sx * side * 0.58 - sz * 0.52)
        line(a, b, i === 2 ? amber : danger, power, 0.092, 0.016)
      }
    }
  }

  // Start and end are taken from the simulation, so an interrupted dash
  // never leaves a trail on the far side of a wall.
  function wake(e) {
    if (!motion || !Number.isFinite(e.startX) || !Number.isFinite(e.startZ)) return
    const x = cos(e.yaw),
      z = -sin(e.yaw)
    const tint = e.kind.attack === 'charge' ? jade : violet
    for (let i = -2; i <= 2; i++) {
      const offset = i * 0.23
      a.set(e.x + x * offset, e.y + 0.24, e.z + z * offset)
      b.set(e.startX + x * offset, e.y - 0.17, e.startZ + z * offset)
      line(a, b, i === 0 ? danger : tint, e.lunge, 0.084, 0)
      glow(a, tint, e.lunge, 0.58)
    }
  }
  function claws(e, t) {
    const fade = 1 - t
    const side = cos(e.yaw),
      back = -sin(e.yaw)
    const height = motion ? 1.2 * t : 0
    for (let i = -1; i <= 1; i++) {
      const offset = 0.21 * i
      a.set(
        e.from.x + side * (offset - 0.37),
        e.from.y + 0.68 - height,
        e.from.z + back * (offset - 0.37),
      )
      b.set(
        e.from.x + side * (offset + 0.42),
        e.from.y - 0.47 - height,
        e.from.z + back * (offset + 0.42),
      )
      line(a, b, e.attack === 'charge' ? jade : violet, fade * 1.5, 0.084, 0)
      line(a, b, e.color, fade * 1.9, 0.024, 0)
    }
  }
  return { pulse, quake, sting, lane, wake, claws }
}
