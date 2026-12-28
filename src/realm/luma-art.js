// The observatory's snow lynx. The armillary, star charts and coat
// embroidery share the same skin and finish atlas as the rest of the village.
const iris = 1, gloss = 2, fur = 4, metal = 5, cloth = 6, light = 8
const snow = 0xfffcf2, pearl = 0xe3edf6, mist = 0xa6c2dc, slate = 0x52617d
const midnight = 0x18213e, ink = 0x121431, blush = 0xf0a4a2, rose = 0x93465d
const navy = 0x193063, cobalt = 0x2f5198, teal = 0x107483, silk = 0x44cbd7
const gold = 0xf5b84e, brass = 0xaf6425, silver = 0xc2efff, lensBlue = 0x238fb8
const sides = [-1, 1]
const { sin, cos, PI } = Math

function snowLynx({ bind, form, lens, gem, cord, low }, b) {
  bind(b.head)
  form(pearl, fur, 0, 1.263, -0.02, 0.313, 0.279, 0.268)
  // Squared ears, peach down and dark brushes give a lynx silhouette
  // without a hat obscuring the face when viewed from above.
  for (const s of sides) {
    gem(slate, fur, s * 0.222, 1.436, -0.036, 0.136, 0.203, 0.101, -s * 0.36)
    gem(pearl, fur, s * 0.213, 1.434, -0.001, 0.137, 0.188, 0.092, -s * 0.39)
    gem(blush, fur, s * 0.226, 1.459, 0.03, 0.085, 0.119, 0.074, -s * 0.43)
    gem(snow, fur, s * 0.244, 1.419, 0.065, 0.051, 0.058, 0.062, -s * 0.57)
    gem(midnight, fur, s * 0.289, 1.62, -0.055, 0.026, 0.082, 0.028, -s * 0.25, -0.15)
    gem(slate, fur, s * 0.303, 1.596, -0.055, 0.017, 0.064, 0.022, -s * 0.62)
    // The cheek ruff tapers into longer pointed guard hairs.
    form(snow, fur, s * 0.171, 1.173, 0.087, 0.144, 0.108, 0.154, s * 0.27)
    for (let j = 0; j < 3; j++) {
      gem(j === 2 ? mist : snow, fur, s * (0.27 - j * 0.028), 1.209 - j * 0.057, 0.07,
        0.097, 0.063, 0.087, -s * (0.24 + j * 0.31), 0, s * 0.3)
      gem(slate, fur, s * (0.226 + j * 0.017), 1.241 - j * 0.034, 0.225 - j * 0.019,
        0.028 - j * 0.004, 0.011, 0.023, s * 0.26, 0, s * 0.58)
    }
    form(mist, fur, s * 0.137, 1.285, 0.166, 0.114, 0.125, 0.078, s * 0.34, 0, s * 0.47)
    form(snow, fur, s * 0.129, 1.372, 0.197, 0.085, 0.032, 0.047, s * 0.12, 0, s * 0.5)
    gem(slate, fur, s * 0.083, 1.457, 0.145, 0.023, 0.056, 0.021, -s * 0.4, -0.8)
    if (!low) {
      // A pair of broken rosettes below the ears are visible in profile.
      for (const [x, y, z, r] of [[0.294, 1.342, -0.058, 0.016], [0.277, 1.31, -0.113, 0.021],
        [0.295, 1.291, -0.089, 0.012], [0.3, 1.257, -0.068, 0.014]])
        form(slate, fur, s * x, y, z, 0.013, r, r)
    }
  }
  gem(mist, fur, 0, 1.466, 0.151, 0.024, 0.073, 0.023, 0, -0.86)
  form(snow, fur, 0, 1.099, 0.194, 0.105, 0.056, 0.091)
  form(rose, 0, 0, 1.113, 0.255, 0.074, 0.036, 0.044)
  form(blush, 0, 0, 1.094, 0.286, 0.038, 0.01, 0.014)
  for (const s of sides) {
    form(snow, fur, s * 0.057, 1.172, 0.236, 0.093, 0.067, 0.086, s * 0.18)
    cord(midnight, 0, [
      [0, 1.149, 0.302], [s * 0.054, 1.107, 0.286], [s * 0.108, 1.135, 0.263],
    ], 0.006)
    for (let j = 0; j < 3; j++)
      gem(slate, fur, s * (0.069 + 0.017 * j), 1.169 - 0.013 * (j % 2), 0.32 - j * 0.005,
        0.005, 0.005, 0.005)
    if (!low)
      for (const k of sides)
        cord(pearl, fur, [
          [s * 0.109, 1.161, 0.288], [s * 0.206, 1.149 + k * 0.022, 0.282],
          [s * 0.292, 1.126 + k * 0.033, 0.236],
        ], 0.0022)
  }
  form(rose, gloss, 0, 1.198, 0.306, 0.042, 0.026, 0.027)
  gem(blush, 0, 0, 1.205, 0.328, 0.032, 0.016, 0.009)

  bind(b.eyes)
  for (const s of sides) {
    const x = s * 0.135, turn = s * 0.38
    // The liner and upper lash blink with the iris. Keep the soft white
    // eyebrow on the skull so it doesn't disappear between blinks.
    lens(ink, gloss, x, 1.264, 0.222, 0.082, 0.092, 0.046, s * 0.23, 0, turn)
    gem(ink, gloss, s * 0.208, 1.312, 0.2, 0.061, 0.02, 0.028, s * 0.53, 0, turn)
    lens(0x21b8be, iris, x + s * 0.004, 1.254, 0.24, 0.067, 0.078, 0.041, s * 0.2, 0, turn)
    lens(ink, gloss, x + s * 0.009, 1.262, 0.269, 0.045, 0.058, 0.028, s * 0.14, 0, turn)
    form(0xffffff, 0, x - 0.008, 1.291, 0.291 + s * 0.006, 0.017, 0.019, 0.009)
    form(0xaffbff, 0, x + 0.021, 1.246, 0.294 - s * 0.003, 0.008, 0.009, 0.005)
  }
}

