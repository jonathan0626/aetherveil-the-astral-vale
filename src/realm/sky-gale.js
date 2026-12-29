// Windloom birds. The guardian's scythe wings and forked tail fold back
// into a shuttle. The regent spreads a second fan beneath a high lyre.
const ink = 0x102139
const pine = 0x134754
const jade = 0x167e82
const mint = 0x63e3d2
const pearl = 0xf0f5d8
const bronze = 0xd89346
const sun = 0xffd98a

// Loft a cambered vane around a cubic shaft. The extra lengthwise rings
// on the pennants carry the wave all the way into their flared tips.
function vane(a, root, elbow, wrist, tip, radius, tint, end, joint = 1) {
  const silk = joint === 12
  const steps = silk ? (a.low ? 10 : 15) : a.low ? 5 : 8
  const ribs = a.low ? 2 : 4
  for (let i = 0; i <= steps; i++) {
    const v = i / steps
    const u = 1 - v
    const at = (k) =>
      u ** 3 * root[k] + 3 * u * v * (u * elbow[k] + v * wrist[k]) + v ** 3 * tip[k]
    const slope = (k) =>
      u * u * (elbow[k] - root[k]) + 2 * u * v * (wrist[k] - elbow[k]) + v * v * (tip[k] - wrist[k])
    const x = at(0), y = at(1), z = at(2)
    const dx = slope(0), dy = slope(1)
    const length = Math.hypot(dx, dy)
    const bloom = silk ? 0.27 + 0.98 * v * v : 0.79
    const width = radius * (0.32 * u + bloom * Math.sin(Math.PI * v) ** 0.67 + 0.01)
    for (let j = 0; j <= ribs; j++) {
      const t = j / ribs
      const side = t * 2 - 1
      const rim = Math.abs(side)
      const offset = width * side / length
      const k = a.vertex(
        x - dy * offset,
        y + dx * offset,
        z + width * (0.39 - 0.49 * rim - 0.21 * side),
        v > (silk ? 0.88 : 0.74) ? end : tint,
        joint,
        silk ? 15 : 5,
        0.76 + 0.22 * v - 0.19 * rim,
        t,
        v,
      )
      if (i && j) {
        a.tri(k - ribs - 2, k - 1, k)
        a.tri(k - ribs - 2, k, k - ribs - 1)
      }
    }
  }
}

// Tip coordinates along the trailing edge, beginning at the outer wrist.
const falcon = [
  [3.94, -0.16, -1.94], [3.57, -0.34, -1.92], [3.15, -0.48, -1.91],
  [2.76, -0.55, -1.84], [2.39, -0.59, -1.7], [2.01, -0.56, -1.56],
  [1.61, -0.51, -1.41], [1.23, -0.48, -1.22], [0.85, -0.44, -1.09],
]
const phoenix = [
  [2.77, 2.67, -1.2], [3.54, 2.24, -1.37], [3.97, 1.66, -1.47],
  [4.09, 1.06, -1.51], [3.89, 0.44, -1.56], [3.54, -0.05, -1.55],
  [3.02, -0.44, -1.51], [2.51, -0.71, -1.48], [1.96, -0.83, -1.36],
  [1.45, -0.82, -1.19], [0.98, -0.72, -1.07],
]

function wing(a, boss) {
  const height = boss ? 1.16 : 0.68
  const tips = boss ? phoenix : falcon
  // Connect each vane to the same shoulder and wrist as the raised edge.
  const arm = (t) => [
    0.42 + 1.68 * t,
    0.16 + (height - 0.16) * t ** 1.45,
    0.3 - 0.56 * t * t,
  ]
  a.sweep(pine, [
    [0.15, 0.1, 0.14, 0],
    [...arm(0), 0.26, 0.31],
    [...arm(0.25), 0.23, 0.28, jade],
    [...arm(0.5), 0.2, 0.25, jade],
    [...arm(0.75), 0.17, 0.19, mint],
    [...arm(1), 0.11, 0.12, pearl],
    [2.39, height + 0.23, -0.52, 0],
  ], 1, 11)
  for (const [i, tip] of tips.entries()) {
    const t = 1 - i / tips.length
    const [x, y, z] = arm(t)
    const [tx, ty, tz] = tip
    const edge = boss ? 0.44 : 0.27
    const radius = (boss ? 0.27 : 0.235) - 0.067 * t ** 6
    vane(a, [x, y, z], [x + edge, y + t * edge, z - 0.39],
      [tx - 0.16, boss ? ty * 0.65 + 0.29 : 0.82 * t, tz + 0.51], tip,
      radius, i % 3 === 0 ? jade : pine, i === 0 ? sun : mint)
    // Short overlapping coverts trace a second arc above the flight feathers.
    if (i % 2 === 0) {
      vane(a, [x - 0.13, y, z + 0.15], [x + 0.13, y + 0.16, z + 0.21],
        [x + 0.39, y + 0.14 * t, z + 0.14],
        [x + 0.52 * (tx - x), y + 0.42 * (ty - y) - 0.13, z - 0.24],
        0.189, i % 4 ? jade : pearl, i % 4 ? sun : mint)
    }
  }
  a.sweep(bronze, [
    [0.34, 0.12, 0.49, 0],
    [0.74, 0.2, 0.555, 0.046],
    [1.17, height * 0.35 + 0.105, 0.432, 0.057, 0.035, sun],
    [1.68, height * 0.66 + 0.055, 0.172, 0.031],
    [2.14, height + 0.042, -0.17, 0],
  ], 1, 8)
}

