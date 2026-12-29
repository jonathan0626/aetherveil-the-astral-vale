import { keeperById } from './constellations.js'
import { loomCrew } from './loom-crew.js'
import { sleeves } from './field-outfits.js'

// Tailored in rest space. The eye reflections blink with the eyes, tools are
// balanced on the wrist joint, and all the embroidery shares the coat draw.
const iris = 1, glass = 2, wool = 3, fur = 4, metal = 5, cloth = 6, shine = 8
const ink = 0x191728, gold = 0xe9aa51, gilt = 0xffdc8c, paper = 0xffefd7, hide = 0x643533
const sides = [-1, 1]
const dyes = {
  iri: [0xf0d9bf, 0x283255, 0x257975, 0xdc6373, 0x6ce4c9],
  kestrel: [0xb96334, 0x202b42, 0x435679, 0xbb3433, 0xffab3c],
  marlow: [0xcb622c, 0x253854, 0x257274, 0xbb3433, 0x72d8b6],
  fia: [0x584773, 0x201731, 0x5a388e, 0x9e5897, 0xffad67],
  ori: [0xdbdfeb, 0x1a2850, 0x325086, 0x994037, 0xffbc44],
  fern: [0xc2e9bf, 0x173b3e, 0x2b8571, 0xffac47, 0x57caac],
  tavi: [0xba7751, 0x72312e, 0xa4502c, 0x0f6376, 0x9de4da],
  nori: [0xf8ecdf, 0x2b2440, 0xb43c51, 0xffaf85, 0xa575e7],
  brine: [0x8398aa, 0x163356, 0x28668a, 0xe67231, 0x81d7fc],
  rivet: [0x945034, 0x183240, 0x24676e, 0xd58636, 0x89e3d9],
}