function tailcoat({ bind, form, vessel, cord, gem, low }, b) {
  bind(b.body)
  form(snow, fur, 0, 1.007, 0, 0.138, 0.15, 0.119)
  vessel(navy, cloth, 0, 0, 0, [
    [0.398, 0], [0.398, 0.29], [0.489, 0.267], [0.637, 0.225], [0.821, 0.246],
    [0.896, 0.236], [0.956, 0.157], [0.956, 0],
  ], 0.899)
  vessel(cobalt, cloth, 0, 0.395, 0, [[0, 0.293], [0.047, 0.283]], 0.909)
  vessel(gold, metal, 0, 0.431, 0, [[0, 0.287], [0.01, 0.284]], 0.91)
  vessel(midnight, cloth, 0, 0.589, 0, [[0, 0.246], [0.057, 0.234]], 0.91)
  gem(silver, metal, 0, 0.621, 0.222, 0.051, 0.044, 0.014)
  gem(lensBlue, gloss, 0, 0.621, 0.235, 0.029, 0.027, 0.011)
  for (const s of sides) {
    form(cobalt, cloth, s * 0.134, 0.463, -0.19, 0.113, 0.244, 0.065, s * 0.28, 0.48)
    gem(silver, metal, s * 0.183, 0.302, -0.309, 0.018, 0.042, 0.014, s * 0.28, 0.48)
    cord(gold, metal, [
      [s * 0.071, 0.572, -0.217], [s * 0.14, 0.414, -0.281],
      [s * 0.179, 0.311, -0.316],
    ], 0.007)
    cord(gold, metal, [
      [s * 0.165, 0.918, 0.14], [s * 0.116, 0.801, 0.202], [0, 0.666, 0.218],
    ], 0.008)
    for (let i = 0; i < 3; i++) {
      gem(silver, metal, s * (0.103 + i * 0.031), 0.706 + i * 0.046,
        0.196 - i * 0.014, 0.012, 0.014, 0.013)
    }
    // A tiny navigational chart curves around each hip.
    const line = []
    for (const [x, y] of [[0.027, 0.492], [0.104, 0.551], [0.141, 0.483], [0.21, 0.506]]) {
      const z = Math.sqrt((0.274 - (y - 0.46) * 0.29) ** 2 - x ** 2) * 0.92
      line.push([s * x, y, z])
      gem(silver, metal, s * x, y, z, 0.012, 0.024, 0.011)
      if (!low) gem(snow, metal, s * x, y, z, 0.021, 0.008, 0.011)
    }
    cord(silk, cloth, line, 0.0035)
  }
  form(teal, cloth, 0, 0.917, 0.009, 0.262, 0.063, 0.243, 0.105)
  form(silk, cloth, 0, 0.964, 0, 0.232, 0.053, 0.217, -0.136)
  cord(gold, metal, [
    [-0.206, 0.946, 0.103], [-0.127, 0.965, 0.18], [-0.036, 0.969, 0.217],
    [0.048, 0.987, 0.199], [0.156, 0.981, 0.129],
  ], 0.005)
  form(teal, cloth, 0.164, 0.904, -0.147, 0.083, 0.061, 0.084)
  // A silver crescent set around a luminous pin.
  const arc = []
  for (let i = 0; i < 9; i++) {
    const a = PI * (0.287 + 0.178 * i)
    arc.push([0.008 + cos(a) * 0.046, 0.87 + sin(a) * 0.046, 0.24])
  }
  cord(silver, metal, arc, 0.01)
  cord(silver, metal, arc.slice(2, 7), 0.016)
  gem(0x58deff, light, 0.026, 0.876, 0.247, 0.015, 0.03, 0.013)
  gem(0xcaffff, light, 0.026, 0.876, 0.247, 0.028, 0.008, 0.013)
  bind(b.tail)
  form(mist, fur, -0.029, 0.481, -0.328, 0.087, 0.082, 0.173, 0, -0.41, 0.24)
  form(midnight, fur, -0.061, 0.428, -0.461, 0.072, 0.07, 0.085)
  for (const s of sides) {
    form(s > 0 ? teal : silk, cloth, 0.156 + s * 0.036, 0.754, -0.297, 0.068, 0.036, 0.217,
      0, -0.81, -s * 0.18)
    form(s > 0 ? silk : teal, cloth, 0.16 + s * 0.061, 0.575, -0.481, 0.068, 0.028, 0.214,
      s * 0.36, -0.7, -s * 0.3)
  }
}

