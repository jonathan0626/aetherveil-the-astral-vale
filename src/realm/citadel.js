import * as T from 'three'
import { frame, masonry } from './citadel-mesh.js'
import { palaceFinishes } from './citadel-finishes.js'

const pi = Math.PI
const limestone = 0xd6c9b1,
  marble = 0xf3e7d0,
  granite = 0x756f70
const gold = 0xe9b561,
  slate = 0x405e78,
  lead = 0x172d4e,
  bright = 0xffda89
const origin = frame(0, 0, 0)

// The Astral Court. Y dimensions are relative to the terrace. All collision
// extents returned to the controller use absolute world coordinates.
export function createCitadel(scene, { low = false } = {}) {
  const root = new T.Group()
  root.name = 'The Astral Court'
  root.position.y = 8
  scene.add(root)
  const solids = [],
    lintels = []
  const materials = palaceFinishes(low)
  const { panel, spandrel, block, lathe, build } = masonry(materials)
  const solid = (x, z, r, h) => solids.push({ x, z, r, top: h + 8 })
  const box = (...args) => block(origin, ...args)
  const halos = []
  const hands = []
  const halo = (point, size, color = 0xff9c37) => halos.push({ point, size, color })

  function wall(x, z, w, d, h) {
    // Large overlapping cores catch landings on roofs. Narrow cylinders
    // follow the perimeter so a walking camera cannot cut through corners.
    const r = Math.min(w, d) / 2
    const n = Math.max(1, Math.ceil(Math.abs(w - d) / r))
    for (let i = 0; i <= n; i++) {
      solid(x + (w - 2 * r) * (i / n - 0.5), z + (d - 2 * r) * (i / n - 0.5), r, h)
    }
    const a = w / 2 - 1,
      b = d / 2 - 1
    for (const sign of [-1, 1]) {
      const nx = Math.ceil((2 * a) / 1.56),
        nz = Math.ceil((2 * b) / 1.56)
      for (let i = 0; i <= nx; i++) solid(x + a * ((2 * i) / nx - 1), z + sign * b, 1.17, h)
      for (let i = 1; i < nz; i++) solid(x + sign * a, z + b * ((2 * i) / nz - 1), 1.17, h)
    }
  }
  function ring(p, mat, tint, r1, r2, depth, steps = 48) {
    const at = (r, i) =>
      p(r * Math.cos((i * 2 * pi) / steps), r * Math.sin((i * 2 * pi) / steps), depth)
    for (let i = 0; i < steps; i++) {
      if (r1) panel(mat, tint, at(r1, i), at(r2, i), at(r2, i + 1), at(r1, i + 1))
      else panel(mat, tint, at(0, i), at(r2, i), at(r2, i + 1))
    }
  }

  // The rose is cut into concentric layers. Real depth keeps the tracery
  // and illuminated hands distinct when seen from the sides of the court.
  function rose(x, y, z, r) {
    const p = (u, v, d) => [x + u * r, y + v * r, z + d * r]
    // Carved radial surround and a deep shadow rebate for the dial.
    for (let i = 0; i < 48; i++) {
      const edge = (n, k, d) => p(k * Math.cos((n * pi) / 24), k * Math.sin((n * pi) / 24), d)
      const relief = i % 4 ? 0.071 : 0.105
      const outer = i % 4 ? 1.135 : 1.189
      const slab = (material, tint, lo, hi, z0, z1) =>
        panel(
          material,
          tint,
          edge(i, lo, z0),
          edge(i, hi, z1),
          edge(i + 1, hi, z1),
          edge(i + 1, lo, z0),
          0.25,
          0.28,
        )
      slab('trim', granite, 1.02, 1.06, 0.026, relief)
      slab('trim', i % 4 ? limestone : marble, 1.06, outer, relief, relief)
      slab('trim', granite, outer, outer + 0.024, relief, -0.013)
      if (i % 4 === 0) slab('brass', gold, 1.097, 1.139, relief + 0.003, relief + 0.003)
    }
    ring(p, 'trim', granite, 0, 1.08, 0.015)
    ring(p, 'brass', gold, 0.94, 1.02, 0.04)
    ring(p, 'glow', 0xe1b165, 0.9, 0.94, 0.055)
    ring(p, 'glow', 0x182942, 0, 0.9, 0.06)
    ring(p, 'brass', gold, 0.73, 0.76, 0.068)
    ring(p, 'glow', 0xffc057, 0.67, 0.69, 0.076)
    for (let i = 0; i < 48; i++) {
      const a = (pi * i) / 24
      const c = Math.cos(a),
        s = Math.sin(a)
      const polar = (u, v, d) => p(c * u - s * v, s * u + c * v, d)
      const w = i % 4 ? 0.009 : 0.022
      panel(
        'glow',
        bright,
        polar(0.83, -w, 0.08),
        polar(0.875, -w, 0.08),
        polar(0.875, w, 0.08),
        polar(0.83, w, 0.08),
      )
      if (i % 4) continue
      const o = (u, v, d) => polar(0.425 + u * 0.23, v * 0.104, d)
      ring(o, 'glow', i % 8 ? 0x589ab1 : 0x437996, 0, 1, 0.086, 16)
      ring(o, 'brass', gold, 0.82, 1, 0.094, 16)
      panel(
        'glow',
        0xffcc6b,
        polar(0.14, 0, 0.1),
        polar(0.42, -0.033, 0.1),
        polar(0.64, 0, 0.1),
        polar(0.42, 0.033, 0.1),
      )
    }
    ring(p, 'glow', 0xffd982, 0, 0.21, 0.11)
    for (const [a, h, rate] of [
      [2.52, 0.54, 1],
      [0.91, 0.78, 12],
    ]) {
      const geo = new T.BufferGeometry()
      const vertices = [-0.12, 0, 0, h * 0.56, -0.065, 0, h, 0, 0, h * 0.56, 0.065, 0]
      geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      geo.setIndex([0, 1, 2, 0, 2, 3])
      const hand = new T.Mesh(geo, new T.MeshBasicMaterial({ color: lead }))
      hand.position.set(...p(0, 0, 0.12 + 0.001 * rate))
      hand.scale.setScalar(r)
      hand.rotation.z = a
      hands.push({ hand, a, rate })
      root.add(hand)
    }
    ring(p, 'glow', 0xfff7ce, 0, 0.064, 0.14, 16)
    halo(p(0, 0, 0.15), r * 2.8, 0x4ccfff)
  }

  let count = 0
  function lancet(p, x, y, z, w, h, sill = true) {
    // Recessed unlit rooms break up the regular pattern of lit windows.
    const light = (++count * 31) % 19
    const lum = light < 3 ? 0.041 : light < 8 ? 0.24 + light * 0.067 : 0.86 + light * 0.077
    const a = w / 2
    panel(
      'glass',
      light % 3 ? 0xffebcb : 0xffcda8,
      p(x - a, y, z),
      p(x + a, y, z),
      p(x + a, y + h, z),
      p(x - a, y + h, z),
      1,
      1,
      lum * 0.67,
      lum,
    )
    if (sill) block(p, 'trim', marble, x, y - 0.14, z, w * 1.2, 0.16, 0.34)
    if (lum > 1 && h > 2.9) halo(p(x, y + h * 0.45, z + 0.08), h * 1.16)
    if (h < 4) return
    // Splayed reveals give tall windows a shadow line at grazing angles.
    for (const side of [-1, 1]) {
      const point = (t, r, d) =>
        p(
          x + side * (a * 0.96 + r) * (1 - t * t),
          y + h * (0.646 + 0.37 * t - 0.029 * t * t) + r * t,
          z + d,
        )
      const border = (a, b, c, d) =>
        panel('trim', marble, ...(side > 0 ? [a, b, c, d] : [d, c, b, a]), 0.27, 0.3)
      border(
        p(x + side * a * 0.96, y, z),
        p(x + side * (a * 0.96 + 0.12), y, z + 0.125),
        point(0, 0.12, 0.125),
        point(0, 0, 0),
      )
      for (let i = 0; i < 7; i++) {
        const t = i / 7,
          u = (i + 1) / 7
        border(point(t, 0, 0), point(t, 0.12, 0.125), point(u, 0.12, 0.125), point(u, 0, 0))
        border(
          point(t, 0.12, 0.125),
          point(t, 0.17, -0.023),
          point(u, 0.17, -0.023),
          point(u, 0.12, 0.125),
        )
      }
    }
  }

  // Each arch has a recessed intrados and two rings of dressed voussoirs.
  function arch(p, r, spring, rise, depth, height) {
    const segments = low ? 12 : 20
    function point(i, offset, d) {
      const t = i / segments
      return p(-(r + offset) * Math.cos(t * pi), spring + (rise + offset) * Math.sin(t * pi), d)
    }
    for (let i = 0; i < segments; i++) {
      const top = (j, d) => p(-r * Math.cos((j * pi) / segments), height, d)
      const a = point(i, 0, 0),
        b = point(i + 1, 0, 0)
      const c = point(i + 1, 0, -depth),
        e = point(i, 0, -depth)
      spandrel(limestone, a, b, top(i + 1, 0), top(i, 0))
      spandrel(limestone, c, e, top(i, -depth), top(i + 1, -depth))
      panel('stone', granite, a, e, c, b, depth / 5, 0.16)
      const outer = i === segments / 2 || i === segments / 2 - 1 ? 0.72 : 0.52
      panel(
        'trim',
        marble,
        point(i, outer, 0.07),
        point(i + 1, outer, 0.07),
        point(i + 1, outer + 0.08, -0.012),
        point(i, outer + 0.08, -0.012),
      )
      if (r > 3) {
        // Three recessed bands cross the tunnel vault.
        for (const d of [-0.2, -depth * 0.5, -depth + 0.2]) {
          panel(
            'trim',
            limestone,
            point(i, -0.11, d + 0.18),
            point(i, -0.11, d - 0.18),
            point(i + 1, -0.11, d - 0.18),
            point(i + 1, -0.11, d + 0.18),
          )
          panel(
            'brass',
            gold,
            point(i, -0.11, d + 0.18),
            point(i + 1, -0.11, d + 0.18),
            point(i + 1, 0, d + 0.18),
            point(i, 0, d + 0.18),
          )
        }
      }
      panel(
        'trim',
        i % 2 ? limestone : marble,
        point(i, 0, 0.07),
        point(i + 1, 0, 0.07),
        point(i + 1, outer, 0.07),
        point(i, outer, 0.07),
      )
      panel(
        'brass',
        gold,
        point(i, 0.1, 0.1),
        point(i + 1, 0.1, 0.1),
        point(i + 1, 0.16, 0.1),
        point(i, 0.16, 0.1),
      )
    }
  }

  function spire(x, y, z, r, h, sideCount = 12) {
    // Flaring bell eaves flatten before meeting the steep slate shaft.
    lathe(x, y, z, sideCount, [
      [0, 0],
      [0, r, 'trim', lead],
      [0.012 * h, r, 'brass', gold],
      [0.031 * h, 0.991 * r, 'trim', lead],
      [0.043 * h, 0.99 * r, 'brass', gold],
      [0.14 * h, r * 0.73, 'roof', slate],
      [0.32 * h, 0.53 * r, 'roof', slate],
      [0.329 * h, 0.552 * r, 'trim', lead],
      [0.335 * h, 0.546 * r, 'brass', gold],
      [0.78 * h, r * 0.116, 'roof', slate],
      [0.79 * h, r * 0.145, 'trim', granite],
      [0.82 * h, 0.085 * r, 'brass', gold],
      [0.86 * h, 0.124 * r, 'brass', gold],
      [0.89 * h, 0.058 * r, 'brass', gold],
      [h, 0, 'brass', gold],
    ])
    if (r > 2.5) {
      // Narrow standing seams along the roofline.
      for (let i = 0; i < sideCount; i++) {
        const a = (2 * pi * (i - 0.5)) / sideCount
        const p = frame(x, y, z, a)
        panel(
          'brass',
          0xb78c57,
          p(-0.045, h * 0.335, r * 0.55),
          p(0.045, h * 0.335, r * 0.55),
          p(0.025, h * 0.78, r * 0.122),
          p(-0.025, h * 0.78, r * 0.122),
        )
      }
      halo([x, y + h * 0.86, z], r * 0.8)
    }
  }

  function tower(x, z, r, h, crown, accent = false) {
    const n = r < 3 ? 10 : 16
    const eave = h - 5
    const f = Math.cos(pi / n)
    solid(x, z, r * 1.13, 2)
    solid(x, z, r, h)
    solids.push({ x, z, r: r * 1.19, bottom: 8 + eave - 0.5, top: 8 + h + 0.05 * crown })
    solid(x, z, r * 0.62, h + crown * 0.48)
    solid(x, z, r * 0.21, h + crown * 0.92)
    lathe(x, 0, z, n, [
      [-1, 1.13 * r],
      [1.5, r * 1.13, 'stone', granite],
      [2.1, r, 'trim', limestone],
      [eave - 0.5, r, 'stone', limestone],
      [eave, r * 1.13, 'trim', granite],
      [eave + 0.24, r * 1.14, 'trim', marble],
      [h - 1, r * 1.14, 'stone', limestone],
      [h - 0.83, r * 1.16, 'brass', gold],
      [h - 0.32, r * 1.22, 'trim', granite],
      [h, r * 1.22, 'trim', marble],
    ])
    const step = r < 3 ? 2 : 1
    const span = 2 * r * Math.sin(pi / n)
    for (let i = 0; i < n; i += step) {
      const p = frame(x, 0, z, (i * 2 * pi) / n)
      lancet(p, 0, eave + 0.52, r * 1.14 * f + 0.022, span * 0.8, 3.0, false)
      if (!low || !(i % 2)) {
        block(
          p,
          'trim',
          limestone,
          span * 0.52,
          eave - 0.54,
          r * f + 0.07,
          0.23,
          0.69,
          0.19,
          0.47,
          0.74,
        )
        block(p, 'trim', marble, span * 0.52, h - 1.06, r * 1.14 * f, 0.29, 0.67, 0.24, 0.43, 0.63)
      }
      if (i % 2) continue
      for (let level = eave - 4; level > 2; level -= 6) {
        lancet(p, 0, level, r * f + 0.025, span * 0.67, 2.95, !low)
      }
      if (r > 3) block(p, 'stone', limestone, span * 0.49, 0, r * f - 0.07, 0.4, eave - 0.45, 0.46)
    }
    spire(x, h, z, r * 1.32, crown, n)
    if (accent) {
      for (let i = 0; i < 4; i++) {
        const a = 0.8 + (i * pi) / 2
        const tx = x + Math.cos(a) * r,
          tz = z + Math.sin(a) * r
        lathe(tx, h - 8, tz, 8, [
          [0, 0],
          [2.4, 1.03, 'trim', granite],
          [8.4, 1.03, 'stone', marble],
        ])
        spire(tx, h + 0.4, tz, 1.42, 7, 8)
      }
    }
  }

  function banner(p, x, y, z, w, h) {
    block(p, 'brass', gold, x, y, z, w + 0.46, 0.105, 0.12)
    for (const s of [-1, 1]) {
      block(p, 'brass', gold, x + s * w * 0.41, y, z - 0.42, 0.1, 0.105, 0.87)
      const at = (u, v, d = 0) => p(x + (s * u * w) / 2, y - v * h, z + d)
      for (let i = 0; i < 6; i++) {
        const a = i / 6,
          b = (i + 1) / 6
        const fold = (u) => Math.sin(u * 3 * pi) * w * 0.033
        const hem = (u) => 1 - u * 0.13
        panel(
          'cloth',
          i === 5 ? gold : 0x253955,
          at(a, 0, fold(a)),
          at(b, 0, fold(b)),
          at(b, hem(b), fold(b)),
          at(a, hem(a), fold(a)),
        )
      }
      panel(
        'cloth',
        gold,
        at(0, 0.14, w * 0.05),
        at(0.57, 0.42, w * 0.05),
        at(0, 0.73, w * 0.05),
        at(0.19, 0.43, w * 0.05),
      )
      for (let j = 0; j < 4; j++) {
        const v = 0.26 + j * 0.114
        panel(
          'cloth',
          gold,
          at(0.51, v, 0.062 * w),
          at(0.71, v + 0.07, 0.062 * w),
          at(0.66, v - 0.02, 0.062 * w),
        )
      }
      for (const v of [0.02, 0.79, 0.82]) {
        const tip = v < 0.1 ? 0 : 0.085
        panel(
          'cloth',
          gold,
          at(0, v + tip, w * 0.047),
          at(0.87, v, w * 0.047),
          at(0.87, v + 0.007, w * 0.047),
          at(0, v + tip + 0.007, w * 0.047),
        )
      }
    }
  }

  function column(x, z, h, r) {
    lathe(x, 0, z, 10, [
      [0, r * 1.45],
      [0.26, r * 1.45, 'trim', granite],
      [0.44, r * 1.18, 'trim', marble],
      [0.51, r * 1.18, 'brass', gold],
      [0.59, r, 'trim', limestone],
      [h - 0.55, 0.86 * r, 'stone', marble],
      [h - 0.49, 1.18 * r, 'trim', granite],
      [h - 0.42, 1.21 * r, 'brass', gold],
      [h - 0.25, 1.38 * r, 'trim', limestone],
      [h, 1.38 * r, 'trim', marble],
      [h, 0, 'trim', marble],
    ])
  }

  function sconce(x, y, z) {
    box('brass', gold, x, y - 0.33, z - 0.41, 0.13, 0.09, 0.91)
    lathe(x, y, z, 6, [
      [-0.61, 0],
      [-0.31, 0.23, 'brass', gold],
      [-0.23, 0.18, 'trim', lead],
      [0.38, 0.28, 'glow', 0xffde85, 3],
      [0.45, 0.33, 'brass', gold],
      [0.64, 0.07, 'trim', lead],
      [0.81, 0, 'brass', gold],
    ])
    for (let i = 0; i < 6; i++) {
      const p = frame(x, y, z, ((i + 0.5) * pi) / 3)
      panel(
        'brass',
        gold,
        p(-0.022, -0.31, 0.2),
        p(0.022, -0.31, 0.2),
        p(0.026, 0.45, 0.31),
        p(-0.026, 0.45, 0.31),
      )
    }
    halo([x, y, z + 0.33], 3.1)
  }

  function portal(center) {
    panel(
      'door',
      0xffffff,
      center(-3.85, 0, 0.08),
      center(3.85, 0, 0.08),
      center(3.85, 10.8, 0.08),
      center(-3.85, 10.8, 0.08),
    )
    block(center, 'trim', marble, 0, 0, 0.52, 8.5, 0.19, 1.15)
    for (const s of [-1, 1]) {
      block(center, 'stone', limestone, s * 3.93, 0, 0.42, 0.74, 7.03, 0.82)
      column(s * 3.94, -97.1, 7.03, 0.36)
      sconce(s * 3.94, 3.07, -96.3)
      solid(s * 3.94, -97.15, 0.66, 7)
      // Black iron straps, brass rivets and ring pulls stand off the oak.
      for (const y of [0.98, 4.54, 8.03]) {
        block(center, 'trim', 0x3b3030, s * 1.55, y - 0.135, 0.139, 3.04, 0.28, 0.108)
        for (let i = 0; i < 8; i++)
          block(
            center,
            'brass',
            gold,
            s * (0.24 + i * 0.381),
            y - 0.044,
            0.208,
            0.087,
            0.087,
            0.036,
          )
      }
      const handle = (u, v, d) => center(s * 0.64 + u, 3.26 + v, d)
      ring(handle, 'trim', 0x3f3034, 0, 0.49, 0.118, 24)
      ring(handle, 'brass', gold, 0.451, 0.49, 0.135, 24)
      ring(handle, 'brass', gold, 0.316, 0.403, 0.272, 28)
      ring(handle, 'trim', granite, 0.294, 0.316, 0.27, 28)
      block(center, 'brass', gold, s * 0.64, 3.53, 0.198, 0.17, 0.247, 0.307)
      for (const y of [2.54, 6.11]) {
        const at = (a, b, d) => center(s * 1.47 + a, y + b, d)
        panel(
          'brass',
          gold,
          at(0, -0.91, 0.116),
          at(0.56, 0, 0.116),
          at(0, 0.91, 0.116),
          at(-0.56, 0, 0.116),
        )
        panel(
          'trim',
          lead,
          at(0, -0.8, 0.131),
          at(0.48, 0, 0.131),
          at(0, 0.8, 0.131),
          at(-0.48, 0, 0.131),
        )
        ring(at, 'brass', gold, 0.277, 0.333, 0.148, 24)
        ring(at, 'brass', gold, 0, 0.143, 0.152, 18)
      }
      // The pointed stone surround follows the quadratic arch of the doors.
      const at = (t, r, d) =>
        center(s * (3.56 + r) * (1 - t * t), 7.03 + (4.15 + r) * t - 0.54 * t * t, d)
      for (let i = 0; i < 12; i++) {
        const a = i / 12,
          b = (i + 1) / 12
        const slab = (mat, color, r0, r1, d0, d1) => {
          const corners = [at(a, r0, d0), at(a, r1, d1), at(b, r1, d1), at(b, r0, d0)]
          panel(mat, color, ...(s > 0 ? corners : corners.reverse()))
        }
        slab('trim', granite, 0, 0, 0.09, 0.8)
        slab('trim', i % 2 ? marble : limestone, 0, 0.77, 0.8, 0.8)
        slab('brass', gold, 0.12, 0.22, 0.85, 0.85)
        slab('trim', marble, 0.77, 0.77, 0.8, 0.03)
      }
    }
  }

  function nave() {
    const center = frame(0, 0, -98)
    wall(0, -107, 20, 18, 40)
    box('stone', limestone, 0, -0.9, -107, 20, 40.9, 18)
    for (const y of [11.5, 19.7, 37.4, 39.5]) {
      box('trim', marble, 0, y, -107, 21.4, 0.5, 19.4)
      box('trim', granite, 0, y + 0.5, -107, 20.84, 0.25, 18.84)
    }
    for (const s of [-1, 1]) {
      for (const y of [0, 1]) {
        box('trim', marble, s * 7.35, y, -107, 6.7, 0.5, 19.4)
        box('trim', granite, s * 7.35, y + 0.5, -107, 6.14, 0.25, 18.84)
      }
      block(center, 'stone', marble, s * 8.54, 0, 0.66, 1.8, 40, 1.7, 1.35, 1.3)
      solid(s * 8.54, -97.6, 1.3, 40)
      banner(center, s * 8.54, 10, 1.97, 1.68, 7.4)
      for (let i = 0; i < 3; i++) {
        lancet(center, s * (2.5 + i * 1.95), 12.75, 0.035, 1.63, 6.2)
        if (i) lancet(center, s * (3.76 + i * 1.47), 2.25, 0.035, 1.18, 6.7)
      }
      for (const side of [1, -1]) {
        const tx = s * 8.5,
          tz = -107 + side * 7.7
        box('stone', marble, tx, 35, tz, 3.65, 9.6, 3.65)
        box('trim', granite, tx, 43.9, tz, 4.11, 0.6, 4.11)
        lancet(origin, tx, 40, tz + 1.85, 1.34, 3.61)
        spire(tx, 44.5, tz, 2.98, 15)
        solid(tx, tz, 1.91, 52)
      }
    }
    for (let i = 0; i < 4; i++) {
      const p = frame(0, 0, -107, (i * pi) / 2)
      const z = i % 2 ? 10.05 : 9.05
      const at = p(0, 28.96, z)
      if (i === 0) rose(...at, 6.3)
      else for (let j = -2; j <= 2; j++) lancet(p, j * 2.75, 22, z, 2.04, 12)
    }
    portal(center)
    box('roof', slate, 0, 40, -107, 22, 5, 20, 13.2, 13.2)
    lathe(0, 44.97, -107, 16, [
      [0, 6.3],
      [3.4, 6.3, 'stone', marble],
      [3.75, 6.68, 'brass', gold],
    ])
    for (let i = 0; i < 16; i++)
      lancet(frame(0, 0, -107, (i * pi) / 8), 0, 45.4, 6.25, 1.42, 2.65, false)
    spire(0, 48.72, -107, 8.2, 22.2, 20)
    solid(0, -107, 6.5, 51)
    solid(0, -107, 3.35, 62)
    solid(0, -107, 1, 71)
    box('stone', limestone, 0, -0.5, -112, 67, 21.1, 12)
    box('trim', marble, 0, 20.5, -112, 68, 0.72, 13)
    box('roof', slate, 0, 21.2, -112, 68.8, 10.6, 14.1, 60, 0.53)
    box('brass', gold, 0, 31.8, -112, 60, 0.29, 0.46)
    wall(0, -112, 67, 12, 23)
    wall(0, -112, 58, 5, 31)
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i) < 3) continue
      for (const z of [-106, -118]) {
        const p = frame(4.35 * i, 0, z, z === -106 ? 0 : pi)
        lancet(p, 0, 13, 0.03, 2.2, 6.3)
        block(p, 'stone', marble, 2.08, 0, 0.34, 0.67, 21, 0.84)
        block(p, 'trim', marble, 0, 11.79, 0, 4.36, 0.56, 1.3)
      }
    }
  }

  function gallery(s) {
    // Seven open arches on each side of the inner garden.
    for (let i = 0; i < 8; i++) {
      const z = -74 - i * 4.4
      const x = s * 19
      const p = frame(x, 0, z, (-s * pi) / 2)
      block(p, 'stone', limestone, 0, 0, 0, 1, 7.45, 2.9)
      block(p, 'trim', granite, 0, 0, 0, 1.35, 0.47, 3.2)
      block(p, 'trim', marble, 0, 4.28, 0, 1.38, 0.32, 3.45)
      column(x - s * 1.53, z, 4.6, 0.34)
      for (const offset of [-1.26, 0, 1.26]) solid(x + offset, z, 0.77, 8.1)
      if (i === 7) continue
      arch(frame(x - s * 1.45, 0, z - 2.2, (-s * pi) / 2), 1.7, 4.6, 2, 2.9, 7.45)
    }
    box('trim', limestone, s * 19, 7.45, -89.4, 3.61, 0.44, 31.9)
    box('roof', slate, s * 19, 7.89, -89.4, 4.12, 2.2, 32.1, 0.18, 31.4)
    lintels.push({ x: s * 19, z: -89.4, w: 3.1, d: 31, bottom: 12.6, top: 18.1 })
    box('stone', limestone, s * 33, -0.6, -91, 13, 13.2, 30)
    box('trim', marble, s * 33, 12.6, -91, 14, 0.58, 31)
    box('roof', slate, s * 33, 13.18, -91, 15, 8.84, 32, 0.52, 25)
    wall(s * 33, -91, 13, 30, 17)
    wall(s * 33, -91, 5, 26, 22)
    for (let i = 0; i < 6; i++) {
      for (const a of [-1, 1]) {
        const p = frame(s * 33 + a * 6.5, 0, -78.5 - i * 4.9, (a * pi) / 2)
        lancet(p, 0, 3.14, 0.03, 2.27, 7.85)
        block(p, 'stone', marble, 2.12, 0, 0.11, 0.66, 12.6, 0.91)
      }
    }
  }

  function gate() {
    const p = frame(0, 0, -66)
    arch(p, 4.3, 6.8, 4.1, 4, 12.4)
    lintels.push({ x: 0, z: -68, w: 9.1, d: 4, bottom: 16.4, top: 21.24 })
    box('trim', marble, 0, 12.4, -68, 14, 0.52, 4.73)
    box('trim', granite, 0, 12.92, -68, 14.6, 0.32, 4.89)
    const seal = frame(0, 11.83, -65.61)
    ring(seal, 'trim', granite, 0, 0.963, 0.027)
    ring(seal, 'brass', gold, 0.763, 0.903, 0.054)
    ring(seal, 'trim', lead, 0, 0.752, 0.083)
    ring(seal, 'glow', bright, 0, 0.231, 0.129, 24)
    for (let i = 0; i < 12; i++) {
      const petal = (u, v) => {
        const a = (pi * i) / 6
        return seal(Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v, 0.145)
      }
      panel(
        'brass',
        gold,
        petal(0.146, 0),
        petal(0.293, -0.084),
        petal(i % 2 ? 0.539 : 0.722, 0),
        petal(0.293, 0.084),
      )
    }
    for (let i = -4; i <= 4; i++) box('trim', limestone, i * 1.25, 13.24, -66.2, 0.69, 0.81, 0.74)
    for (const s of [-1, 1]) {
      box('stone', limestone, s * 5.52, -0.5, -68, 2.46, 13, 4)
      column(s * 4.72, -65.99, 6.8, 0.44)
      sconce(s * 4.72, 2.41, -65.07)
      solid(s * 5.67, -68, 1.64, 13)
      for (const z of [-66.12, -69.88]) solid(s * 4.89, z, 0.72, 13)
      tower(s * 9.1, -68, 3.87, 15.7, 13.4)
      banner(p, s * 5.69, 9.69, 0.64, 1.36, 6.58)
      const mid = s * 22.8
      for (const x of [16.3, 23.62, 30.94]) {
        box('trim', granite, s * x, 8.95, -68.27, 1.45, 1.01, 1.32)
        box('trim', limestone, s * x, 9.96, -68.27, 1.49, 0.162, 1.42)
        spire(s * x, 10.12, -68.27, 0.96, 3.63, 8)
      }
      box('stone', limestone, mid, -0.8, -70, 22, 9.34, 4.2)
      box('trim', marble, mid, 8.54, -70, 22.44, 0.43, 4.68)
      box('trim', granite, mid, 8.97, -70, 22.58, 0.21, 4.98)
      wall(mid, -70, 22, 4.2, 9.4)
      for (let i = 0; i < 12; i++) {
        const x = s * (12.64 + i * 1.83)
        box('trim', limestone, x, 9.18, -68.21, 1.02, 1.13, 0.72)
        if (i % 2) lancet(origin, x, 2.71, -67.87, 1.54, 4.32)
        else {
          box('stone', marble, x, 0, -67.95, 1.22, 8.54, 1.16, 0.71, 0.93)
          box('trim', granite, x, 0.04, -67.95, 1.45, 0.62, 1.53)
          box('trim', marble, x, 0.66, -67.95, 1.45, 0.36, 1.53, 1.14, 1.14)
          box('trim', limestone, x, 7.97, -67.95, 0.76, 0.59, 0.94, 1.33, 1.64)
        }
      }
      tower(s * 36, -71, 4.46, 11.9, 11.2)
      banner(p, s * 9.1, 10.6, 2.11, 2.08, 7.52)
    }
  }

  function court() {
    box('stone', 0xb5adb3, 0, -0.3, -95, 83, 0.3, 61)
    box('stone', 0xb5adb3, 0, -0.3, -62.25, 9.5, 0.3, 4.5)
    // The dial on the pavement shares its divisions with the clock above.
    const floor = (u, v, d) => [u, d, -85 - v]
    ring(floor, 'trim', slate, 1.71, 5.81, 0.018, 72)
    ring(floor, 'brass', gold, 5.74, 5.84, 0.027, 72)
    ring(floor, 'brass', gold, 4.89, 4.93, 0.027, 72)
    ring(floor, 'brass', gold, 2.18, 2.24, 0.027, 72)
    for (let i = 0; i < 48; i++) {
      const a = (i * pi) / 24
      const p = frame(0, 0.029, -85, a)
      const span = i % 4 === 0 ? 0.07 : 0.033
      const length = i % 4 === 0 ? 0.62 : 0.24
      panel(
        'brass',
        gold,
        p(-span, 0, 5.65),
        p(span, 0, 5.65),
        p(span, 0, 5.65 - length),
        p(-span, 0, 5.65 - length),
      )
      if (i % 4) continue
      const r = i % 12 ? 3.87 : 4.74
      panel('trim', marble, p(0, 0, r), p(0.5, 0, 2.73), p(0, 0, 2.32))
      panel('brass', gold, p(0, 0, r), p(0, 0, 2.32), p(-0.5, 0, 2.73))
    }
    for (const s of [-1, 1]) {
      for (const [z, length] of [
        [-70, 20],
        [-93.71, 7.42],
      ]) {
        box('trim', granite, s * 3.47, 0.002, z, 0.44, 0.01, length)
        box('brass', gold, s * 3.47, 0.013, z, 0.083, 0.01, length)
      }
    }
  }

  court()
  nave()
  tower(-23, -105, 5.3, 31, 23, true)
  tower(23.7, -111, 5.8, 26, 20, true)
  tower(-13.7, -119, 3.7, 27.5, 15.2)
  tower(14, -120, 4.35, 36.2, 22)
  tower(-40.6, -94, 4.6, 20, 20.2)
  tower(39, -92, 5.68, 24.2, 19.3, true)
  tower(-33, -119, 4.8, 18, 14.6)
  tower(33, -122, 4.77, 19, 14.4)
  for (const s of [-1, 1]) gallery(s)
  gate()
  build(root)
  glow(root, halos)
  const breeze = { value: 0 }
  materials.cloth.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float hanger=position.z < -78.?10.:(position.z < -65.?9.69:10.6);
      float drop=max(0.,hanger-position.y)/7.;
      float phase=breeze*1.46+sign(position.x)*1.23+hanger;
      transformed.z+=drop*(.16+.14*sin(phase));
      transformed.x+=drop*.096*sin(phase*.71);
      `,
      )
  }
  // A minute passes each real second. The clock can be read from the valley.
  function update(t) {
    breeze.value = t
    for (const { hand, a, rate } of hands) hand.rotation.z = a - (rate * pi * t) / 360
  }
  return { solids, lintels, update }
}

// All warm window halos are single-pass view-facing light sprites.
function glow(root, halos) {
  const positions = [],
    sizes = [],
    colors = []
  const c = new T.Color()
  for (const { point, size, color } of halos) {
    positions.push(...point)
    sizes.push(size)
    c.set(color)
    colors.push(c.r, c.g, c.b)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  geometry.setAttribute('tint', new T.Float32BufferAttribute(colors, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { screen: { value: 600 } },
    vertexShader: `
      attribute float size;
      attribute vec3 tint;
      varying vec3 shade;
      uniform float screen;
      void main() {
        vec4 view = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(screen * size / max(1.,-view.z),1.,140.);
        shade = tint;
      }`,
    fragmentShader: `
      varying vec3 shade;
      void main() {
        float light = max(0.,1. - 2.*length(gl_PointCoord-0.5));
        gl_FragColor = vec4(shade,0.18*pow(light,2.8));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const points = new T.Points(geometry, mat)
  const size = new T.Vector2()
  points.onBeforeRender = (renderer, scene, camera) => {
    mat.uniforms.screen.value =
      (renderer.getDrawingBufferSize(size).y * camera.projectionMatrix.elements[5]) / 2
  }
  root.add(points)
}
