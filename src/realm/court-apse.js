import * as T from 'three'
import { masonry } from './citadel-mesh.js'

const { cos, sin, PI } = Math
const circle = PI * 2
const ivory = 0xead2ad,
  gold = 0xeeb261,
  bronze = 0x955432,
  pearl = 0xffe8ae,
  navy = 0x162c51,
  midnight = 0x0c192e
const signs = [-1, 1]

// A blued-steel lance with a gilded edge and counterweight. Keep the entire
// piece on one pivot so the moving hands still cost one draw each.
export function pointer(length) {
  const { panel, build } = masonry({
    hand: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  })
  const g = new T.Group()
  const plate = (tint, ...points) => panel('hand', tint, ...points)
  const w = length < 3 ? 0.175 : 0.128
  for (const sign of signs) {
    const edge = sign * w
    const tip = [0, length, 0],
      foot = [0, -0.48, 0]
    const shoulder = [edge, length * 0.73, 0],
      waist = [edge * 0.52, 0.55, 0]
    plate(sign < 0 ? midnight : navy, tip, shoulder, waist, foot)
    const outer = [edge * 1.23, length * 0.73, 0]
    plate(bronze, tip, outer, shoulder)
    plate(bronze, outer, [edge * 0.65, 0.55, 0], waist, shoulder)
    plate(navy, [0, -0.83, -0.002], [edge * 0.98, -0.53, -0.002], [0, -0.22, -0.002])
  }
  plate(
    0xd1964c,
    [0, length * 0.9, 0.003],
    [-0.036, length * 0.73, 0.003],
    [0, length * 0.31, 0.003],
    [0.036, length * 0.73, 0.003],
  )
  plate(gold, [0, -0.657, 0.003], [-0.044, -0.53, 0.003], [0, -0.403, 0.003], [0.044, -0.53, 0.003])
  build(g)
  const mesh = g.children[0]
  mesh.removeFromParent()
  return mesh
}

