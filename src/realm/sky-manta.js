// A single flexible diamond, swept back from the brow. Each half is folded
// over its leading edge. The edge markings are part of that skin.
function fin(a, boss) {
  // x, leading y and z, fall, depth of chord, billow, thickness
  const stations = [
    [0, 0.29, 1.08, 1.15, 2.68, 0.12, 0.27],
    [0.34, 0.315, 1, 1.08, 2.43, 0.15, 0.25],
    [0.7, 0.32, 0.88, 1.01, 2.21, 0.19, 0.2],
    [1.06, 0.29, 0.75, 0.92, 2.01, 0.225, 0.163],
    [1.46, 0.3, 0.59, 0.85, 1.88, 0.24, 0.132],
    [1.92, 0.395, 0.37, 0.81, 1.68, 0.225, 0.104],
    [2.37, 0.57, 0.095, 0.75, 1.35, 0.184, 0.082],
    [2.73, 0.78, -0.16, 0.64, 1.04, 0.127, 0.054],
    [3.08, 1.04, -0.48, 0.48, 0.76, 0.084, 0.038],
    [3.43, 1.23, -0.93, 0.235, 0.39, 0.033, 0.018],
    [3.65, 1.48, -1.25, 0.016, 0.023, 0.001, 0.002],
  ]
  const chord = a.low ? 8 : 12
  const segments = a.low ? 10 : 20
  const steps = chord * 2
  for (let i = 0; i <= segments; i++) {
    const u = i / segments
    const part = u * (stations.length - 1)
    const A = stations[Math.floor(part)],
      B = stations[Math.ceil(part)]
    const [x, y, z, fall, sweep, arch, thick] = A.map((v, k) => v + (B[k] - v) * (part % 1))
    const k = a.count()
    for (let j = 0; j < steps; j++) {
      const phi = (Math.PI * j) / chord
      const v = 0.5 - 0.5 * Math.cos(phi)
      const rim = Math.sin(Math.PI * v)
      const pattern = boss ? 0x04607a : 0x154570
      const dark = boss ? 0x102343 : 0x111937
      const leading = boss ? 0xf6dca0 : 0x9aebf6
      const paint =
        j === 0
          ? leading
          : j === 1
            ? 0x4197a0
            : j === chord
              ? 0x8aebe3
              : j > chord
                ? 0x274b62
                : v < 0.43
                  ? dark
                  : pattern
      a.vertex(
        (x - 0.081 * v * sweep * Math.min(1, x)) * (boss ? 1 : 0.91),
        y - fall * v * (1 + 0.59 * Math.sin(u * Math.PI)) + arch * rim + Math.sin(phi) * thick,
        z - sweep * v + Math.sin(phi) * thick * 0.67,
        paint,
        8,
        12,
        j > chord ? 0.58 : 0.81 + 0.18 * rim,
        u,
        v,
      )
      if (i) a.seam(k, j, steps)
    }
  }
}

export function manta(a, boss) {
  const { pair, sweep, lens } = a
  const indigo = 0x102a45
  const sea = boss ? 0x0a667b : 0x244878
  const foam = 0xaffff2
  // Flattened brow, soft underside, wide-set eyes.
  a.loft(
    indigo,
    [
      [-1.52, -0.69],
      [-0.88, -0.34, 0.35, 0.25],
      [0.06, -0.01, 0.82, 0.41],
      [0.58, 0.056, 0.94, 0.393],
      [0.95, 0.073, 0.8, 0.302],
      [1.18, 0.032, 0.49, 0.165],
      [1.24, 0.036],
    ],
    a.low ? 14 : 22,
  )
  a.loft(
    0x90c7c4,
    [
      [0.07, -0.6],
      [0.63, -0.267, 0.53, 0.137],
      [1.035, -0.163, 0.458, 0.089],
      [1.175, -0.12, 0.275, 0.068],
      [1.215, -0.093],
    ],
    a.low ? 10 : 16,
  )
  sweep(
    indigo,
    [
      [0, -0.18, -0.46, 0],
      [0, -0.58, -1.04, 0.17],
      [0.19, -0.81, -1.72, 0.13],
      [0.4, -0.96, -2.03, 0.118],
      [0.56, -1.09, -2.26, 0.098],
      [0.69, -1.24, -2.45, 0.085],
      [0.76, -1.4, -2.61, 0.073],
      [0.75, -1.54, -2.74, 0.061],
      [0.66, -1.7, -2.85, 0.056],
      [0.5, -1.82, -2.93, 0.05],
      [0.28, -1.93, -3, 0.043, 0.03, foam],
      [0.03, -1.98, -3.03, 0.061, 0.025, foam],
      [-0.36, -1.94, -3.04, 0, 0, foam],
    ],
    11,
    12,
  )
  sweep(
    0x08182e,
    [
      [-0.445, -0.08, 1.123, 0],
      [-0.301, -0.07, 1.19, 0.024],
      [0, -0.06, 1.22, 0.032],
      [0.301, -0.07, 1.19, 0.024],
      [0.445, -0.08, 1.123, 0],
    ],
    0,
    6,
    5,
  )
  pair(() => {
    fin(a, boss)
    lens(0x051326, 0.592, 0.106, 1.063, 0.226, 0.13, 0.096, 0.29)
    lens(0x37ffe3, 0.6, 0.108, 1.128, 0.156, 0.079, 0.079, 0.29, 10)
    sweep(sea, [
      [0.288, 0.147, 1.17, 0],
      [0.49, 0.184, 1.142, 0.066],
      [0.675, 0.232, 1.097, 0.057],
      [0.858, 0.287, 0.985, 0.046],
      [1.316, 0.36, 0.54, 0],
    ])
    // Horn-like cephalic lobes roll outwards, framing a broad mouth.
    const up = boss ? 0.37 : 0.06
    sweep(
      sea,
      [
        [0.36, -0.14, 0.66, 0],
        [0.575, -0.197, 0.827, 0.172, 0.2],
        [0.698, -0.27, 1.069, 0.159, 0.128],
        [0.807, -0.298, 1.254, 0.136, 0.109],
        [0.895, -0.284, 1.401, 0.114, 0.102],
        [0.971, -0.241, 1.488, 0.108, 0.094],
        [1.014, -0.168, 1.522, 0.087, 0.077],
        [1.079, 0.015, 1.568, 0.068, 0.061, 0x4cb9b2],
        [1.13, 0.163 + up * 0.5, 1.513, 0.046, 0.041, foam],
        [1.205, 0.282 + up, 1.398, 0, 0, foam],
      ],
      0,
      12,
    )
    for (let i = 0; i < 3; i++) {
      const x = 0.955 + i * 0.134
      sweep(
        0x77d7d7,
        [
          [x, -0.053, 0.604 - i * 0.05, 0],
          [x + 0.039, -0.126, 0.477 - i * 0.045, 0.026],
          [x + 0.08, -0.25, 0.275 - i * 0.04, 0],
        ],
        8,
        4,
        4,
      )
    }
    if (boss) {
      // A pair of long silk pennants, well behind the cephalic fins.
      sweep(
        0x237281,
        [
          [0.48, -0.21, -0.81, 0],
          [0.65, -0.57, -1.36, 0.128, 0.063],
          [0.9, -0.887, -1.83, 0.108, 0.043],
          [1.37, -1.081, -2.14, 0.086, 0.038],
          [1.81, -1.12, -2.28, 0.049, 0.029],
          [2.07, -1.046, -2.4, 0.034, 0.026, foam],
          [2.34, -0.87, -2.48, 0, 0, foam],
        ],
        11,
        12,
      )
    }
  })
}