function portrait(k, { bind, form, lens, gem, ring, cord, low }, b) {
  const { id, hue } = k
  const [coat, base, trim, sash, jewel] = dyes[id]
  const fox = id === 'marlow', bat = id === 'fia', owl = id === 'ori', moth = id === 'fern'
  const goat = id === 'tavi', crane = id === 'nori', seal = id === 'brine', otter = id === 'rivet'
  const down = bat ? 0xbc9fcc : moth ? 0xfff6cb : paper
  const width = seal || owl ? 0.338 : crane || goat ? 0.274 : 0.298
  bind(b.head)
  form(coat, fur, 0, 1.26, -0.017, width, 0.269, 0.258)
  for (const s of sides) {
    const x = s * 0.126
    if (id === 'iri') {
      // Angora ears bent outwards, long cheek ruffs and silk ear ties.
      const turn = -s * 0.5
      lens(coat, fur, s * 0.21, 1.46, -0.075, 0.096, 0.257, 0.079, turn, -0.19)
      lens(0xe49389, wool, s * 0.221, 1.48, -0.022, 0.058, 0.207, 0.036, turn, -0.19)
      lens(sash, cloth, s * 0.204, 1.47, -0.059, 0.107, 0.034, 0.091, turn)
      gem(gilt, metal, s * 0.213, 1.471, 0.033, 0.021, 0.032, 0.016)
      for (let j = 0; j < 3; j++)
        lens(j === 2 ? coat : down, fur, s * (0.159 + j * 0.036), 1.128 + j * 0.035, 0.13,
          0.116, 0.067, 0.087, s * 0.43)
      lens(0xe38886, wool, s * 0.17, 1.186, 0.211, 0.049, 0.022, 0.022, s * 0.16)
    } else if (id === 'kestrel') {
      // Tapered cheek markings and a swept slate flight crest.
      lens(paper, fur, x, 1.182, 0.153, 0.152, 0.146, 0.096, s * 0.42)
      lens(ink, fur, x, 1.277, 0.171, 0.123, 0.103, 0.077, s * 0.32)
      gem(base, fur, s * 0.178, 1.176, 0.222, 0.032, 0.088, 0.016, s * 0.14)
      lens(paper, wool, s * 0.161, 1.36, 0.146, 0.127, 0.029, 0.071, s * 0.29)
      for (let j = 0; j < 3; j++)
        gem(j === 1 ? base : trim, fur, s * (0.048 + j * 0.054), 1.509 - j * 0.034,
          -0.064, 0.062, 0.084, 0.207, 0, 0.44, -s * 0.26)
    } else if (fox || bat) {
      // Fennec tufts and long velvet bat ears have different inner folds.
      const u = s * (fox ? 0.223 : 0.255)
      const r = fox ? 0.108 : 0.128, turn = -s * (fox ? 0.39 : 0.62)
      lens(fox ? 0x542732 : base, fur, u, 1.467, -0.038, r, 0.245, 0.081, turn)
      lens(coat, fur, u, 1.451, -0.017, r, 0.22, 0.075, turn)
      lens(fox ? 0xffb492 : 0xd881ad, wool, u, 1.452, 0.015, r * 0.72, 0.181, 0.05, turn)
      gem(down, fur, u, 1.433, 0.064, 0.047, 0.095, 0.013, turn)
      for (let j = 0; j < 2; j++)
        lens(down, fur, s * (0.174 + j * 0.026), 1.157 + j * 0.043, 0.105,
          0.151, 0.063, 0.129, s * (0.22 + j * 0.19))
      if (bat) {
        ring(gilt, metal, s * 0.34, 1.44, 0.041, 0.039, 0.058, 0.047)
        gem(hue, shine, s * 0.34, 1.368, 0.043, 0.019, 0.036, 0.017)
      }
    } else if (owl || moth) {
      lens(down, fur, x, 1.249, 0.141, 0.169, 0.187, 0.113, -s * 0.39)
      if (owl) {
        lens(0x736c7a, wool, x, 1.271, 0.211, 0.122, 0.119, 0.042, s * 0.16, 0, s * 0.29)
        for (let i = 0; i < 3; i++)
          gem(i === 0 ? paper : 0xaebfd9, fur, s * (0.136 + i * 0.048), 1.133 + i * 0.023,
            0.234 - i * 0.018, 0.037, 0.074, 0.019, s * 0.43)
      } else {
        cord(base, wool, [[s * 0.079, 1.465, -0.043],[s * 0.189, 1.64, -0.044],
          [s * 0.312, 1.626, 0.039],[s * 0.281, 1.558, 0.059]], 0.012)
        gem(sash, shine, s * 0.283, 1.553, 0.058, 0.028, 0.04, 0.025, -s * 0.35)
        for (let j = 0; j < 3; j++)
          gem(trim, fur, s * (0.13 + j * 0.036), 1.171 + j * 0.014, 0.25 - j * 0.013,
            0.012, 0.018, 0.008, s * 0.2)
      }
    } else if (goat) {
      lens(coat, fur, s * 0.282, 1.346, -0.013, 0.14, 0.069, 0.081, s * 0.32)
      lens(0xe3a482, fur, s * 0.298, 1.357, 0.032, 0.102, 0.036, 0.049, s * 0.32)
      cord(hide, fur, [[s * 0.125, 1.412, -0.02],[s * 0.197, 1.596, -0.079],
        [s * 0.259, 1.602, -0.204],[s * 0.272, 1.51, -0.28]], 0.052)
      gem(gilt, metal, s * 0.259, 1.466, -0.289, 0.051, 0.088, 0.05, -s * 0.32)
      for (let j = 0; j < 3; j++)
        form(j === 1 ? gilt : 0x875036, metal, s * (0.147 + 0.018 * j), 1.494 + j * 0.035,
          -0.028 - 0.016 * j, 0.06, 0.018, 0.06, -s * 0.43, -0.41)
      lens(down, fur, s * 0.085, 1.298, 0.171, 0.056, 0.18, 0.069, s * 0.29)
    } else if (crane) {
      form(0x1d2130, fur, s * 0.152, 1.26, 0.15, 0.143, 0.081, 0.108, s * 0.39, 0, s * 0.4)
      form(down, fur, s * 0.159, 1.175, 0.146, 0.116, 0.072, 0.088, s * 0.39)
      for (let j = 0; j < 3; j++)
        gem(j === 2 ? trim : ink, fur, s * (0.173 + j * 0.028), 1.251 + j * 0.042, -0.174,
          0.068, 0.063, 0.18, 0, 0.14 + j * 0.23, -s * 0.23)
    } else {
      if (otter) {
        form(coat, fur, s * 0.274, 1.388, -0.035, 0.093, 0.089, 0.074)
        form(hide, fur, s * 0.283, 1.395, 0.007, 0.058, 0.052, 0.043)
      }
      form(down, fur, s * 0.113, 1.158, 0.114, 0.162, 0.114, 0.145, s * 0.2)
      for (let j = 0; j < 3; j++) {
        gem(hide, 0, s * (0.087 + j * 0.018), 1.158 + (j % 2) * 0.019, 0.299 - j * 0.011,
          0.009, 0.009, 0.018)
        if (!low || j === 1)
          cord(paper, 0, [[s * 0.105, 1.169, 0.302],[s * 0.219, 1.14 + j * 0.031, 0.299],
            [s * (seal ? 0.39 : 0.316), 1.087 + j * 0.068, 0.203]], 0.003)
      }
    }
    if (!(owl || moth || crane || id === 'kestrel'))
      form(down, fur, s * 0.054, 1.165, 0.229, 0.094, 0.07, 0.092, s * 0.18)
    form(owl ? paper : crane ? gold : fox || seal ? hide : down, wool,
      x, 1.373, 0.199, 0.069, 0.016, 0.034, s * (owl ? 0.28 : -0.18), 0, s * 0.4)
  }
  if (id === 'kestrel') {
    gem(gold, metal, 0, 1.2, 0.268, 0.078, 0.067, 0.091, 0, 0.28)
    gem(ink, glass, 0, 1.164, 0.332, 0.033, 0.052, 0.027, 0, 0.31)
  } else if (owl || crane) {
    gem(0xc67833, metal, 0, 1.176, 0.276, 0.058, 0.05, crane ? 0.149 : 0.06, 0, 0.13)
    gem(gilt, metal, 0, 1.201, 0.278, 0.066, 0.064, crane ? 0.16 : 0.076, 0, 0.23)
  } else {
    if (!moth) {
      form(bat ? 0x794159 : ink, glass, 0, 1.202, 0.312, 0.052, 0.031, 0.036)
      gem(paper, 0, -0.014, 1.215, 0.344, 0.016, 0.005, 0.004)
    }
    const z = moth ? 0.218 : 0.286
    cord(0x532134, 0, [[-0.055,1.123,z],[0,1.106,z + 0.006],[0.055,1.123,z]], 0.006)
  }
  if (owl || fox || seal) {
    // A soft beret, a musician's pillbox and a ribbed fisherman's cap.
    const lean = owl ? 0.14 : fox ? -0.08 : 0
    const y = seal ? 1.458 : 1.5
    form(seal ? sash : base, wool, 0, y, -0.054, seal ? 0.306 : owl ? 0.32 : 0.188,
      seal ? 0.168 : 0.099, 0.249, lean)
    form(seal ? 0xd4532d : trim, cloth, 0, y - 0.049, -0.027, seal ? 0.32 : owl ? 0.299 : 0.199,
      0.06, 0.257, lean)
    if (seal) {
      form(paper, wool, 0, 1.627, -0.053, 0.063, 0.06, 0.065)
      for (let i = -3; i <= 3; i++)
        gem(sash, wool, i * 0.056, 1.415, 0.232 - 0.005 * i * i, 0.012, 0.04, 0.014)
    } else {
      gem(gold, metal, -0.112, 1.493, 0.216, 0.043, 0.058, 0.02)
      lens(owl ? gilt : sash, wool, -0.185, 1.576, 0.143, 0.039, 0.141, 0.021, 0.64)
      if (!low) cord(paper, cloth, [[-0.116,1.493,0.222],[-0.18,1.576,0.175],
        [-0.256,1.67,0.151]], 0.006)
    }
  } else if (otter) {
    form(hide, cloth, 0, 1.446, -0.026, 0.273, 0.069, 0.231)
    for (const s of sides) {
      const u = 0.119 * s
      lens(ink, metal, u, 1.488, 0.119, 0.117, 0.124, 0.087)
      ring(gold, metal, u, 1.506, 0.187, 0.095, 0.095, 0.104, 0, -0.35, s * 0.28)
      lens(0x12677c, glass, u, 1.499, 0.18, 0.087, 0.09, 0.046, 0, -0.35, s * 0.28)
      gem(hue, shine, u - 0.022, 1.537, 0.21, 0.016, 0.042, 0.011, -0.6)
    }
  } else if (crane) {
    form(0xb8233d, wool, 0, 1.488, -0.026, 0.176, 0.091, 0.151)
    cord(gold, metal, [[-0.188,1.477,0.098],[0,1.482,0.141],[0.341,1.529,0.023]], 0.009)
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4
      lens(hue, cloth, 0.207 + Math.sin(a) * 0.062, 1.465 + Math.cos(a) * 0.062, 0.123,
        0.034, 0.061, 0.026, -a)
    }
    form(gilt, metal, 0.207, 1.465, 0.155, 0.028, 0.029, 0.024)
  } else if (goat) {
    lens(paper, fur, 0, 1.072, 0.218, 0.063, 0.119, 0.064, 0, -0.26)
    gem(gilt, metal, 0, 1.038, 0.282, 0.042, 0.028, 0.031)
  } else {
    gem(gold, metal, 0, 1.446, 0.173, 0.06, 0.077, 0.04, 0, -0.39)
    gem(hue, shine, 0, 1.445, 0.203, 0.033, 0.048, 0.025, 0, -0.39)
  }
  bind(b.eyes)
  for (const s of sides) {
    const x = s * 0.126
    const r = owl || moth ? 0.077 : 0.058
    const turn = s * 0.36
    form(ink, glass, x, 1.266, 0.239, r, r * 1.23, 0.036, 0, 0, turn)
    form(jewel, iris, x, 1.256, 0.256, r * 0.81, r, 0.027, 0, 0, turn)
    form(ink, glass, x, 1.273, 0.269, r * 0.6, r * 0.83, 0.021, 0, 0, turn)
    form(0xffffff, 0, x - 0.013, 1.296, 0.287, 0.016, 0.018, 0.01)
    if (!low) form(paper, 0, x + 0.023, 1.249, 0.281, 0.008, 0.009, 0.006)
  }
}

