// Local +Z points along the bill or snout. All moving layers share a
// single indexed skin. The fine tier adds rachises, claws and scale inlays.
const sides = [-1, 1]
const horn = 1, glow = 2, iris = 3, gilt = 4, shell = 7
const night = 0x18182c, brass = 0xc98a41, amber = 0xffcc73, cream = 0xffecbc

function pheasant({ sweep, stone, thorn, finishBase }, low) {
  const flame = 0xed4425, ruby = 0xac1938, plum = 0x501736, teal = 0x126372
  const n = low ? 7 : 12

  // Teardrop breast and upright neck, with a barred golden ruff.
  sweep(0, ruby, [
    [0, 1.16, -1, 0], [0, 1.16, -0.79, 0.25, 0.22, plum],
    [0, 1.12, -0.43, 0.435, 0.365], [0, 1.08, 0, 0.52, 0.465],
    [0, 1.09, 0.39, 0.464, 0.477, flame], [0, 1.14, 0.62, 0.345, 0.38, flame],
    [0, 1.22, 0.78, 0.2, 0.24, amber], [0, 1.25, 0.83, 0],
  ], n, 0, (_, y, x, c) => y > 0.63 ? plum : y < -0.65 ? ruby : c)
  sweep(1, amber, [
    [0, 1.01, 0.38, 0], [0, 1.2, 0.44, 0.34, 0.32, flame],
    [0, 1.33, 0.53, 0.37, 0.34, plum], [0, 1.408, 0.57, 0.365, 0.33],
    [0, 1.447, 0.59, 0.34, 0.31, night], [0, 1.51, 0.63, 0.326, 0.31],
    [0, 1.556, 0.66, 0.285, 0.3, night], [0, 1.61, 0.705, 0.276, 0.29],
    [0, 1.777, 0.787, 0.185, 0.185, cream], [0, 1.846, 0.82, 0],
  ], n, 0, (_, y, x, c) => y < -0.76 ? cream : c)
  sweep(1, flame, [
    [0, 1.81, 0.494, 0], [0, 1.84, 0.671, 0.17, 0.18],
    [0, 1.831, 0.84, 0.235, 0.216], [0, 1.811, 1.012, 0.19, 0.146],
    [0, 1.809, 1.116, 0.069, 0.079, amber], [0, 1.78, 1.14, 0],
  ], n, 0, (_, y) => y > 0.71 ? amber : y < -0.5 ? cream : night)
  sweep(1, amber, [
    [0, 1.799, 0.983, 0.139, 0.082], [0, 1.786, 1.117, 0.115, 0.091],
    [0, 1.748, 1.22, 0.081, 0.056, brass], [0, 1.699, 1.316, 0.039, 0.045, night],
    [0, 1.626, 1.365, 0],
  ], n, horn)
  thorn(1, brass, [0, 1.712, 1.006], [0, 1.683, 1.16], [0, 1.692, 1.288], 0.074, horn)
  // Narrow crest streamers echo the split tail, even in silhouette.
  for (let j = -1; j <= 1; j++) {
    const main = !j
    sweep(1, main ? amber : ruby, [
      [0.085 * j, 1.976, 0.952, 0.052, 0.03],
      [0.115 * j, 2.026, 0.697, 0.108, 0.057, amber],
      [0.166 * j, main ? 2.194 : 2.091, 0.423, 0.088, 0.037],
      [0.21 * j, main ? 2.265 : 2.136, 0.17, 0.059, 0.028, main ? cream : flame],
      [0.245 * j, main ? 2.2 : 2.04, main ? -0.19 : -0.04, 0],
    ], low ? 4 : 7, horn)
  }

  for (const s of sides) {
    const leg = s < 0 ? 4 : 5, wing = leg + 2
    stone(1, ruby, s * 0.191, 1.825, 0.886, 0.071, 0.108, 0.182)
    stone(1, amber, s * 0.24, 1.851, 0.893, 0.052, 0.052, 0.066, iris)
    thorn(1, cream, [s * 0.173, 1.899, 1.004], [s * 0.243, 1.93, 0.829],
      [s * 0.27, 1.911, 0.532], 0.042, horn)
    sweep(leg, plum, [
      [s * 0.218, 1.1, -0.057, 0.087], [s * 0.234, 0.827, 0.067, 0.189, 0.183, ruby],
      [s * 0.235, 0.647, 0.067, 0.128], [s * 0.23, 0.433, -0.123, 0.068, 0.079, brass],
      [s * 0.224, 0.361, -0.128, 0.057, 0.06, amber], [s * 0.204, 0.117, 0.007, 0.04, 0.047, brass],
      [s * 0.207, 0.054, 0.044, 0.062, 0.047, amber], [s * 0.209, 0.045, 0.085, 0],
    ], n, horn)
    for (let j = -1; j <= 1; j++) {
      const x = s * 0.208
      sweep(leg, brass, [
        [x, 0.063, 0.015, 0.044], [x + j * 0.064, 0.041, 0.165, 0.035],
        [x + j * 0.106, 0.034, j ? 0.212 : 0.289, 0.023, 0.025, night],
        [x + j * 0.129, 0.008, j ? 0.27 : 0.356, 0],
      ], low ? 4 : 6, horn)
    }
    // Layered primaries pivot from the same shoulder. Each folded wing
    // opens to reveal a golden stripe across the darker flight feathers.
    sweep(wing, teal, [
      [s * 0.394, 1.119, -0.925, 0], [s * 0.476, 1.184, -0.581, 0.116, 0.159],
      [s * 0.472, 1.19, -0.084, 0.168, 0.311, plum],
      [s * 0.44, 1.212, 0.248, 0.144, 0.269, ruby], [s * 0.37, 1.255, 0.49, 0],
    ], n)
    for (let j = 0; j < 5; j++) {
      const h = 1.36 - j * 0.109
      sweep(wing, j % 2 ? teal : night, [
        [s * 0.49, 1.27, 0.26, 0.03, 0.074], [s * 0.599, h + 0.04, -0.149, 0.063, 0.131, ruby],
        [s * (0.633 - j * 0.009), h, -0.405, 0.048, 0.105, amber],
        [s * (0.623 - j * 0.009), h - 0.014, -0.521, 0.043, 0.099],
        [s * 0.586, h - 0.021, -1.055 + 0.07 * j, 0.027, 0.074],
        [s * 0.486, h + 0.034, -1.451 + 0.129 * j, 0],
      ], low ? 5 : 7, horn)
    }
  }

  // Separate fan rays: the central streamer stays fixed, three pairs
  // hinge progressively wider as the bird lines up its volley.
  for (let i = -3; i <= 3; i++) {
    const part = i ? 7 + 2 * Math.abs(i) - Number(i < 0) : 3
    const length = 2.34 - 0.315 * Math.abs(i)
    const ray = (t, width, c) => [
      i * (0.038 + 0.177 * t), 1.166 + (0.72 - Math.abs(i) * 0.159) * t + 0.119 * Math.sin(Math.PI * t),
      -0.645 - length * t, width, 0.41 * width, c,
    ]
    sweep(part, flame, [
      ray(0, 0.082, plum), ray(0.24, 0.161, ruby), ray(0.56, 0.132, flame),
      ray(0.655, 0.13, amber), ray(0.697, 0.13, night), ray(0.817, 0.133, teal),
      ray(0.876, 0.116, night), ray(0.923, 0.08, amber), ray(1, 0, cream),
    ], low ? 5 : 7, horn)
  }
  const coarse = finishBase()
  for (let i = -3; i <= 3; i++) {
    const part = i ? 7 + 2 * Math.abs(i) - Number(i < 0) : 3
    const x = i * 0.178, y = 1.806 - Math.abs(i) * 0.125, z = -2.505 + Math.abs(i) * 0.25
    stone(part, amber, x, y + 0.05, z, 0.084, 0.034, 0.122, gilt)
    stone(part, 0x75ffe3, x, y + 0.077, z, 0.037, 0.02, 0.071, glow)
    if (!low) thorn(part, cream, [i * 0.083, 1.472 - 0.039 * Math.abs(i), -1.14 + 0.069 * Math.abs(i)],
      [i * 0.139, 1.73 - 0.089 * Math.abs(i), -1.957 + 0.177 * Math.abs(i)], [x, y + 0.055, z], 0.015, gilt)
  }
  for (const s of sides) {
    const wing = s < 0 ? 6 : 7
    for (let j = 0; j < (low ? 4 : 8); j++) {
      const y = 1.39 - 0.091 * (j % 4)
      const z = 0.26 - Math.floor(j / 4) * 0.2
      thorn(wing, j % 2 ? flame : amber, [s * 0.506, y, z],
        [s * 0.63, y - 0.03, z - 0.15], [s * 0.677, y - 0.067, z - 0.346], 0.073, horn)
    }
    thorn(1, amber, [s * 0.217, 1.76, 0.85], [s * 0.295, 1.702, 0.628], [s * 0.342, 1.61, 0.217], 0.074, horn)
    thorn(1, plum, [s * 0.19, 1.83, 0.759], [s * 0.262, 1.802, 0.568], [s * 0.244, 1.763, 0.35], 0.047)
  }
  return coarse
}

