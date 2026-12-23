// Cross sections are painted around the body, so the pelt and its markings
// keep their direction through the shoulder, throat and bent joints.
const { sin, cos, PI, hypot } = Math
const ink = 0x101829

// Rows are [x,y,z, half width, half depth, optional coat colour]. The profile
// turns in the sagittal plane, or in the frontal plane for ears and antlers.
function carve(a, coat, rows, options = {}) {
  const {
    front,
    fixed,
    folded,
    upright = 0,
    streak,
    motion = 0,
    finish = 11,
    sides = a.low ? 8 : 12,
  } = options
  const { vertex, tri, seam, count } = a
  const end = rows.length - 1
  function point(i) {
    const [x, y, z, , , tint = coat] = rows[i]
    const color = typeof tint === 'function' ? tint(0, 0) : tint
    return vertex(x, y, z, color, motion, finish, 0.85, 0.5, i / end)
  }
  const root = point(0)
  const tip = point(end)
  const stripe = []
  for (let i = 1; i < end; i++) {
    const [x, y, z, w, d = w, tint = coat] = rows[i]
    const axis = front ? 0 : 2
    const dx = rows[i + 1][axis] - rows[i - 1][axis]
    const dy = rows[i + 1][1] - rows[i - 1][1]
    const length = hypot(dx, dy)
    const c = fixed ? 1 : i <= upright ? 0 : dx / length
    const s = fixed ? 0 : i <= upright ? -1 : dy / length
    if (streak) stripe.push([x + w + 0.005, y, z, d, c, s])
    const base = count()
    for (let j = 0; j < sides; j++) {
      const angle = (2 * PI * j) / sides
      const u = cos(angle)
      const v = sin(angle)
      const px = front ? x - w * u * s : x + w * u
      const py = y + c * (front ? w * u : d * v)
      const fold = folded && v > 0 ? 0.98 * v ** 5 : 0
      const pz = front ? z + d * (v - fold) : z - d * v * s
      const shade = 0.81 + 0.18 * (front ? v : c * v)
      const color = typeof tint === 'function' ? tint(u, v) : tint
      const p = vertex(px, py, pz, color, motion, finish, shade, 0.5 + 0.5 * u, i / end)
      const q = base + ((j + 1) % sides)
      if (i === 1) tri(root, q, p)
      else seam(base, j, sides)
      if (i === end - 1) tri(tip, p, q)
    }
  }
  // Repeat the exact outer contour of the fur. This stroke tapers with
  // the underlying section, even at the low detail tier.
  for (let i = 0; i < stripe.length; i++) {
    const [x, y, z, d, c, s] = stripe[i]
    const r = d * (0.012 + 0.13 * sin((PI * i) / (stripe.length - 1)))
    const p = vertex(x, y - r * c, z + r * s, streak, motion, 4)
    vertex(x, y + r * c, z - r * s, streak, motion, 4)
    if (i) {
      tri(p - 2, p - 1, p)
      tri(p - 1, p + 1, p)
    }
  }
}

// Tilt the cornea around the cheek. Both lids share the same surface normal
// as the iris, including when the beast turns side-on.
function eye(a, x, y, z, radius, slope, hue, narrow) {
  const n = a.low ? 10 : 16
  const angle = narrow ? 0.819 : 0.858
  const h = radius * 0.45
  function lid(tint, width, height, offset, bulge, finish) {
    function point(u, v, depth) {
      const l = width * u * cos(slope) - height * v * sin(slope)
      const t = width * u * sin(slope) + height * v * cos(slope)
      return a.vertex(
        x + l * cos(angle) + depth * sin(angle),
        y + t,
        z - l * sin(angle) + depth * cos(angle),
        tint,
        0,
        finish,
        1,
        0.5 + 0.5 * u,
        0.5 + 0.5 * v,
      )
    }
    const top = point(0, 0, offset + bulge)
    const base = a.count()
    for (let j = 0; j < n; j++) {
      const t = (2 * PI * j) / n
      const u = cos(t)
      const p = point(u, sin(t) * (1 - 0.51 * u * u), offset - 0.018 * u * u)
      a.tri(top, p, base + ((j + 1) % n))
    }
  }
  lid(ink, radius * 1.31, h * 1.45, 0.003, 0.031, 11)
  lid(hue, radius, h, 0.022, 0.021, 10)
}

