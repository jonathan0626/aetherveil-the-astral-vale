// Joinery butts up against the wall. Omit the sealed backs and the ends
// of the uprights covered by the sill and lintel, including on the towers.
export function casing(panel, p, x, y, z, w, h) {
  const at = (u, v, d) => p(x + u, y + v, z + d)
  function rail(a, b, base, top, front, wood, cap) {
    const depth = -0.21
    const lower = [at(a, base, depth), at(a, base, front), at(b, base, front), at(b, base, depth)]
    const upper = [at(a, top, depth), at(a, top, front), at(b, top, front), at(b, top, depth)]
    for (let i = 0; i < 3; i++) {
      panel(
        'wood',
        wood,
        lower[i],
        lower[i + 1],
        upper[i + 1],
        upper[i],
        i === 1 ? (b - a) / 4 : 0.08,
        (top - base) / 4,
        0.67,
        1.08,
      )
    }
    if (cap) {
      panel('wood', wood, ...upper, (b - a) / 4, 0.08)
      panel('wood', wood, ...lower.reverse(), (b - a) / 4, 0.08, 0.65, 0.65)
    }
  }
  const edge = w / 2
  for (const s of [-1, 1]) {
    const post = s * (edge + 0.045)
    rail(post - 0.051, post + 0.051, 0, h, 0.064, 0x472936, false)
  }
  rail(-edge - 0.22, edge + 0.22, -0.13, 0, 0.17, 0x935835, true)
  rail(-edge - 0.19, edge + 0.19, h, h + 0.14, 0.115, 0x492c31, true)
}

// Small stars of enamel-coloured flowers. The folded leaves and the flowers
// share attachment points, so no petals float when seen from a flying broom.
export function windowBox(panel, p, x, y, z, low) {
  const at = (u, v, d) => p(x + u, y + v, z + d)
  panel(
    'wood',
    0x31252a,
    at(-0.747, -0.048, 0.403),
    at(0.747, -0.048, 0.403),
    at(0.747, -0.048, 0.036),
    at(-0.747, -0.048, 0.036),
  )
  const phase = p(x, y, z).reduce((n, k) => n + k, 0) * 0.8
  const count = low ? 12 : 17
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + phase
    const start = (i / (count - 1) - 0.5) * 1.24
    const fall = i % 4 === 1
    const u = start + Math.cos(a) * 0.15
    const v = fall ? -0.21 : 0.12 + 0.09 * Math.sin(a * 2)
    const d = fall ? 0.55 : 0.26 + 0.123 * Math.cos(a)
    const root = at(start, -0.052, 0.24)
    const tip = at(u, v, d)
    const midX = (start + u) * 0.5,
      midZ = fall ? 0.462 : (0.24 + d) * 0.5
    const crest = at(midX, fall ? 0.014 : v * 0.73, midZ + 0.03)
    for (const s of [-1, 1]) {
      const fold = at(midX + 0.083 * s, fall ? -0.016 : v * 0.42, midZ - 0.013 * s)
      const green = s < 0 ? 0x247356 : 0x7caa5c
      panel('cloth', green, root, fold, crest, undefined, 1, 1, 0.48, 1.1)
      panel('cloth', green, crest, fold, tip, undefined, 1, 1, 1.1, 1.52)
    }
    if (fall || i % 3 !== 0) continue
    const petals = i % 2 ? 0xff8b91 : 0xffdb92
    const center = tip
    const r = 0.078 + 0.014 * Math.cos(a)
    for (let j = 0; j < 5; j++) {
      const point = (t, rate) =>
        at(
          u + r * rate * Math.cos(a + j * 1.257 + t),
          v + r * rate * Math.sin(a + j * 1.257 + t),
          d + 0.037 * rate,
        )
      panel(
        'cloth',
        petals,
        center,
        point(-0.57, 0.66),
        point(0.04, 1),
        point(0.57, 0.64),
        1,
        1,
        0.78,
        1.55,
      )
    }
    panel(
      'glow',
      0xffbd3e,
      at(u - 0.024, v, d + 0.038),
      at(u, v - 0.025, d + 0.042),
      at(u + 0.024, v, d + 0.038),
      at(u, v + 0.026, d + 0.042),
    )
  }
}

