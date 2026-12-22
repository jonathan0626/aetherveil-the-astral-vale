import { anatomy } from './beast-anatomy.js'
import { mantles } from './beast-mantle.js'
import { sculpt } from './beast-sculpt.js'

const night = 0x101a30,
  gold = 0xf6b446,
  ivory = 0xffe7a0,
  bone = 0xd8cab7
const { sin, cos } = Math

const eyesByRegion = {
  mirror: [0x41ffe4, 0x062740, 0x24abb8, 0.73],
  ember: [0xff8b2a, 0x200b1b, 0x6d1b18, 0.52],
  briar: [0x99ff83, 0x123026, 0x98653f, 0.79],
  frost: [0x48deff, 0x0c2349, 0x224877, 0.56],
  storm: [0xffdb52, 0x15182c, 0x924311, 0.76],
}

function eyes({ lens, plume, low }, region, x, y, z, w, angle) {
  // The iris, wet limbal ring and catchlights are painted on the cornea.
  // Give each species a different expression and lid rather than placing
  // separate glowing objects in front of a common face.
  const [tint, shadow, brow, aspect] = eyesByRegion[region]
  const h = w * aspect
  lens(shadow, x, y, z - 0.057, 1.45 * w, h * 1.63, 0.143, angle)
  lens(tint, x, y, z + 0.068, w, h, 0.084, angle, 10)
  plume(
    brow,
    [x - w * 1.2, y + 0.025, z + 0.086],
    [x, y + h * 1.52, z + 0.108],
    [x + w * 1.87, y + 0.203, z - 0.15],
    0.085,
  )
  if (!low)
    plume(
      shadow,
      [x - w * 1.07, y - 0.058, z + 0.043],
      [x, y - h * 1.52, z + 0.094],
      [x + w * 1.62, y + 0.092, z - 0.092],
      0.043,
    )
}
function crest({ jewel }, tint, x, y, z, s = 1, angle = 0, motion = 0) {
  jewel(gold, x, y, z, 0.136 * s, 0.265 * s, 0.081 * s, angle, false, motion)
  jewel(tint, x, y, z + 0.071 * s, 0.086 * s, 0.193 * s, 0.055 * s, angle, true, motion)
}