// A folded, cupped ear. The darker lining and light rim meet on one mesh.
function ears(a, rows, edge, lining, tip) {
  const inner = (u, v) => (v > 0.73 ? lining : v > 0.01 ? edge : tip)
  carve(
    a,
    tip,
    rows.map((row, i) => (i && i < rows.length - 1 ? [...row, inner] : row)),
    { front: true, folded: true, sides: a.low ? 10 : 16 },
  )
}

function antlers(a, boss) {
  const wood = 0x6b412e,
    honey = 0xcd873d,
    sun = 0xffcd77,
    mint = 0x58ffbc
  const size = boss ? 1 : 0.78
  function branch(path) {
    const rows = path.map(([x, y, z, r, tint]) => [
      0.19 + size * x,
      0.73 + size * y,
      1.12 + size * z,
      r * size,
      r * size,
      tint,
    ])
    // Split the bends of the larger tines for a continuous outer silhouette.
    const smooth = []
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      smooth.push(row)
      if (!a.low && i && i < rows.length - 2) {
        const mid = row
          .slice(0, 5)
          .map((v, j) => (9 * (v + rows[i + 1][j]) - rows[i - 1][j] - rows[i + 2][j]) / 16)
        smooth.push([...mid, row[5]])
      }
    }
    carve(a, wood, smooth, { front: true, finish: 6, sides: a.low ? 6 : 8 })
  }
  branch([
    [0, -0.13, 0, 0],
    [0, 0, 0, 0.112],
    [0.09, 0.19, -0.09, 0.104],
    [0.29, 0.31, -0.22, 0.094, honey],
    [0.62, 0.38, -0.42, 0.087, honey],
    [0.95, 0.48, -0.63, 0.076, honey],
    [1.19, 0.62, -0.79, 0.067, sun],
    [1.34, 0.83, -0.85, 0.054, mint],
    [1.4, 1.04, -0.84, 0.034, mint],
    [1.38, 1.3, -0.74, 0, mint],
  ])
  branch([
    [0.28, 0.27, -0.25, 0],
    [0.34, 0.33, -0.25, 0.077, honey],
    [0.42, 0.54, -0.14, 0.062, honey],
    [0.42, 0.73, 0, 0.042, sun],
    [0.35, 0.91, 0.09, 0.021, mint],
    [0.24, 1.04, 0.12, 0, mint],
  ])
  branch([
    [0.78, 0.38, -0.54, 0],
    [0.85, 0.45, -0.55, 0.078, honey],
    [0.98, 0.69, -0.49, 0.06, sun],
    [1.01, 0.93, -0.38, 0.039, sun],
    [0.98, 1.14, -0.24, 0.025, mint],
    [0.91, 1.33, -0.12, 0, mint],
  ])
  if (!boss) return
  branch([
    [1.16, 0.59, -0.8, 0],
    [1.23, 0.68, -0.8, 0.065, sun],
    [1.47, 0.74, -0.9, 0.047, sun],
    [1.69, 0.88, -0.86, 0.03, mint],
    [1.84, 1.07, -0.69, 0, mint],
  ])
  branch([
    [0.95, 0.6, -0.49, 0],
    [1, 0.75, -0.47, 0.049, sun],
    [0.84, 0.89, -0.48, 0.036, sun],
    [0.71, 1.17, -0.39, 0, mint],
  ])
}

const pine = 0x10413c,
  jade = 0x257463,
  lichen = 0x74bba0,
  milk = 0xffefc8
const chestnut = 0x98543a,
  rust = 0xc57843

