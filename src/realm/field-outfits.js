// Rest-space costumes for the same articulated skeleton as the village.
// Eyes, coat, instruments and cuffs are baked into the wearer's single draw.
const iris = 1, gloss = 2, wool = 3, fur = 4, cloth = 6, brass = 5, wicker = 7, light = 8
const ink = 0x191629, cream = 0xfff0ce, gold = 0xf7be5e, leather = 0x60312a, snow = 0xf5fcff
const sides = [-1, 1]
const colors = {
  niva: [0xe9f4fc, 0x203964, 0x487cca, 0xe75137, 0x45cadd],
  sorrel: [0xb65c2e, 0x175d49, 0x71ae63, 0xf1b431, 0x80cd68],
  pavo: [0x674494, 0x251949, 0x553287, 0x34b4aa, 0xffae60],
  flint: [0x383243, 0x58332a, 0xa44925, 0x273447, 0xff8724],
}

function portrait(id, { bind, form, lens, gem, cord, ring, low }, b) {
  const [coat, base, trim, ribbon, jewel] = colors[id]
  const moth = id === 'pavo', mouse = id === 'sorrel', badger = id === 'flint'
  bind(b.head)
  const cheek = moth ? 0xdcc2ff : badger ? 0xe1d4c6 : mouse ? cream : snow
  form(coat, fur, 0, 1.26, -0.012, badger ? 0.343 : 0.302, 0.27, 0.259)
  for (const s of sides) {
    if (moth) {
      // Plumed feelers and crescent cheek markings.
      cord(ink, wool, [[s * 0.11, 1.462, 0], [s * 0.17, 1.62, -0.02],
        [s * 0.25, 1.64, 0.028]], 0.012)
      lens(ribbon, wool, s * 0.225, 1.634, 0.022, 0.087, 0.032, 0.038, s * 0.36)
      gem(jewel, light, s * 0.29, 1.657, 0.034, 0.028, 0.018, 0.023)
      form(cheek, fur, s * 0.115, 1.248, 0.135, 0.163, 0.19, 0.126, -s * 0.34)
      for (let j = 0; j < 4; j++)
        gem(jewel, light, s * (0.23 + 0.01 * j), 1.183 + j * 0.027,
          0.213 - j * 0.017, 0.009, 0.014, 0.011)
    } else {
      const r = mouse ? 0.153 : badger ? 0.089 : 0.095
      const x = s * (mouse ? 0.307 : 0.238)
      form(cheek, fur, x, 1.44, -0.005, r * 1.1, r * 1.23, r * 0.72, -s * 0.32)
      lens(mouse ? 0xee9788 : badger ? ink : 0xeeafac, fur, x, 1.442, 0.032,
        r * 0.84, r * 0.91, r * 0.51, -s * 0.32)
      form(cheek, fur, s * 0.15, 1.169, 0.104, 0.155, 0.109, 0.146, s * 0.23)
      if (badger) {
        form(cream, fur, s * 0.044, 1.306, 0.161, 0.073, 0.206, 0.103, s * 0.13, -0.24)
        form(ink, fur, s * 0.166, 1.302, 0.16, 0.097, 0.142, 0.092, -s * 0.43, 0, s * 0.58)
      } else {
        form(mouse ? 0x8e3b26 : 0xb4cce3, fur, s * 0.124, 1.285, 0.165,
          0.111, 0.093, 0.095, s * 0.17, 0, s * 0.41)
        form(0xf39779, 0, s * 0.202, 1.189, 0.235, 0.047, 0.016, 0.014, s * 0.05, 0, s * 0.5)
      }
      form(cheek, fur, s * 0.056, 1.181, 0.236, 0.091, 0.064, 0.085, s * 0.17)
      if (!low)
        for (let j = -1; j <= 1; j++)
          cord(cream, 0, [[s * 0.084, 1.161, 0.304],
            [s * 0.193, 1.16 + j * 0.023, 0.294], [s * 0.329, 1.13 + j * 0.05, 0.226]], 0.002)
    }
    form(moth ? base : badger ? cheek : coat, fur, s * 0.138, 1.365, 0.21, 0.068, 0.018,
      0.026, badger ? s * 0.26 : -s * 0.17, 0, s * 0.4)
  }
  if (!moth) {
    form(mouse ? 0x6a2841 : ink, gloss, 0, 1.204, 0.316, badger ? 0.062 : 0.04, 0.027, 0.032)
    gem(snow, 0, -0.009, 1.214, 0.346, 0.018, 0.005, 0.004)
  }
  const z = moth ? 0.249 : 0.3
  cord(0x632e48, 0, [[-0.055, 1.128, z], [0, 1.11, z + 0.007], [0.055, 1.13, z]], 0.006)
  if (mouse) {
    // A woven sun hat with a small asymmetrical sprig.
    form(0xd18739, wicker, 0, 1.496, -0.032, 0.421, 0.047, 0.343, 0.049, -0.098)
    form(0xe6ab50, wicker, 0, 1.519, -0.03, 0.241, 0.128, 0.225)
    form(base, cloth, 0, 1.542, -0.03, 0.251, 0.028, 0.236)
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 3
      form(cream, 0, -0.183 + 0.042 * Math.cos(t), 1.548 + 0.042 * Math.sin(t),
        0.151, 0.034, 0.019, 0.018, t)
    }
    form(0xe56a33, 0, -0.183, 1.548, 0.168, 0.034, 0.034, 0.022)
  } else if (badger) {
    // Smoked lenses on the forehead, side buckles and a soot-stained strap.
    form(leather, cloth, 0, 1.481, -0.04, 0.291, 0.075, 0.222)
    for (const s of sides) {
      const x = 0.114 * s
      form(base, 0, x, 1.498, 0.11, 0.124, 0.117, 0.102)
      ring(gold, brass, x, 1.51, 0.191, 0.099, 0.099, 0.115, 0, -0.29, s * 0.22)
      lens(0x175168, gloss, x, 1.507, 0.176, 0.092, 0.09, 0.048, 0, -0.39, s * 0.26)
      gem(0xc0fbff, 0, x - 0.018, 1.546, 0.205, 0.034, 0.011, 0.014, 0.6)
    }
  } else if (!moth) {
    form(base, cloth, 0, 1.473, -0.05, 0.262, 0.127, 0.233, -0.064)
    form(trim, wool, 0, 1.469, -0.025, 0.272, 0.052, 0.244, -0.064)
    gem(gold, brass, 0, 1.487, 0.224, 0.056, 0.074, 0.022)
    gem(jewel, gloss, 0, 1.487, 0.239, 0.031, 0.049, 0.018)
    for (let j = 0; j < 3; j++)
      gem(j === 1 ? ribbon : cream, wool, 0.16 + j * 0.028, 1.574 - 0.013 * j, 0.035,
        0.038, 0.099, 0.026, -0.53 - 0.21 * j)
  } else {
    gem(gold, brass, 0, 1.423, 0.184, 0.061, 0.091, 0.041, 0, -0.51)
    gem(jewel, light, 0, 1.418, 0.218, 0.025, 0.049, 0.024, 0, -0.51)
  }
  bind(b.eyes)
  for (const s of sides) {
    const x = s * (badger ? 0.14 : 0.127)
    const r = moth ? 0.077 : badger ? 0.057 : 0.064
    const turn = s * 0.36
    form(ink, gloss, x, 1.267, 0.238, r, r * 1.27, 0.035, 0, 0, turn)
    form(jewel, iris, x, 1.256, 0.254, r * 0.83, r, 0.025, 0, 0, turn)
    form(ink, gloss, x, 1.272, 0.268, r * 0.59, r * 0.85, 0.019, 0, 0, turn)
    form(snow, 0, x - 0.012, 1.291, 0.286, 0.016, 0.019, 0.01)
    if (!low) form(cream, 0, x + 0.022, 1.245, 0.28, 0.008, 0.008, 0.006)
  }
}