// The ridge, rafters and valance all follow the same section. Leave the two
// open sides clear of the keeper and the hanging displays.
export function awning(p, { panel, beam, block }, hue, low) {
  const timber = 0x603632,
    gold = 0xf0bc67,
    linen = 0xffe3b2
  const ribs = low ? 2 : 4
  const roof = [
    [3.1, -3.23],
    [4.028, -1.58],
    [3.438, -0.46],
    [3.147, 0.47],
  ]
  for (const s of [-1, 1]) {
    const point = ([y, d]) => p(2.13 * s, y - 0.096, d)
    for (let i = 1; i < roof.length; i++) beam(point(roof[i - 1]), point(roof[i]), 0.13, timber)
    beam(p(2.13 * s, 2.43, 0.05), p(1.51 * s, 3.072, 0.05), 0.101, timber)
    block(p, 'brass', gold, s * 1.91, 2.93, 0.23, 0.022, 0.144, 0.024)
    beam(p(2.13 * s, 2.85, -1.58), p(2.13 * s, 3.93, -1.58), 0.093, timber)
    beam(p(2.13 * s, 2.88, -2.96), p(2.13 * s, 2.88, 0.05), 0.107, timber)
  }
  block(p, 'wood', timber, 0, 3.915, -1.58, 4.82, 0.084, 0.107)
  block(p, 'wood', timber, 0, 3.016, 0.18, 4.59, 0.119, 0.186)
  // Each broad stripe bows out from a darker seam. The scallops below
  // have real depth, with a separate turned hem rather than flat triangles.
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.44,
      colored = i % 2 !== 0
    const tint = colored ? hue : linen
    const point = (u, y, z) => p(x + 0.44 * (u - 0.5), y, z)
    const swell = (t) => Math.sin(Math.PI * t)
    const crown = (j, t) => point(t, roof[j][0] + 0.041 * swell(t), roof[j][1])
    const drop = (t, k) => point(t, 2.839 - 0.154 * swell(t) + k, 0.47 + 0.052 * swell(t))
    for (let j = 0; j < ribs; j++) {
      const a = j / ribs,
        b = (j + 1) / ribs
      for (let n = 1; n < roof.length; n++) {
        const v = n === 3 ? 0.91 : 1.08
        panel(
          'cloth',
          tint,
          crown(n, a),
          crown(n, b),
          crown(n - 1, b),
          crown(n - 1, a),
          1,
          1,
          v * 0.88,
          v,
        )
      }
      panel(
        'cloth',
        tint,
        drop(a, 0.035),
        drop(b, 0.035),
        crown(3, b),
        crown(3, a),
        1,
        1,
        1.04,
        0.7,
      )
      panel('cloth', gold, drop(a, 0), drop(b, 0), drop(b, 0.035), drop(a, 0.035), 1, 1, 0.7, 1.54)
    }
    if (colored) {
      const jewel = (dy, w, h, d, c) =>
        panel('glow', c, p(x - w, dy, d), p(x, dy - h, d), p(x + w, dy, d), p(x, dy + h, d))
      jewel(2.912, 0.063, 0.102, 0.524, linen)
      jewel(2.912, 0.036, 0.066, 0.526, hue)
      jewel(2.677, 0.029, 0.061, 0.524, gold)
    }
  }
}

