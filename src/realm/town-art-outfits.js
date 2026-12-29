import { reed } from './reed-art.js'
import { bram } from './bram-art.js'
import { luma } from './luma-art.js'
import { fieldOutfit } from './field-outfits.js'
import { roadOutfit } from './road-outfits.js'

// The market's material palette uses the same surface IDs as the shopkeepers.
const iris = 1,
  ink = 2,
  wool = 3,
  fur = 4,
  metal = 5,
  weave = 6,
  cane = 7,
  flame = 8
const black = 0x231c31,
  cream = 0xffebc7,
  porcelain = 0xfff9e2,
  brass = 0xd9964e,
  gold = 0xffda7b
const red = 0xc84c29,
  dark = 0x512b31,
  teal = 0x147177,
  lagoon = 0x163c4e
const moss = 0x3d7863,
  sage = 0x72ac79,
  plum = 0xa34b5f,
  oat = 0xecc395
const indigo = 0x354675,
  jade = 0x63edcc,
  damson = 0x633151
const sides = [-1, 1]
const { PI, cos, sin } = Math

function daisy(a, x, y, z, size, color) {
  for (let i = 0; i < 6; i++) {
    const t = (i * PI) / 3
    a.form(
      color,
      0,
      x + size * 0.5 * cos(t),
      y + size * 0.5 * sin(t),
      z,
      size * 0.48,
      size * 0.29,
      size * 0.21,
      t,
    )
  }
  a.form(0xffbd35, metal, x, y, z + size * 0.17, size * 0.33, size * 0.33, size * 0.2)
}

function flightGoggles({ vessel, form, ring, box, gem }) {
  vessel(
    dark,
    weave,
    0,
    1.413,
    0,
    [
      [0, 0.345],
      [0.067, 0.303],
    ],
    0.87,
  )
  box(brass, metal, 0, 1.48, 0.269, 0.101, 0.021, 0.045)
  for (const s of sides) {
    // Brass rims hold two convex blue lenses. Angle the outer edges back
    // towards the leather straps so the glasses hug the forehead.
    const x = s * 0.119,
      turn = s * 0.225
    form(dark, weave, x, 1.487, 0.235, 0.117, 0.107, 0.058, 0, -0.28, turn)
    ring(brass, metal, x, 1.486, 0.268, 0.104, 0.096, 0.16, 0, -0.28, turn)
    form(0x216981, ink, x, 1.487, 0.273, 0.096, 0.087, 0.037, 0, -0.28, turn)
    ring(gold, metal, x, 1.487, 0.282, 0.096, 0.086, 0.077, 0, -0.28, turn)
    form(0x8dd9dd, 0, x - 0.018, 1.514, 0.299, 0.047, 0.009, 0.008, 0.44, -0.28, turn)
    box(brass, metal, s * 0.237, 1.444, 0.219, 0.044, 0.055, 0.032, 0, 0, s * 0.69)
    for (let j = 0; j < 3; j++)
      gem(
        gold,
        metal,
        s * (0.262 + 0.01 * j),
        1.441 + j * 0.019,
        0.209,
        0.039,
        0.012,
        0.009,
        s * 0.36,
      )
    ring(gold, metal, s * 0.372, 1.383, 0.093, 0.032, 0.043, 0.089)
    gem(jade, 0, s * 0.372, 1.335, 0.096, 0.016, 0.031, 0.016)
  }
}