function stagMane(a, boss) {
  const reach = boss ? 1 : 0.77
  const green = boss ? 0x143b39 : 0x493432
  const middle = boss ? jade : chestnut
  const tip = boss ? 0x7dfaca : 0xe5a457
  const strand = { sides: a.low ? 6 : 10 }
  // Moss green on the underside, sea glass at the crest of each curl.
  carve(
    a,
    green,
    [
      [0.102, 0.492, 1.117],
      [0.216, 0.291, 0.952, 0.116, 0.137],
      [0.331, 0.126, 0.719, 0.161, 0.201],
      [0.478, 0.023, 0.489, 0.154, 0.223],
      [0.638 * reach, -0.048, 0.224, 0.148, 0.196, middle],
      [0.794 * reach, -0.057, -0.024, 0.099, 0.141, middle],
      [0.953 * reach, 0.039, -0.308, 0.054, 0.078, tip],
      [1.074 * reach, 0.216, -0.519, 0, 0, tip],
    ],
    { ...strand, streak: boss && 0xf1c479 },
  )
  carve(
    a,
    middle,
    [
      [0.07, 0.43, 1.014],
      [0.141, 0.356, 0.833, 0.123, 0.131],
      [0.207, 0.297, 0.659, 0.16, 0.148],
      [0.322, 0.232, 0.408, 0.164, 0.136],
      [0.443, 0.198, 0.206, 0.131, 0.101],
      [0.568, 0.161, -0.088, 0.083, 0.058, tip],
      [0.775, 0.248, -0.378, 0, 0, tip],
    ],
    strand,
  )
  carve(
    a,
    green,
    [
      [0.124, 0.238, 1.108],
      [0.214, 0.021, 0.993, 0.124, 0.137],
      [0.326, -0.15, 0.816, 0.152, 0.162],
      [0.418, -0.24, 0.589, 0.143, 0.162],
      [0.515, -0.311, 0.368, 0.112, 0.134, middle],
      [0.646, -0.34, 0.082, 0.079, 0.084, middle],
      [0.889, -0.301, -0.32, 0, 0, tip],
    ],
    strand,
  )
  // Spots over the haunch follow the arc of the spine.
  const flecks = [
    [0.433, -0.291, -1.154, 0.037],
    [0.439, -0.248, -0.996, 0.051],
    [0.385, -0.196, -0.855, 0.035],
    [0.331, -0.159, -0.726, 0.026],
  ]
  if (!a.low)
    flecks.push(
      [0.461, -0.391, -1.037, 0.021],
      [0.429, -0.336, -0.884, 0.027],
      [0.359, -0.281, -0.763, 0.019],
      [0.391, -0.238, -1.271, 0.021],
    )
  for (const [x, y, z, r] of flecks)
    carve(
      a,
      boss ? 0x96ffcf : milk,
      [
        [x, y, z - r * 1.34],
        [x, y, z - r * 0.65, r * 0.49, r * 0.76],
        [x, y, z, r * 0.61, r],
        [x, y, z + r * 0.65, r * 0.49, r * 0.76],
        [x, y, z + r * 1.34],
      ],
      { finish: 4, sides: a.low ? 4 : 6 },
    )
}

