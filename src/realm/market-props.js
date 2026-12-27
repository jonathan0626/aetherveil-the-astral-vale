// Share the hamlet's static masonry batches and baked light. No per-item
// meshes or point lights. Coordinates below are local to a single counter.
const gold = 0xf3bf73
const oak = 0x8b5034
const dark = 0x452c35
const sides = [-1, 1]
const gilt = 0xffdc8a

export function stockStall(stall, p, { block, lathe, panel, box }, low) {
  const herbs = stall.id === 'herb'
  const enamel = herbs ? 0x6b2133 : 0x0d4152
  const gem = herbs ? 0xffad89 : 0x7cf4f7

  // A carved backboard, display shelves and a matched runner on the till.
  block(p, 'wood', dark, 0, 0, -2.93, 4.26, 2.96, 0.12)
  box(p, 0, -2.68, 4.26, 0.65, 0, 2.96)
  block(p, 'cloth', stall.hue, 0, 0.07, 0.065, 1.48, 0.87, 0.033)
  for (const side of sides) {
    block(p, 'brass', gold, side * 0.68, 0.07, 0.087, 0.022, 0.87, 0.02)
    block(p, 'wood', oak, side * 1.91, 0.02, -2.61, 0.13, 2.92, 0.49)
  }
  for (const y of [0.81, 1.77]) {
    block(p, 'wood', oak, 0, y, -2.61, 3.82, 0.098, 0.53)
    block(p, 'brass', gold, 0, y + 0.06, -2.33, 3.78, 0.025, 0.032)
  }
  block(p, 'brass', gold, 0, 0.88, 0.078, 4.17, 0.037, 0.062)
  block(p, 'wood', oak, 0, 1.06, -0.51, 3.96, 0.075, 0.51)
  block(p, 'cloth', stall.hue, 0, 1.136, -0.51, 3.85, 0.013, 0.47)

  // Brass-edged panels and pierced corner plates on either side of the runner.
  // Keep the narrow highlights in the lantern batch so they read at night.
  function lozenge(x, y, z, w, h, color) {
    panel('glow', color, p(x - w, y, z), p(x, y - h, z), p(x + w, y, z), p(x, y + h, z))
  }
  for (const s of sides) {
    const x = s * 1.414
    block(p, 'wood', dark, x, 0.112, 0.071, 1.254, 0.716, 0.066)
    block(p, 'cloth', enamel, x, 0.149, 0.103, 1.172, 0.638, 0.033)
    for (const d of sides) {
      block(p, 'brass', gold, x, 0.456 + d * 0.279, 0.127, 1.062, 0.024, 0.022)
      block(p, 'brass', gold, x + d * 0.52, 0.18, 0.127, 0.021, 0.56, 0.022)
      lozenge(x + d * 0.52, 0.465, 0.146, 0.027, 0.074, gilt)
      if (!low) {
        const u = x + d * 0.456
        for (const y of [0.244, 0.689]) lozenge(u, y, 0.146, 0.028, 0.028, gold)
      }
    }
    for (const y of [0.108, 0.814, 2.26, 2.604])
      block(p, 'brass', gold, s * 2.13, y, 0.05, 0.203, 0.071, 0.203)
    block(p, 'wood', dark, s * 1.357, 0.02, 0.111, 1.8, 0.09, 0.11)
    block(p, 'glow', 0xda9450, s * 1.357, 0.104, 0.17, 1.8, 0.012, 0.01)
  }
  block(p, 'glow', gilt, 0, 0.951, 0.119, 4.62, 0.018, 0.01)

  // A rose-coloured orb for tonics and an angular, long-necked amber decanter
  // for elixirs. The bright meniscus and dark edges are part of the shell,
  // so the bottle reads as glass without a transparent pass or depth sorting.
  function flask(x, y, z, k, red) {
    const tint = red ? 0xee1945 : 0xee780d
    const lip = red ? 0xff9390 : 0xffdd72
    const featured = k > 1 && z > -1
    const neck = red ? 0.349 : 0.401
    const point = (a, b, d) => p(x + a * k, y + b * k, z + d * k)
    const seal = (...vertices) => panel('glow', 0xffedbe, ...vertices)
    const n = featured ? (low ? 8 : red ? 16 : 12) : low ? 6 : 8
    // Keep each window reflection on a single face, even at oblique angles.
    function shimmer(h0, r0, h1, r1) {
      const a = (-Math.floor(n / 8) * Math.PI * 2) / n
      const edge = (s, h, r) => {
        const d = Math.cos(Math.PI / n) * r + 0.002
        const u = Math.sin(Math.PI / n) * r * s
        return point(d * Math.sin(a) + u * Math.cos(a), h, d * Math.cos(a) - u * Math.sin(a))
      }
      seal(edge(-0.7, h0, r0), edge(0.2, h0, r0), edge(0.31, h1, r1), edge(-0.22, h1, r1))
    }
    if (!featured) {
      // Small shelf stock shares the two outlines, with fewer radial cuts.
      lathe(...p(x, y, z), n, [
        [0, 0.105 * k],
        [0.064 * k, (red ? 0.164 : 0.187) * k, 'glow', tint, 0.26],
        [0.205 * k, (red ? 0.182 : 0.151) * k, 'glow', tint, 0.75],
        [0.221 * k, (red ? 0.179 : 0.146) * k, 'glow', lip],
        [neck * k, 0.055 * k, 'glow', red ? 0x925468 : 0xae6640, 0.55],
        [(neck + 0.039) * k, 0.08 * k, 'glow', gold],
        [(neck + 0.049) * k, 0.048 * k, 'glow', gilt],
        [(neck + 0.118) * k, 0.052 * k, 'wood', oak],
        [(neck + 0.118) * k, 0, 'wood', 0xf4b27a],
      ])
      if (k > 0.9) {
        const sash = (a, b) => {
          const radius = red ? 0.164 + 0.128 * (b - 0.064) : 0.187 - 0.255 * (b - 0.064)
          return point(a, b, radius * (low ? 1 : Math.cos(Math.PI / n)) + 0.003)
        }
        seal(sash(-0.045, 0.138), sash(0, 0.086), sash(0.045, 0.138), sash(0, 0.189))
      }
      if (!low) {
        shimmer(0.135, red ? 0.173 : 0.169, 0.205, red ? 0.182 : 0.151)
        shimmer(0.221, red ? 0.179 : 0.146, neck, 0.055)
      }
      return
    }
    const rim = (i, h, r) => {
      const angle = ((i - 0.5) * Math.PI * 2) / n
      return point(Math.sin(angle) * r, h, Math.cos(angle) * r)
    }
    for (let i = 0; i < n; i++) {
      const light = 0.19 + 0.81 * Math.cos((i * Math.PI * 2) / n) ** 2
      let height = 0,
        radius = 0.098
      const band = (h, r, color, bottom, top) => {
        panel(
          'glow',
          color,
          rim(i, height, radius),
          rim(i + 1, height, radius),
          rim(i + 1, h, r),
          rim(i, h, r),
          1,
          1,
          bottom,
          top,
        )
        height = h
        radius = r
      }
      band(0.023, 0.123, gold, 0.37, light)
      band(0.077, red ? 0.174 : 0.197, tint, light * 0.17, light * 0.64)
      band(0.152, red ? 0.195 : 0.185, tint, light * 0.53, light)
      band(0.213, red ? 0.185 : 0.17, tint, light, light * 0.58)
      band(0.225, red ? 0.181 : 0.167, lip, 1, 0.72)
      const glass = red ? 0xa16789 : 0xb7775b
      band(0.266, red ? 0.158 : 0.154, glass, light * 0.3, 0.71)
      band(neck - 0.025, 0.081, glass, 0.71, light * 0.32)
      band(neck, 0.062, glass, light * 0.32, 0.48)
    }
    lathe(...p(x, y + neck * k, z), n, [
      [0, 0.062 * k],
      [0.012 * k, 0.079 * k, 'glow', gold, 0.75],
      [0.02 * k, 0.077 * k, 'brass', gold],
      [0.053 * k, 0.077 * k, 'glow', 0xc36936, 0.56],
      [0.067 * k, 0.088 * k, 'glow', gilt],
      [0.078 * k, 0.051 * k, 'brass', gold],
      [0.139 * k, 0.059 * k, 'wood', 0xd28758],
      [0.146 * k, 0.052 * k, 'wood', 0xffce8d],
      [0.146 * k, 0, 'wood', 0xd88e53],
    ])
    // The same seals as the illustrated labels in the shop and bag.
    const label = (a, b) => {
      const r = red ? 0.195 - Math.abs(b - 0.152) * 0.14 : 0.185 - (b - 0.152) * 0.16
      return point(a, b, r * Math.cos(Math.PI / n) + 0.005)
    }
    if (red) {
      const left = label(-0.06, 0.152),
        right = label(0.06, 0.152),
        cleft = label(0, 0.172)
      seal(label(0, 0.084), right, left)
      seal(left, right, cleft)
      seal(left, cleft, label(-0.031, 0.192), label(-0.057, 0.18))
      seal(cleft, right, label(0.057, 0.18), label(0.031, 0.192))
    } else {
      seal(label(0.015, 0.204), label(-0.054, 0.126), label(0.003, 0.126))
      seal(label(-0.015, 0.071), label(0.054, 0.149), label(-0.003, 0.149))
    }
    shimmer(0.152, red ? 0.195 : 0.185, 0.213, red ? 0.185 : 0.17)
    shimmer(0.266, red ? 0.158 : 0.154, neck - 0.025, 0.081)
    // A gilt chain dips around the cut-glass neck to a small clasp.
    for (const side of sides) {
      const a = point(side * 0.08, neck + 0.015, 0.034)
      const b = point(side * 0.055, neck - 0.032, 0.102)
      const c = point(0, 0.274, 0.17)
      panel('cloth', gilt, a, b, point(side * 0.061, neck - 0.031, 0.103))
      panel('cloth', gilt, b, point(side * 0.061, neck - 0.031, 0.103), c, point(0, 0.267, 0.17))
    }
    lozenge(x, y + k * 0.264, z + k * 0.177, k * 0.032, k * 0.036, gilt)
    lozenge(x, y + k * 0.264, z + k * 0.179, k * 0.017, k * 0.02, red ? 0xf53559 : 0xff7514)
  }

  const facet = (tint, a, b, c, base, top) => panel('glow', tint, a, b, c, null, 1, 1, base, top)

  // Stagger the pavilion and crown cuts. Narrow pale facets capture the
  // skylight, with deeper reflected colour at the brass setting.
  function crystal(x, y, z, k, lean) {
    const featured = k > 1 && z > -1
    const n = featured && !low ? 10 : 6
    const aqua = x > 0 && z > -1
    const colours = aqua
      ? [0x168999, 0x71ffdf, 0x177471, 0x39bbcd, 0xb0fff7]
      : [0x2458ba, 0x47c3ff, 0x383caa, 0x3684ee, 0xa2f7ff]
    function edge(i, h, r) {
      const a = (i * 2 * Math.PI) / n
      return p(x + k * (Math.sin(a) * r + lean * h), y + k * h, z + k * r * Math.cos(a))
    }
    const tip = edge(0, aqua ? 0.733 : 0.762, 0)
    const girdle = aqua ? 0.486 : 0.538
    const shoulder = (i) => edge(i, girdle + (i % 2 ? 0.049 : 0), 0.158)
    const root = (i) => edge(i - 0.5, featured ? 0.193 : 0.064, featured ? 0.111 : 0.09)
    const upper = (i) => edge(i - 0.5, 0.639, aqua ? 0.079 : 0.105)
    for (let i = 0; i < n; i++) {
      const a = shoulder(i),
        b = shoulder(i + 1)
      const c = root(i),
        d = root(i + 1)
      facet(colours[i % 2 ? 3 : 0], c, d, a, 0.18, 0.86)
      // Cut the reflection *into* the facet to avoid coplanar slivers at a distance.
      const glint = i === 0 || (!low && i === n - 1)
      const flash = glint ? a.map((value, j) => value + (b[j] - value) * 0.078) : a
      if (glint) panel('glow', 0xb4fbff, d, flash, a)
      facet(colours[(i + 1) % 4], d, b, flash, 0.68, 1.12)
      const crown = featured ? upper(i + 1) : tip
      if (glint) panel('glow', 0xe3ffff, a, flash, crown)
      facet(colours[i % 2 ? 1 : 4], flash, b, crown, 0.68, 1.14)
      if (featured) {
        facet(colours[i % 2 ? 3 : 1], a, crown, upper(i), 0.65, 1.17)
        facet(colours[4], upper(i), crown, tip, i % 2 ? 0.5 : 0.83, 1.26)
      }
      const r = edge(i - 0.5, 0, 0.064)
      panel('glow', colours[2], r, edge(i + 0.5, 0, 0.064), d, c, 1, 1, 0.08, 0.47)
    }
    if (!featured) {
      // Low collars catch the small rough shards at their point of contact.
      if (z > -1 || !low)
        lathe(...p(x, y, z), 6, [
          [0, 0.134 * k],
          [0.037 * k, 0.116 * k, 'glow', 0xd58448, 0.57],
          [0.052 * k, 0.119 * k, 'glow', gilt],
          ...(!low ? [[0.055 * k, 0, 'brass', gold]] : []),
        ])
      return
    }
    const foot = (i, h, r) => {
      const a = (i * Math.PI * 2) / n
      return p(x + Math.sin(a) * r * k, y + h * k, z + Math.cos(a) * r * k)
    }
    lathe(...p(x, y, z), n, [
      [0, 0.145 * k],
      [0.025 * k, 0.154 * k, 'brass', gold],
      [0.04 * k, 0.116 * k, 'glow', gold, 0.7],
      [0.077 * k, 0.079 * k, 'wood', dark],
      [0.094 * k, 0.122 * k, 'brass', gold],
      [0.117 * k, 0.123 * k, 'glow', gold, 0.8],
      [0.118 * k, 0, 'brass', gold],
    ])
    for (let i = 0; i < n; i += 2) {
      const a = foot(i - 0.99, 0.109, 0.12),
        b = foot(i + 0.99, 0.109, 0.12)
      const ridge = foot(i, 0.147, 0.154)
      const tip = edge(i, 0.256, 0.134)
      facet(0xbc7033, a, ridge, tip, 0.48, 1)
      facet(gilt, ridge, b, tip, 0.61, 1.18)
      facet(0xd9984d, a, b, ridge, 0.36, 0.72)
    }
  }

  function sun(x, y, z, k) {
    // Alternating long and short points on the jeweller's brass setting.
    const point = (i, r, d = 0) =>
      p(x + Math.cos((i * Math.PI) / 8) * k * r, y + Math.sin((i * Math.PI) / 8) * k * r, z + d * k)
    const center = p(x, y, z + 0.17 * k)
    for (let i = 0; i < 16; i++) {
      const a = point(i, 0.154, 0.083),
        b = point(i + 1, 0.154, 0.083)
      const tip = point(i, i % 2 ? 0.18 : i % 4 ? 0.245 : 0.37)
      const next = point(i + 1, (i + 1) % 2 ? 0.18 : (i + 1) % 4 ? 0.245 : 0.37)
      const brilliant = point(i + 0.5, 0.105, 0.143)
      const previous = point(i - 0.5, 0.105, 0.143)
      panel('glow', i % 2 ? 0xffab16 : 0xf26413, a, b, brilliant)
      panel('glow', i % 2 ? 0xff7f13 : 0xffd551, previous, a, brilliant)
      facet(i % 2 ? 0xff3350 : 0xb9380c, center, previous, brilliant, 0.32, 1.35)
      panel('glow', i % 2 ? 0xffde86 : 0xb76823, a, tip, next, b)
      if (!low) {
        for (const tilt of [-1, 1]) {
          const ring = (j, r) => {
            const a = (j * Math.PI) / 8,
              dx = Math.cos(a) * r,
              dY = 0.42 * Math.sin(a) * r
            return p(
              x + (dx - 0.52 * tilt * dY) * k,
              y + (dY + 0.52 * tilt * dx) * k,
              z - 0.008 * k,
            )
          }
          panel(
            'glow',
            0xf7cb79,
            ring(i, 0.28),
            ring(i, 0.293),
            ring(i + 1, 0.293),
            ring(i + 1, 0.28),
          )
        }
      }
    }
  }

  // Folded leaves, cut into two faces along their central vein.
  function leaf(x, y, z, dx, dy, dz, width, pale) {
    const base = p(x, y, z),
      tip = p(x + dx, y + dy, z + dz)
    const mid = p(x + dx * 0.46, y + dy * 0.46, z + dz * 0.46 + width * 0.47)
    const scale = width / Math.hypot(dx, dy)
    for (const s of sides) {
      const fold = p(x + dx * 0.46 - s * scale * dy, y + dy * 0.46 + s * scale * dx, z + dz * 0.46)
      const color = pale ? (s < 0 ? 0xdb9955 : gilt) : s < 0 ? 0x246f52 : 0x92cd80
      panel('cloth', color, fold, mid, tip)
      panel('cloth', color, mid, fold, base)
    }
  }

  function bouquet(x, y, z) {
    lathe(...p(x, y, z), 8, [
      [0, 0.13],
      ...(!low
        ? [
            [0.031, 0.147, 'glow', 0xda9b4e],
            [0.09, 0.141, 'wood', dark],
          ]
        : []),
      [0.225, 0.201, 'wood', oak],
      [0.26, 0.214, 'glow', 0xebad5c],
      [0.282, 0.204, 'wood', dark],
      [0.282, 0, 'wood', dark],
    ])
    for (let i = 0; i < (low ? 7 : 13); i++) {
      const bloom = i % 4 === 0
      const a = (bloom ? i * 0.48 : i * 2.4) + (x < 0 ? 0.39 : 1.15)
      const radius = (bloom ? 0.198 : 0.241) + 0.045 * Math.sin(a * 3)
      const dx = radius * Math.cos(a),
        dz = radius * Math.sin(a)
      const dy = (bloom ? 0.39 : 0.24) + 0.071 * Math.cos(i * 4)
      leaf(x, y + 0.23, z, dx, dy, dz, bloom ? 0.024 : 0.078, false)
      if (!bloom) continue
      const cx = x + dx,
        cy = y + 0.23 + dy,
        cz = z + dz
      const base = p(cx, cy, cz)
      for (let j = 0; j < 5; j++) {
        const b = (2 * Math.PI * j) / 5 + a
        const petal = (offset, length) =>
          p(
            cx + length * Math.cos(b + offset),
            cy + length * Math.sin(b + offset),
            cz + 0.36 * length - Math.sin(b + offset) * 0.32 * length,
          )
        const tip = petal(0, 0.093)
        panel('cloth', i % 8 ? 0xff6994 : 0xffb772, base, petal(-0.52, 0.06), tip)
        panel('cloth', i % 8 ? 0xff9cad : 0xffefb9, base, tip, petal(0.52, 0.06))
      }
      lozenge(cx, cy, cz + 0.033, 0.024, 0.027, gold)
    }
  }

  for (const s of sides) {
    // One stepped plinth per side. Leave a clear sightline to the merchant
    // between them even with a narrow portrait camera.
    const x = s * 1.06
    block(p, 'wood', dark, x, 1.15, -0.504, 0.62, 0.119, 0.461, 0.56, 0.431)
    block(p, 'glow', 0xe9b56c, x, 1.269, -0.504, 0.562, 0.022, 0.433)
    block(p, 'cloth', enamel, x, 1.291, -0.504, 0.584, 0.029, 0.46)
    if (herbs) {
      for (const d of sides) {
        for (let i = 0; i < 3; i++)
          leaf(
            s * 1.414 + (0.086 + i * 0.078) * d,
            0.383 + i * 0.024,
            0.136,
            0.056 * d + i * 0.044 * d,
            0.19 - i * 0.046,
            0.005,
            0.043,
            true,
          )
      }
      lozenge(s * 1.414, 0.465, 0.166, 0.06, 0.104, gilt)
      bouquet(s * 1.676, 1.149, -0.49)
      flask(x, 1.32, -0.5, 1.37, s === 1)
      flask(s * 0.54, 1.15, -0.474, 0.95, s === 1)
      if (!low) flask(s * 1.313, 1.06, -0.082, 0.64, s === -1)
      for (let row = 0; row < 2; row++) {
        const base = 0.91 + row * 0.96
        // Offset tall bottles on neighbouring shelves so their profiles stay distinct.
        const trio = row === 0 ? s < 0 : s > 0
        const sizes = trio ? [1.22, 0.81, 0.99] : [0.8, 1.18]
        for (const [i, size] of sizes.entries())
          flask(s * (0.38 + i * 0.553), base, -2.58, size, row === 0)
      }
      // Drying herbs tied under the valance.
      const u = s * 1.313
      block(p, 'brass', gold, u, 2.499, 0.462, 0.022, 0.298, 0.022)
      for (let i = -2; i <= 2; i++) {
        leaf(u, 2.515, 0.465, i * 0.115, -0.386 + Math.abs(i) * 0.048, 0.041, 0.061, false)
        if (!low) lozenge(u + i * 0.036, 2.326 - 0.032 * (i % 2), 0.54, 0.023, 0.063, 0xe6affb)
      }
      lozenge(u, 2.502, 0.521, 0.072, 0.048, gilt)
    } else {
      // Brass crescent inlays face the central solar core. The two edges
      // meet at the tips, with more metal toward the spine.
      const moon = (i, inset) => {
        const a = (i / 12 - 0.5) * Math.PI * 1.17
        const u = 0.202 * Math.cos(a) - 0.137
        const bevel = Math.sin((i * Math.PI) / 12) * inset
        return p(s * (1.414 + u - bevel), 0.465 + 0.2 * Math.sin(a), 0.151)
      }
      for (let i = 0; i < 12; i++) {
        const inner = i < 11 ? moon(i + 1, 0.091) : moon(i, 0.091)
        panel('cloth', gilt, moon(i, 0), moon(i + 1, 0), inner, i && i < 11 ? moon(i, 0.091) : null)
      }
      lozenge(s * 1.288, 0.459, 0.153, 0.035, 0.076, gem)
      lozenge(s * 1.288, 0.459, 0.154, 0.078, 0.018, gilt)
      lozenge(s * 1.648, 0.46, 0.153, 0.021, 0.037, gold)
      block(p, 'brass', gold, x, 1.87, -2.61, 0.45, 0.117, 0.29, 0.28, 0.16)
      sun(x, 2.32, -2.6, 1.1)
      crystal(s * 1.16, 0.91, -2.59, 1.03, 0.02)
      crystal(s * 1.48, 0.91, -2.57, 0.73, 0.26 * s)
      crystal(s * 0.83, 0.91, -2.59, 0.68, -0.29 * s)
      for (let i = 0; i < 3; i++) {
        const u = s * (1.32 + (i - 1) * 0.147)
        const y = i === 1 ? 2.311 : 2.476
        block(p, 'brass', gold, u, y + 0.101, 0.46, 0.016, 2.78 - y, 0.016)
        for (const d of sides) {
          const tip = p(u, y - d * 0.137, 0.462)
          const end = p(u + 0.064 * d, y, 0.462)
          const center = p(u, y, 0.52)
          panel('glow', d > 0 ? 0x3094db : 0x86fcff, tip, end, center)
          panel('glow', d > 0 ? gem : 0x2263b4, center, end, p(u, y + d * 0.137, 0.462))
        }
      }
      crystal(x, 1.32, -0.504, s < 0 ? 1.14 : 1.06, 0.048 * s)
      crystal(s * 1.48, 1.15, -0.48, 0.86, 0.37 * s)
      crystal(s * 0.664, 1.15, -0.5, 0.435, -0.24 * s)
      if (!low) crystal(s * 1.275, 1.06, -0.093, 0.55, 0.11 * s)
    }
  }
  if (herbs) {
    block(p, 'brass', gold, 0, 0.18, 0.196, 0.354, 0.05, 0.32)
    flask(0, 0.23, 0.24, 1.08, true)
  } else sun(0, 0.46, 0.112, 0.94)
}