function face(id, a, b) {
  const { bind, form, lens, ring, gem, cord } = a
  const chief = id === 'lark',
    panda = id === 'pip' || chief,
    lamb = id === 'juniper'
  const tint = chief ? 0xe2783a : panda ? red : lamb ? oat : indigo
  bind(b.head)
  form(tint, fur, 0, 1.265, 0, 0.381, 0.295, 0.311)
  for (const s of sides) {
    if (panda) {
      // Pale outer ears, dark tear patches and the two white eyebrow bars.
      form(cream, fur, s * 0.304, 1.461, 0, 0.132, 0.185, 0.092, -s * 0.56)
      form(dark, fur, s * 0.305, 1.457, 0.039, 0.101, 0.142, 0.078, -s * 0.56)
      form(0x77242a, fur, s * 0.159, 1.227, 0.246, 0.121, 0.156, 0.063, -s * 0.32)
      form(cream, fur, s * 0.208, 1.176, 0.187, 0.215, 0.078, 0.082, s * 0.35)
      form(cream, fur, s * 0.169, 1.39, 0.246, 0.074, 0.024, 0.027, -s * 0.17)
      if (chief) form(0xed946e, fur, s * 0.224, 1.182, 0.286, 0.038, 0.019, 0.015)
      for (let j = 0; j < 3; j++)
        gem(
          cream,
          fur,
          s * (0.34 + 0.01 * j),
          1.157 + j * 0.026,
          0.141,
          0.099,
          0.022,
          0.035,
          s * (j * 0.23 - 0.06),
        )
    } else if (lamb) {
      form(cream, fur, s * 0.388, 1.31, 0.032, 0.173, 0.083, 0.079, -s * 0.46)
      form(0xe38f82, fur, s * 0.41, 1.294, 0.069, 0.124, 0.047, 0.047, -s * 0.46)
      form(cream, wool, s * 0.275, 1.158, 0.063, 0.112, 0.117, 0.136)
      form(cream, wool, s * 0.26, 1.375, 0.137, 0.099, 0.101, 0.086)
      form(plum, weave, s * 0.15, 1.371, 0.253, 0.044, 0.012, 0.016, -s * 0.2)
      form(0xed946e, fur, s * 0.228, 1.176, 0.224, 0.06, 0.028, 0.031)
    } else {
      form(indigo, fur, s * 0.317, 1.398, 0.003, 0.113, 0.116, 0.079)
      form(0xb37677, fur, s * 0.327, 1.397, 0.046, 0.07, 0.076, 0.049)
      form(0x758cc1, fur, s * 0.155, 1.252, 0.217, 0.117, 0.134, 0.076)
      form(cream, fur, s * 0.161, 1.378, 0.243, 0.057, 0.014, 0.021, -s * 0.16)
      form(cream, fur, s * 0.116, 1.157, 0.211, 0.192, 0.109, 0.127)
      for (let i = 0; i < 3; i++) {
        const h = 1.137 + i * 0.026
        cord(
          0xffe8ad,
          0,
          [
            [s * 0.169, h, 0.332],
            [s * 0.285, h + i * 0.006, 0.321],
            [s * (0.396 - i * 0.014), h - 0.018 + 0.025 * i, 0.298],
          ],
          0.004,
        )
      }
    }
    form(lamb ? porcelain : cream, fur, s * 0.061, 1.154, 0.27, 0.116, 0.081, 0.093)
    form(dark, 0, 0.029 * s, 1.108, 0.348, 0.031, 0.007, 0.006, s * 0.33)
    if (!lamb)
      for (let i = 0; i < 3; i++)
        form(
          0x833f32,
          0,
          s * (0.08 + 0.019 * i),
          1.154 + 0.014 * (i % 2),
          0.355 - 0.005 * i,
          0.005,
          0.005,
          0.008,
        )
  }
  form(lamb ? plum : black, ink, 0, 1.185, 0.347, 0.061, 0.034, 0.034)
  form(porcelain, 0, -0.016, 1.198, 0.378, 0.013, 0.006, 0.004)
  if (chief) {
    flightGoggles(a)
  } else if (panda) {
    a.vessel(
      teal,
      weave,
      0,
      1.431,
      0,
      [
        [0, 0.315],
        [0.068, 0.318],
        [0.116, 0.347],
        [0.17, 0.278],
        [0.202, 0.121],
        [0.207, 0],
      ],
      0.88,
    )
    a.vessel(
      lagoon,
      weave,
      0,
      1.431,
      0,
      [
        [0, 0.319],
        [0.069, 0.323],
      ],
      0.882,
    )
    a.vessel(
      gold,
      metal,
      0,
      1.453,
      0,
      [
        [0, 0.324],
        [0.011, 0.325],
      ],
      0.885,
    )
    form(lagoon, weave, 0, 1.448, 0.253, 0.259, 0.018, 0.124, 0, 0.13)
    for (const s of sides)
      for (let i = 0; i < 3; i++)
        gem(
          gold,
          metal,
          s * (0.048 + i * 0.016),
          1.525 + i * 0.017,
          0.305,
          0.046,
          0.012,
          0.011,
          s * 0.28,
        )
    gem(gold, metal, 0, 1.53, 0.312, 0.045, 0.057, 0.011)
    gem(jade, 0, 0, 1.53, 0.319, 0.028, 0.035, 0.011)
  } else if (lamb) {
    form(cream, wool, 0, 1.431, -0.064, 0.361, 0.199, 0.297)
    for (let i = 0; i < 9; i++) {
      const t = (i * PI * 2) / 9
      form(
        i % 2 ? cream : porcelain,
        wool,
        0.266 * cos(t),
        1.463 + 0.028 * cos(t * 3),
        0.192 * sin(t),
        0.116,
        0.132,
        0.121,
      )
    }
    for (let i = -1; i <= 1; i++)
      form(cream, wool, i * 0.108, 1.492 + 0.046 * Math.abs(i), 0.23, 0.076, 0.089, 0.083)
    daisy(a, 0.252, 1.465, 0.258, 0.099, plum)
    for (const s of sides)
      gem(moss, weave, 0.25 + 0.072 * s, 1.503, 0.22, 0.033, 0.107, 0.024, -s * 0.61)
  } else {
    // A storm hood with a rolled brim and a tiny enamel crescent.
    form(lagoon, weave, 0, 1.415, -0.078, 0.364, 0.201, 0.289)
    a.vessel(
      0x263554,
      weave,
      0,
      1.433,
      0,
      [
        [0, 0.318],
        [0.025, 0.33],
        [0.084, 0.319],
        [0.13, 0.25],
        [0.178, 0.101],
        [0.183, 0],
      ],
      0.89,
    )
    a.vessel(
      brass,
      metal,
      0,
      1.45,
      0,
      [
        [0, 0.331],
        [0.01, 0.332],
      ],
      0.89,
    )
    ring(gold, metal, 0, 1.5, 0.301, 0.048, 0.049, 0.104)
    gem(jade, 0, 0, 1.5, 0.313, 0.018, 0.035, 0.009)
    ring(gold, metal, 0.374, 1.351, 0.082, 0.029, 0.038, 0.057)
  }
  bind(b.eyes)
  for (const s of sides) {
    const x = 0.151 * s
    lens(black, ink, x, 1.26, 0.279, 0.069, 0.096, 0.036)
    lens(
      chief ? jade : panda ? 0xffc161 : lamb ? 0x54be91 : 0x7dbffa,
      iris,
      x,
      1.257,
      0.297,
      0.061,
      0.084,
      0.031,
    )
    lens(0x19122c, ink, x - s * 0.004, 1.267, 0.315, 0.047, 0.065, 0.024)
    form(0xfffff8, 0, x - 0.015, 1.291, 0.336, 0.014, 0.017, 0.011)
    form(0xd8fffc, 0, x + 0.018, 1.248, 0.336, 0.007, 0.008, 0.006)
  }
}