// An ocean glider. The cyan channels follow each ray of the sail.
function manta(a, boss) {
  const { pair, plume, loft, jewel } = a
  const blue = 0x123958,
    teal = 0x16878b,
    light = 0x41ffe4
  loft(blue, [
    [-1.39, 0.14, 0, 0],
    [-0.51, 0.11, 0.52, 0.36],
    [0.11, 0.04, 1.02, 0.48],
    [0.61, -0.05, 0.889, 0.36],
    [0.87, -0.12, 0.455, 0.18],
    [0.96, -0.16, 0, 0],
  ])
  plume(teal, [0, 0.08, -0.7], [0.44, -1, -1.9], [0.06, -1.75, -2.2], 0.14, 11, false, true)
  pair(() => {
    const tip = boss ? 2.93 : 2.52
    a.foil(
      0x0a506b,
      [
        [0.34, 0.28, 0.12, 0.56, 0.1],
        [0.69, 0.35, 0.15, 0.84, 0.22],
        [1.04, 0.36, 0.1, 0.96, 0.25],
        [1.36, 0.45, 0.036, 0.98, 0.25],
        [1.64, 0.55, -0.04, 0.92, 0.18],
        [1.91, 0.63, -0.13, 0.72, 0.17],
        [2.09, 0.731, -0.24, 0.541, 0.094],
        [tip - 0.184, 0.933, -0.399, 0.158, 0.036],
        [tip, 1.13, -0.46, 0.007, 0.005],
      ],
      8,
      12,
    )
    plume(teal, [0.39, 0.3, 0.21], [1.72, 0.06, 0.04], [tip, 1.13, -0.46], 0.28, 8)
    plume(ivory, [0.45, 0.44, 0.42], [1.7, 0.19, 0.14], [tip, 1.13, -0.42], 0.056, 8)
    for (let j = 0; j < 4; j++) {
      const x = 1.93 - j * 0.29,
        y = 0.02 - j * 0.19
      plume(
        j % 2 ? teal : blue,
        [0.54, 0.24, 0.23],
        [x - 0.35, 0.18 - 0.13 * j, 0.17],
        [x, y, -0.76],
        0.19,
        8,
      )
      plume(
        light,
        [0.56, 0.26, 0.31],
        [x - 0.32, 0.19 - 0.13 * j, 0.29],
        [x, y, -0.63],
        0.028,
        8,
        true,
      )
      if (boss) {
        plume(
          blue,
          [0.37, -0.26, -0.36],
          [x - 0.51, -0.55, -0.42],
          [x + 0.31, y - 0.44, -0.58],
          0.11,
          8,
        )
        jewel(light, x + 0.31, y - 0.48, -0.58, 0.05, 0.11, 0.07, 0, true, 8)
      }
    }
    for (let j = 0; j < 6; j++)
      jewel(
        light,
        0.85 + j * 0.21,
        0.287 + 0.013 * j * j,
        0.176 - j * 0.05,
        0.033,
        0.046,
        0.035,
        0,
        true,
        8,
      )
    plume(bone, [0.07, -0.24, 0.77], [0.76, -0.68, 0.56], [0.96, -0.04, 0.18], 0.176)
    plume(teal, [0.43, -0.16, 0.65], [1.13, -0.56, 0.8], [1.04, 0.31, 1.07], 0.135, 0, false, true)
    plume(light, [0.4, -0.24, 0.78], [1.05, -0.52, 0.95], [1.04, 0.31, 1.07], 0.044, 0, true)
    plume(teal, [0.03, 0.26, 0.41], [0.41, 0.64, 0.17], [0.74, 0.92, -0.41], 0.165)
    eyes(a, 'mirror', 0.449, -0.012, 0.789, 0.141, 0.14)
    if (boss) {
      plume(gold, [0.14, 0.39, 0.37], [0.9, 0.61, 0.06], [1.08, 1.32, -0.48], 0.094)
      plume(teal, [0.36, -0.29, -0.23], [0.86, -1, -0.32], [1.2, -1.32, -0.64], 0.116, 4)
      plume(light, [0.32, -0.24, -0.19], [0.76, -0.88, -0.25], [1.22, -1.34, -0.39], 0.04, 4, true)
      crest(a, light, 0.64, 0.62, 0.23, 0.61, -0.57)
    }
  })
  plume(teal, [0, 0.24, 0.14], [0, 0.74, 0.08], [0, boss ? 1.48 : 0.8, -0.67], 0.182)
  crest(a, light, 0, 0.24, 0.8, boss ? 1.18 : 0.78)
  crest(a, light, 0, -0.48, 0.42, 0.74)
}