function uniform(id, { bind, form, lens, box, gem, cord, vessel, low }, b) {
  const [coat, base, trim, ribbon, jewel] = colors[id]
  const smith = id === 'flint', cloak = id === 'pavo', mouse = id === 'sorrel'
  bind(b.body)
  vessel(base, cloth, 0, 0.396, 0,
    [[0, 0], [0, 0.24], [0.118, 0.227], [0.24, 0.212], [0.39, 0.253],
      [0.47, 0.23], [0.58, 0.124], [0.596, 0]], 0.91)
  vessel(trim, cloth, 0, 0.402, 0, [[0, 0.246], [0.033, 0.244]], 0.91)
  vessel(leather, cloth, 0, 0.595, 0, [[0, 0.23], [0.06, 0.23]], 0.91)
  for (const s of sides) {
    const x = 0.14 * s
    form(trim, cloth, x, 0.79, 0.131, 0.094, 0.168, 0.067, -s * 0.27)
    if (mouse || smith) {
      box(mouse ? 0xf6cf82 : leather, cloth, x * 0.8, 0.761, 0.197, 0.05, 0.326, 0.019,
        -s * 0.23, -0.13)
      form(gold, brass, x * 0.82, 0.788, 0.213, 0.015, 0.015, 0.008)
    } else {
      cord(gold, brass, [[s * 0.163, 0.88, 0.177], [s * 0.138, 0.771, 0.203],
        [0, 0.686, 0.2]], 0.008)
    }
    if (!low) {
      for (let j = 0; j < 5; j++)
        gem(gold, brass, s * (0.04 + 0.04 * j), 0.468, 0.221 - j * j * 0.0055,
          0.009, j % 2 ? 0.011 : 0.023, 0.009)
    }
  }
  if (mouse || smith) {
    box(smith ? 0x854229 : 0xf4d196, cloth, 0, 0.617, 0.212, 0.307, 0.364, 0.034, 0, -0.124)
    box(base, cloth, 0, 0.541, 0.243, 0.217, 0.128, 0.038)
    box(trim, wool, 0, 0.606, 0.248, 0.22, 0.022, 0.039)
    gem(gold, brass, 0, 0.53, 0.266, 0.019, 0.025, 0.009)
  } else {
    box(gold, brass, 0, 0.624, 0.219, 0.086, 0.071, 0.022)
    box(ribbon, cloth, 0, 0.624, 0.233, 0.058, 0.042, 0.012)
  }
  form(ribbon, wool, 0, 0.963, 0, 0.26, 0.1, 0.237, -0.113)
  form(smith ? leather : ribbon, cloth, 0, 0.919, 0.05, 0.243, 0.061, 0.197, 0.139)
  gem(gold, brass, 0, 0.928, 0.255, 0.055, 0.065, 0.02)
  gem(jewel, gloss, 0, 0.928, 0.268, 0.032, 0.043, 0.012)
  bind(b.tail)
  if (cloak) {
    for (const s of sides) {
      // Two outer lobes and an eye spot on each folded silkmoth wing.
      lens(base, wool, s * 0.247, 0.861, -0.233, 0.214, 0.364, 0.053, -s * 0.59)
      lens(trim, wool, s * 0.206, 0.594, -0.271, 0.177, 0.318, 0.052, s * 0.41)
      for (const sign of sides) {
        lens(ribbon, cloth, s * 0.34, 0.976, -0.231 + sign * 0.038, 0.114, 0.172, 0.02,
          -s * 0.49)
        lens(gold, wool, s * 0.37, 1.022, -0.23 + sign * 0.054, 0.046, 0.067, 0.012)
      }
      gem(ribbon, wool, s * 0.263, 0.368, -0.29, 0.062, 0.177, 0.023, s * 0.36)
    }
  } else if (mouse) {
    cord(0xe9ac85, fur, [[0, 0.544, -0.185], [0.08, 0.322, -0.388],
      [0.122, 0.45, -0.523], [0.066, 0.501, -0.481]], 0.019)
  } else {
    lens(coat, fur, 0, 0.48, -0.316, 0.1, 0.193, 0.123, 0, 0.76)
    lens(ink, fur, 0, 0.389, -0.432, 0.094, 0.12, 0.093, 0, 0.84)
  }
  sleeves({ bind, form, gem }, b, colors[id], smith)
}

