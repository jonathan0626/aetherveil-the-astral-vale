const { sin, cos, PI, hypot } = Math
const shale = 0x322238,
  wine = 0x702237,
  ember = 0xdc5a20,
  horn = 0xffd18a

// The width, depth and pitch of each rib follow the fall of the neck.
// A narrow band of copper belly scales runs continuously down to the tail.
function spine({ vertex, tri, seam, count, low, sweep }, hide, boss) {
  const ribs = [
    [1.57, 0.58, 0.27, 0.28],
    [1.27, 0.58, 0.31, 0.32],
    [1.04, 0.46, 0.305, 0.33],
    [0.87, 0.24, 0.36, 0.37],
    [0.7, -0.05, 0.48, 0.48],
    [0.43, -0.24, 0.58, 0.55],
    [0.13, -0.32, 0.58, 0.57],
    [-0.25, -0.39, 0.455, 0.46],
    [-0.58, -0.46, 0.35, 0.38],
    [-0.91, -0.54, 0.39, 0.39],
    [-1.24, -0.62, 0.32, 0.32],
    [-1.54, -0.72, 0.23, 0.24],
    [-1.8, -0.89, 0.187, 0.19],
  ]
  const n = low ? 12 : 16
  const root = vertex(0, 0.59, 1.66, hide)
  const keel = []
  for (let i = 0; i < ribs.length; i++) {
    const [z, y, w, h] = ribs[i]
    const next = ribs[Math.min(i + 1, ribs.length - 1)],
      prev = ribs[Math.max(i - 1, 0)]
    const dy = next[1] - prev[1],
      dz = next[0] - prev[0]
    const base = count()
    for (let j = 0; j < n; j++) {
      const angle = (j * 2 * PI) / n,
        u = cos(angle),
        v = sin(angle)
      const d = (v * h) / hypot(dy, dz)
      const tint = v < -0.79 ? 0x622326 : v < -0.46 ? wine : hide
      vertex(
        -w * u,
        y - dz * d,
        z + dy * d,
        tint,
        11,
        7,
        0.79 + 0.15 * v,
        0.5 + 0.5 * u,
        i / (ribs.length - 1),
      )
      if (i) seam(base, j, n)
      else tri(root, base + ((j + 1) % n), base + j)
    }
    keel.push([z, y, w, h, dz / hypot(dy, dz), -dy / hypot(dy, dz)])
  }
  const end = vertex(0, -0.98, -1.931, hide, 11, 7, 0.76, 0.5, 1)
  for (let j = 0; j < n; j++) tri(end, end - n + j, end - n + ((j + 1) % n))
  // Overlap the hard scutes at the throat. Their convex outer surface
  // wraps the rib cage, with the projecting tip shading the next row.
  const facets = low ? 6 : 10
  for (let k = 0; k <= 20; k++) {
    for (let j = 0; j <= facets; j++) {
      const u = (2 * j) / facets - 1
      const t = 2.21 + 0.25 * k + 0.32 * (1 - Math.abs(u))
      const i = Math.floor(t),
        r = t - i
      const [z, y, w, h, ny, nz] = keel[i],
        b = keel[i + 1]
      const d =
        (h + (b[3] - h) * r) * Math.sqrt(1 - 0.41 * u * u) +
        (k === 0 || k === 20 ? -0.04 : k % 2 ? 0.043 : 0.013) -
        0.034 * u * u
      const shade = k % 2 ? 0.89 : 0.49
      const p = vertex(
        0.64 * u * (w + (b[2] - w) * r),
        y + (b[1] - y) * r + d * (ny + (b[4] - ny) * r),
        z + (b[0] - z) * r + d * (nz + (b[5] - nz) * r),
        k % 2 ? 0xd58644 : 0x7b341d,
        11,
        7,
        shade * (1 - 0.67 * u * u),
        j / facets,
        k * 0.032,
      )
      if (k && j) {
        tri(p - facets - 2, p - 1, p)
        tri(p - facets - 2, p, p - facets - 1)
      }
    }
  }
  // The crest runs back from the skull, shortening over the shoulders.
  const crest = boss
    ? [
        [0.847, 1.51, 0.48],
        [0.759, 1.04, 0.39],
        [0.53, 0.71, 0.31],
        [0.267, 0.41, 0.24],
      ]
    : [
        [0.773, 1.1, 0.24],
        [0.535, 0.71, 0.17],
      ]
  for (const [y, z, h] of crest) {
    sweep(
      shale,
      [
        [0, y - 0.15, z + 0.06, 0.104, 0.204],
        [0, y + 0.03, z, 0.076, 0.17],
        [0, y + h * 0.66, z - 0.18, 0.051, 0.093, wine],
        [0, y + h, z - 0.42, 0, 0, 0xfa9a45],
      ],
      0,
      7,
      low ? 4 : 7,
    )
  }
  sweep(
    hide,
    [
      [0, -0.75, -1.56, 0.21],
      [0, -0.88, -1.78, 0.199],
      [0.04, -1.1, -2.03, 0.17],
      [0.14, -1.39, -2.27, 0.15],
      [0.34, -1.67, -2.54, 0.136],
      [0.63, -1.84, -2.8, 0.117],
      [0.97, -1.91, -3, 0.106],
      [1.31, -1.9, -3.16, 0.09, 0.09, wine],
      [1.63, -1.77, -3.29, 0.077, 0.077, wine],
      [1.86, -1.53, -3.38, 0.067, 0.067, ember],
      [1.97, -1.21, -3.47, 0.047, 0.047, ember],
      [1.94, -0.91, -3.52, 0, 0, horn],
    ],
    11,
    7,
    low ? 7 : 11,
  )
}

