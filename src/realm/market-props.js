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

  // Gilt piping follows the scalloped canopy, clear of the visitor's face.
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.44
    for (const s of sides) {
      const corner = x + s * 0.22
      panel(
        'cloth',
        gold,
        p(x, 2.664, 0.476),
        p(corner, 2.834, 0.476),
        p(corner, 2.866, 0.476),
        p(x, 2.696, 0.476),
      )
    }
    if (i % 2) {
      lozenge(x, 2.895, 0.481, 0.06, 0.108, gilt)
      lozenge(x, 2.895, 0.483, 0.03, 0.067, enamel)
      lozenge(x, 2.652, 0.48, 0.034, 0.069, gem)
    }
  }

  function flask(x, y, z, k, red) {
    const [u, v, w] = p(x, y, z)
    const tint = red ? 0xfe284c : 0xf48517
    const feature = k > 1.2
    lathe(u, v, w, !red || low ? 6 : feature ? 12 : 8, [
      [0, 0],
      [0, 0.121 * k, 'wood', dark],
      [0.058 * k, (red ? 0.161 : 0.151) * k, 'glow', tint, 0.31],
      ...(feature && red ? [[0.143 * k, 0.197 * k, 'glow', tint, 0.61]] : []),
      [0.222 * k, 0.19 * k, 'glow', tint, 0.87],
      [0.24 * k, 0.184 * k, 'glow', red ? 0xff9ea4 : 0xffcf6b],
      [(red ? 0.343 : 0.378) * k, 0.069 * k, 'glow', red ? 0xa46c77 : 0xcb9869, 0.6],
      [0.389 * k, 0.066 * k, 'glow', 0xffdbaa, 0.42],
      [0.422 * k, 0.08 * k, 'glow', 0xe5a247],
      [0.43 * k, 0.049 * k, 'glow', 0xffe8bd],
      [0.51 * k, 0.05 * k, 'wood', oak],
      [0.51 * k, 0, 'wood', 0xf4b27a],
    ])
    if (k < 0.91) return
    // The same seals as the illustrated labels in the shop and bag.
    const point = (a, b, d = 0.2) => p(x + a * k, y + b * k, z + d * k)
    const seal = (...vertices) => panel('glow', 0xffedbe, ...vertices)
    if (red) {
      const left = point(-0.067, 0.167),
        right = point(0.067, 0.167),
        cleft = point(0, 0.188)
      seal(point(0, 0.092), right, cleft, left)
      seal(left, cleft, point(-0.031, 0.206), point(-0.063, 0.198))
      seal(cleft, right, point(0.063, 0.198), point(0.031, 0.206))
    } else {
      seal(point(0.007, 0.226), point(-0.062, 0.139), point(0.003, 0.139))
      seal(point(-0.007, 0.089), point(0.056, 0.165), point(-0.007, 0.165))
    }
    if (!low || feature) {
      seal(
        point(-0.137, 0.165, 0.149),
        point(-0.12, 0.165, 0.164),
        point(-0.106, 0.23, 0.172),
        point(-0.134, 0.23, 0.157),
      )
      seal(point(-0.128, 0.252, 0.157), point(-0.098, 0.252, 0.171), point(-0.071, 0.316, 0.131))
      for (const s of sides)
        seal(
          point(0, 0.294 - s * 0.007, 0.158),
          point(0.08 * s, 0.366, 0.09),
          point(0, 0.294 + s * 0.007, 0.158),
        )
      lozenge(x, y + k * 0.285, z + k * 0.163, 0.026 * k, 0.032 * k, gold)
    }
  }

  // Facet colours vary per face so the crystals keep their cut at night.
  function crystal(x, y, z, k, lean) {
    const colours = [0x3d84db, 0x89f9fc, 0x237bcd, 0x3581cd, 0x60e3f9, 0x3675e2]
    const tip = p(x + lean * k, y + 0.78 * k, z)
    function edge(i, h, r) {
      const a = (i * Math.PI) / 3
      return p(x + k * (Math.sin(a) * r + lean * h), y + k * h, z + k * r * Math.cos(a))
    }
    for (let i = 0; i < 6; i++) {
      const a = edge(i, 0.53, 0.156),
        b = edge(i + 1, 0.53, 0.156)
      panel('glow', colours[i], edge(i, 0, 0.089), edge(i + 1, 0, 0.089), b, a, 1, 1, 0.36, 1)
      panel('glow', i % 2 ? 0x9bf8ff : 0x50cafa, a, b, tip)
      if (i === 0 && !low)
        panel('glow', 0xc3fbff, edge(0, 0.15, 0.111), edge(0, 0.53, 0.168), edge(-0.1, 0.53, 0.168))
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
      panel('glow', i % 2 ? 0xff6f17 : 0xb9380c, center, a, b)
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
      [0.225, 0.201, 'wood', oak],
      [0.26, 0.214, 'glow', 0xebad5c],
      [0.282, 0.204, 'wood', dark],
      [0.282, 0, 'wood', dark],
    ])
    for (let i = 0; i < (low ? 7 : 13); i++) {
      const a = i * 2.4
      const radius = 0.246 + 0.066 * Math.sin(a * 3)
      const dx = radius * Math.cos(a),
        dz = radius * Math.sin(a)
      const dy = 0.29 + 0.09 * Math.cos(i * 4)
      leaf(x, y + 0.23, z, dx, dy, dz, 0.079, false)
      if (i % 4 !== 0) continue
      for (let j = 0; j < 5; j++) {
        const b = (2 * Math.PI * j) / 5
        const cx = x + dx,
          cy = y + 0.23 + dy,
          cz = z + dz
        const petal = (offset, length) =>
          p(
            cx + length * Math.cos(b + offset),
            cy + length * Math.sin(b + offset),
            cz + 0.15 * length,
          )
        panel(
          'cloth',
          i % 8 ? 0xff9cad : 0xffefb9,
          p(cx, cy, cz),
          petal(-0.52, 0.06),
          petal(0, 0.093),
          petal(0.52, 0.06),
        )
        if (j === 0) lozenge(cx, cy, cz + 0.015, 0.024, 0.027, gold)
      }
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
      flask(s * 0.611, 1.15, -0.474, 0.95, s === 1)
      if (!low) flask(s * 1.313, 1.06, -0.082, 0.64, s === -1)
      for (let row = 0; row < 2; row++) {
        const base = 0.91 + row * 0.96
        for (let i = 0; i < 3; i++)
          flask(s * (0.31 + i * 0.568), base, -2.58, [0.94, 1.26, 0.81][i], row === 0)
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
      crystal(x, 1.32, -0.504, 1.13, 0.048 * s)
      crystal(s * 1.48, 1.15, -0.48, 0.86, 0.37 * s)
      crystal(s * 0.718, 1.15, -0.5, 0.435, -0.24 * s)
      if (!low) crystal(s * 1.275, 1.06, -0.093, 0.55, 0.11 * s)
    }
  }
  if (herbs) {
    block(p, 'brass', gold, 0, 0.18, 0.196, 0.354, 0.05, 0.32)
    flask(0, 0.23, 0.24, 1.08, true)
  } else sun(0, 0.46, 0.112, 0.94)
}