function tunic(id, a, b) {
  const { form, vessel, box, gem, cord, bind } = a
  const chief = id === 'lark',
    panda = id === 'pip' || chief,
    lamb = id === 'juniper'
  const fabric = chief ? damson : panda ? teal : lamb ? moss : lagoon
  const lining = chief ? plum : panda ? lagoon : lamb ? sage : 0x543a59
  bind(b.body)
  form(lamb ? cream : panda ? red : indigo, fur, 0, 0.99, 0, 0.164, 0.158, 0.169)
  vessel(
    fabric,
    weave,
    0,
    0,
    0,
    [
      [0.402, 0],
      [0.402, 0.286],
      [0.456, 0.281],
      [0.65, 0.232],
      [0.815, 0.258],
      [0.94, 0.207],
      [0.979, 0.144],
    ],
    0.92,
  )
  vessel(
    lining,
    weave,
    0,
    0.409,
    0,
    [
      [0, 0.29],
      [0.041, 0.287],
    ],
    0.925,
  )
  vessel(
    gold,
    metal,
    0,
    0.449,
    0,
    [
      [0, 0.287],
      [0.01, 0.286],
    ],
    0.925,
  )
  vessel(
    0x643531,
    weave,
    0,
    0.582,
    0,
    [
      [0, 0.253],
      [0.059, 0.244],
    ],
    0.927,
  )
  vessel(
    lamb || chief ? cream : panda ? lagoon : plum,
    lamb ? wool : weave,
    0,
    0.91,
    0,
    [
      [0, 0.177],
      [0.051, 0.264],
      [0.095, 0.267],
      [0.118, 0.203],
      [0.127, 0],
    ],
    0.952,
  )
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      gem(
        gold,
        metal,
        s * (0.104 + i * 0.033),
        0.488 + 0.019 * (i % 2),
        0.235 - i * 0.019,
        0.011,
        0.018,
        0.014,
      )
    form(
      lamb || chief ? cream : fabric,
      lamb ? wool : weave,
      s * 0.093,
      0.895,
      0.185,
      0.073,
      0.151,
      0.044,
      -s * 0.54,
    )
  }
  if (lamb) {
    form(sage, weave, 0, 0.707, 0.181, 0.177, 0.206, 0.059)
    form(moss, weave, 0, 0.585, 0.226, 0.13, 0.071, 0.029)
    daisy(a, 0, 0.735, 0.244, 0.058, porcelain)
    for (const s of sides) gem(0xb4d871, 0, s * 0.034, 0.607, 0.258, 0.015, 0.047, 0.016, -s * 0.64)
    form(cream, wool, 0, 0.58, -0.26, 0.124, 0.13, 0.112)
  } else {
    for (let i = 0; i < 3; i++)
      form(gold, metal, 0, 0.69 + i * 0.073, 0.215 + i * 0.01, 0.018, 0.018, 0.009)
    gem(brass, metal, 0, 0.608, 0.228, 0.066, 0.046, 0.015)
    gem(jade, 0, 0, 0.608, 0.244, 0.032, 0.022, 0.01)
    if (chief) {
      for (const s of sides) {
        // Embroidered wing marks echo the postal crest on Pip's cap.
        for (let i = 0; i < 3; i++) {
          gem(
            gold,
            metal,
            s * (0.061 + 0.018 * i),
            0.899 + i * 0.018,
            0.245,
            0.044,
            0.013,
            0.009,
            s * 0.37,
          )
          gem(brass, metal, s * 0.104, 0.693 + i * 0.055, 0.203 + i * 0.008, 0.014, 0.018, 0.012)
        }
        form(plum, weave, s * 0.113, 0.904, -0.125, 0.166, 0.092, 0.167, -s * 0.2)
      }
    } else if (panda) {
      const strap = [
        [0.214, 0.938, 0.064],
        [0.132, 0.857, 0.196],
        [0.021, 0.765, 0.229],
        [-0.127, 0.678, 0.179],
        [-0.242, 0.588, 0.122],
      ]
      cord(0x7f3d29, weave, strap, 0.035)
      cord(
        0xd98744,
        weave,
        strap.map(([x, y, z]) => [x, y + 0.003, z + 0.022]),
        0.016,
      )
      cord(
        dark,
        weave,
        [strap[0], [0.205, 0.924, -0.083], [0, 0.763, -0.234], [-0.245, 0.584, -0.091]],
        0.032,
      )
      box(dark, weave, -0.219, 0.52, 0.167, 0.215, 0.191, 0.09)
      form(0x985337, weave, -0.219, 0.54, 0.216, 0.119, 0.103, 0.023)
      box(0xcd7540, weave, -0.219, 0.585, 0.236, 0.22, 0.071, 0.019)
      gem(gold, metal, -0.219, 0.552, 0.25, 0.028, 0.038, 0.013)
    } else {
      for (const s of sides) {
        for (let n = 0; n < 2; n++)
          cord(
            brass,
            metal,
            [
              [s * 0.115, 0.866 - n * 0.06, 0.194],
              [s * 0.066, 0.843 - n * 0.06, 0.222],
              [0, 0.854 - n * 0.06, 0.23],
            ],
            0.007,
          )
        form(plum, weave, 0.109 * s, 0.947, 0.214, 0.123, 0.042, 0.044, s * 0.18)
      }
    }
  }
  gem(gold, metal, 0, 0.933, 0.254, 0.046, 0.047, 0.018)
  gem(jade, 0, 0, 0.934, 0.27, 0.028, 0.032, 0.013)
  if (!lamb) {
    bind(b.tail)
    a.brush(panda)
  }
  for (const s of sides) {
    bind(s < 0 ? b.wave : b.carry)
    form(fabric, weave, s * 0.283, 0.781, 0.024, 0.105, 0.152, 0.103, s * 0.24, -0.195)
    if (chief) {
      form(brass, metal, s * 0.282, 0.868, 0.023, 0.117, 0.043, 0.119, -s * 0.34)
      for (let i = 0; i < 4; i++)
        gem(
          gold,
          metal,
          s * (0.361 - 0.018 * i),
          0.799 + 0.007 * i,
          0.05 + 0.019 * i,
          0.013,
          0.045,
          0.014,
        )
    }
    form(lining, weave, s * 0.305, 0.718, 0.047, 0.11, 0.054, 0.108, s * 0.18, -0.2)
    form(gold, metal, s * 0.304, 0.73, 0.05, 0.112, 0.011, 0.112, s * 0.18, -0.2)
  }
  const paw = lamb ? 0x72432e : panda ? dark : indigo
  bind(b.elbow)
  form(lamb ? oat : paw, fur, -0.328, 0.588, 0.101, 0.076, 0.127, 0.074, -0.18, -0.383)
  form(paw, fur, -0.346, 0.494, 0.142, 0.081, 0.084, 0.076)
  form(paw, fur, -0.286, 0.527, 0.191, 0.033, 0.043, 0.031)
  bind(b.carry)
  form(lamb ? oat : paw, fur, 0.344, 0.679, 0.14, 0.072, 0.065, 0.144, 0, 0.04, 0.194)
  form(paw, fur, 0.37, 0.686, 0.267, 0.082, 0.079, 0.071)
  form(paw, fur, 0.327, 0.723, 0.3, 0.042, 0.045, 0.034)
}

