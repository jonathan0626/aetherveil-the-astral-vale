// Share the hamlet's static masonry batches and baked light. No per-item
// meshes or point lights. Coordinates below are local to a single counter.
const gold = 0xf3bf73
const oak = 0x8b5034
const dark = 0x452c35

export function stockStall(stall, p, { block, lathe, panel, box }, low) {
  const herbs = stall.id === 'herb'

  // A carved backboard, display shelves and a matched runner on the till.
  block(p, 'wood', dark, 0, 0, -2.93, 4.26, 2.96, 0.12)
  box(p, 0, -2.68, 4.26, 0.65, 0, 2.96)
  block(p, 'cloth', stall.hue, 0, 0.07, 0.065, 1.48, 0.87, 0.033)
  for (const side of [-1, 1]) {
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

  function flask(x, y, z, k, red) {
    const [u, v, w] = p(x, y, z)
    const tint = red ? 0xff4661 : 0xff901e
    lathe(u, v, w, low || !red ? 6 : 9, [
      [0, 0],
      [0, 0.121 * k, 'wood', dark],
      [0.064 * k, (red ? 0.161 : 0.151) * k, 'glow', tint, 0.35],
      [0.222 * k, 0.19 * k, 'glow', tint, 0.82],
      [0.24 * k, 0.184 * k, 'glow', red ? 0xff9ea4 : 0xffcf6b],
      [(red ? 0.348 : 0.384) * k, 0.069 * k, 'glow', 0xb7dcea, 0.44],
      [0.422 * k, 0.075 * k, 'brass', gold],
      [0.43 * k, 0.049 * k, 'glow', 0xffe8bd],
      [0.51 * k, 0.05 * k, 'wood', oak],
      [0.51 * k, 0, 'wood', 0xf4b27a],
    ])
    if (k < 0.91) return
    // The same seals as the illustrated labels in the shop and bag.
    const point = (a, b) => p(x + a * k, y + b * k, z + 0.187 * k)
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
    if (!low)
      seal(point(-0.117, 0.164), point(-0.102, 0.164), point(-0.092, 0.209), point(-0.121, 0.21))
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

  // Both stalls hang a readable sample where the striped awning meets
  // the sky. Keep props off the approach lane and below the roof.
  block(p, 'wood', dark, 0, 2.53, 0.48, 0.79, 0.75, 0.088)
  for (const side of [-1, 1]) {
    block(p, 'brass', gold, 0.38 * side, 2.53, 0.54, 0.032, 0.75, 0.032)
    block(p, 'brass', gold, 0, 2.89 + 0.365 * side, 0.54, 0.79, 0.03, 0.032)
  }
  if (herbs) {
    block(p, 'brass', gold, 0, 2.581, 0.65, 0.35, 0.038, 0.27)
    flask(0, 2.619, 0.687, 1.07, true)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        flask(sign * (0.27 + i * 0.61), 1.15, -0.5, i === 1 ? 1.55 : 1, sign === 1)
      if (!low) flask(sign * 0.58, 1.06, -0.088, 0.68, sign === -1)
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < 3; i++)
          flask(
            sign * (0.29 + i * 0.55),
            0.91 + row * 0.96,
            -2.58,
            1 + 0.17 * ((i + row) % 3),
            row === 0,
          )
    }
    block(p, 'brass', gold, 0, 0.18, 0.196, 0.354, 0.05, 0.32)
    flask(0, 0.23, 0.24, 1.08, true)
  } else {
    block(p, 'brass', gold, 0, 2.581, 0.61, 0.26, 0.038, 0.23)
    crystal(0, 2.619, 0.623, 0.735, 0)
    sun(0, 0.46, 0.112, 0.94)
    for (const side of [-1, 1]) {
      for (const row of [0, 1]) {
        const base = 0.91 + 0.96 * row
        crystal(side * 1.16, base, -2.59, 1.03, 0.02)
        crystal(side * 1.48, base, -2.57, 0.73, 0.26 * side)
        crystal(side * 0.83, base, -2.59, 0.68, -0.29 * side)
        if (!low) crystal(side * 0.35, base, -2.55, 0.48, 0.14 * side)
      }
      crystal(side * 1.27, 1.15, -0.5, 1.37, 0)
      crystal(side * 1.58, 1.15, -0.48, 0.86, 0.37 * side)
      crystal(side * 0.95, 1.15, -0.5, 0.71, -0.37 * side)
      if (!low) crystal(side * 1.24, 1.06, -0.094, 0.61, 0.11 * side)
    }
    for (const y of [0.91, 1.87, 1.15]) {
      const z = y === 1.15 ? -0.47 : -2.6
      block(p, 'brass', gold, 0, y, z, 0.48, 0.14, 0.28, 0.26, 0.16)
      sun(0, y + 0.44, z, y === 1.15 ? 1.28 : 1.05)
    }
  }
}
