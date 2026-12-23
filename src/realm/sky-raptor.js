// The wing has a solid leading edge. Remiges grow along its underside,
// with the longest primaries separating into fingers at the wrist.
const ink = 0x141c35
const gold = 0xf0a53d
const bone = 0xffe9bb
const slate = 0x39456b

function quill(a, start, bend, end, width, color, tip, joint = 1) {
  const n = a.low ? 5 : 8
  const strips = a.low ? 2 : 4
  for (let i = 0; i <= n; i++) {
    const v = i / n,
      u = 1 - v
    const at = (k) => u * u * start[k] + 2 * u * v * bend[k] + v * v * end[k]
    const dx = u * (bend[0] - start[0]) + v * (end[0] - bend[0])
    const dy = u * (bend[1] - start[1]) + v * (end[1] - bend[1])
    const factor =
      (width * (0.32 * u + Math.sin(Math.PI * v) ** 0.6 * 0.9 + 0.017)) / Math.hypot(dx, dy)
    for (let j = 0; j <= strips; j++) {
      const w = j / strips,
        f = w * 2 - 1
      const edge = Math.abs(f)
      const d = f * factor * (f < 0 ? 1 : 0.76)
      const dark = v > 0.77 ? tip : color
      const k = a.vertex(
        at(0) - dy * d,
        at(1) + dx * d,
        at(2) + width * (0.28 - 0.41 * edge - 0.19 * f),
        dark,
        joint,
        5,
        0.6 + 0.31 * v + 0.075 * (1 - edge),
        w,
        v,
      )
      if (i && j) {
        a.tri(k - strips - 2, k - 1, k)
        a.tri(k - strips - 2, k, k - strips - 1)
      }
    }
  }
}

function flight(a, boss) {
  const shoulder = boss ? 0x92512a : 0x485b78
  const wrist = boss ? 0xf9be55 : 0x8fa6bc
  const accent = boss ? 0xffde8b : 0xc6d5d7
  const outer = boss ? 0x313044 : 0x232845
  // One continuous arched leading edge from shoulder to wrist.
  a.sweep(
    shoulder,
    [
      [0.165, 0.15, 0.06, 0],
      [0.43, 0.178, 0.243, 0.28, 0.325],
      [0.728, 0.189, 0.282, 0.292, 0.326],
      [1.053, 0.275, 0.276, 0.291, 0.317],
      [1.377, 0.449, 0.237, 0.253, 0.258, wrist],
      [1.649, 0.639, 0.149, 0.216, 0.207, wrist],
      [1.98, 0.784, 0.036, 0.191, 0.175, wrist],
      [2.316, 0.933, -0.124, 0.128, 0.114, accent],
      [2.814, 1.117, -0.34, 0, 0, accent],
    ],
    1,
    11,
  )
  const feathers = [
    [2.06, 0.798, 2.956, 1.019, 3.784, 1.701, 0.158],
    [1.943, 0.69, 3.061, 0.847, 3.973, 1.111, 0.191],
    [1.873, 0.601, 3.071, 0.58, 3.875, 0.489, 0.233],
    [1.741, 0.496, 2.673, 0.38, 3.563, -0.074, 0.252],
    [1.64, 0.477, 2.501, 0.172, 3.149, -0.493, 0.248],
    [1.486, 0.391, 2.23, 0.035, 2.713, -0.75, 0.244],
    [1.34, 0.288, 1.891, -0.024, 2.296, -0.882, 0.237],
    [1.16, 0.21, 1.59, -0.18, 1.904, -0.974, 0.243],
    [0.945, 0.14, 1.248, -0.237, 1.513, -1.022, 0.233],
    [0.78, 0.135, 1.012, -0.316, 1.121, -0.943, 0.221],
    [0.54, 0.13, 0.673, -0.367, 0.865, -0.807, 0.216],
    [0.305, 0.042, 0.492, -0.333, 0.624, -0.667, 0.181],
  ]
  for (const [i, [x, y, bx, by, xx, yy, w]] of feathers.entries()) {
    const d = i < 5 ? i * 0.067 : 0.34
    const p = boss ? 1 : 0.906
    quill(
      a,
      [x, y, 0.084],
      [bx * p, by, -0.286 - d],
      [xx * p, yy * p, -1.234 - d],
      w,
      i < 5 ? outer : slate,
      i < 2 && boss ? 0xc28030 : ink,
    )
    // Short coverts form a single contrasting band following the ulna.
    if (i === 11) break
    quill(
      a,
      [x - 0.118, y + 0.037, 0.234],
      [x * 0.7 + bx * 0.3, 0.46 * y + 0.54 * by, 0.065 - d * 0.25],
      [0.47 * x + 0.53 * xx * p, 0.45 * y + 0.55 * yy, -0.477 - 0.23 * d],
      w * 0.97,
      i < 5 ? wrist : shoulder,
      i < 6 ? accent : wrist,
    )
  }
}