function stagStride(a, lead, coat) {
  const leg = { motion: 6, sides: a.low ? 6 : 10 }
  const knee = coat === jade ? lichen : 0xd89763
  // The near carpus is folded under the chest. The far leg is only just
  // lifting, with the pastern and cloven hoof still stretched forward.
  const front = lead
    ? [
        [0.39, -0.81, 0.74, 0.116, 0.13],
        [0.44, -1.01, 1.04, 0.084, 0.09],
        [0.46, -1.1, 1.18, 0.088, 0.084, knee],
        [0.47, -1.19, 1.22, 0.069, 0.064, milk],
        [0.49, -1.48, 1.23, 0.055, 0.061, milk],
        [0.5, -1.57, 1.26, 0.062, 0.068, milk],
        [0.5, -1.62, 1.31, 0.061, 0.063, pine],
      ]
    : [
        [0.4, -0.79, 0.76, 0.131, 0.14],
        [0.43, -0.86, 1.03, 0.09, 0.096],
        [0.45, -0.93, 1.14, 0.085, 0.095, knee],
        [0.46, -1.03, 1.12, 0.07, 0.066, milk],
        [0.48, -1.23, 0.82, 0.055, 0.061, milk],
        [0.48, -1.29, 0.76, 0.063, 0.068, milk],
        [0.48, -1.36, 0.74, 0.06, 0.065, pine],
      ]
  carve(
    a,
    coat,
    [
      [0.26, -0.01, 0.51],
      [0.29, -0.34, 0.49, 0.181, 0.269],
      [0.31, -0.58, 0.51, 0.179, 0.233],
      ...front,
      lead ? [0.5, -1.69, 1.33] : [0.48, -1.4, 0.69],
    ],
    leg,
  )
  const shift = lead ? 0.24 : 0
  carve(
    a,
    coat,
    [
      [0.21, 0.09, -0.98],
      [0.25, -0.21, -1.06, 0.193, 0.26],
      [0.28, -0.41, -1, 0.219, 0.304],
      [0.31, -0.65, -0.95, 0.184, 0.225],
      [0.32, -0.78, -1.01, 0.123, 0.153],
      [0.33, -0.89, -1.24, 0.096, 0.125],
      [0.35, -1.02 + shift * 0.4, -1.55, 0.072, 0.08, knee],
      [0.34, -1.06 + shift * 0.5, -1.71, 0.081, 0.079, knee],
      [0.33, -1.16 + shift * 0.5, -1.76, 0.064, 0.069, milk],
      [0.31, -1.49 + shift, -1.99, 0.055, 0.061, milk],
      [0.31, -1.54 + shift, -2.02, 0.064, 0.068, milk],
      [0.31, -1.61 + shift, -2.03, 0.06, 0.065, pine],
      [0.31, -1.69 + shift, -2.04],
    ],
    { ...leg, upright: 3 },
  )
  for (const side of [-1, 1]) {
    const [x, y, z] = front.at(-1)
    for (const [cx, cy, cz, dz] of [
      [x, y, z, lead ? 0.05 : -0.06],
      [0.31, -1.6 + shift, -2.03, -0.03],
    ]) {
      const tx = cx + 0.037 * side
      carve(
        a,
        ink,
        [
          [tx, cy + 0.055, cz],
          [tx, cy, cz, 0.037, 0.067],
          [tx, cy - 0.095, cz + dz, 0.041, 0.065],
          [tx, cy - 0.132, cz + dz],
        ],
        { ...leg, finish: 6 },
      )
    }
  }
}

