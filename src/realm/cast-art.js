import * as T from 'three'
import { perfectWard, wardDuration, cleaveReach } from './timing.js'
import { ease, surface } from './valley.js'
import { beastSignals } from './beast-signals.js'
import { afterchime } from './bell-techniques.js'

const { sin, cos, PI } = Math
const tau = PI * 2
const gold = new T.Color(0xff9418),
  frost = new T.Color(0x009aff),
  violet = new T.Color(0x840bff)
const ivory = new T.Color(0xffefd4),
  ward = new T.Color(0x13fdc2),
  slash = new T.Color(0xff4409)
const silver = new T.Color(0xcde9ff),
  indigo = new T.Color(0x7441ff),
  amethyst = new T.Color(0xcc73ff)
const east = new T.Vector3(1, 0, 0),
  up = new T.Vector3(0, 1, 0)

// All spells write to the same two dynamic buffers as enemy fire. No particle
// objects, lights, timers or additional draw calls, even for a full chain.
export function castArt({ line, glow, eye, low, camera, motion = true }) {
  const beasts = beastSignals({ line, glow, low, motion })
  const along = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3()
  const center = new T.Vector3(),
    ray = new T.Vector3(),
    last = new T.Vector3()
  function basis(from, to) {
    along.subVectors(to, from).normalize()
    u.crossVectors(along, Math.abs(along.y) < 0.9 ? up : east).normalize()
    v.crossVectors(u, along)
  }
  function polar(out, origin, angle, r) {
    return out
      .copy(origin)
      .addScaledVector(u, r * cos(angle))
      .addScaledVector(v, r * sin(angle))
  }
  function ring(origin, r, n, angle, tint, power, width, skip = 0) {
    polar(a, origin, angle, r)
    for (let j = 1; j <= n; j++) {
      polar(b, origin, angle + (j * tau) / n, r)
      if (!skip || j % skip) line(a, b, tint, power, width)
      a.copy(b)
    }
  }
  // A double-edged sickle. Both tapered strokes use the existing filament
  // buffer, including when the glyph follows a moving beast or a ward.
  function crescent(origin, r, angle, power, tint) {
    const n = low ? 12 : 20
    let width = 0
    polar(a, origin, angle - 2.04, r)
    for (let i = 1; i <= n; i++) {
      const f = i / n
      const next = i === n ? 0 : sin(PI * f) * r * 0.18
      polar(b, origin, angle + 4.08 * (f - 0.5), r)
      line(a, b, tint, power, width, next)
      line(a, b, silver, power * 1.1, width * 0.32, next * 0.32)
      if (i === n / 2) glow(b, tint, power, 0.83 * r)
      width = next
      a.copy(b)
    }
  }
  function star(origin, r, power) {
    for (let i = 0; i < 4; i++) {
      polar(d, origin, i * PI * 0.5, i % 2 ? r : r * 0.72)
      line(origin, d, silver, power, r * 0.18, 0)
    }
    glow(origin, silver, power * 0.6, r * 1.3)
  }
  function brand(target, remaining) {
    const dist = eye.distanceTo(target)
    if (dist < 0.65 || dist > (low ? 54 : 73)) return
    const size = target.boss ? 1.6 : 1
    const r = Math.min(0.46, Math.max(0.22 * size, dist * 0.017), dist * 0.095)
    center.copy(target)
    center.y += size * (target.ground ? 1.27 : 1.14) + r * 1.4
    basis(eye, center)
    const power = ease(0, 0.48, remaining)
    crescent(center, r, -2.21, power * 2, indigo)
    polar(c, center, PI / 4, 0.58 * r)
    star(c, r * 0.65, power * 2.1)
  }
  function eclipse(e, t) {
    // Keep the wave centered on the hit, not the billboard in front of it.
    // Its final extent is the actual combat radius in world units.
    u.copy(east)
    v.set(0, 0, 1)
    const strength = 1 - ease(0.32, 0.91, t)
    if (!strength) return
    const r = e.radius * (motion ? 1 - (1 - t) ** 5 : 1)
    const phase = motion ? t : 0
    const n = low ? 32 : 56
    ring(e.to, r, n, phase, indigo, strength, 0.092)
    ring(e.to, r, n, phase, silver, strength * 0.92, 0.022)
    ring(e.to, r * 0.91, n, -phase, amethyst, strength * 0.92, 0.032, 4)
    for (let i = 0; i < 12; i++) {
      polar(a, e.to, (i * tau) / 12 + phase, r)
      b.copy(a)
      b.y += (i % 2 ? 0.51 : 1.13) * strength
      line(a, b, amethyst, strength, 0.096, 0)
      glow(a, indigo, strength, 1.23)
    }
  }
  // Leave the reticle clear. The lower ring reaches the cast radius while
  // its spokes or lunar crests rise into view in both camera modes.
  function pulse(e, t) {
    const moon = e.wand === 'moon'
    const tint = moon ? amethyst : gold
    const light = moon ? silver : ivory
    const power = (e.hit ? 1.5 : 1) * (1 - ease(0.3, 1, t))
    const spread = motion ? 1 - (1 - t) ** 4 : 1
    const phase = motion ? (moon ? -t : t) * 0.74 : 0
    const r = e.radius * spread
    const n = low ? 32 : 56
    center.copy(e.from)
    center.y -= 1.11
    u.copy(east)
    v.set(0, 0, 1)
    ring(center, r, n, phase, tint, power, 0.077)
    ring(center, r, n, phase, light, power, 0.017)
    ring(center, r * 0.85, n, phase, e.color, power * 0.64, 0.021, 4)
    const marks = moon ? 4 : 16
    for (let i = 0; i < marks; i++) {
      const angle = (tau * i) / marks + phase
      if (moon) {
        // The crescent stands tangent to the rim so the caster sees its face.
        polar(c, center, angle, r * 0.83)
        c.y += 0.36 * spread
        v.copy(up)
        u.set(-sin(angle), 0, cos(angle))
        crescent(c, r * 0.147, -0.34, power, indigo)
        u.copy(east)
        v.set(0, 0, 1)
      } else {
        polar(a, center, angle, r * 0.76)
        polar(b, center, angle, r)
        b.y += spread * (i % 2 ? 0.43 : 1.13)
        line(a, b, tint, power, 0.136 * spread, 0)
        line(a, b, light, power, 0.038 * spread, 0)
        glow(b, e.color, power, spread * 0.82)
      }
    }
  }
  // A clock face stays at the cast site while the player moves. Its twelve
  // hour marks fill from the combat timer, even after a skipped render.
  function dial(echo) {
    const elapsed = 1 - echo.remaining / afterchime.delay
    const power = ease(0.08, 0.38, elapsed)
    if (!power) return
    const r = echo.radius
    center.copy(echo.eye)
    center.y -= 1.33
    u.copy(east)
    v.set(0, 0, 1)
    ring(center, r, low ? 36 : 60, 0, gold, power, 0.035)
    for (let i = 0; i < 12; i++) {
      const theta = (i * tau) / 12 - PI / 2
      const lit = i < elapsed * 12
      polar(a, center, theta, r)
      polar(b, center, theta, r * (i % 3 ? 0.91 : 0.78))
      line(a, b, lit ? ivory : gold, power, 0.088, 0)
      if (lit) glow(a, ivory, power, 0.69)
    }
    if (!motion) return
    const hand = elapsed * tau - PI / 2
    polar(a, center, hand, r * 0.12)
    polar(b, center, hand, r * 0.89)
    line(a, b, ivory, power, 0.062, 0)
    glow(b, gold, power * 1.6, 1.4)
  }
  // The dial's rim breaks into golden chimes, with a pale striker framed
  // by a pair of tapering sides. Keep the central line of sight open.
  function chime(e, t) {
    const phase = motion ? 1 - (1 - t) ** 4 : 1
    const power = (e.hit ? 1.7 : 1) * (1 - ease(0.24, 1, t))
    const r = e.radius * (0.82 + phase * 0.18)
    center.copy(e.from)
    center.y -= 1.22
    u.copy(east)
    v.set(0, 0, 1)
    ring(center, r, low ? 36 : 60, 0, e.color, power, 0.061)
    ring(center, r * 0.94, low ? 36 : 60, 0, ivory, power, 0.019, 3)
    for (let i = 0; i < 12; i++) {
      const angle = (i * tau) / 12
      const height = (i % 3 ? 1.64 : 3.08) * phase
      polar(a, center, angle - 0.052, r)
      polar(b, center, angle + 0.052, r)
      polar(c, center, angle, r * 0.91)
      c.y += height
      line(a, c, gold, power, 0.11, 0)
      line(b, c, gold, power, 0.11, 0)
      polar(d, center, angle, r * 0.98)
      d.y += height * 0.23
      line(d, c, ivory, power, 0.047, 0)
      glow(d, e.color, power, 1.94)
      glow(c, ivory, power, 0.72)
    }
  }
  // Eight intertwined arches unfold like the ribs of the abbey's vault.
  // Each uses the same filament stream as its parent shield.
  function veil(e, t) {
    const power = 1 - ease(0.22, 1, t)
    const phase = motion ? 1 - (1 - t) ** 5 : 1
    const r = e.radius * (0.27 + 0.73 * phase)
    const n = low ? 6 : 10
    center.copy(e.from)
    center.y -= 0.92
    u.copy(east)
    v.set(0, 0, 1)
    ring(center, r, low ? 32 : 56, 0, ward, power * 1.25, 0.048)
    for (let i = 0; i < 8; i++) {
      const start = (i * tau) / 8 + phase * 0.17
      for (let j = 0; j <= n; j++) {
        const f = j / n
        const h = sin(PI * f)
        polar(b, center, start + (f * PI) / 4, r * (1 - 0.2 * h))
        b.y += h * r * 0.34
        if (j) line(a, b, e.color, power, 0.036)
        if (j === n / 2 || !j) {
          d.copy(b)
          d.y += phase * (j ? 0.9 : 1.67)
          line(b, d, silver, power * 1.6, 0.098, 0)
          glow(b, ward, power * 1.6, 1.38)
        }
        a.copy(b)
      }
    }
  }
  function sigil(origin, r, power, angle, n) {
    ring(origin, r, n * 4, angle, ward, power, r * 0.008, 4)
    ring(origin, r * 0.89, n, angle + PI / n, ward, power * 0.53, r * 0.011)
    for (let i = 0; i < n; i++) {
      const theta = angle + (i * tau) / n
      polar(c, origin, theta, r * 0.77)
      polar(d, origin, theta, r * 1.08)
      line(c, d, i % 2 ? ward : gold, power, r * 0.021, 0)
      polar(b, origin, theta - 0.061, r * 0.93)
      line(b, d, ivory, power * 0.74, r * 0.011, 0)
      polar(b, origin, theta + 0.061, r * 0.93)
      line(b, d, ivory, power * 0.74, r * 0.011, 0)
      glow(c, ward, power * 0.98, r * 0.32)
    }
  }
  // The perfect parry draws the inner gilded rim. The remaining cyan shell
  // fades with actual guard time, including during aim and camera changes.
  function shield(time, p, chase, remaining, parry, owner) {
    const moon = owner === 'moon'
    const shieldColor = moon ? amethyst : owner === 'solar' ? gold : ward
    const power = ease(0, 0.25, remaining)
    const age = Math.max(0, wardDuration - remaining)
    const perfect = parry && age <= perfectWard
    const open = 1 - (1 - ease(0, 0.22, age)) * 0.18
    const angle = motion ? 0.32 * time : 0
    if (chase) {
      center.set(p.x, p.y + 1.05, p.z)
      u.set(1, 0, 0)
      v.set(0, 0.18, 1).normalize()
      if (moon) {
        for (let j = 0; j < 3; j++) {
          const phase = angle + (j * tau) / 3
          ray
            .set(cos(phase), 0, sin(phase))
            .multiplyScalar(1.44 * open)
            .add(center)
          u.set(-sin(phase), 0, cos(phase))
          v.copy(up)
          crescent(ray, 0.35, -2.21, power, indigo)
        }
        u.copy(east)
      } else if (perfect) sigil(center, 1.5 * open, power, angle, 10)
      else ring(center, 1.5 * open, 40, angle, shieldColor, 0.67 * power, 0.019, 8)
      v.set(0, 0.8, 0.6)
      ring(center, 1.55 * open, 40, -angle, shieldColor, 0.56 * power, 0.019, 10)
      v.y *= -1
      ring(center, 1.55 * open, 40, angle, shieldColor, 0.56 * power, 0.019, 10)
    } else {
      u.set(1, 0, 0).applyQuaternion(camera.quaternion)
      v.set(0, 1, 0).applyQuaternion(camera.quaternion)
      center.set(0, 0, -0.86).applyQuaternion(camera.quaternion).add(eye)
      const size = (0.86 * open * Math.min(1, camera.aspect)) / camera.projectionMatrix.elements[5]
      // Leave the central half of the screen clear while aiming.
      for (let i = 0; i < 2; i++) {
        const radius = size * (0.88 + i * 0.08)
        for (let j = 0; j <= 16; j++) {
          const theta = 1.05 + (j * 1.03) / 16 + i * PI
          polar(b, center, theta, radius)
          if (j && j % 5) line(a, b, shieldColor, power * 0.41, radius * 0.0047)
          if (j % 4 === 0) glow(b, shieldColor, power * 0.46, radius * 0.13)
          a.copy(b)
        }
      }
      if (moon) {
        for (let i = -1; i <= 1; i += 2) {
          ray.copy(center).addScaledVector(u, size * i * 0.78)
          crescent(ray, size * 0.086, i > 0 ? -0.4 : PI + 0.4, power, indigo)
          star(ray, size * 0.048, power)
        }
      } else if (perfect) sigil(center, size * 0.68, 0.55 * power, angle, 12)
    }
  }
  function streak(e, t, origin) {
    const arc = e.type === 'arc',
      cold = e.type === 'frost',
      moon = e.wand === 'moon'
    const fade = 1 - ease(0.02, arc ? 0.86 : cold ? 0.54 : 0.78, t)
    if (fade <= 0) return
    basis(origin, e.to)
    const tint = moon
      ? arc
        ? amethyst
        : indigo
      : e.reflected
        ? ward
        : arc
          ? violet
          : cold
            ? frost
            : gold
    const n = low ? 16 : 26
    const length = origin.distanceTo(e.to)
    const near = Math.max(0.4, origin.distanceTo(eye)),
      far = Math.max(0.4, e.to.distanceTo(eye))
    const seed = motion ? Math.floor(t * 9) * 5.38 : 0
    const head = ease(0, arc ? 0.084 : cold ? 0.105 : 0.19, t)
    const tail = ease(arc ? 0.4 : 0.17, arc ? 0.94 : cold ? 0.6 : 0.82, t)
    const power = fade * (arc && motion && !moon ? 0.58 + 0.42 * cos(t * 24) ** 2 : 1)
    // Space samples in projection. Uniform world spacing puts almost all the
    // bolt's vertices on the last few pixels at the end of a long shot.
    for (let i = 0; i <= n; i++) {
      const s = i / n
      const q = tail + (head - tail) * s
      const f = (q * near) / ((1 - q) * far + q * near)
      const depth = near + (far - near) * f
      const wobble = sin(q * PI)
      const spread = Math.min(length * 0.06, depth * 0.053) * wobble
      const phase = 5 * PI * q - (motion ? t * 15 : 0)
      b.lerpVectors(origin, e.to, f)
      if (moon) {
        // Two curved threads meet at the tip and target. Keep the moon
        // brand path narrow and give the heavier eclipse a full spiral.
        const turn = arc ? phase : cold ? q * 1.7 + 0.36 : q * PI - 0.92
        const span = spread * (arc ? 1.15 : cold ? 0.72 : 0.46)
        const x = cos(turn) * span,
          y = sin(turn) * span
        c.copy(b).addScaledVector(u, -x).addScaledVector(v, -y)
        b.addScaledVector(u, x).addScaledVector(v, y)
        if (i) {
          line(last, c, indigo, power, depth * 0.006 * fade)
          line(last, c, e.color, power * 1.5, depth * 0.002 * fade)
        }
        last.copy(c)
        if (i % 3 === 1) glow(c, tint, power, 0.063 * depth)
      } else if (arc) {
        b.addScaledVector(
          u,
          spread * (0.75 * sin(i * 17.18 + seed) + 0.43 * sin(q * 11)),
        ).addScaledVector(v, spread * cos(i * 27.56 + seed))
        if (i % 5 === 2) {
          c.copy(b)
            .addScaledVector(u, spread * sin(i) * 1.2)
            .addScaledVector(v, spread * cos(i) * 1.9)
            .addScaledVector(along, 0.04 * depth)
          d.copy(c)
            .addScaledVector(u, -spread * 0.78)
            .addScaledVector(along, 0.17 * depth)
          line(b, c, tint, power, 0.004 * depth, 0.0015 * depth)
          line(c, d, e.color, power, 0.0015 * depth, 0)
        }
      } else {
        b.addScaledVector(v, spread * (cold ? 0.17 : 0.46))
        c.copy(b)
          .addScaledVector(u, spread * 0.7 * cos(phase))
          .addScaledVector(v, spread * 0.7 * sin(phase))
        if (i) line(last, c, tint, power * 0.94, depth * 0.0019 * fade)
        last.copy(c)
        if (cold && i % 3 === 1) {
          d.copy(c).addScaledVector(along, -depth * 0.16)
          line(c, d, e.color, power * 0.87, depth * 0.008 * fade, 0)
        }
        glow(c, tint, power, 0.042 * depth)
      }
      const r = depth * (cold ? 0.005 : 0.003) * (0.26 + 0.74 * s) * fade
      if (i) {
        line(a, b, tint, power * 0.33, r * 3.8)
        line(a, b, tint, power * 1.8, r * 1.51)
        line(a, b, e.color, power * 1.68, r * 0.64)
      }
      if (!(i % 2)) glow(b, tint, power * 0.62, depth * 0.056)
      a.copy(b)
    }
    if (head < 1) {
      glow(b, e.color, 2.1, Math.min(1.65, 0.174 * eye.distanceTo(b)))
    }
    if (moon && e.primary) {
      // View-facing wave riding the ray, visible even on a miss.
      const f = head * 0.76 + tail * 0.24
      const k = (f * near) / ((1 - f) * far + f * near)
      ray.lerpVectors(origin, e.to, k)
      const r = Math.min(eye.distanceTo(ray) * (arc ? 0.094 : 0.054), 1.25)
      crescent(ray, r, cold ? -2.21 : 0.41, power, tint)
    }
  }
  function impact(e, t) {
    const burst = e.type === 'burst',
      block = e.type === 'guard',
      cold = e.type === 'frost' || e.shatter,
      moon = e.wand === 'moon'
    const tint = moon
      ? burst || e.type === 'arc'
        ? amethyst
        : indigo
      : burst || block || e.reflected
        ? e.color
        : cold
          ? frost
          : e.type === 'arc'
            ? violet
            : gold
    if (e.eclipse) eclipse(e, t)
    const d2 = eye.distanceToSquared(e.to)
    if (d2 < 0.36) return
    const size = Math.min(
      0.32 * Math.sqrt(d2),
      burst ? 3.55 : block ? 0.9 : cold ? 2.15 : e.type === 'arc' ? 1.48 : 1.32,
    )
    basis(eye, e.to)
    center.copy(e.to)
    if (!burst && !block) center.addScaledVector(along, -Math.min(e.extent, Math.sqrt(d2) * 0.35))
    const fade = (1 - t) ** 2
    const radius = size * (1 - (1 - t) ** 3)
    const flash = 1 - ease(0.02, 0.36, t)
    glow(center, tint, flash * 1.55, size * 1.42)
    if (moon) {
      const spin = motion ? t * (cold ? -1.7 : 1.16) : 0
      const r = size * (0.29 + 0.71 * ease(0, 0.49, t))
      crescent(center, r, spin - 2.21, 1.78 * fade, tint)
      if (e.type !== 'bolt') {
        crescent(center, r * 0.74, spin + 0.93, 1.25 * fade, e.color)
        ring(center, r * 1.23, low ? 24 : 36, -spin, silver, fade, r * 0.013, 4)
      }
      star(center, size * (cold ? 0.51 : 0.86), flash * 1.7)
    } else if (block) {
      sigil(center, radius, fade * 1.7, t, 6)
    } else if (cold) {
      // An expanding sextant of branching ice needles surrounds the target.
      const r = size * ease(0, 0.31, t)
      ring(center, r * 0.84, 6, PI / 6, tint, 0.55 * fade, 0.026 * fade)
      for (let i = 0; i < 6; i++) {
        const theta = PI / 6 + (i * PI) / 3
        polar(a, center, theta, r * 0.52)
        polar(b, center, theta, r * 1.18)
        line(a, b, tint, 1.6 * fade, 0.045 * size * fade, 0)
        line(a, b, e.color, 1.22 * fade, 0.023 * size * fade, 0)
        for (let j = -1; j <= 1; j += 2) {
          polar(d, center, theta + j * 0.23, r * 0.82)
          line(a, d, e.color, fade, 0.025 * size * fade, 0)
        }
        glow(b, tint, 1.2 * fade, size * 0.25)
      }
    } else {
      ring(center, radius, low ? 20 : 32, t * 0.62, tint, 1.45 * fade, size * 0.016 * fade, 5)
      const sun = e.wand === 'oak' && e.type === 'bolt'
      const points = sun ? 12 : 4
      for (let i = 0; i < points; i++) {
        polar(b, center, 0.27 + (tau * i) / points, size * (i % 2 ? 0.65 : 1.25) * flash)
        line(center, b, tint, 2 * flash, size * 0.046 * flash, 0)
        line(center, b, ivory, 2 * flash, size * 0.016 * flash, 0)
      }
    }
    // Radial embers fall under gravity. Delayed shards survive the first flash.
    if (!motion) return
    const count = (low ? 10 : 18) * (burst ? 2 : 1)
    for (let i = 0; i < count; i++) {
      const delay = (i % 3) * 0.068
      if (t < delay) continue
      const age = (t - delay) / (1 - delay),
        strength = (1 - age) ** 2
      const theta = i * 2.39996,
        y = 1 - ((i + 0.5) * 2) / count,
        h = Math.sqrt(1 - y * y)
      ray.set(sin(theta) * h, y, cos(theta) * h)
      const distance = size * (1 - strength) * (0.8 + 0.42 * sin(i * 171))
      a.copy(center).addScaledVector(ray, distance)
      a.y -= age * age * size * 0.71
      b.copy(a).addScaledVector(ray, size * (cold ? 0.49 : 0.29) * strength)
      glow(a, tint, 2.7 * strength, 0.16 + 0.19 * strength)
      line(a, b, i % 3 ? tint : ivory, 1.85 * strength, size * (cold ? 0.049 : 0.026) * strength, 0)
    }
  }
  function groundPoint(out, e, theta, distance) {
    const x = e.x + sin(theta) * distance,
      z = e.z + cos(theta) * distance
    out.set(x, surface(x, z) + 0.155, z)
  }
  function warning(e) {
    const dash = e.kind.attack === 'dash' || e.kind.attack === 'charge'
    if (e.lunge > 0) {
      if (dash) return beasts.wake(e)
      if (e.kind.attack === 'quake') return beasts.quake(e)
    }
    const progress = e.charge
    if (progress <= 0 || e.frozen > 0) return
    // The floor may be below a first-person camera when standing nose-to-nose.
    // Converging sparks just above the shoulders remain legible at close range.
    for (let i = -1; i <= 1; i += 2) {
      const span = i * (1.28 - 0.54 * progress)
      a.set(e.x + span * cos(e.yaw), e.y + 0.45, e.z - span * sin(e.yaw))
      b.copy(a).addScaledVector(up, 0.19 + progress * 0.35)
      line(a, b, slash, 0.85 + progress, 0.046 * progress, 0)
      glow(a, slash, 0.9 + progress, 0.54)
    }
    if (e.kind.attack === 'pulse') return beasts.pulse(e, e.kind.radius, progress)
    if (e.kind.attack === 'quake') return beasts.quake(e)
    if (e.kind.attack === 'sting') return beasts.sting(e)
    if (dash) return beasts.lane(e)
    const n = low ? 12 : 20
    const power = 0.48 + 0.95 * progress
    for (let i = 0; i <= n; i++) {
      const theta = e.yaw + (((2 * i) / n - 1) * PI) / 3
      groundPoint(b, e, theta, cleaveReach)
      // Interpolate heights along the advancing wave, sampling only the outside edge.
      ray.set(e.x, e.floor + 0.155, e.z)
      d.lerpVectors(ray, b, 0.29 + 0.71 * progress)
      if (i) {
        line(a, b, slash, power, 0.043)
        line(c, d, slash, power * 0.34, 0.1)
      }
      if (i === 0 || i === n) {
        ray.set(e.x + sin(theta) * 0.85, e.floor + 0.15, e.z + cos(theta) * 0.85)
        line(ray, b, slash, power, 0.024)
      }
      a.copy(b)
      c.copy(d)
      glow(b, slash, power * 0.52, 0.52)
    }
  }
  function cleave(e, t) {
    if (e.attack === 'pulse') return beasts.pulse(e.from, e.radius, t, true)
    if (e.attack === 'charge' || e.attack === 'dash') return beasts.claws(e, t)
    if (e.attack === 'quake') return
    const fade = 1 - ease(0.12, 1, t)
    const angle = e.yaw
    // Never swing behind the near plane when the target is at point-blank range.
    const size = Math.min(1, Math.max(0.28, Math.hypot(eye.x - e.from.x, eye.z - e.from.z) / 3.4))
    const head = 0.27 + 0.73 * ease(0, 0.43, t)
    const tail = ease(0.14, 1, t)
    const count = low ? 14 : 22
    for (let j = 0; j < 3; j++) {
      let prev = 0
      for (let i = 0; i <= count; i++) {
        const s = i / count
        const q = tail + s * (head - tail)
        const theta = angle + ((q * 2 - 1) * PI) / 3
        const r = size * (1.45 + 0.79 * sin(q * PI) + 0.14 * j)
        b.set(
          e.from.x + r * sin(theta),
          e.from.y + 0.92 - q * 1.28 - j * 0.21,
          e.from.z + r * cos(theta),
        )
        const width = sin(s * PI) * fade * size
        if (i) {
          line(a, b, slash, fade, 0.042 * prev, 0.042 * width)
          line(a, b, e.color, fade * 0.92, 0.012 * prev, 0.012 * width)
        }
        prev = width
        if (i % 2 === 0) glow(b, slash, fade * 0.73, 0.43 * size)
        a.copy(b)
      }
    }
  }
  return { streak, impact, shield, warning, cleave, brand, pulse, dial, chime, veil }
}