function sleeves({ bind, form, gem, cord }, b) {
  for (const s of sides) {
    bind(s < 0 ? b.wave : b.carry)
    form(navy, cloth, s * 0.281, 0.789, 0.017, 0.097, 0.152, 0.103, s * 0.22, -0.38)
    form(cobalt, cloth, s * 0.262, 0.859, -0.003, 0.114, 0.079, 0.124, s * 0.29)
    form(gold, metal, s * 0.332, 0.883, 0.074, 0.031, 0.031, 0.025)
    gem(lensBlue, gloss, s * 0.341, 0.886, 0.092, 0.015, 0.02, 0.014)
    cord(gold, metal, [
      [s * 0.231, 0.809, 0.093], [s * 0.32, 0.816, 0.094], [s * 0.375, 0.849, 0.016],
      [s * 0.332, 0.818, -0.075], [s * 0.237, 0.808, -0.09],
    ], 0.007)
  }
  bind(b.elbow)
  form(cobalt, cloth, -0.321, 0.613, 0.092, 0.087, 0.138, 0.09, -0.19, -0.37)
  form(gold, metal, -0.339, 0.557, 0.118, 0.088, 0.044, 0.088, -0.18, -0.37)
  form(snow, fur, -0.35, 0.488, 0.159, 0.077, 0.089, 0.069)
  for (let j = -1; j <= 1; j++)
    form(pearl, fur, -0.356 + j * 0.036, 0.456, 0.174, 0.031, 0.056, 0.043, j * 0.1)
  form(mist, fur, -0.301, 0.498, 0.2, 0.033, 0.055, 0.034)
  bind(b.carry)
  form(navy, cloth, 0.341, 0.687, 0.141, 0.078, 0.074, 0.148, 0, 0.04, 0.2)
  form(gold, metal, 0.354, 0.687, 0.2, 0.083, 0.081, 0.035, 0, 0, 0.29)
  form(snow, fur, 0.366, 0.68, 0.26, 0.083, 0.069, 0.081)
  for (let j = -1; j <= 1; j++)
    form(pearl, fur, 0.37 + j * 0.037, 0.678, 0.303, 0.026, 0.045, 0.032)
}

function armillary({ bind, vessel, form, gem, ring, low }, b) {
  bind(b.wrist)
  const x = 0.37, z = 0.267, y = 0.866
  vessel(brass, metal, x, 0.61, z, [
    [0, 0], [0, 0.041], [0.018, 0.046], [0.042, 0.026],
    [0.101, 0.025], [0.139, 0.078], [0.15, 0.073], [0.15, 0],
  ])
  ring(gold, metal, x, y, z, 0.133, 0.133, 0.097)
  ring(silver, metal, x, y, z, 0.113, 0.113, 0.066, 0.41, 0, 1.12)
  ring(gold, metal, x, y, z, 0.12, 0.12, 0.074, 0.34, 1.17)
  form(lensBlue, gloss, x, y, z, 0.057, 0.057, 0.057)
  gem(0x71e9ff, light, x, y, z, 0.008, 0.12, 0.008, 0.35)
  gem(gold, metal, x, y + 0.14, z, 0.024, 0.046, 0.021)
  for (const s of sides) {
    gem(gold, metal, x + s * 0.13, y, z, 0.029, 0.022, 0.026)
    if (!low) {
      for (let i = 1; i < 5; i++)
        gem(silver, metal, x + s * 0.133 * sin(i * PI / 5), y + 0.133 * cos(i * PI / 5),
          z, 0.008, 0.01, 0.01, -s * i * PI / 5)
    }
  }
}

export function luma(a, b) {
  snowLynx(a, b)
  tailcoat(a, b)
  sleeves(a, b)
  armillary(a, b)
}