export function stag(a, boss) {
  const coat = boss ? jade : chestnut
  const flank = boss ? lichen : rust
  const throat = (u, v) => (v < -0.52 ? milk : v < 0 ? flank : coat)
  const trunk = { sides: a.low ? 12 : 20 }
  carve(
    a,
    coat,
    [
      [0, -0.32, -1.53],
      [0, -0.32, -1.42, 0.256, 0.29],
      [0, -0.31, -1.18, 0.392, 0.389],
      [0, -0.31, -0.91, 0.381, 0.398],
      [0, -0.29, -0.56, 0.32, 0.331, throat],
      [0, -0.34, -0.15, 0.376, 0.433, throat],
      [0, -0.37, 0.26, 0.441, 0.495, throat],
      [0, -0.34, 0.52, 0.438, 0.478, throat],
      [0, -0.22, 0.714, 0.367, 0.393, throat],
      [0, 0.016, 0.86, 0.298, 0.339, throat],
      [0, 0.29, 0.962, 0.247, 0.295, throat],
      [0, 0.48, 1.12, 0.219, 0.236],
      [0, 0.56, 1.22],
    ],
    trunk,
  )
  // A pale blaze narrows over the bridge and widens into the white lower lip.
  const blaze = (u, v) => (Math.abs(u) < 0.27 || v < -0.33 ? milk : coat)
  carve(
    a,
    coat,
    [
      [0, 0.47, 0.83],
      [0, 0.514, 0.96, 0.28, 0.265],
      [0, 0.51, 1.13, 0.379, 0.363],
      [0, 0.48, 1.29, 0.365, 0.345, blaze],
      [0, 0.44, 1.427, 0.302, 0.287, blaze],
      [0, 0.373, 1.54, 0.226, 0.224, blaze],
      [0, 0.317, 1.66, 0.179, 0.177, milk],
      [0, 0.265, 1.831, 0.16, 0.131, milk],
      [0, 0.255, 1.9, 0.138, 0.102, milk],
      [0, 0.247, 1.924, 0.083, 0.062, milk],
      [0, 0.255, 1.93],
    ],
    { ...trunk, fixed: true },
  )
  carve(
    a,
    ink,
    [
      [0, 0.31, 1.798],
      [0, 0.314, 1.874, 0.135, 0.076],
      [0, 0.3, 1.932, 0.119, 0.068],
      [0, 0.301, 1.968],
    ],
    { fixed: true, finish: 6 },
  )
  carve(
    a,
    0x432d2c,
    [
      [0, 0.19, 1.624],
      [0, 0.198, 1.706, 0.117, 0.011],
      [0, 0.184, 1.806, 0.142, 0.014],
      [0, 0.183, 1.891, 0.121, 0.011],
      [0, 0.186, 1.923],
    ],
    { fixed: true },
  )
  carve(
    a,
    milk,
    [
      [0, -0.29, -1.25],
      [0, -0.255, -1.413, 0.126, 0.136],
      [0, -0.111, -1.596, 0.123, 0.103, flank],
      [0, 0.098, -1.699],
    ],
    { motion: 11 },
  )
  carve(a, milk, [
    [0, 0.285, 1.194],
    [0, 0.12, 1.151, 0.152, 0.12],
    [0, -0.091, 1.088, 0.204, 0.141],
    [0, -0.244, 1.035, 0.2, 0.122],
    [0, -0.458, 0.927, 0.176, 0.111],
    [0, -0.674, 0.814, 0.094, 0.078],
    [0, -0.942, 0.627],
  ])
  let lead = true
  a.pair(() => {
    stagMane(a, boss)
    stagStride(a, lead, coat)
    lead = false
    antlers(a, boss)
    ears(
      a,
      [
        [0.175, 0.57, 1.12],
        [0.32, 0.546, 1.141, 0.08, 0.08],
        [0.526, 0.59, 1.097, 0.146, 0.115],
        [0.7, 0.656, 1.011, 0.13, 0.091],
        [0.858, 0.73, 0.932, 0.073, 0.051],
        [0.966, 0.795, 0.914],
      ],
      milk,
      0xa7765c,
      coat,
    )
    eye(a, 0.246, 0.472, 1.496, 0.117, 0.285, 0x7dffbb, false)
    if (!a.low) a.lens(0x050814, 0.071, 0.306, 1.939, 0.029, 0.017, 0.023, 0.31)
    carve(
      a,
      flank,
      [
        [0.138, 0.524, 1.536],
        [0.21, 0.557, 1.494, 0.023, 0.026],
        [0.299, 0.583, 1.397, 0.031, 0.029],
        [0.348, 0.569, 1.23],
      ],
      { front: true },
    )
  })
}

const dusk = 0x192c4b,
  denim = 0x345576,
  glacier = 0x639cca,
  frost = 0xbad8e6
const snow = 0xeff9fa,
  aurora = 0x57eeff

function paw(a, x, y, z, reach) {
  const detail = { sides: a.low ? 6 : 10, motion: 6 }
  const dz = reach ? 1 : -1
  carve(
    a,
    frost,
    [
      [x, y + 0.098, z - dz * 0.188],
      [x, y + 0.047, z - dz * 0.08, 0.124, 0.119],
      [x, y, z, 0.146, 0.13],
      [x, y - 0.048, z + dz * 0.123],
    ],
    detail,
  )
  for (const offset of [-1, 0, 1]) {
    const cx = x + offset * 0.094
    const cz = z + dz * (offset ? 0.077 : 0.117)
    carve(
      a,
      snow,
      [
        [cx, y + 0.033, cz - 0.103 * dz],
        [cx, y, cz - 0.024 * dz, 0.061, 0.09],
        [cx, y - 0.026, cz + 0.031 * dz, 0.058, 0.073],
        [cx, y - 0.061, cz + 0.081 * dz],
      ],
      detail,
    )
    if (!a.low && reach)
      carve(
        a,
        ink,
        [
          [cx, y - 0.049, cz + 0.031],
          [cx, y - 0.056, cz + 0.067, 0.027, 0.031],
          [cx, y - 0.087, cz + 0.105, 0.019, 0.021],
          [cx, y - 0.142, cz + 0.108],
        ],
        { ...detail, sides: 6, finish: 6 },
      )
  }
}