// Split wing membranes fan out between obsidian fingers.
function drake(a, boss) {
  const { pair, loft, plume } = a
  const fire = 0xff6b16,
    red = 0x882327,
    coal = 0x3e1326
  loft(
    red,
    [
      [-1, -0.11, 0, 0],
      [-0.55, 0.04, 0.61, 0.63],
      [0.03, 0.08, 0.75, 0.74],
      [0.62, 0.07, 0.55, 0.47],
      [0.94, -0.18, 0.31, 0.21],
      [1.14, -0.2, 0.31, 0.18],
      [1.22, -0.21, 0, 0],
    ],
    10,
  )
  loft(
    coal,
    [
      [0, -0.33, 0, 0],
      [0.51, -0.34, 0.49, 0.36],
      [0.96, -0.48, 0.33, 0.14],
      [1.12, -0.48, 0.26, 0.13],
      [1.16, -0.49, 0, 0],
    ],
    8,
    5,
  )
  pair(() => {
    const knuckle = [1.76, 1.19, -0.59]
    for (let i = 0; i < 4; i++) {
      const tip = [2.57 - i * 0.51, 0.02 - i * 0.31, -0.57 - 0.09 * i]
      const next = [tip[0] - 0.51, tip[1] - 0.31, tip[2] - 0.09]
      a.membrane(i % 2 ? 0x972321 : 0xd54518, knuckle, tip, next)
      plume(coal, knuckle, [tip[0] - 0.11, 0.62 - i * 0.17, -0.27], tip, 0.075, 1)
      plume(gold, knuckle, [tip[0] - 0.11, 0.66 - i * 0.17, -0.19], tip, 0.024, 1)
    }
    plume(coal, [0.34, -0.13, -0.34], [1.06, 1.11, -0.36], knuckle, 0.181, 1)
    plume(fire, [0.36, 0.03, -0.22], [1.25, 1.14, -0.31], knuckle, 0.055, 1, true)
    plume(ivory, knuckle, [1.86, 1.47, -0.36], [2.21, 1.58, -0.19], 0.104, 1, false, true)
    for (let j = 0; j < 3; j++) {
      plume(
        j === 1 ? fire : coal,
        [0.31, 0.11 - j * 0.28, 0.26],
        [0.8, 0.34 - j * 0.44, 0.27],
        [1.14, 0.63 - j * 0.62, -0.24],
        0.19,
        0,
        j === 1,
      )
    }
    plume(coal, [0.39, 0.5, 0.06], [1.1, 1.02, 0.21], [0.86, 1.67, -0.46], 0.224, 0, false, true)
    plume(gold, [0.44, 0.58, 0.27], [1.05, 0.99, 0.34], [0.86, 1.67, -0.41], 0.06)
    plume(coal, [0.12, 0.21, 0.7], [0.57, 0.31, 0.72], [0.83, 0.56, 0.25], 0.18)
    eyes(a, 'ember', 0.357, 0.059, 0.864, 0.185, 0.41)
    if (boss) {
      plume(gold, [0.24, 0.47, 0.41], [0.74, 1.04, 0.43], [0.33, 1.79, 0.05], 0.11, 0, false, true)
      plume(coal, [0.18, -0.52, 0.18], [0.54, -1.31, -0.2], [1.41, -1.46, -0.34], 0.17, 4)
      plume(fire, [0.18, -0.52, 0.26], [0.54, -1.31, -0.12], [1.41, -1.46, -0.34], 0.042, 4, true)
      plume(red, [0.2, -0.47, 0.29], [0.94, -1.06, 0.14], [1.48, -1.04, -0.18], 0.19, 4)
      crest(a, fire, 0.7, -0.78, 0.29, 0.89, 0.65)
    }
  })
  plume(coal, [0, -0.4, 0.15], [0, -1, 0.24], [0, -1.48, 0.27], 0.29, 4)
  crest(a, fire, 0, -0.88, 0.43, boss ? 1.2 : 0.67)
  crest(a, fire, 0, 0.479, 0.75, boss ? 1.25 : 0.83)
}