function letter(a) {
  const { box, form, cord, gem } = a
  box(0xfad992, 0, 0.358, 0.729, 0.322, 0.284, 0.185, 0.013)
  box(porcelain, 0, 0.358, 0.729, 0.33, 0.279, 0.174, 0.009)
  cord(
    0xb37147,
    0,
    [
      [0.22, 0.817, 0.336],
      [0.358, 0.727, 0.337],
      [0.496, 0.817, 0.336],
    ],
    0.004,
  )
  form(0xbd3e31, weave, 0.358, 0.726, 0.339, 0.036, 0.037, 0.011)
  gem(gold, metal, 0.358, 0.726, 0.351, 0.016, 0.023, 0.004)
  form(dark, fur, 0.407, 0.657, 0.337, 0.034, 0.04, 0.026)
}

function handStamp({ vessel, form, gem }) {
  // The wax seal on Pip's letter matches the die underneath this stamp.
  vessel(brass, metal, 0.374, 0.475, 0.297, [
    [0, 0],
    [0.011, 0.101],
    [0.039, 0.101],
    [0.052, 0.088],
    [0.064, 0.095],
    [0.073, 0.084],
    [0.094, 0.037],
    [0.118, 0.034],
    [0.127, 0.044],
    [0.141, 0.039],
    [0.226, 0.036],
    [0.278, 0.05],
    [0.287, 0.069],
    [0.301, 0.069],
    [0.313, 0.05],
  ])
  form(damson, weave, 0.374, 0.835, 0.297, 0.078, 0.071, 0.079)
  gem(gold, metal, 0.374, 0.831, 0.377, 0.033, 0.047, 0.016)
  gem(jade, 0, 0.374, 0.831, 0.39, 0.017, 0.024, 0.011)
  form(0xbd3e31, weave, 0.374, 0.487, 0.297, 0.104, 0.014, 0.104)
}