// Each tendon is a cubic from the wrist to a fingertip. The same samples
// drive the bone and both leaves of leather, even on the lowest detail mesh.
function wing({ low, sweep, vertex, tri }, boss, hide) {
  const wrist = [1.94, 1.63, 0.29]
  const fingers = [
    [
      [2.58, 2.09, 0.04],
      [3.52, 1.98, -0.75],
      [3.82, 0.86, -1.44],
    ],
    [
      [2.64, 1.58, -0.13],
      [3.13, 0.83, -1.18],
      [3.35, -0.24, -1.82],
    ],
    [
      [2.17, 1.25, -0.39],
      [2.34, 0.29, -1.36],
      [2.48, -0.82, -1.98],
    ],
    [
      [1.72, 1.09, -0.42],
      [1.53, 0.02, -1.25],
      [1.43, -0.99, -1.82],
    ],
    [
      [1.31, 1.32, 0.31],
      [1.11, -0.06, -0.43],
      [0.29, -0.08, 0.03],
    ],
  ]
  const steps = low ? 5 : 9,
    strips = low ? 4 : 6
  const fan = fingers.map(([a, b, c], i) => {
    const path = []
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        s = 1 - t
      const p = wrist.map(
        (v, j) => v * s * s * s + 3 * a[j] * s * s * t + 3 * b[j] * s * t * t + c[j] * t * t * t,
      )
      const w =
        i === 4
          ? 0.127 + 0.089 * t ** 3 - 0.036 * sin(PI * t)
          : (i === 0 ? 0.103 : 0.057) * (1 - t ** 1.32) + 0.022 * (1 - t) ** 9
      path.push([
        ...p,
        w,
        w,
        k === steps && i < 4 ? 0xa75532 : i === 4 && t > 0.55 ? hide : shale,
      ])
    }
    sweep(shale, path, 1, 7, i === 4 ? (low ? 7 : 10) : low ? 5 : 7)
    return path
  })
  for (let l = 0; l < 4; l++) {
    const start = vertex(...wrist, shale, 1, 9, 0.31, 0.5, 0)
    for (let k = 1; k <= steps; k++) {
      const t = k / steps,
        a = fan[l][k],
        b = fan[l + 1][k]
      for (let j = 0; j <= strips; j++) {
        const u = j / strips,
          curve = sin(PI * u)
        const bow = curve * t * (1 - t),
          scallop = curve * t ** 3
        const x = a[0] + (b[0] - a[0]) * u,
          y = a[1] + (b[1] - a[1]) * u,
          z = a[2] + (b[2] - a[2]) * u
        const tint =
          t < 0.24
            ? wine
            : t < 0.53
              ? 0x992531
              : t < 0.91
                ? boss
                  ? 0xde431c
                  : 0xeb733d
                : 0x66182c
        const index = vertex(
          x - (l === 0 ? 0.31 : l === 1 ? 0.14 : 0) * scallop,
          y + 0.15 * bow + (l === 3 ? -0.24 : 0.44) * scallop,
          z + 0.58 * bow + (l === 3 ? -0.62 : 0.37) * scallop,
          tint,
          1,
          9,
          (l === 3 ? 0.66 : 1) * (0.15 + 0.74 * curve),
          u,
          t,
        )
        if (!j) continue
        if (k === 1) tri(start, index, index - 1)
        else {
          tri(index - strips - 2, index, index - 1)
          tri(index - strips - 2, index - strips - 1, index)
        }
      }
    }
  }
  sweep(
    shale,
    [
      [1.81, 1.52, 0.28, 0.11],
      [1.92, 1.581, 0.276, 0.146],
      [1.965, 1.682, 0.319, 0.137],
      [1.94, 1.84, 0.46, 0.078, 0.077, 0xbc692f],
      [1.78, boss ? 2.13 : 1.98, 0.62, 0, 0, horn],
    ],
    1,
  )
}