export function raptor(a, boss) {
  const { loft, pair, sweep, lens, limb } = a
  const down = boss ? 0xfff1d2 : 0xd9dbd8
  const mantle = boss ? 0x412b29 : 0x273555
  // Breast, bowed neck, domed head and a strongly hooked upper mandible.
  loft(
    mantle,
    [
      [-1.73, -0.667],
      [-1.36, -0.419, 0.341, 0.274],
      [-0.842, -0.235, 0.476, 0.425],
      [-0.378, -0.14, 0.58, 0.594],
      [0.104, -0.018, 0.576, 0.613],
      [0.415, 0.068, 0.473, 0.51],
      [0.781, 0.146, 0.318, 0.294],
      [0.956, 0.179],
    ],
    a.low ? 12 : 18,
  )
  loft(
    down,
    [
      [0.006, 0.393],
      [0.318, 0.323, 0.432, 0.378],
      [0.603, 0.339, 0.509, 0.465],
      [0.871, 0.33, 0.503, 0.424],
      [1.101, 0.29, 0.407, 0.338],
      [1.247, 0.297, 0.214, 0.163],
      [1.311, 0.247],
    ],
    a.low ? 12 : 20,
  )
  limb(
    0x985321,
    [
      [0, 0.273, 1.116],
      [0, 0.161, 1.248, 0.169, 0.197],
      [0, 0.075, 1.307, 0.129, 0.186],
      [0, 0.052, 1.403],
    ],
    0,
    6,
  )
  sweep(
    gold,
    [
      [0, 0.31, 1.021, 0],
      [0, 0.298, 1.158, 0.18, 0.163],
      [0, 0.289, 1.328, 0.163, 0.149],
      [0, 0.228, 1.471, 0.134, 0.127],
      [0, 0.149, 1.55, 0.096, 0.087, 0xcf771f],
      [0, 0.048, 1.57, 0.061, 0.054, 0x563621],
      [0, -0.062, 1.519, 0, 0, 0x221927],
    ],
    0,
    6,
  )
  pair(() => {
    lens(ink, 0.239, 0.338, 1.181, 0.148, 0.107, 0.091, 0.314)
    lens(boss ? 0xffac17 : 0x60eeff, 0.239, 0.325, 1.239, 0.096, 0.066, 0.052, 0.343, 10)
    // A falcon's cheek mark slopes back under a pale overhanging brow.
    sweep(
      mantle,
      [
        [0.187, 0.322, 1.179, 0],
        [0.29, 0.294, 1.154, 0.09],
        [0.359, 0.199, 1.087, 0.051],
        [0.409, 0.116, 0.938, 0.058],
        [0.327, 0.061, 0.814, 0],
      ],
      0,
      11,
    )
    sweep(
      down,
      [
        [0.087, 0.342, 1.274, 0],
        [0.166, 0.373, 1.247, 0.053],
        [0.278, 0.438, 1.208, 0.081],
        [0.371, 0.468, 1.109, 0.085],
        [0.459, 0.529, 0.915, 0.067],
        [0.449, 0.603, 0.508, 0],
      ],
      0,
      11,
    )
    lens(0x432619, 0.104, 0.32, 1.443, 0.023, 0.029, 0.017, 0.39)
    if (boss) {
      quill(
        a,
        [0.237, 0.564, 0.996],
        [0.476, 0.743, 0.594],
        [0.639, 0.931, -0.168],
        0.116,
        down,
        0xf8b958,
        0,
      )
      quill(
        a,
        [0.315, 0.514, 0.882],
        [0.485, 0.651, 0.473],
        [0.696, 0.67, 0.036],
        0.088,
        down,
        down,
        0,
      )
    }
    flight(a, boss)
    // Throat tapers into the darker breast without a separate chest plate.
    for (let j = 0; j < 4; j++) {
      const k = j / 4
      quill(
        a,
        [0.043 + 0.291 * k, 0.219, 1.019],
        [0.068 + 0.382 * k, -0.135, 0.953],
        [0.049 + 0.467 * k, -0.459 + 0.296 * k, 0.505],
        0.142,
        down,
        boss ? 0xd8ae76 : 0xa6b5c4,
        0,
      )
    }
    // Folded tarsus and hooked talons, tucked while gliding.
    limb(
      mantle,
      [
        [0.23, -0.089, -0.271],
        [0.294, -0.385, -0.27, 0.211, 0.277],
        [0.344, -0.585, -0.169, 0.201, 0.224],
        [0.39, -0.716, 0.056, 0.116, 0.143],
        [0.38, -0.797, 0.126],
      ],
      4,
    )
    sweep(
      gold,
      [
        [0.38, -0.58, 0.052, 0],
        [0.384, -0.685, 0.07, 0.084],
        [0.39, -0.811, 0.19, 0.076],
        [0.39, -0.897, 0.293, 0.113],
        [0.39, -0.929, 0.364, 0],
      ],
      4,
      6,
      6,
    )
    for (const i of [-1, 0, 1]) {
      const x = 0.389 + i * 0.092,
        z = 0.43 - 0.079 * Math.abs(i)
      sweep(
        gold,
        [
          [0.39, -0.868, 0.231, 0],
          [x, -0.873, 0.315, 0.057],
          [x + 0.021 * i, -0.923, z, 0.051],
          [x + 0.024 * i, -1.012, z + 0.055, 0.034, 0.034, ink],
          [x, -1.11, z - 0.038, 0, 0, ink],
        ],
        4,
        6,
        5,
      )
    }
    for (let i = 0; i < 4; i++) {
      const d = i / 3
      quill(
        a,
        [0.043 + d * 0.159, -0.282, -0.684],
        [0.132 + d * 0.474, -0.863, -1.58],
        [0.112 + d * 0.809, -1.52 + d * 0.25, -2.53 + d * 0.38],
        0.183,
        slate,
        boss ? bone : 0xb1cedb,
        11,
      )
    }
  })
}