function bouquet(a) {
  const { vessel, gem, cord } = a
  vessel(
    0xc08243,
    cane,
    0.377,
    0.377,
    0.306,
    [
      [0, 0],
      [0.018, 0.131],
      [0.196, 0.177],
      [0.195, 0],
    ],
    0.83,
  )
  for (let i = 0; i < 3; i++)
    vessel(
      0xe9aa65,
      weave,
      0.377,
      0.403 + i * 0.073,
      0.306,
      [
        [0, 0.138 + i * 0.02],
        [0.015, 0.142 + i * 0.02],
      ],
      0.85,
    )
  cord(
    0xc68139,
    weave,
    [
      [0.21, 0.544, 0.307],
      [0.247, 0.68, 0.306],
      [0.37, 0.744, 0.299],
      [0.509, 0.668, 0.288],
      [0.54, 0.538, 0.3],
    ],
    0.013,
  )
  for (let i = 0; i < 9; i++) {
    const t = (i * 2 * PI) / 9
    gem(
      moss,
      0,
      0.377 + 0.119 * cos(t),
      0.589,
      0.305 + 0.119 * sin(t),
      0.046,
      0.11,
      0.045,
      -0.62 * cos(t),
      0.6 * sin(t),
    )
  }
  daisy(a, 0.422, 0.623, 0.429, 0.089, 0xf78c88)
  daisy(a, 0.301, 0.596, 0.448, 0.063, porcelain)
  daisy(a, 0.525, 0.617, 0.374, 0.055, 0xffcd53)
  if (!a.low) daisy(a, 0.287, 0.629, 0.205, 0.065, 0xb7a4f2)
}