// Recessed concentric profiles close the void between the dial and the
// wall. The two external beads and hour studs are fitted by court-decor.
export function clockwork({ low, north, panel, block, lathe, strip, glow }) {
  const n = low ? 48 : 72
  const polar = (i, r, d) => north(cos((i * circle) / n) * r, 9.05 + sin((i * circle) / n) * r, d)
  function band(i, r, d, r2, d2, m, c) {
    panel(m, c, polar(i, r, d), polar(i, r2, d2), polar(i + 1, r2, d2), polar(i + 1, r, d))
  }
  for (let i = 0; i < n; i++) {
    band(i, 5.32, 0.21, 5.33, 0.42, 'trim', midnight)
    band(i, 5.33, 0.42, 5.41, 0.56, 'brass', gold)
    band(i, 5.41, 0.56, 5.78, 0.58, 'trim', i % 2 ? navy : 0x203759)
    band(i, 5.78, 0.58, 5.91, 0.66, 'trim', ivory)
    band(i, 5.91, 0.66, 5.95, 0.59, 'brass', gold)
    band(i, 5.95, 0.59, 6.07, 0.36, 'trim', 0xc2ae92)
    band(i, 6.07, 0.36, 6.07, -0.01, 'trim', midnight)
    if (!low) band(i, 5.44, 0.569, 5.48, 0.575, 'brass', bronze)
  }
  // The central axle carries both moving hands without painting over the
  // starburst. Its front jewel catches the same light as the dial.
  const hub = (i, r, d) => polar((i * n) / 16, r, d)
  for (let i = 0; i < 16; i++) {
    panel(
      'brass',
      bronze,
      hub(i, 0.104, 0.22),
      hub(i + 1, 0.104, 0.22),
      hub(i + 1, 0.104, 0.613),
      hub(i, 0.104, 0.613),
    )
    panel(
      'brass',
      bronze,
      hub(i, 0.104, 0.613),
      hub(i + 1, 0.104, 0.613),
      hub(i + 1, 0.27, 0.615),
      hub(i, 0.27, 0.615),
    )
    panel(
      'brass',
      gold,
      hub(i, 0.27, 0.615),
      hub(i + 1, 0.27, 0.615),
      hub(i + 1, 0.208, 0.69),
      hub(i, 0.208, 0.69),
    )
    panel(
      'glow',
      i % 2 ? pearl : gold,
      hub(i, 0.208, 0.69),
      hub(i + 1, 0.208, 0.69),
      north(0, 9.05, 0.806),
    )
  }
  // The marble shelf turns into the sill of two fluted buttresses. Each
  // shaft meets the lower quarter of the rose instead of ending in space.
  for (const [h, w, tint, m, d] of [
    [0.16, 0.27, navy, 'trim', 0.49],
    [0.286, 0.045, gold, 'brass', 0.51],
    [2.93, 0.088, bronze, 'brass', 0.45],
    [3.036, 0.135, ivory, 'trim', 0.48],
    [3.125, 0.037, gold, 'brass', 0.52],
  ]) {
    block(north, m, tint, 0, h, d * 0.5, 11.67, w, d)
  }
  for (const s of signs) {
    const x = s * 5.62
    block(north, 'trim', ivory, x, 3.5, 0.22, 0.45, 7, 0.43)
    for (const [y, h, w, tint] of [
      [0.51, 0.86, 0.67, navy],
      [1, 0.15, 0.61, gold],
      [3, 0.26, 0.56, ivory],
      [6.3, 0.152, 0.63, gold],
      [6.56, 0.38, 0.59, navy],
    ]) {
      block(north, 'trim', tint, x, y, 0.25, w, h, 0.49)
    }
    for (const a of signs) strip(north, 'brass', bronze, x + a * 0.123, 1, 0.458, 0.04, 5.32)
    // A pair of inset spandrels under the circular reveal.
    for (let i = 0; i <= n / 6; i++) {
      const foot = (k) => polar(0.75 * n + s * k, 6.05, 0.267)
      const a = foot(i),
        b = foot(i + 1)
      panel('trim', navy, a, b, [b[0], 3.13, b[2]], [a[0], 3.13, a[2]])
      band(0.75 * n + (s < 0 ? -1 - i : i), 6.072, 0.284, 6.135, 0.27, 'brass', gold)
    }
    // Graduated organ-pipe tracery fills the triangular casing. Each pipe
    // meets the arc directly, even when the ring uses fewer facets.
    for (let i = 0; i < 8; i++) {
      const u = 2.08 + i * 0.413
      const top = 9.05 - Math.sqrt(6.03 ** 2 - u * u)
      const h = top - 3.11
      strip(north, 'trim', 0x37537a, s * u, 3.11, 0.275, 0.346, h, 0.42, 1.14)
      strip(north, 'brass', gold, s * u, 3.11, 0.291, 0.043, h, 0.7, 1.06)
      if (h > 0.82) {
        const y = 3.11 + h * 0.42
        const gem = (dx, dy, d = 0.304) => north(s * u + dx, y + dy, d)
        panel('brass', gold, gem(-0.104, 0), gem(0, -0.33), gem(0.104, 0), gem(0, 0.33))
        panel(
          'glow',
          0xb4e6ff,
          gem(-0.042, 0, 0.325),
          gem(0, -0.157, 0.325),
          gem(0.042, 0, 0.325),
          gem(0, 0.157, 0.325),
        )
      }
    }
  }
  for (const x of [-2.52, -1.5, -0.5, 0.5, 1.5, 2.52]) {
    block(north, 'trim', ivory, x, 1.56, 0.324, 0.082, 2.6, 0.177)
    strip(north, 'brass', gold, x, 0.26, 0.419, 0.027, 2.61)
  }
  glow(north, 0, 4.1, 0.79, 3.11, 0x6cb6ff, 0.112)
  instrumentSeat(low, panel, lathe)
}

function instrumentSeat(low, panel, lathe) {
  // The sun and mobile rings are animated by court-people. This fixed
  // saddle connects the bottom of the brass meridian to its navy stem.
  lathe(0, 0, -13, low ? 12 : 20, [
    [0.731, 0.274],
    [0.781, 0.274, 'brass', gold],
    [0.838, 0.173, 'trim', navy],
    [0.91, 0.173, 'trim', navy],
    [0.946, 0.254, 'brass', gold],
    [0.981, 0.228, 'brass', bronze],
    [0.981, 0, 'trim', midnight],
  ])
  const n = low ? 36 : 48
  const floor = (i, r, h) => [cos((i * circle) / n) * r, h, -13 + sin((i * circle) / n) * r]
  for (let i = 0; i < n; i++) {
    const belt = (r, h, r2, h2, m, c) =>
      panel(m, c, floor(i, r, h), floor(i + 1, r, h), floor(i + 1, r2, h2), floor(i, r2, h2))
    belt(1.21, 0.064, 1.284, 0.045, 'brass', gold)
    belt(1.284, 0.045, 1.299, 0.009, 'trim', midnight)
    belt(1.299, 0.009, 1.78, 0.009, 'trim', navy)
    belt(1.78, 0.009, 1.82, 0.009, 'brass', gold)
    const major = i % (n / 12) === 0
    panel(
      'brass',
      major ? pearl : gold,
      floor(i, 1.31, 0.013),
      floor(i + 0.24, 1.48, 0.013),
      floor(i, major ? 1.746 : 1.55, 0.013),
      floor(i - 0.24, 1.48, 0.013),
    )
  }
}