function wolfStride(a, coat, lead) {
  const detail = { motion: 6, sides: a.low ? 8 : 12 }
  const reach = lead ? 1.57 : 0.66
  const drop = lead ? -0.964 : -1.354
  carve(
    a,
    coat,
    [
      [0.32, 0.18, 0.37],
      [0.37, -0.098, 0.404, 0.221, 0.279],
      [0.413, -0.373, 0.462, 0.236, 0.306],
      [0.447, -0.63, 0.535, 0.178, 0.211, denim],
      [0.478, -0.762, lead ? 0.733 : 0.557, 0.154, 0.166, denim],
      [0.514, drop + 0.119, reach - 0.26, 0.108, 0.117, glacier],
      [0.524, drop + 0.105, reach - 0.13, 0.108, 0.125, frost],
      [0.524, drop + 0.046, reach - 0.027, 0.119, 0.113, frost],
      [0.524, drop, reach + 0.063],
    ],
    detail,
  )
  paw(a, 0.524, drop, reach, true)
  const shift = lead ? 0.33 : 0
  carve(
    a,
    coat,
    [
      [0.211, 0.19, -0.99],
      [0.265, -0.054, -1.117, 0.224, 0.314],
      [0.305, -0.273, -1.088, 0.251, 0.364],
      [0.345, -0.551, -0.988, 0.221, 0.293],
      [0.362, -0.704, -1.066, 0.169, 0.176, denim],
      [0.35, -0.794 + 0.32 * shift, -1.321, 0.106, 0.141, denim],
      [0.337, -0.885 + 0.61 * shift, -1.624, 0.103, 0.102, glacier],
      [0.32, -0.927 + 0.67 * shift, -1.733, 0.097, 0.105, glacier],
      [0.307, -1.076 + 0.89 * shift, -1.814, 0.083, 0.088, frost],
      [0.295, -1.247 + shift, -1.966, 0.09, 0.091, frost],
      [0.295, -1.312 + shift, -2.016, 0.104, 0.091, frost],
      [0.295, -1.404 + shift, -2.061],
    ],
    { ...detail, upright: 3 },
  )
  paw(a, 0.295, -1.379 + shift, -2.067, false)
}

function wolfRuff(a, boss, coat) {
  // A long silver saddle flows back from the cheek, breaking into two
  // wind-swept locks. Each continues the contour of the chest below it.
  const sweep = boss ? 1.21 : 0.914
  const tip = boss ? 0x9df3fe : frost
  const lock = { sides: a.low ? 6 : 10 }
  carve(
    a,
    coat,
    [
      [0.194, 0.469, 1.255],
      [0.357, 0.363, 1.09, 0.221, 0.194],
      [0.487, 0.313, 0.815, 0.239, 0.301],
      [0.641, 0.251, 0.58, 0.206, 0.29],
      [0.714 * sweep, 0.287, 0.274, 0.19, 0.236, glacier],
      [0.84 * sweep, 0.429, 0.014, 0.144, 0.17, glacier],
      [0.937 * sweep, 0.633, -0.24, 0.06, 0.081, frost],
      [0.97 * sweep, 0.904, -0.411, 0, 0, tip],
    ],
    { ...lock, streak: boss && 0x65ddf7 },
  )
  carve(
    a,
    frost,
    [
      [0.213, 0.245, 1.467],
      [0.368, 0.181, 1.282, 0.123, 0.166],
      [0.47, 0.06, 1.079, 0.159, 0.202, snow],
      [0.619, -0.027, 0.839, 0.176, 0.189, frost],
      [0.784 * sweep, -0.039, 0.487, 0.12, 0.139, glacier],
      [0.951 * sweep, 0.023, 0.228, 0.081, 0.089, glacier],
      [1.073 * sweep, 0.119, -0.017, 0.044, 0.052, frost],
      [1.16 * sweep, 0.281, -0.279, 0, 0, tip],
    ],
    lock,
  )
  carve(
    a,
    frost,
    [
      [0.108, 0.131, 1.244],
      [0.206, -0.053, 1.188, 0.183, 0.148, snow],
      [0.308, -0.169, 1.02, 0.247, 0.205, snow],
      [0.468, -0.279, 0.789, 0.21, 0.19],
      [0.598, -0.335, 0.523, 0.157, 0.144],
      [0.772, -0.384, 0.241, 0.097, 0.091, glacier],
      [1.022, -0.331, -0.237, 0, 0, glacier],
    ],
    lock,
  )
}