function pangolin({ sweep, stone, thorn, finishBase }, low) {
  const tide = 0x4588a2, deep = 0x223054, pearl = 0xade2ed, opal = 0x53f9fd, sand = 0xad7858
  const n = low ? 8 : 12
  sweep(0, deep, [
    [0, 0.814, -1.32, 0], [0, 0.835, -1.063, 0.448, 0.291],
    [0, 0.903, -0.589, 0.662, 0.495], [0, 0.918, -0.08, 0.732, 0.604],
    [0, 0.886, 0.444, 0.683, 0.524], [0, 0.879, 0.897, 0.509, 0.382],
    [0, 0.82, 1.15, 0.322, 0.276], [0, 0.82, 1.2, 0],
  ], n, 0, (_, y) => y > -0.42 ? deep : y < -0.79 ? cream : sand)
  sweep(3, deep, [
    [0, 0.459, -2.68, 0], [0, 0.5, -2.442, 0.137, 0.122],
    [0, 0.573, -2.091, 0.216, 0.171], [0, 0.67, -1.778, 0.272, 0.224],
    [0, 0.746, -1.454, 0.341, 0.234], [0, 0.78, -1.113, 0.438, 0.283],
    [0, 0.89, -0.766, 0.33, 0.21],
  ], n, horn)
  for (let j = 0; j < 6; j++) {
    const w = 0.51 - 0.056 * j
    const y = 0.843 - 0.061 * j, z = -0.99 - 0.233 * j
    sweep(3, tide, [
      [0, y, z, 0.84 * w, 0.56 * w, deep], [0, y - 0.024, z - 0.128, w, w * 0.688],
      [0, y - 0.05, z - 0.242, w, w * 0.722, pearl],
      [0, y + 0.129, z - 0.51, 0, 0, amber],
    ], n, shell)
  }
  // Slim, low muzzle and rounded ears silhouette against the mantle.
  sweep(1, sand, [
    [0, 0.94, 0.659, 0], [0, 0.94, 0.842, 0.336, 0.278, deep],
    [0, 0.886, 1.113, 0.394, 0.328], [0, 0.837, 1.344, 0.286, 0.236],
    [0, 0.718, 1.552, 0.167, 0.131, cream], [0, 0.638, 1.749, 0.099, 0.089, cream],
    [0, 0.614, 1.793, 0],
  ], n, 0, (_, y, x, c) => y < -0.47 ? cream : y > 0.36 ? deep : c)
  stone(1, night, 0, 0.657, 1.766, 0.113, 0.093, 0.114)
  for (const s of sides) {
    stone(1, deep, s * 0.301, 0.936, 1.288, 0.082, 0.111, 0.18, horn)
    stone(1, amber, s * 0.356, 0.925, 1.306, 0.047, 0.061, 0.094, iris)
    stone(1, sand, s * 0.37, 1.019, 1.089, 0.091, 0.132, 0.108)
    stone(1, night, s * 0.423, 1.034, 1.123, 0.037, 0.09, 0.063)
    thorn(1, pearl, [s * 0.147, 0.996, 1.457], [s * 0.292, 1.034, 1.304],
      [s * 0.32, 1.195, 1.077], 0.071, shell)
    for (let j = 0; j <= 1; j++) {
      const leg = (s < 0 ? 4 : 5) + j * 2
      const z = j ? -0.747 : 0.752
      sweep(leg, sand, [
        [s * 0.442, 1.014, z, 0], [s * 0.501, 0.717, z, 0.216, 0.226, deep],
        [s * 0.539, 0.485, z - 0.151, 0.185, 0.206, deep],
        [s * 0.505, 0.255, z - 0.022, 0.147, 0.164],
        [s * 0.5, 0.147, z + 0.033, 0.153, 0.137, brass],
        [s * 0.497, 0.085, z + 0.038, 0.153, 0.127, deep],
        [s * 0.497, 0.006, z + 0.036, 0],
      ], n)
      for (let k = -1; k <= 1; k++) {
        const x = s * 0.498 + k * 0.081
        sweep(leg, night, [
          [x, 0.144, z + 0.069, 0.064], [x, 0.112, z + 0.174, 0.057, 0.071, brass],
          [x, 0.081, z + 0.247, 0.041, 0.042, cream],
          [x + k * 0.029, 0.005, z + (j ? 0.299 : k ? 0.324 : 0.389), 0],
        ], low ? 4 : 6, horn)
      }
    }
  }

  // A staggered roof of curved, overlapping shields. Each courses down
  // the flanks from the spine; the trailing tips lift when the shell braces.
  const bands = [
    [0.934, 0.878, 0.544, 0.39], [0.66, 0.884, 0.667, 0.499],
    [0.375, 0.907, 0.725, 0.554], [0.069, 0.913, 0.747, 0.601],
    [-0.239, 0.907, 0.751, 0.6], [-0.545, 0.886, 0.701, 0.571],
    [-0.811, 0.856, 0.633, 0.469], [-1.05, 0.827, 0.519, 0.354],
  ]
  for (const [j, [z, cy, w, h]] of bands.entries()) {
    const count = low ? 5 + j % 2 : 7 + j % 2
    for (let index = 0; index < count; index++) {
      const angle = 2.94 * (index / (count - 1) - 0.5)
      const u = Math.sin(angle), v = Math.cos(angle)
      const size = (low ? 0.43 : 0.304) * w
      const base = angle === 0 || j === 0 ? pearl : (index + j) % 3 ? tide : deep
      const plate = (t, rise, width, thickness, c) => [
        u * (w + rise), cy + v * (h + rise), z - t,
        size * width * (0.57 + 0.43 * v), size * thickness * (1.6 - 0.6 * v), c,
      ]
      sweep(0, base, [
        plate(-0.23, -0.111, 0.45, 0.42, deep),
        plate(0, 0, 1.05, 0.66, deep),
        plate(0.174, 0.064, 1.08, 0.59, base),
        plate(0.279, 0.092, 0.72, 0.376, j % 3 ? pearl : amber),
        plate(0.423, 0.142, 0, 0, cream),
      ], low ? 5 : 7, shell)
    }
  }
  const coarse = finishBase()
  for (let j = 0; j < 6; j++) {
    const y = 1.16 - 0.099 * j, z = -1.24 - 0.233 * j
    stone(3, j % 2 ? pearl : amber, 0, y, z, 0.08, 0.052, 0.135, gilt)
  }
  for (let j = 0; j < bands.length; j += 2) {
    const [z, cy, , h] = bands[j]
    stone(0, opal, 0, cy + h + 0.201, z - 0.159, 0.082, 0.052, 0.204, glow)
    if (!low) for (const s of sides) {
      thorn(0, amber, [0, cy + h + 0.229, z - 0.163],
        [s * 0.147, cy + h + 0.156, z - 0.226], [s * 0.202, cy + h + 0.093, z - 0.358], 0.023, gilt)
    }
  }
  for (const s of sides) {
    stone(1, deep, s * 0.051, 0.685, 1.828, 0.026, 0.018, 0.035)
    for (let j = 0; j < 3; j++) {
      const x = s * (0.21 + 0.055 * j)
      thorn(1, amber, [x, 0.739, 1.407 - j * 0.08], [x + s * 0.048, 0.739, 1.417 - j * 0.095],
        [x + s * 0.244, 0.674 + 0.029 * j, 1.324 - j * 0.107], 0.012, horn)
    }
  }
  return coarse
}

export function groundLoom(api, id, low) {
  const bird = id === 'plume'
  const coarse = (bird ? pheasant : pangolin)(api, low)
  const mesh = api.geometry()
  mesh.userData.coarse = coarse
  mesh.userData.anatomy = bird ? [8, 1.803, 0.254] : [9, 0.877, 0.371]
  mesh.userData.pawWidth = bird ? 0.208 : 0.5
  return mesh
}