// The same sleeve seams and mitten grip fit every travelling tool.
export function sleeves({ bind, form, gem }, b, [coat, base, trim, ribbon], smith = false) {
  for (const s of sides) {
    bind(s < 0 ? b.wave : b.carry)
    form(trim, cloth, s * 0.281, 0.796, 0.019, 0.102, 0.155, 0.11, s * 0.22, -0.42)
    form(base, wool, s * 0.256, 0.871, 0, 0.115, 0.076, 0.122, s * 0.21)
    gem(gold, brass, s * 0.326, 0.882, 0.08, 0.033, 0.041, 0.022)
  }
  bind(b.elbow)
  form(trim, cloth, -0.322, 0.612, 0.091, 0.084, 0.142, 0.092, -0.18, -0.35)
  form(ribbon, wool, -0.332, 0.547, 0.128, 0.091, 0.044, 0.09, -0.18, -0.35)
  form(smith ? leather : coat, fur, -0.353, 0.49, 0.159, 0.081, 0.082, 0.077)
  form(smith ? leather : coat, fur, -0.304, 0.487, 0.196, 0.032, 0.052, 0.04)
  bind(b.carry)
  form(base, cloth, 0.343, 0.684, 0.137, 0.084, 0.081, 0.149, 0, 0.036, 0.232)
  form(ribbon, cloth, 0.348, 0.684, 0.202, 0.087, 0.089, 0.04)
  form(smith ? leather : coat, fur, 0.367, 0.68, 0.269, 0.082, 0.074, 0.081)
  for (let j = -1; j <= 1; j++)
    form(smith ? leather : coat, fur, 0.37 + j * 0.037, 0.678, 0.32, 0.027, 0.045, 0.031)
}