// Forked antlers frame a long, pale mask and a collar of leaves.
function stag(a, boss) {
  const { pair, loft, plume, plate } = a
  const moss = 0x0d3730,
    leaf = 0x49965a,
    light = 0x99ff83
  loft(bone, [
    [-0.65, 0.1, 0, 0],
    [0, 0.14, 0.56, 0.71],
    [0.48, 0.03, 0.46, 0.6],
    [0.86, -0.36, 0.27, 0.26],
    [1, -0.42, 0.21, 0.17],
    [1.05, -0.42, 0, 0],
  ])
  pair(() => {
    plume(gold, [0.29, 0.45, 0.03], [1.33, 0.45, -0.09], [1.78, 1.74, -0.39], 0.145, 0, false, true)
    plume(ivory, [0.47, 0.53, 0.09], [1.13, 1.13, 0.17], [0.89, 1.76, -0.26], 0.12, 0, false, true)
    plume(
      gold,
      [1.29, 0.97, -0.13],
      [1.61, 0.74, -0.04],
      [2.02, 1.15, -0.42],
      0.083,
      0,
      false,
      true,
    )
    plume(light, [1.4, 1.07, -0.15], [1.22, 1.31, -0.21], [1.35, 1.62, -0.37], 0.073, 0, true, true)
    plume(moss, [0.31, 0.23, 0.01], [0.94, 0.17, 0.04], [1.46, 0.47, -0.33], 0.207)
    plume(leaf, [0.41, 0.23, 0.14], [1, 0.32, 0.14], [1.4, 0.43, -0.22], 0.09)
    for (let j = 0; j < 5; j++) {
      const t = j * 0.31,
        x = 1.49 * cos(t),
        y = -1.39 * sin(t)
      plume(
        j % 2 ? moss : leaf,
        [0.08, 0.11, -0.21],
        [0.84 * cos(t), y * 0.4, 0.22],
        [x, y - 0.18, -0.31],
        0.22,
        4,
      )
      plume(
        light,
        [0.12, 0.18, -0.12],
        [0.79 * cos(t), y * 0.44, 0.48],
        [x, y - 0.18, -0.21],
        0.025,
        4,
        true,
      )
    }
    plate(
      moss,
      [0.46, 0.37, 0.64],
      [
        [0.05, 0.52, 0.55],
        [0.41, 0.78, 0.03],
        [0.68, 0.24, 0.08],
        [0.26, -0.25, 0.57],
      ],
    )
    eyes(a, 'briar', 0.335, 0.007, 0.717, 0.139, 0.19)
    plume(gold, [0.14, 0.18, 0.69], [0.12, -0.3, 0.91], [0.2, -0.46, 1.03], 0.033)
    if (boss) {
      plume(gold, [0.28, 0.6, 0.05], [0.79, 0.98, 0.28], [0.39, 1.89, -0.13], 0.093, 0, false, true)
      plume(leaf, [1.21, 1.01, -0.08], [1.44, 1.47, -0.13], [1.49, 1.98, -0.19], 0.113)
      plume(moss, [0.39, -0.76, -0.08], [1.12, -1.72, 0.29], [1.77, -0.6, -0.3], 0.22, 4)
      plume(light, [0.43, -0.76, 0.11], [1.11, -1.53, 0.44], [1.77, -0.64, -0.29], 0.042, 4, true)
      crest(a, light, 1.75, 1.72, -0.33, 0.65, -0.37)
      crest(a, light, 1.2, -0.83, 0.12, 0.87, 0.17, 4)
    }
  })

  crest(a, light, 0, 0.448, 0.684, 1.26)
  crest(a, light, 0, -1, 0.47, boss ? 1.58 : 0.84, 0, 4)
  if (boss) crest(a, light, 0, 1.29, -0.14, 1.35)
}

// A crystal mane spreads from behind the jaw in descending tiers.
function wolf(a, boss) {
  const { pair, loft, plume, jewel, plate } = a
  const snow = 0xadcee6,
    light = 0x48deff,
    blue = 0x264575
  loft(
    blue,
    [
      [-0.82, 0, 0, 0],
      [-0.35, 0.12, 0.63, 0.76],
      [0.15, 0.11, 0.74, 0.65],
      [0.58, 0.09, 0.57, 0.5],
      [0.82, -0.034, 0.29, 0.29],
      [1.17, -0.18, 0.32, 0.19],
      [1.25, -0.21, 0, 0],
    ],
    9,
  )
  loft(
    night,
    [
      [0.23, -0.38, 0, 0],
      [0.76, -0.41, 0.46, 0.29],
      [1.04, -0.42, 0.338, 0.22],
      [1.16, -0.43, 0, 0],
    ],
    9,
    5,
  )
  pair(() => {
    plate(
      blue,
      [0.73, 0.98, 0.08],
      [
        [0.23, 0.51, 0.27],
        [1.06, 1.55, -0.3],
        [0.9, 0.09, -0.17],
      ],
    )
    plate(
      night,
      [0.72, 0.87, 0.22],
      [
        [0.43, 0.54, 0.285],
        [0.975, 1.31, -0.121],
        [0.78, 0.3, 0.11],
      ],
    )
    for (let j = 0; j < 6; j++) {
      const t = (j - 1.3) * 0.38,
        x = 1.57 * cos(t),
        y = -1.62 * sin(t)
      jewel(j % 2 ? snow : blue, 0.68 * x, 0.67 * y - 0.11, -0.19, 0.28, 0.88, 0.34, t + 1.58)
      jewel(light, 0.8 * x, 0.77 * y - 0.11, 0.05, 0.052, 0.48, 0.086, t + 1.58, true)
      if (boss) jewel(j % 2 ? blue : snow, x, y - 0.1, -0.42, 0.175, 0.658, 0.27, t + 1.48)
    }
    plume(snow, [0.18, -0.13, 0.67], [0.61, -0.17, 0.77], [1.11, -0.49, -0.16], 0.206)
    plume(snow, [0.21, 0.16, 0.672], [0.48, 0.42, 0.63], [0.76, 0.69, 0.21], 0.15)
    eyes(a, 'frost', 0.349, 0.043, 0.819, 0.177, 0.352)

    if (boss) {
      plume(snow, [0.24, 0.32, 0.42], [0.27, 0.87, 0.38], [0.04, 1.77, -0.44], 0.126)
      crest(a, light, 0.772, -0.825, 0.26, 0.863, 0.48, 4)
    }
  })

  crest(a, light, 0, 0.527, 0.639, 1.11)
  crest(a, light, 0, -1.136, 0.39, boss ? 1.48 : 0.8, 0, 4)
}

