import { frame } from './citadel-mesh.js'
import { stalls } from './market-stalls.js'

const { sin, cos, PI } = Math
const gold = 0xe7a854,
  light = 0xffe4a9,
  bronze = 0x98552a,
  chestnut = 0x572932,
  ink = 0x26253d
const sides = [-1, 1]

// All of the pavilion, including the pendants, is batched into the village.
// No per-prop meshes, shadow maps or additional moving lights.
export function festival({ panel, block, beam, lathe, ground, solid, box, lamp, low }) {
  const front = frame(-8.18, 0, 0, PI / 2)
  const steps = low ? 16 : 28
  function face(p, u, y, d, r, n, c, mat = 'brass', ratio = 1, angle = 0) {
    const at = (i) =>
      p(
        u + sin((i * PI * 2) / n + angle) * (i % 2 ? r * ratio : r),
        y + cos((i * PI * 2) / n + angle) * (i % 2 ? r * ratio : r),
        d,
      )
    for (let i = 0; i < n; i++) panel(mat, c, p(u, y, d), at(i + 1), at(i))
  }
  function crest(p, u, y, d, r, type) {
    const tint = type === 'gem' ? 0x163c50 : type === 'herb' ? 0x651a3e : ink
    face(p, u, y, d, r * 1.22, 24, gold, 'brass', 0.75)
    face(p, u, y, d + 0.018, r * 1.045, 24, bronze)
    face(p, u, y, d + 0.03, r, 24, light, 'glow')
    face(p, u, y, d + 0.042, r * 0.926, 24, tint, 'cloth')
    if (type === 'sun') {
      face(p, u, y, d + 0.056, r * 0.91, 24, gold, 'brass', 0.46)
      face(p, u, y, d + 0.072, r * 0.83, 16, light, 'glow', 0.24)
      face(p, u, y, d + 0.1, r * 0.27, 16, 0xffac52, 'glow')
      return
    }
    // From across the square each sign is legible by silhouette alone.
    const at = (x, v, w = 0) => p(u + x * r, y + v * r, d + 0.06 + w)
    if (type === 'gem') {
      const c = at(0, -0.68),
        a = at(-0.67, 0.15),
        b = at(0.67, 0.15)
      panel('glow', 0x1683b6, a, c, b)
      panel('glow', 0x57e2eb, a, b, at(0.35, 0.49), at(-0.35, 0.49))
      panel('glow', 0x9cfdee, at(-0.27, 0.15, 0.008), at(0, -0.68, 0.008), at(0.27, 0.15, 0.008))
      panel('glow', 0xffffff, at(-0.27, 0.15, 0.008), at(0.27, 0.15, 0.008), at(0, 0.49, 0.008))
    } else {
      face(p, u, y - 0.21 * r, d + 0.064, r * 0.435, 18, 0xffd787, 'glow')
      face(p, u, y - 0.21 * r, d + 0.068, r * 0.325, 18, 0xff6d8a, 'glow')
      panel(
        'glow',
        light,
        at(-0.145, 0.06, 0.019),
        at(0.145, 0.06, 0.019),
        at(0.145, 0.45, 0.019),
        at(-0.145, 0.45, 0.019),
      )
      panel('glow', light, at(-0.237, 0.4), at(0.237, 0.4), at(0.237, 0.54), at(-0.237, 0.54))
      face(p, u - r * 0.118, y - r * 0.112, d + 0.085, r * 0.092, 8, 0xfffeeb, 'glow')
    }
  }
  function pier([x, , z], h, size = 1) {
    const bands = [
      [-0.05, 0.48],
      [0.22, 0.48, 'stone', 0xb18b69],
      [0.35, 0.41, 'brass', gold],
      [1, 0.31, 'wood', chestnut],
      [1.1, 0.34, 'brass', gold],
      [1.19, 0.22, 'brass', bronze],
      [h - 1.05, 0.22, 'wood', 0x40233c],
      [h - 0.98, 0.29, 'brass', gold],
      [h - 0.88, 0.29, 'glow', 0xffbb61],
      [h - 0.5, 0.44, 'brass', bronze],
      [h - 0.38, 0.45, 'brass', gold],
      [h, 0.28, 'wood', chestnut],
      [h + 0.125, 0.34, 'brass', gold],
      [h + 0.91, 0, 'brass', gold],
    ]
    lathe(
      x,
      0,
      z,
      low ? 8 : 12,
      bands.map(([y, r, ...rest]) => [y, r * size, ...rest]),
    )
    solid([x, 0, z], size * 0.4, h + 0.72)
  }
  function arcade(p, x, r, y, rise, hue) {
    const point = (i, w, d) =>
      p(x + (r + w) * cos((PI * i) / steps), y + (rise + w) * sin((PI * i) / steps), d)
    for (let i = 0; i < steps; i++) {
      for (const [a, b, d, c, m] of [
        [-0.23, 0.2, 0, ink, 'cloth'],
        [-0.25, -0.19, 0.034, gold, 'brass'],
        [0.14, 0.22, 0.034, gold, 'brass'],
        [-0.12, 0.07, 0.034, hue, 'cloth'],
        [-0.252, -0.229, 0.055, light, 'glow'],
      ]) {
        panel(m, c, point(i, a, d), point(i, b, d), point(i + 1, b, d), point(i + 1, a, d))
      }
      panel(
        'brass',
        bronze,
        point(i, 0.19, -0.28),
        point(i + 1, 0.19, -0.28),
        point(i + 1, 0.19, 0),
        point(i, 0.19, 0),
      )
      panel(
        'wood',
        chestnut,
        point(i, -0.218, 0),
        point(i + 1, -0.218, 0),
        point(i + 1, -0.218, -0.28),
        point(i, -0.218, -0.28),
      )
      if (i % 2 === 1)
        face(
          p,
          x + r * cos((PI * i) / steps),
          y + rise * sin((PI * i) / steps),
          0.081,
          0.089,
          4,
          light,
          'glow',
        )
    }
    for (const sign of sides) {
      const anchor = x + sign * (r - 0.14)
      // Gathered velvet with highlights baked along the pleats.
      const vertex = (i, j) => {
        const t = i / 12
        const width = [0.62, 0.28, 0.96][j]
        return p(
          anchor - sign * t * width,
          [0.46 + 0.3 * t, 2.14, y + rise * 0.73 * t][j],
          0.083 + 0.082 * cos(PI * i * 0.5),
        )
      }
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 2; j++) {
          panel(
            'cloth',
            i === 11 ? gold : hue,
            vertex(i, j),
            vertex(i + 1, j),
            vertex(i + 1, j + 1),
            vertex(i, j + 1),
            1,
            1,
            0.87 + 0.45 * sin(i * 1.57),
            1.42 + 0.68 * sin(i * 1.57),
          )
        }
      block(p, 'brass', gold, anchor - sign * 0.14, 2.11, 0.1, 0.42, 0.118, 0.178)
      face(p, anchor - sign * 0.14, 2.17, 0.23, 0.095, 4, light, 'glow')
      lamp(p(x + sign * r * 0.65, y + rise * 0.72 - 0.68, -0.09), 0.61)
      beam(
        p(x + sign * r * 0.65, y + rise * 0.72 - 0.46, -0.09),
        p(x + sign * r * 0.65, y + rise * 0.79, -0.09),
        0.028,
        gold,
        'brass',
      )
    }
  }
  for (const u of [-6.56, 0, 6.56]) pier(front(u, 0, 0), u ? 4.93 : 5.93)
  for (const s of stalls) {
    const u = -s.z
    arcade(front, u, 3.25, 3.26, 2.06, s.hue)
    crest(front, u, 5.08, 0.12, 0.65, s.id)
    box(front, u, 0, 6.42, 0.34, 4.77, 5.62)
  }
  // The rosette is mounted ahead of the central post so it stays readable
  // even when the court fills a narrow portrait display.
  crest(front, 0, 4.32, 0.49, 0.74, 'sun')
  for (const sign of sides) {
    lamp(front(sign * 0.48, 2.91, 0.55), 0.66)
    beam(front(0, 3.68, 0.29), front(sign * 0.48, 3.1, 0.55), 0.039, gold, 'brass')
    for (const u of [0, 6.56]) {
      const x = sign * u
      if (!u && sign < 0) continue
      for (const h of [1.16, 1.89, 2.37]) {
        face(front, x, h, 0.334, 0.135, 4, gold, 'brass')
        face(front, x, h, 0.343, 0.076, 4, light, 'glow')
      }
    }
    const top = (t, y) =>
      front(sign * (0.12 + t * 6.44), 6.16 - 1.5 * t - 0.54 * sin(PI * t) + y, -0.16)
    for (let i = 0; i < steps; i++) {
      const a = i / steps,
        b = (i + 1) / steps
      beam(top(a, 0), top(b, 0), 0.041, gold, 'brass')
      if (i % 2 === 0)
        panel('cloth', i % 4 ? 0xfcbb60 : 0x882146, top(a, 0), top(b, 0), top((a + b) / 2, -0.245))
    }
  }
  for (const s of sides) {
    const at = (t, dy, dx = 0) => [
      -15.6 + t * 7.38 + dx,
      9.66 - 4.28 * t - 1.46 * sin(PI * t) + dy,
      0.43 + s * (1.3 + t * 5.2),
    ]
    for (let i = 0; i < steps; i++) {
      const a = i / steps,
        b = (i + 1) / steps
      for (const [h, k, c] of [
        [-0.78, 0, 0x902344],
        [-0.78, -0.705, gold],
        [-0.11, -0.058, light],
      ]) {
        panel('cloth', c, at(a, h), at(b, h), at(b, k), at(a, k), 1, 1, 0.7, 1.22)
      }
      beam(at(a, 0.045), at(b, 0.045), 0.055, gold, 'brass')
    }
    for (let i = 1; i < 7; i++) lamp(at(i / 7, -1.04), 0.47)
  }

  // Matching gateways at both ends of the high street. Keep the axis
  // completely clear for pedestrians and the roof open for broom arrivals.
  for (const dir of sides) {
    const p = frame(0, 0, dir * 24.5, dir === 1 ? 0 : PI)
    for (const s of sides) pier(p(4.05 * s, 0, 0), 5.06, 1.18)
    arcade(p, 0, 4.05, 3.85, 2.44, 0x972349)
    for (const side of sides) {
      const f = frame(0, 0, dir * 24.5, side === 1 ? 0 : PI)
      crest(f, 0, 6.23, 0.34, 0.76, 'sun')
    }
    box(p, 0, 0, 8.1, 0.4, 5.96, 6.55)
  }
  // Festoon lights across the eaves. Sockets are suspended from the same
  // catenary as the silk pennants, well above the camera and pole tops.
  for (const side of sides) {
    const line = (i, h = 0) => {
      const t = i / 16
      return [
        -8.05 + 14.27 * t,
        6.19 + t * 0.74 - 1.23 * sin(PI * t) + h,
        side * (5.99 - 1.4 * sin(PI * t)),
      ]
    }
    for (let i = 0; i < 16; i++) {
      beam(line(i), line(i + 1), 0.036, bronze, 'brass')
      if (i % 2 === 1) {
        const s = 0.36 + 0.53 * sin((PI * i) / 16)
        beam(line(i), line(i, -s), 0.027, gold, 'brass')
        lamp(line(i, -s), 0.51 + 0.42 * sin((PI * i) / 16))
      } else
        panel('cloth', i % 4 ? 0x862544 : 0x156273, line(i - 0.5), line(i, -0.65), line(i + 0.5))
    }
  }
  // The rose is inlaid over the raised paving, with the long rays pointing
  // to the street gates. Keep the cloth border below foot height.
  for (const s of sides) {
    block(ground, 'cloth', 0x85263d, 0, 0.04, s * 13.9, 4.21, 0.012, 23.5)
    for (const i of sides)
      for (const t of [1.86, 2.02])
        block(ground, 'brass', gold, i * t, 0.055, s * 13.9, 0.062, 0.01, 23.5)
    for (let i = 0; i < 16; i++) {
      const z = s * (3.9 + i * 1.36)
      for (const x of [1.7, -1.7]) {
        panel(
          'brass',
          gold,
          [x, 0.063, z - 0.36],
          [x - 0.12, 0.063, z],
          [x, 0.063, z + 0.36],
          [x + 0.12, 0.063, z],
        )
      }
    }
  }
  const rose = frame(-0.88, 0, 0)
  const point = (i, r, y) => rose(sin((i * PI) / 24) * r, y, cos((i * PI) / 24) * r)
  for (let i = 0; i < 48; i++) {
    for (const [a, b, c] of [
      [0, 2.55, ink],
      [2.55, 2.61, gold],
      [2.61, 2.91, i % 2 ? 0xa55639 : 0x643244],
      [2.91, 3, gold],
    ]) {
      panel(
        'brass',
        c,
        point(i, a, 0.072),
        point(i, b, 0.072),
        point(i + 1, b, 0.072),
        point(i + 1, a, 0.072),
      )
    }
  }
  for (let i = 0; i < 48; i += 3) {
    const tip = point(i, i % 6 ? 1.59 : 2.49, 0.08)
    for (const s of sides)
      panel('cloth', s > 0 ? gold : light, point(0, 0, 0.08), tip, point(i + s * 1.5, 0.69, 0.08))
  }
}