function instrument(id, { bind, form, lens, ring, cord, vessel, box, gem, low }, b) {
  bind(b.wrist)
  const x = 0.37, z = 0.27
  if (id === 'niva') {
    // The sight has a flared eyecup, two brass tubes and a glass objective.
    box(leather, cloth, x, 0.748, z, 0.056, 0.192, 0.05)
    for (const side of sides) {
      const u = x + side * 0.071
      box(0x1e3354, cloth, u, 0.811, z, 0.091, 0.107, 0.185)
      for (const r of [-1, 1])
        ring(gold, brass, u, 0.813, z + r * 0.082, 0.062, 0.064, 0.081)
      lens(0x228cb1, gloss, u, 0.812, z + 0.092, 0.054, 0.052, 0.03)
      gem(0xc6fcff, light, u - 0.014, 0.829, z + 0.116, 0.021, 0.006, 0.007, 0.73)
    }
  } else if (id === 'sorrel') {
    cord(0xa54b23, wicker, [[0.223, 0.569, z], [0.37, 0.694, z], [0.52, 0.569, z]], 0.016)
    vessel(0xd88438, wicker, x, 0.408, z, [[0, 0], [0.01, 0.108], [0.145, 0.16],
      [0.16, 0.16], [0.163, 0]], 0.86)
    ring(gold, brass, x, 0.563, z, 0.157, 0.139, 0.15, 0, Math.PI / 2)
    for (let i = 0; i < (low ? 4 : 7); i++) {
      const u = x + 0.096 * Math.cos(i * 2.51), v = z + 0.082 * Math.sin(i * 2.51)
      form(i % 2 ? 0xc72451 : 0xfc973c, gloss, u, 0.577, v, 0.047, 0.042, 0.046)
      gem(0x5ac450, fur, u + 0.018, 0.613, v, 0.021, 0.048, 0.015, -0.62)
    }
  } else if (id === 'pavo') {
    ring(gold, brass, x, 0.643, z, 0.049, 0.058, 0.065)
    vessel(gold, brass, x, 0.304, z, [[0, 0], [0.046, 0.078], [0.058, 0.097],
      [0.084, 0], [0.227, 0], [0.23, 0.106], [0.244, 0.111], [0.304, 0.012]])
    for (const s of sides)
      cord(gold, brass, [[x + s * 0.069, 0.375, z], [x + s * 0.115, 0.455, z],
        [x + s * 0.082, 0.535, z]], 0.012)
    lens(0xff9642, light, x, 0.453, z, 0.063, 0.092, 0.066)
    gem(cream, light, x, 0.47, z, 0.027, 0.106, 0.031)
  } else {
    // A split pair of tongs encloses the coal at the end of the handle.
    for (const s of sides)
      cord(0x485567, brass, [[x + s * 0.037, 0.592, z], [x, 0.763, z + 0.014],
        [x - s * 0.064, 0.876, z + 0.029], [x - s * 0.042, 0.932, z + 0.029]], 0.017)
    form(gold, brass, x, 0.767, z + 0.017, 0.033, 0.033, 0.032)
    gem(0xff5321, light, x, 0.899, z + 0.03, 0.072, 0.078, 0.064)
    for (const s of sides)
      gem(ink, 0, x + s * 0.021, 0.89, z + 0.062, 0.029, 0.047, 0.024, -0.37)
  }
}

export function fieldOutfit(id, tools, rig) {
  if (!Object.hasOwn(colors, id)) return false
  portrait(id, tools, rig)
  uniform(id, tools, rig)
  instrument(id, tools, rig)
  return true
}