function wolfMuzzle(a, boss) {
  // Only the lower jaw moves about the jaw joint. The canines stay rooted
  // in the dark lip, even at the widest point of the charging snarl.
  const lower = { fixed: true, motion: 5 }
  carve(
    a,
    snow,
    [
      [0, 0.051, 1.077],
      [0, 0.017, 1.271, 0.341, 0.151],
      [0, -0.031, 1.51, 0.274, 0.114],
      [0, -0.068, 1.735, 0.223, 0.079],
      [0, -0.063, 1.878, 0.182, 0.067],
      [0, -0.039, 1.968],
    ],
    lower,
  )
  carve(
    a,
    0x1e0b1a,
    [
      [0, 0.094, 1.244],
      [0, 0.067, 1.407, 0.305, 0.088],
      [0, 0.034, 1.591, 0.274, 0.069],
      [0, 0.019, 1.786, 0.237, 0.054],
      [0, 0.018, 1.904, 0.161, 0.047],
      [0, 0.022, 1.941],
    ],
    lower,
  )
  carve(
    a,
    0x743045,
    [
      [0, 0.081, 1.44],
      [0, 0.073, 1.591, 0.087, 0.039],
      [0, 0.062, 1.731, 0.131, 0.033],
      [0, 0.059, 1.823, 0.115, 0.026],
      [0, 0.046, 1.863],
    ],
    lower,
  )
  carve(
    a,
    ink,
    [
      [0, 0.129, 1.407],
      [0, 0.102, 1.592, 0.288, 0.052],
      [0, 0.082, 1.785, 0.237, 0.044],
      [0, 0.08, 1.952, 0.177, 0.036],
      [0, 0.095, 2.007],
    ],
    { fixed: true, finish: 6 },
  )
  carve(
    a,
    ink,
    [
      [0, 0.225, 1.832],
      [0, 0.237, 1.946, 0.17, 0.098],
      [0, 0.219, 2.019, 0.193, 0.095],
      [0, 0.206, 2.073, 0.115, 0.069],
      [0, 0.218, 2.104],
    ],
    { fixed: true, finish: 6 },
  )
  a.pair(() => {
    if (!a.low) a.lens(0x050814, 0.103, 0.227, 2.054, 0.049, 0.023, 0.029, 0.36)
    carve(
      a,
      snow,
      [
        [0.176, 0.151, 1.86],
        [0.19, 0.083, 1.856, 0.054, 0.056],
        [0.196, 0.016, 1.856, 0.041, 0.046],
        [0.201, -0.047, 1.842, 0.024, 0.025],
        [0.198, boss ? -0.154 : -0.087, 1.81],
      ],
      { finish: 6 },
    )
    carve(
      a,
      snow,
      [
        [0.141, -0.027, 1.851],
        [0.141, 0.036, 1.852, 0.034, 0.039],
        [0.147, 0.079, 1.857, 0.023, 0.029],
        [0.153, 0.147, 1.862],
      ],
      { ...lower, fixed: false, sides: 6, finish: 6 },
    )
    if (!a.low)
      for (let j = 0; j < 3; j++) {
        const x = 0.04 + 0.042 * j
        carve(
          a,
          snow,
          [
            [x, 0.099, 1.931],
            [x, 0.052, 1.919, 0.021, 0.031],
            [x, 0.012, 1.914],
          ],
          { sides: 6, finish: 6 },
        )
      }
  })
}