// Broad rear thighs fold back at the hock. In front the arms hang free
// of the sail and reach forward, with three flexed digits on each foot.
function leg({ low, sweep }, front, hide) {
  const rows = front
    ? [
        [0.27, -0.021, 0.35],
        [0.428, -0.244, 0.336, 0.216],
        [0.57, -0.44, 0.23, 0.219],
        [0.719, -0.661, 0.113, 0.156],
        [0.778, -0.752, 0.126, 0.157],
        [0.795, -0.859, 0.282, 0.146],
        [0.755, -0.991, 0.473, 0.106],
        [0.73, -1.095, 0.61, 0.147, 0.113, wine],
        [0.72, -1.161, 0.689, 0.125, 0.085, shale],
        [0.7, -1.21, 0.71],
      ]
    : [
        [0.18, -0.39, -1.15],
        [0.29, -0.57, -1.02, 0.226],
        [0.369, -0.803, -0.867, 0.23],
        [0.38, -0.948, -0.841, 0.165],
        [0.395, -1.049, -1.113, 0.126],
        [0.41, -1.14, -1.47, 0.092],
        [0.407, -1.211, -1.55, 0.097],
        [0.399, -1.32, -1.5, 0.1],
        [0.39, -1.388, -1.41, 0.129, 0.083, shale],
        [0.38, -1.418, -1.37],
      ]
  sweep(hide, rows, 0, 7, low ? 7 : 10)
  const [x, y, z] = rows.at(-2)
  for (let j = -1; j <= 1; j++) {
    const s = front ? 1 : 0.8
    sweep(
      shale,
      [
        [x + j * 0.072, y + 0.036, z - 0.024, 0.069 * s],
        [x + j * 0.124 * s, y - 0.052 * s, z + 0.091 * s, 0.057 * s],
        [x + j * 0.149 * s, y - 0.117 * s, z + 0.131 * s, 0.04 * s, 0.045 * s, 0xce8a53],
        [x + j * 0.143 * s, y - 0.215 * s, z + 0.126 * s, 0.023 * s, 0.025 * s, horn],
        [x + j * 0.103 * s, y - 0.284 * s + 0.048 * j * j, z + 0.058 * s, 0, 0, horn],
      ],
      0,
      6,
      low ? 4 : front ? 6 : 5,
    )
  }
}

// The glass follows the turn of the face so the inner lid disappears
// into the bridge of the snout in profile.
function eye({ vertex, tri, count, low }) {
  const n = low ? 10 : 16
  const tip = vertex(0.327, 0.61, 1.965, 0xffc343, 0, 10, 1, 0.5, 0.5)
  for (let k = 0; k < 3; k++) {
    const base = count()
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n,
        u = cos(a),
        v = sin(a)
      const r = k === 2 ? 1.49 : k ? 1 : 0.67
      vertex(
        0.307 + 0.13 * u * r + 0.019 * (1 - k),
        0.61 + (0.071 * u + 0.072 * v) * r,
        1.923 - 0.126 * u * r + 0.031 * (1 - k),
        k === 2 ? 0x130d1b : 0xffac22,
        0,
        10,
        1,
        0.5 + 0.5 * Math.min(1, r) * u,
        0.5 + 0.5 * Math.min(1, r) * v,
      )
      const p = base + j,
        q = base + ((j + 1) % n)
      if (k) {
        tri(p - n, p, q)
        tri(p - n, q, q - n)
      } else tri(tip, p, q)
    }
  }
}

// Change the cross-section from a deep rounded braincase to a squared,
// overhanging muzzle. Define the lip separately from the roof of the nose.
function skull({ count, vertex, tri, seam }, hide) {
  const profile = [
    [1.16, 0.08, 0.666, 0.49],
    [1.36, 0.368, 0.943, 0.327],
    [1.55, 0.439, 0.972, 0.298],
    [1.745, 0.422, 0.896, 0.339],
    [1.899, 0.309, 0.776, 0.369],
    [2.07, 0.267, 0.666, 0.382],
    [2.248, 0.277, 0.625, 0.338],
    [2.383, 0.213, 0.582, 0.307],
    [2.454, 0.137, 0.494, 0.298],
  ]
  const section = [
    [0, 1],
    [0.505, 0.884],
    [0.843, 0.71],
    [1, 0.355],
    [0.953, 0.089],
    [0.715, 0.019],
    [0, 0],
  ]
  const n = 2 * (section.length - 1)
  for (let i = 0; i < profile.length; i++) {
    const [z, w, top, bottom] = profile[i]
    const base = count()
    for (let j = 0; j < n; j++) {
      const k = Math.min(j, n - j)
      const [width, y] = section[k]
      const x = j > n / 2 ? width : -width
      vertex(
        x * w,
        bottom + (top - bottom) * y,
        z,
        k >= 4 ? shale : k === 1 ? wine : hide,
        0,
        7,
        k === 5 ? 0.51 : 0.92,
        0.5 + 0.5 * x,
        i / (profile.length - 1),
      )
      if (i) seam(base, j, n)
    }
  }
  const cap = vertex(0, 0.399, 2.498, shale, 0, 7, 0.81, 0.5, 1)
  for (let j = 0; j < n; j++) tri(cap, cap - n + j, cap - n + ((j + 1) % n))
}