// Layered shoulder cape, woven collar, belt and a star map brooch.
// The clasp stars use the exact coordinates in the player's chart.
function regalia(k, a, b) {
  const { bind, vessel, form, lens, box, gem, cord, low } = a
  const { id, hue } = k
  const [pelt, base, trim, sash] = dyes[id]
  const apron = id === 'rivet' || id === 'tavi'
  const bird = id === 'ori' || id === 'nori' || id === 'kestrel'
  bind(b.body)
  vessel(base, cloth, 0, 0.38, 0, [[0,0],[0,0.26],[0.17,0.226],[0.26,0.213],
    [0.405,0.253],[0.481,0.223],[0.59,0.127],[0.61,0]], 0.9)
  vessel(trim, wool, 0, 0.386, 0, [[0,0.264],[0.062,0.253]], 0.902)
  vessel(gold, metal, 0, 0.395, 0, [[0,0.264],[0.009,0.264]], 0.91)
  vessel(id === 'nori' ? sash : hide, wool, 0, 0.569, 0, [[0,0.231],[0.077,0.228]], 0.925)
  for (const s of sides) {
    if (apron) {
      box(hide, cloth, s * 0.112, 0.786, 0.198, 0.052, 0.312, 0.024, -s * 0.185, -0.12)
      gem(gold, metal, s * 0.104, 0.754, 0.222, 0.019, 0.019, 0.012)
    } else {
      form(trim, cloth, s * 0.14, 0.812, 0.101, 0.103, 0.181, 0.096, -s * 0.47)
      cord(id === 'nori' ? sash : gold, bird ? cloth : metal, [[s * 0.185,0.88,0.161],
        [s * 0.124,0.77,0.21],[0,0.67,0.217]], bird ? 0.018 : 0.007)
      if (!low)
        for (let j = 1; j <= 5; j++)
          gem(gilt, cloth, s * j * 0.038, 0.438, 0.23 - j * j * 0.005,
            0.008, j % 2 ? 0.021 : 0.011, 0.011)
    }
  }
  if (apron) {
    box(id === 'tavi' ? 0xcd7b43 : 0x81533a, wool, 0, 0.592, 0.23, 0.308, 0.339, 0.033, 0, -0.096)
    box(hide, cloth, 0, 0.553, 0.252, 0.245, 0.127, 0.025)
    box(sash, cloth, 0, 0.605, 0.262, 0.245, 0.023, 0.018)
    for (const s of sides) gem(gilt, metal, s * 0.094, 0.583, 0.27, 0.008, 0.012, 0.008)
  } else {
    gem(gilt, metal, 0, 0.604, 0.219, 0.077, 0.048, 0.018)
    gem(trim, glass, 0, 0.604, 0.233, 0.048, 0.026, 0.01)
    if (id === 'brine' || id === 'marlow') {
      lens(sash, wool, -0.14, 0.78, 0.219, 0.062, 0.164, 0.033, -0.36)
      gem(gold, cloth, -0.168, 0.689, 0.253, 0.044, 0.018, 0.009, -0.36)
    }
  }
  form(sash, wool, 0, 0.963, 0, 0.26, 0.095, 0.234, 0.113)
  form(apron ? trim : sash, cloth, 0, 0.919, 0.052, 0.238, 0.058, 0.198, -0.127)
  form(gold, metal, 0, 0.89, 0.253, 0.088, 0.075, 0.021)
  form(base, glass, 0, 0.89, 0.26, 0.079, 0.066, 0.022)
  if (loomCrew[id]) {
    gem(hue, shine, 0, 0.893, 0.279, 0.039, 0.058, 0.009)
    for (const s of sides) gem(gilt, metal, s * 0.051, 0.9, 0.277, 0.009, 0.023, 0.008)
  } else {
    for (const [x,y] of k.lights)
      gem(hue, shine, (x - 50) * 0.00138, 0.89 + (32 - y) * 0.00148, 0.279, 0.009, 0.013, 0.01)
  }
  bind(b.tail)
  if (id === 'iri') {
    form(paper, fur, 0, 0.47, -0.291, 0.118, 0.103, 0.132)
    bind(b.body)
    // Shoulder rack with three skeins, visible when leaving the tower.
    box(hide, cloth, 0, 0.745, -0.213, 0.384, 0.244, 0.106)
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.129
      vessel(j === 0 ? sash : j < 0 ? hue : paper, wool, x, 0.615, -0.286,
        [[0,0],[0,0.048],[0.093,0.068],[0.187,0.048],[0.187,0]])
      for (const y of [0.604, 0.802])
        vessel(gold, metal, x, y, -0.286, [[0,0],[0,0.064],[0.014,0.064],[0.014,0]])
    }
  } else if (id === 'kestrel') {
    for (const s of sides) {
      lens(base, fur, s * 0.171, 0.731, -0.229, 0.131, 0.247, 0.086, s * 0.27)
      for (let j = 0; j < 4; j++)
        lens(j === 1 ? pelt : trim, fur, s * (0.069 + 0.053 * j), 0.576 + j * 0.049,
          -0.305, 0.039, 0.245, 0.041, -s * 0.079 * j)
    }
  } else if (id === 'fia' || id === 'fern') {
    const moth = id === 'fern'
    for (const s of sides) {
      if (moth) {
        lens(base, cloth, 0.342 * s, 0.913, -0.274, 0.182, 0.437, 0.044, -0.77 * s)
        lens(trim, cloth, 0.311 * s, 0.699, -0.3, 0.156, 0.326, 0.048, s * 0.11)
        gem(sash, cloth, 0.281 * s, 0.482, -0.306, 0.055, 0.206, 0.022, -s * 0.24)
        for (const z of [-0.31, -0.235]) {
          lens(hue, wool, s * 0.418, 0.989, z, 0.125, 0.276, 0.021, -s * 0.78)
          lens(trim, cloth, s * 0.486, 1.062, z, 0.066, 0.115, 0.032, -s * 0.78)
          gem(gilt, shine, s * 0.494, 1.07, z, 0.035, 0.062, 0.047, -s * 0.78)
        }
      } else {
        cord(base, wool, [[0,0.72,-0.18],[s * 0.28,0.978,-0.238],[s * 0.487,1.06,-0.229],
          [s * 0.578,0.609,-0.291]], 0.019)
        for (let j = 0; j <= 2; j++) {
          const x = 0.232 + j * 0.136
          gem(j === 0 ? sash : trim, cloth, s * x, 0.722 + j * 0.041, -0.251,
            0.155, 0.293, 0.038, s * (0.41 - j * 0.33))
        }
        gem(gold, metal, s * 0.477, 1.057, -0.229, 0.046, 0.098, 0.04, -s * 0.28)
      }
    }
  } else if (bird) {
    for (let j = -2; j <= 2; j++)
      lens(j % 2 ? pelt : trim, fur, j * 0.058, 0.516, -0.321, 0.061, 0.198,
        0.051, j * 0.098, 0.62)
  } else if (id === 'marlow') {
    lens(pelt, fur, 0, 0.578, -0.413, 0.144, 0.139, 0.273, 0, 0.17)
    lens(paper, fur, 0, 0.685, -0.631, 0.108, 0.119, 0.165, 0, 0.71)
  } else if (id === 'rivet') {
    lens(pelt, fur, 0, 0.427, -0.385, 0.086, 0.091, 0.262, 0, -0.56)
  } else lens(pelt, fur, 0, 0.494, -0.31, 0.105, 0.089, 0.127)
  sleeves(a, b, dyes[id], apron)
}