// Swept primary feathers and a hooked, split beak.
function raptor(a, boss) {
  const { pair, loft, plume, jewel, plate } = a
  const amber = 0xc06c10,
    light = 0xffdb52,
    indigo = 0x28335b
  loft(ivory, [
    [-0.62, 0.08, 0, 0],
    [-0.22, 0.15, 0.62, 0.66],
    [0.37, 0.11, 0.58, 0.56],
    [0.79, -0.016, 0.34, 0.28],
    [0.84, -0.12, 0, 0],
  ])
  loft(indigo, [
    [-0.88, -0.06, 0, 0],
    [-0.42, -0.32, 0.78, 0.71],
    [0.17, -0.67, 0.54, 0.54],
    [0.36, -0.66, 0, 0],
  ])
  pair(() => {
    for (let j = 0; j < 7; j++) {
      const x = (boss ? 3.16 : 2.82) - j * 0.193,
        y = 1.31 - j * 0.368
      plume(
        j % 2 ? indigo : amber,
        [0.24, -0.52, 0.01],
        [1.94 - j * 0.12, 0.15 - j * 0.15, -0.37],
        [x, y, -0.46],
        0.266,
        1,
      )
      plume(
        j % 2 ? gold : light,
        [0.23, -0.42, 0.11],
        [1.87 - j * 0.13, 0.2 - j * 0.13, -0.1],
        [x, y, -0.41],
        0.049,
        1,
        true,
      )
      if (boss) jewel(light, x + 0.048, y + 0.067, -0.44, 0.047, 0.165, 0.056, -0.7, true, 1)
    }
    plume(gold, [0.38, -0.49, 0.11], [0.96, 0.37, 0.02], [1.42, 1.17, -0.05], 0.31, 1)
    plume(ivory, [0.24, -0.34, 0.29], [0.9, 0.21, 0.16], [1.42, 1.17, 0.09], 0.093, 1, true)
    for (let j = 0; j < 4; j++)
      plume(
        j % 2 ? ivory : gold,
        [0.04, 0.06, 0.48],
        [0.33, -0.46 - j * 0.11, 0.48],
        [0.65 - j * 0.08, -0.75 - j * 0.33, 0.11],
        0.154,
        4,
      )
    plume(amber, [0.08, 0.48, 0.28], [0.56, 0.73, 0.09], [0.86, 1.47, -0.16], 0.148)
    plume(indigo, [0.02, 0.08, 0.76], [0.54, 0.11, 0.67], [0.93, 0.67, -0.12], 0.17)
    eyes(a, 'storm', 0.271, 0.067, 0.79, 0.148, 0.315)
    if (boss) {
      plate(
        light,
        [1.94, -0.47, 0.15],
        [
          [2.29, 0.2, 0.02],
          [1.65, -0.59, 0.03],
          [2, -0.49, 0.05],
          [1.63, -1.48, -0.28],
          [2.37, -0.2, 0.02],
          [2, -0.32, 0.04],
        ],
        1,
        true,
      )
      crest(a, light, 0.906, 0.245, 0.29, 0.897, -0.42, 1)
    }
  })
  plume(gold, [0, 0.33, 0.18], [0, 1, 0.31], [0, boss ? 1.9 : 1.12, -0.45], 0.199)
  crest(a, light, 0, 0.51, 0.646, 1.13)
  crest(a, light, 0, -1.1, 0.52, boss ? 1.55 : 0.84, 0, 4)
}

const forms = { mirror: manta, briar: stag, ember: drake, frost: wolf, storm: raptor }

export function beast(species, boss, low) {
  const a = sculpt(low)
  forms[species](a, boss)
  mantles[species](a, boss)
  anatomy[species](a, boss)
  return a.geometry(boss ? species : null)
}