function head(a, boss, hide) {
  const { low, loft, pair, sweep, lens } = a
  skull(a, hide)
  loft(
    shale,
    [
      [1.265, 0.38],
      [1.51, 0.348, 0.353, 0.204],
      [1.717, 0.305, 0.317, 0.166],
      [2.027, 0.242, 0.221, 0.101],
      [2.257, 0.218, 0.218, 0.094],
      [2.35, 0.232, 0.155, 0.075],
      [2.389, 0.264],
    ],
    low ? 8 : 12,
    5,
  )
  loft(
    0x941615,
    [
      [1.55, 0.371],
      [1.789, 0.344, 0.238, 0.111],
      [2.15, 0.305, 0.163, 0.049],
      [2.288, 0.311],
    ],
    8,
    5,
  )
  sweep(
    shale,
    [
      [0, 0.606, 2.295],
      [0, 0.646, 2.139, 0.051, 0.053],
      [0, 0.775, 1.931, 0.081, 0.068, hide],
      [0, 0.903, 1.766, 0.096, 0.092, hide],
      [0, 1.015, 1.451, 0.06, 0.059, wine],
      [0, boss ? 1.146 : 1.036, 1.133, 0, 0, ember],
    ],
    0,
    7,
  )
  pair(() => {
    const length = boss ? 1 : 0.63
    sweep(
      shale,
      [
        [0.228, 0.746, 1.715, 0.139],
        [0.343, 0.834, 1.526, 0.17],
        [0.467, 0.944, 1.364, 0.159],
        [
          0.467 + length * 0.164,
          0.944 + length * 0.175,
          1.364 - length * 0.25,
          0.126,
          0.141,
          0x753c35,
        ],
        [
          0.467 + length * 0.26,
          0.944 + length * 0.42,
          1.364 - length * 0.56,
          0.097,
          0.082,
          0xc2763e,
        ],
        [
          0.467 + length * 0.26,
          0.944 + length * 0.657,
          1.364 - length * 0.856,
          0.049,
          0.056,
          0xf7b965,
        ],
        [0.467 + length * 0.16, 0.944 + length * 0.893, 1.364 - length * 1.16, 0, 0, horn],
      ],
      0,
      6,
      low ? 7 : 11,
    )
    sweep(
      shale,
      [
        [0.199, 0.406, 2.121],
        [0.265, 0.419, 1.969, 0.072],
        [0.365, 0.444, 1.814, 0.095, 0.097, hide],
        [0.429, 0.458, 1.59, 0.109, 0.112, wine],
        [0.551, 0.555, 1.33, 0.074, 0.075, hide],
        [0.738, 0.752, 0.927, 0, 0, 0xbc532a],
      ],
      0,
      7,
    )
    eye(a)
    sweep(
      hide,
      [
        [0.052, 0.612, 2.198],
        [0.114, 0.638, 2.082, 0.048],
        [0.173, 0.664, 2.011, 0.061, 0.059, wine],
        [0.265, 0.755, 1.929, 0.095, 0.097, wine],
        [0.367, 0.823, 1.811, 0.128, 0.136, hide],
        [0.448, 0.922, 1.609, 0.092, 0.127, shale],
        [0.55, 1.121, 1.255, 0, 0, wine],
      ],
      0,
      7,
    )
    lens(0x180b14, 0.115, 0.483, 2.423, 0.064, 0.033, 0.024, 0.49)
    for (let i = 0; i < 2; i++) {
      const x = i ? 0.138 : 0.223,
        z = i ? 2.332 : 2.189,
        len = i ? 0.116 : 0.218
      sweep(
        0xffdfae,
        [
          [x, 0.394, z, 0.042],
          [x, 0.352, z + 0.012, 0.04],
          [x, 0.352 - len * 0.68, z + 0.014, 0.019],
          [x - 0.018, 0.352 - len, z - 0.026],
        ],
        0,
        6,
        low ? 4 : 6,
      )
    }
  })
}

export function drake(a, boss) {
  const hide = boss ? 0x512034 : 0x8c2c32
  spine(a, hide, boss)
  head(a, boss, hide)
  a.pair(() => {
    wing(a, boss, hide)
    leg(a, true, hide)
    leg(a, false, hide)
  })
}