export function wolf(a, boss) {
  const coat = boss ? denim : dusk
  const back = (u, v) => (v < -0.54 ? frost : v < 0.05 ? glacier : coat)
  const mask = (u, v) => (v < -0.29 ? snow : v > 0.49 ? coat : dusk)
  const snout = (u, v) => (v > 0.419 ? denim : snow)
  const profile = { sides: a.low ? 12 : 20 }
  carve(
    a,
    back,
    [
      [0, -0.227, -1.56],
      [0, -0.206, -1.478, 0.265, 0.294],
      [0, -0.193, -1.237, 0.441, 0.433],
      [0, -0.184, -0.966, 0.447, 0.425],
      [0, -0.174, -0.542, 0.365, 0.371],
      [0, -0.182, -0.227, 0.401, 0.44],
      [0, -0.154, 0.164, 0.523, 0.574],
      [0, -0.099, 0.454, 0.583, 0.632],
      [0, -0.015, 0.721, 0.528, 0.624],
      [0, 0.139, 0.958, 0.436, 0.478],
      [0, 0.247, 1.168, 0.402, 0.386],
      [0, 0.287, 1.369],
    ],
    profile,
  )
  carve(
    a,
    mask,
    [
      [0, 0.286, 0.742],
      [0, 0.343, 0.953, 0.421, 0.391],
      [0, 0.326, 1.159, 0.522, 0.452],
      [0, 0.313, 1.312, 0.53, 0.419],
      [0, 0.319, 1.479, 0.442, 0.332],
      [0, 0.299, 1.61, 0.327, 0.23, snout],
      [0, 0.223, 1.731, 0.257, 0.157, snout],
      [0, 0.183, 1.934, 0.227, 0.112, snout],
      [0, 0.177, 2.005, 0.159, 0.089, snout],
      [0, 0.168, 2.037],
    ],
    { ...profile, fixed: true },
  )
  wolfMuzzle(a, boss)
  carve(
    a,
    coat,
    [
      [0, -0.159, -1.136],
      [0, -0.177, -1.42, 0.163, 0.159],
      [-0.117, -0.214, -1.72, 0.211, 0.219],
      [-0.302, -0.211, -1.978, 0.243, 0.289],
      [-0.6, -0.143, -2.194, 0.291, 0.354, glacier],
      [-0.93, 0.056, -2.362, 0.26, 0.31, glacier],
      [-1.182, 0.315, -2.467, 0.224, 0.213, frost],
      [-1.301, 0.511, -2.56, 0.155, 0.144, snow],
      [-1.316, 0.739, -2.714, 0.072, 0.062, snow],
      [-1.302, 0.924, -2.891, 0, 0, snow],
    ],
    { motion: 11 },
  )
  carve(a, snow, [
    [0, 0.173, 1.083],
    [0, -0.069, 1.074, 0.317, 0.248],
    [0, -0.27, 0.969, 0.336, 0.233],
    [0, -0.521, 0.825, 0.241, 0.198, frost],
    [0, -0.693, 0.644, 0.128, 0.147, frost],
    [0, -0.798, 0.399, 0, 0, glacier],
  ])
  let lead = true
  a.pair(() => {
    wolfStride(a, coat, lead)
    lead = false
    wolfRuff(a, boss, coat)
    ears(
      a,
      [
        [0.147, 0.393, 1.143],
        [0.322, 0.599, 1.169, 0.192, 0.161],
        [0.421, 0.75, 1.169, 0.218, 0.132],
        [0.498, 0.94, 1.112, 0.178, 0.115],
        [0.572, boss ? 1.137 : 1.079, 1.029, 0.11, 0.079],
        [0.611, boss ? 1.31 : 1.213, 0.944, 0.051, 0.035],
        [0.632, boss ? 1.423 : 1.302, 0.882],
      ],
      glacier,
      dusk,
      coat,
    )
    eye(a, 0.318, 0.356, 1.636, 0.142, 0.315, aurora, true)
    carve(
      a,
      glacier,
      [
        [0.148, 0.395, 1.657],
        [0.235, 0.451, 1.605, 0.038, 0.049],
        [0.355, 0.497, 1.524, 0.05, 0.064],
        [0.457, 0.512, 1.379, 0.041, 0.043],
        [0.491, 0.49, 1.223, 0, 0, coat],
      ],
      { front: true },
    )
  })
}
