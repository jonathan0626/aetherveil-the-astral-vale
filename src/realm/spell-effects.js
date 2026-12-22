import * as T from 'three'
import { ease, prng } from './valley.js'
import { garden, plantPatch } from './spell-bloom.js'

const tau = 2 * Math.PI
const { sin, cos } = Math
const gold = new T.Color(0xffba4b),
  aqua = new T.Color(0x44f5ff),
  pearl = new T.Color(0xffedb8)
const lifetime = { nova: 2.65, blink: 1.15, bloom: 18, collect: 1.7 }
const capacity = { nova: 1, blink: 4, bloom: 2, collect: 4 }

// Refill only the active part of each shared buffer. No GPU allocations
// on repeated casts, and no draw calls while the spells are dormant.
function stream(scene, n, map) {
  const g = new T.BufferGeometry()
  const attribute = () =>
    new T.BufferAttribute(new Float32Array(3 * n), 3).setUsage(T.DynamicDrawUsage)
  const p = attribute(),
    c = attribute()
  g.setAttribute('position', p)
  g.setAttribute('color', c)
  const style = {
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.AdditiveBlending,
  }
  const mesh = map
    ? new T.Points(g, new T.PointsMaterial({ ...style, map, size: 0.31 }))
    : new T.Mesh(g, new T.MeshBasicMaterial({ ...style, side: T.DoubleSide }))
  mesh.material.forceSinglePass = true
  mesh.name = map ? 'Stardust' : 'Sigils'
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  let count = 0
  return {
    begin() {
      count = 0
    },
    put(x, y, z, color, level) {
      if (count >= n) return
      p.setXYZ(count, x, y, z)
      c.setXYZ(count++, color.r * level, color.g * level, color.b * level)
    },
    finish() {
      mesh.visible = count > 0
      if (!count) return
      for (const a of [p, c]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * 3)
        a.needsUpdate = true
      }
      g.setDrawRange(0, count)
    },
  }
}

// Inscribe a floating eight-point star and an open angular crescent in
// the vertical tangent plane, legible from both sides of the wave.
function glyph(put, x, y, z, a, size, power, full) {
  function stroke(u, v, w, h, color, width = 0.047) {
    const r = width / Math.hypot(w - u, h - v)
    const dx = (v - h) * r,
      dy = (w - u) * r
    function point(s, t) {
      put(x + cos(a) * s * size, y + t * size, z + sin(a) * s * size, color, power)
    }
    point(u - dx, v - dy)
    point(u + dx, v + dy)
    point(w + dx, h + dy)
    point(w + dx, h + dy)
    point(w - dx, h - dy)
    point(u - dx, v - dy)
  }
  for (let i = 0; i < 8; i++) {
    const t = (tau * i) / 8
    const r = i % 2 ? 0.53 : 1
    const tipX = sin(t) * r,
      tipY = cos(t) * r
    stroke(0.21 * sin(t - 0.39), 0.21 * cos(t - 0.39), tipX, tipY, pearl, 0.035)
    stroke(0.21 * sin(t + 0.39), 0.21 * cos(t + 0.39), tipX, tipY, aqua, 0.035)
  }
  if (full) {
    for (let i = 0; i < 13; i++) {
      const t = ((i + 1.5) * tau) / 16,
        b = t + tau / 16
      stroke(0.84 * sin(t), 0.84 * cos(t), 0.84 * sin(b), 0.84 * cos(b), aqua, 0.026)
    }
  }
}