function pennants(a, boss) {
  const root = [0.12, -0.25, -0.93]
  if (boss) {
    vane(a, root, [0.96, -1.94, -1.78], [2.53, -2.14, -3.6],
      [2.93, -0.67, -4.37], 0.29, jade, sun, 12)
    vane(a, root, [0.42, -1.86, -1.75], [1.47, -2.59, -3.1],
      [2.08, -2, -3.85], 0.25, pine, mint, 12)
    vane(a, root, [0.33, -0.72, -1.57], [0.51, -2.44, -2.72],
      [1.07, -2.67, -3.48], 0.19, pearl, sun, 12)
  } else {
    vane(a, root, [0.43, -1.02, -1.71], [1.25, -0.56, -2.97],
      [1.9, -1.27, -3.61], 0.22, pine, mint, 12)
    vane(a, root, [0.32, -0.74, -1.53], [0.53, -0.93, -2.28],
      [0.84, -0.79, -2.73], 0.16, jade, pearl, 12)
  }
}

function mask(a, boss) {
  a.loft(boss ? pearl : jade, [
    [-0.31, 0.39], [0.18, 0.36, 0.29, 0.26], [0.61, 0.36, 0.386, 0.38],
    [0.96, 0.39, 0.35, 0.341], [1.19, 0.32, 0.24, 0.212], [1.29, 0.29],
  ])
  a.sweep(bronze, [
    [0, 0.36, 1.02, 0],
    [0, 0.33, 1.23, 0.167, 0.173, sun],
    [0, 0.294, 1.47, 0.124, 0.091],
    [0, 0.212, 1.591, 0.069, 0.053, ink],
    [0, 0.085, 1.6, 0],
  ])
  a.jewel(bronze, 0, 0.598, 1.087, 0.097, 0.201, 0.081)
  a.jewel(mint, 0, 0.598, 1.153, 0.051, 0.116, 0.052, 0, true)
  a.pair(() => {
    a.sweep(ink, [
      [0.116, 0.318, 1.213, 0], [0.257, 0.373, 1.109, 0.142, 0.116],
      [0.321, 0.389, 0.967, 0.086, 0.137], [0.348, 0.418, 0.672, 0],
    ])
    a.lens(ink, 0.235, 0.37, 1.142, 0.185, 0.128, 0.09, 0.31)
    a.lens(boss ? sun : mint, 0.234, 0.373, 1.216, 0.112, 0.086, 0.043, 0.31, 10)
    // A lifted brow flows into a swept crown. The paired outer plumes
    // frame the regent's face even when the wings are fully folded.
    a.sweep(boss ? bronze : pearl, [
      [0.08, 0.409, 1.257, 0], [0.262, 0.481, 1.202, 0.042, 0.054],
      [0.39, 0.569, 0.883, 0.066, 0.09], [0.494, 0.646, 0.338, 0],
    ])
    vane(a, [0.17, 0.51, 0.98], [0.34, 0.93, 0.62], [0.65, 0.86, 0.28],
      [0.86, 0.91, -0.68], 0.143, pine, mint, 0)
    vane(a, [0.27, 0.31, 0.92], [0.49, 0.27, 0.81], [0.64, 0.41, 0.31],
      [0.78, 0.53, -0.19], 0.118, pearl, bronze, 0)
    if (boss) {
      vane(a, [0.091, 0.584, 0.81], [0.069, 1.24, 0.33], [0.661, 1.31, 0.21],
        [0.53, 1.96, -0.39], 0.177, jade, sun, 0)
      vane(a, [0.14, 0.54, 0.761], [0.24, 1.14, 0.49], [0.73, 0.92, 0.19],
        [1.02, 1.53, -0.51], 0.154, pearl, mint, 0)
    }
  })
}

export function gale(a, boss) {
  a.loft(pine, [
    [-1.72, -0.48], [-1.13, -0.307, 0.193, 0.134], [-0.56, -0.166, 0.35, 0.316],
    [-0.09, -0.034, 0.462, 0.431], [0.31, 0.006, 0.493, 0.476],
    [0.69, 0.063, 0.406, 0.433], [0.89, 0.167, 0.302, 0.36],
    [1.036, 0.073, 0.149, 0.23], [1.095, 0.069],
  ])
  mask(a, boss)
  a.pair(() => {
    wing(a, boss)
    pennants(a, boss)
    // Layer the gorget above the wings' hinges. Tucked legs keep clear
    // of the pennants as the feet extend into a strike.
    for (let i = 0; i < 3; i++) {
      const x = 0.092 + 0.117 * i
      const z = 1.04 - 0.105 * i
      vane(a, [x, 0.21, z], [x + 0.062, -0.132, z + 0.061], [x + 0.12, -0.32, z],
        [x + 0.23, -0.64 + i * 0.14, z - 0.33], 0.128, i ? jade : pearl, bronze, 0)
    }
    a.limb(ink, [
      [0.23, -0.1, 0.04], [0.27, -0.372, -0.021, 0.148, 0.235],
      [0.29, -0.569, -0.136, 0.114, 0.161], [0.284, -0.74, -0.112],
    ], 4)
    for (const side of [-1, 1]) {
      const x = 0.286 + 0.066 * side
      a.sweep(bronze, [
        [0.287, -0.528, -0.12, 0], [x, -0.686, 0.06, 0.049],
        [x, -0.748, 0.201, 0.036, 0.032, sun], [x, -0.852, 0.234, 0],
      ], 4, 6, a.low ? 4 : 7)
    }
  })
  a.jewel(bronze, 0, -0.044, 1.094, 0.139, 0.281, 0.061)
  a.jewel(mint, 0, -0.044, 1.131, 0.081, 0.183, 0.047, 0, true)
}