// A recessed arched reveal beneath the inn's first floor. Keep the centre
// open from front to back so Rowan and the key rack are visible on approach.
export function innArch(p, { panel, block, beam, box }, low) {
  const walnut = 0x492431,
    lapis = 0x263355,
    bronze = 0x986039,
    gold = 0xffcf75
  const count = low ? 14 : 24
  function arc(i, trim, depth) {
    const a = (i * Math.PI) / count
    return p(-Math.cos(a) * (1.56 + trim), 2.29 + (1.19 + trim) * Math.sin(a), depth)
  }
  for (let i = 0; i < count; i++) {
    const head = (j, z) => p(-Math.cos((j * Math.PI) / count) * 1.76, 4.04, z)
    panel(
      'wood',
      walnut,
      arc(i, 0.2, 0.16),
      arc(i + 1, 0.2, 0.16),
      head(i + 1, 0.16),
      head(i, 0.16),
      0.05,
      0.24,
      0.54,
      1.03,
    )
    panel(
      'wood',
      walnut,
      arc(i, 0, -0.17),
      head(i, -0.17),
      head(i + 1, -0.17),
      arc(i + 1, 0, -0.17),
      0.05,
      0.24,
    )
    panel(
      'wood',
      bronze,
      arc(i, 0, -0.17),
      arc(i + 1, 0, -0.17),
      arc(i + 1, 0, 0.26),
      arc(i, 0, 0.26),
      0.05,
      0.11,
    )
    panel(
      'wood',
      walnut,
      arc(i, 0.2, 0.26),
      arc(i + 1, 0.2, 0.26),
      arc(i + 1, 0.2, 0.16),
      arc(i, 0.2, 0.16),
      0.05,
      0.07,
    )
    for (const [a, b, tint, mat] of [
      [0, 0.021, gold, 'glow'],
      [0.021, 0.166, lapis, 'cloth'],
      [0.166, 0.2, gold, 'brass'],
    ]) {
      panel(mat, tint, arc(i, a, 0.26), arc(i + 1, a, 0.26), arc(i + 1, b, 0.26), arc(i, b, 0.26))
    }
    if (i % 2 === 0)
      panel(
        'glow',
        gold,
        arc(i + 0.34, 0.095, 0.265),
        arc(i + 0.5, 0.048, 0.265),
        arc(i + 0.66, 0.095, 0.265),
        arc(i + 0.5, 0.142, 0.265),
      )
  }
  for (const side of [-1, 1]) {
    const x = side * 1.76
    block(p, 'wood', walnut, x, 0, 0, 0.47, 0.37, 0.614, 0.434, 0.582)
    block(p, 'brass', bronze, x, 0.37, 0, 0.44, 0.055, 0.6)
    block(p, 'brass', gold, x, 2.245, 0, 0.425, 0.082, 0.6)
    block(p, 'wood', lapis, x, 0.425, 0.26, 0.18, 1.82, 0.025)
    beam(p(x, 3.25, 0.2), p(x, 3.25, 0.45), 0.063, bronze, 'brass')
    beam(p(x, 3.25, 0.45), p(side * 1.72, 3.176, 0.42), 0.034, gold, 'brass')
    for (const offset of [-0.083, 0.083]) {
      const a = x + offset
      panel(
        'glow',
        bronze,
        p(a - 0.008, 0.425, 0.275),
        p(a + 0.008, 0.425, 0.275),
        p(a + 0.008, 2.245, 0.275),
        p(a - 0.008, 2.245, 0.275),
      )
    }
    // Step the collision along the arch. No invisible wall below it.
    box(p, side * 1.45, 0, 0.56, 0.41, 2.54, 4)
    box(p, side * 1.765, 0, 0.34, 0.51, 0, 4)
  }
  box(p, 0, 0, 2.34, 0.41, 3.19, 4)
  // A small crescent and a star set in the keystone.
  const round = (i, r, d) =>
    p(r * Math.cos((i * Math.PI) / 10), 3.71 + r * Math.sin((i * Math.PI) / 10), d)
  const moon = (i, t) => {
    const a = (i / 16 - 0.5) * Math.PI * 1.42
    return p(
      -0.183 * Math.cos(a) + t * 0.128 * Math.sin((i * Math.PI) / 16),
      3.71 + 0.183 * Math.sin(a),
      0.311,
    )
  }
  for (let i = 0; i < 20; i++) {
    panel(
      'brass',
      gold,
      round(i, 0.258, 0.304),
      round(i, 0.293, 0.283),
      round(i + 1, 0.293, 0.283),
      round(i + 1, 0.258, 0.304),
    )
    panel('cloth', lapis, p(0, 3.71, 0.304), round(i, 0.258, 0.304), round(i + 1, 0.258, 0.304))
  }
  for (let i = 0; i < 16; i++) {
    if (i > 0) panel('glow', gold, moon(i, 0), moon(i, 1), moon(i + 1, 0))
    if (i < 15) panel('glow', gold, moon(i, 1), moon(i + 1, 1), moon(i + 1, 0))
  }
  panel(
    'glow',
    0xfff8c2,
    p(0.032, 3.71, 0.313),
    p(0.084, 3.626, 0.313),
    p(0.136, 3.71, 0.313),
    p(0.084, 3.794, 0.313),
  )
}