// The gauge, lantern, camera and glass all stay opaque. Their highlights
// come from the wardrobe shader, never an extra light in the scenery.
function tool({ id, hue }, { bind, form, box, lens, ring, gem, cord, vessel, low }, b) {
  const x = 0.37, y = 0.875, z = 0.303
  bind(b.wrist)
  if (id === 'iri') {
    // A spindle with tapering silk, crossed turns and a brass whorl.
    vessel(hide, cloth, x, 0.524, z, [[0,0.012],[0.492,0.014],[0.536,0]])
    vessel(hue, wool, x, 0.754, z, [[0,0.046],[0.04,0.082],[0.109,0.069],[0.222,0.012]])
    for (const h of [0.743, 0.976])
      vessel(gold, metal, x, h, z, [[0,0],[0,0.091],[0.018,0.091],[0.018,0]])
    for (const s of sides)
      cord(paper, cloth, [[x - 0.067 * s,0.773,z + 0.048],[x,0.836,z + 0.079],
        [x + 0.045 * s,0.902,z + 0.031]], 0.006)
    gem(gilt, metal, x, 1.026, z, 0.027, 0.053, 0.027)
    return
  }
  if (id === 'kestrel') {
    // A handheld wind pennant with a gilded spar and twin ribbon tails.
    vessel(gold, metal, x, 0.57, z, [[0,0.014],[0.51,0.014],[0.54,0]])
    gem(hue, shine, x, 1.073, z, 0.032, 0.049, 0.032)
    gem(0xbb3433, cloth, x + 0.113, 0.937, z, 0.196, 0.108, 0.017, 0.15)
    gem(gilt, cloth, x + 0.105, 0.939, z + 0.015, 0.083, 0.046, 0.008, 0.15)
    for (const s of sides)
      cord(s > 0 ? paper : hue, cloth, [[x + 0.225,0.97,z],[x + 0.31,0.951 + 0.02 * s,z],
        [x + 0.42,0.869 + s * 0.068,z - 0.066]], 0.013)
    return
  }
  if (id === 'ori') {
    box(hide, wool, x, 0.804, z, 0.275, 0.166, 0.13)
    for (const s of sides) box(gold, metal, x + s * 0.102, 0.804, z, 0.023, 0.175, 0.137)
    box(ink, metal, 0.437, 0.901, z, 0.082, 0.039, 0.08)
    form(ink, glass, x, 0.813, 0.369, 0.084, 0.084, 0.066)
    lens(0x194370, glass, x, 0.813, 0.423, 0.062, 0.062, 0.024)
    ring(gold, metal, x, 0.813, 0.426, 0.068, 0.068, 0.071)
    gem(hue, shine, x - 0.022, 0.832, 0.445, 0.018, 0.012, 0.005)
    return
  }
  if (id === 'brine') {
    // A folded brass ear trumpet, wide bell pointing out to sea.
    cord(gold, metal, [[0.291,0.716,0.252],[x,0.716,z],[0.413,0.766,0.333],
      [0.39,0.826,0.286],[0.35,0.802,0.237]], 0.022)
    lens(gold, metal, 0.406, 0.763, 0.366, 0.08, 0.081, 0.158, 0, -0.26)
    lens(hide, glass, 0.406, 0.793, 0.488, 0.106, 0.105, 0.032, 0, -0.26)
    ring(gilt, metal, 0.406, 0.802, 0.505, 0.104, 0.104, 0.161, 0, -0.26)
    return
  }
  box(hide, cloth, x, 0.714, z, 0.038, 0.291, 0.044)
  gem(gilt, metal, x, 0.563, z, 0.026, 0.041, 0.026)
  if (id === 'marlow') {
    // Tuning lyre. Three wire strings sit just above the soundboard.
    cord(gold, metal, [[0.272,1.017,z],[0.286,0.852,z],[x,0.78,z],[0.454,0.852,z],[0.468,1.017,z]], 0.017)
    box(gilt, metal, x, 0.968, z, 0.209, 0.017, 0.018)
    for (let j = -1; j <= 1; j++) {
      box(paper, metal, x + j * 0.047, 0.891, 0.31, 0.005, 0.17, 0.008)
      gem(hue, shine, x + j * 0.047, 0.983, z, 0.011, 0.018, 0.014)
    }
    form(hide, wool, x, 0.815, z, 0.081, 0.041, 0.024)
    gem(gilt, metal, x, 0.817, 0.327, 0.029, 0.029, 0.012)
  } else if (id === 'nori' || id === 'fern') {
    vessel(hue, shine, x, 0.773, z, [[0,0],[0.041,0.063],[0.102,0.077],[0.196,0.012],[0.2,0]])
    for (let j = 0; j < 6; j++) {
      const t = j * Math.PI / 3
      gem(j % 2 ? gold : id === 'fern' ? 0x278960 : 0xd64c74, cloth,
        x + Math.sin(t) * 0.066, 0.855, z + Math.cos(t) * 0.066,
        0.054, 0.107, 0.026, -Math.sin(t) * 0.41, Math.cos(t) * 0.41, t)
    }
    if (id === 'fern') {
      gem(paper, shine, x, 1.013, z, 0.017, 0.033, 0.02)
      cord(gilt, metal, [[x,0.756,z],[x - 0.125,0.888,0.291],[x,1.018,z],[x + 0.125,0.888,0.291],[x,0.756,z]], 0.008)
    }
  } else {
    const clock = id === 'rivet', moon = id === 'fia'
    const r = clock ? 0.092 : 0.113
    ring(gilt, metal, x, y, z, r, r, 0.153)
    lens(clock ? paper : moon ? 0x6566bb : 0x2b8ba4, glass, x, y, z, r, r, 0.029)
    if (clock) {
      box(0xc9362f, cloth, x + 0.011, y + 0.018, z + 0.033, 0.01, 0.083, 0.011, -0.51)
      gem(ink, metal, x, y, z + 0.04, 0.015, 0.015, 0.01)
    } else if (moon) {
      cord(hue, shine, [[0.374,0.95,0.342],[0.313,y,0.342],[x,0.831,0.342],[0.433,0.859,0.342]], 0.012)
      gem(paper, shine, 0.406, 0.911, 0.338, 0.015, 0.036, 0.006)
    } else {
      gem(hue, shine, x, y, z + 0.032, 0.041, 0.071, 0.016)
      gem(gilt, shine, x, y, z + 0.036, 0.079, 0.025, 0.013)
    }
    if (!low || clock)
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.62
        gem(clock ? ink : gold, metal, x + Math.sin(a) * r * 0.79, y + Math.cos(a) * r * 0.79,
          z + 0.026, 0.006, 0.014, 0.006, -a)
      }
  }
}

export function roadOutfit(id, a, b) {
  const spec = keeperById[id] ?? loomCrew[id]
  if (!spec) return false
  portrait(spec, a, b)
  regalia(spec, a, b)
  tool(spec, a, b)
  return true
}