function beacon(a) {
  const { ring, vessel, gem, form, box } = a
  const x = 0.401,
    z = 0.31
  ring(gold, metal, x, 0.635, z, 0.063, 0.082, 0.092)
  vessel(brass, metal, x, 0.302, z, [
    [0, 0],
    [0.018, 0.073],
    [0.036, 0.104],
    [0.061, 0.096],
    [0.07, 0.066],
    [0.223, 0.066],
    [0.231, 0.124],
    [0.286, 0.054],
    [0.304, 0],
  ])
  vessel(
    0xf59844,
    flame,
    x,
    0.37,
    z,
    [
      [0, 0.086],
      [0.074, 0.099],
      [0.151, 0.087],
    ],
    1,
  )
  for (let i = 0; i < 6; i++) {
    const t = (PI * i) / 3
    box(gold, metal, x + 0.103 * cos(t), 0.449, z + 0.103 * sin(t), 0.01, 0.203, 0.01)
    gem(0xfff08a, flame, x + 0.099 * cos(t), 0.438, z + 0.099 * sin(t), 0.023, 0.051, 0.022)
  }
  form(brass, metal, x, 0.3, z, 0.044, 0.033, 0.044)
  gem(jade, flame, x, 0.253, z, 0.02, 0.047, 0.02)
}

function boots(id, a, b) {
  const { bind, form, vessel } = a
  for (const leg of b.legs) {
    const x = leg.side * 0.114
    bind(leg.hip)
    form(
      id === 'juniper' ? oat : id === 'lark' ? damson : lagoon,
      weave,
      x,
      0.383,
      0,
      0.087,
      0.169,
      0.079,
    )
    bind(leg.knee)
    form(dark, weave, x, 0.237, 0, 0.077, 0.147, 0.078)
    vessel(0x764032, weave, x, 0.091, 0, [
      [0, 0.081],
      [0.154, 0.086],
      [0.179, 0.094],
      [0.181, 0],
    ])
    vessel(brass, metal, x, 0.226, 0, [
      [0, 0.089],
      [0.018, 0.089],
    ])
    bind(leg.ankle)
    form(black, weave, x, 0.046, 0.041, 0.095, 0.044, 0.146)
    form(dark, weave, x, 0.081, 0.041, 0.094, 0.071, 0.141)
    form(brass, metal, x, 0.094, 0.148, 0.052, 0.016, 0.034)
  }
}

const custom = { reed, bram, luma }

export function outfit(id, a, b) {
  if (custom[id] || fieldOutfit(id, a, b) || roadOutfit(id, a, b)) {
    custom[id]?.(a, b)
    boots(id, a, b)
    return
  }
  face(id, a, b)
  tunic(id, a, b)
  a.bind(b.wrist)
  if (id === 'pip') letter(a)
  else if (id === 'lark') handStamp(a)
  else if (id === 'juniper') bouquet(a)
  else beacon(a)
  boots(id, a, b)
}