export function spellEffects(scene, texture, low = false) {
  const dust = stream(scene, low ? 1100 : 2100, texture)
  const bands = stream(scene, low ? 9000 : 16800)
  const put = bands.put,
    light = dust.put
  const flowers = garden(scene, low, light, put)
  const random = prng(3209)
  const active = []
  function emit(kind, x, y, z, yaw = 0) {
    if (!Object.hasOwn(lifetime, kind)) return
    let count = 0
    for (let i = active.length - 1; i >= 0; i--) {
      if (active[i].kind === kind && ++count >= capacity[kind]) active.splice(i, 1)
    }
    const effect = { kind, x, y, z, yaw, age: 0 }
    if (kind === 'bloom') plantPatch(effect, low, random)
    active.push(effect)
  }

  // Draw one continuous tapered silk ribbon. The cross section is sloped,
  // so the glimmer remains visible from the ground as well as from flight.
  function ribbon(e, n, color, power, path) {
    let px, py, pz, pw, pu, pv
    for (let i = 0; i <= n; i++) {
      const [angle, r, height, width] = path(i / n)
      const u = sin(angle),
        v = -cos(angle)
      const x = e.x + r * u,
        y = e.y + height,
        z = e.z + r * v
      if (i) {
        put(px, py, pz, color, power)
        put(px + pu, py + pw, pz + pv, color, power * 0.35)
        put(x, y, z, color, power)
        put(x, y, z, color, power)
        put(px + pu, py + pw, pz + pv, color, power * 0.35)
        put(x + u * width, y + width, z + v * width, color, power * 0.35)
      }
      px = x
      py = y
      pz = z
      pw = width
      pu = u * width
      pv = v * width
    }
  }

  function nova(e) {
    const t = e.age / lifetime.nova
    const r = 22 * (1 - (1 - Math.min(1, t * 1.12)) ** 1.72)
    const power = ease(0.012, 0.11, t) * (1 - ease(0.62, 1, t))
    if (power === 0) return
    const n = low ? 80 : 144
    for (let j = 0; j < 3; j++) {
      ribbon(e, n, j === 1 ? gold : aqua, power * (j ? 0.85 : 2.5), (u) => [
        u * tau,
        r * (1 - 0.024 * j),
        0.36 + j * 0.16 + 0.13 * sin(8 * tau * u - 7 * t),
        j ? 0.037 : 0.076,
      ])
    }
    const symbols = low ? 12 : 20
    for (let i = 0; i < symbols; i++) {
      const a = e.yaw + (tau * i) / symbols + t * 0.24
      const x = e.x + r * sin(a),
        z = e.z - r * cos(a)
      const y = e.y + 1.37 + 0.23 * sin(9 * t + i * 3)
      const size = Math.min(0.84, r * 0.07) * (i % 2 ? 0.61 : 1)
      glyph(put, x, y, z, a, size, power * 2.1, i % 2 === 0)
      light(x, y, z, aqua, 6 * power)
    }
    for (let i = 0; i < n * 2; i++) {
      const a = i * 2.39996 + 0.09 * t
      const phase = (i * 0.754877 + t * 1.33) % 1
      const d = r * (1 - 0.21 * phase)
      light(
        e.x + sin(a) * d,
        e.y + 0.17 + phase * (1.78 + 0.94 * sin(37 * i)),
        e.z - cos(a) * d,
        i % 4 ? aqua : pearl,
        7 * power * sin(phase * Math.PI),
      )
    }
  }

  function spiral(e) {
    const prize = e.kind === 'collect'
    const t = e.age / lifetime[e.kind]
    const fade = (1 - ease(0.32, 1, t)) * ease(0, 0.055, t)
    const spread = prize ? 0.35 + 0.96 * t : 1.6 + 1.7 * t
    const lift = prize ? t * 2.3 - 0.46 : 0.17
    for (let j = 0; j < 4; j++) {
      const color = j % 2 && !prize ? aqua : gold
      const angle = e.yaw + t * 6 + (j * tau) / 4
      const height = prize ? 1.55 : 2.92
      ribbon(e, low ? 24 : 48, color, (prize ? 1.75 : 0.83) * fade, (u) => [
        angle + u * 3.4,
        spread * (1 - 0.49 * u),
        lift + height * u + 0.19 * sin(8 * u + j),
        0.016 * sin(Math.PI * u),
      ])
      for (let i = 0; i < (low ? 20 : 40); i++) {
        const u = (i * 0.618 + t * 0.47) % 1
        const a = angle + 3.4 * u - 0.34 * cos(i * 32)
        const r = spread * (1 - 0.49 * u + 0.24 * sin(i * 48 + j))
        light(
          e.x + r * sin(a),
          e.y + lift + height * u + 0.42 * sin(i * 72),
          e.z - r * cos(a),
          color,
          (1.7 + 1.4 * cos(t * 18 + i)) * fade,
        )
      }
    }
    if (prize) {
      glyph(put, e.x, e.y + lift + 0.75, e.z, e.yaw, 0.62 * fade, 1.5 * fade, true)
      light(e.x, e.y + lift + 0.75, e.z, pearl, 9 * fade)
    }
  }

  function update(time, dt, p) {
    flowers.begin()
    dust.begin()
    bands.begin()
    for (let i = active.length - 1; i >= 0; i--) {
      const e = active[i]
      e.age += dt
      if (e.age >= lifetime[e.kind]) {
        active.splice(i, 1)
        continue
      }
      if (p && Math.hypot(p.x - e.x, p.z - e.z) > 106) continue
      if (e.kind === 'bloom') flowers.draw(e, time)
      else if (e.kind === 'nova') nova(e)
      else spiral(e)
    }
    flowers.finish()
    dust.finish()
    bands.finish()
  }
  return { emit, update }
}
