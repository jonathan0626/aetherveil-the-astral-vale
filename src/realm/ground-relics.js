// The same compact loft and material codes as the local wildlife. Joints
// 0–3 drive the body, face, jaws and crest. Pairs 4–11 stride in sequence,
// and 12–13 move independently for wing covers and pincers.
const alloy = 4,
  light = 2,
  rock = 6,
  shell = 7,
  edge = 1
const sides = [-1, 1]
const gold = 0xd19442,
  brass = 0x915729,
  ivory = 0xffdda0,
  onyx = 0x1a1623

function tools(api, low) {
  const { sweep, thorn, stone } = api
  // A chamfered slab. Varying the top and bottom radii gives these
  // stones a chipped silhouette without bevel modifiers or textures.
  function slab(j, c, x, y, z, w, h, d, m = rock, n = low ? 5 : 8) {
    sweep(
      j,
      c,
      [
        [x, y - h, z, 0.001],
        [x, y - 0.84 * h, z, w * 0.78, d * 0.82],
        [x, y + 0.08 * h, z, w, d],
        [x, y + 0.76 * h, z, w * 0.88, d * 0.85],
        [x, y + h, z, 0.001],
      ],
      n,
      m,
    )
  }
  function link(j, c, a, b, w, m = shell, tip = 0.74) {
    const at = (t) => a.map((v, i) => v + (b[i] - v) * t)
    sweep(
      j,
      c,
      [
        [...a, 0.001],
        [...at(0.2), w],
        [...at(0.78), w * tip],
        [...b, 0.001],
      ],
      low ? 5 : 7,
      m,
    )
  }
  function band(j, c, x, y, z, w, h, d, m = alloy) {
    sweep(
      j,
      c,
      [
        [x, y - h, z, w * 0.95, d * 0.95],
        [x, y, z, w, d],
        [x, y + h, z, w * 0.95, d * 0.95],
      ],
      low ? 6 : 10,
      m,
    )
  }
  function stroke(j, c, a, b, w = 0.014, m = light) {
    sweep(
      j,
      c,
      [
        [...a, w],
        [...b, w],
      ],
      low ? 3 : 5,
      m,
    )
  }
  return { ...api, slab, link, band, stroke, thorn, stone, low }
}

function colossus({ sweep, slab, band, link, stone, stroke, thorn, low, geometryCount }) {
  const iron = 0x232a3b,
    slate = 0x465468,
    shadow = 0x151521,
    ice = 0x84eeff,
    silver = 0xb2d3dc
  const facets = low ? 6 : 10
  // A floating basalt ribcage, rock pelvis and dark negative space
  // between them. The radial seal floats just forward of the sternum.
  slab(0, shadow, 0, 1.21, -0.035, 0.617, 0.415, 0.434)
  slab(0, iron, 0, 1.88, -0.056, 0.784, 0.745, 0.492)
  band(0, brass, 0, 1.37, 0, 0.537, 0.072, 0.4)
  sweep(
    0,
    shadow,
    [
      [0, 1.63, 0, 0.384, 0.33],
      [0, 2.12, -0.09, 0.947, 0.52],
      [0, 2.46, -0.12, 0.88, 0.438],
      [0, 2.6, -0.14, 0.41, 0.296],
    ],
    facets,
    rock,
  )
  for (let k = 0; k < 3; k++) {
    const y = 1.4 + 0.137 * k
    stone(0, k === 1 ? slate : iron, 0, y, 0.331, 0.421 - k * 0.046, 0.192, 0.154, rock)
  }
  // The helm's stepped crown and single glowing visor are independently rigged.
  slab(1, shadow, 0, 2.615, 0.154, 0.374, 0.413, 0.341)
  slab(1, slate, 0, 2.825, 0.134, 0.39, 0.229, 0.335)
  stone(1, onyx, 0, 2.641, 0.418, 0.294, 0.185, 0.138, edge)
  stone(1, ice, 0, 2.653, 0.536, 0.192, 0.035, 0.052, light)
  stone(1, ice, 0, 2.66, 0.565, 0.033, 0.073, 0.033, light)
  stone(1, gold, 0, 2.86, 0.421, 0.085, 0.201, 0.067, alloy)
  for (const s of sides) {
    const arm = s > 0 ? 5 : 4,
      leg = arm + 2
    // A heavy foot, with the weight carried over the ankle rather than
    // a long artificial shin. The kneecap overlaps the upper greave.
    const x = 0.407 * s
    link(leg, shadow, [s * 0.284, 1.42, -0.01], [x, 0.53, 0.089], 0.324, rock)
    slab(leg, iron, x, 0.457, 0.032, 0.281, 0.376, 0.291)
    slab(leg, slate, x, 0.751, 0.236, 0.234, 0.231, 0.183)
    slab(leg, shadow, x, 0.177, 0.138, 0.317, 0.174, 0.436)
    band(leg, brass, x, 0.345, 0.047, 0.292, 0.047, 0.313)
    stone(leg, ice, x, 0.724, 0.408, 0.094, 0.033, 0.024, light)
    for (let i = -1; i <= 1; i++)
      slab(
        leg,
        iron,
        x + 0.171 * i,
        0.128,
        0.441 - 0.065 * Math.abs(i),
        0.117,
        0.124,
        0.173,
        rock,
        low ? 4 : 6,
      )
    // Carved clavicles, jaw and horned shoulder.
    thorn(
      1,
      slate,
      [s * 0.26, 2.767, 0.34],
      [s * 0.228, 2.48, 0.455],
      [s * 0.155, 2.328, 0.51],
      0.115,
      rock,
    )
    thorn(
      1,
      iron,
      [s * 0.28, 2.83, 0.186],
      [s * 0.34, 3.076, 0.13],
      [s * 0.235, 3.183, 0.103],
      0.106,
      rock,
    )
    thorn(
      0,
      slate,
      [s * 0.77, 2.253, 0.049],
      [s * 0.539, 2.286, 0.325],
      [s * 0.166, 2.217, 0.465],
      0.23,
      rock,
    )
    for (let i = 0; i < 3; i++) {
      const y = 2.03 - 0.19 * i
      thorn(
        0,
        iron,
        [s * 0.49, y, 0.033],
        [s * (0.62 - 0.064 * i), y + 0.088, 0.193],
        [s * (0.35 - 0.029 * i), y - 0.221, 0.414],
        0.165,
        rock,
      )
    }
    slab(arm, shadow, s * 0.94, 2.13, -0.04, 0.49, 0.49, 0.428)
    slab(arm, slate, s * 1.019, 2.332, 0.036, 0.536, 0.426, 0.516)
    for (let i = 0; i < 3; i++) {
      const x = 0.77 + i * 0.228
      thorn(
        arm,
        i === 1 ? iron : slate,
        [s * x, 2.46, -0.068],
        [s * (x + 0.077), 2.821 - i * 0.061, -0.238],
        [s * (x + 0.239), 3.35 - 0.226 * i, -0.422],
        0.2,
        rock,
      )
    }
    link(arm, shadow, [s * 0.983, 2.28, 0.03], [s * 1.271, 1.35, 0.014], 0.32, rock)
    band(arm, ice, 1.22 * s, 1.624, 0.029, 0.249, 0.026, 0.266, light)
    slab(arm, iron, s * 1.29, 1.206, 0.265, 0.458, 0.582, 0.458)
    band(arm, gold, s * 1.29, 1.451, 0.25, 0.438, 0.065, 0.384)
    band(arm, brass, s * 1.29, 0.892, 0.3, 0.43, 0.054, 0.412)
    // Fists curl inward around a recessed palm. Separate knuckles retain
    // definition when the fists rotate up for the slam.
    slab(arm, shadow, s * 1.22, 0.667, 0.374, 0.409, 0.353, 0.417)
    for (let i = 0; i < 4; i++) {
      const x = s * (0.923 + 0.176 * i)
      slab(
        arm,
        i % 2 ? slate : iron,
        x,
        0.608 + 0.047 * Math.abs(i - 1.4),
        0.671 - 0.062 * Math.abs(i - 1.5),
        0.143,
        0.256,
        0.21,
        rock,
        low ? 4 : 7,
      )
    }
    slab(arm, slate, s * 0.88, 0.756, 0.453, 0.17, 0.222, 0.217)
    stone(arm, slate, s * 1.31, 1.235, 0.617, 0.253, 0.356, 0.136, rock)
    stone(arm, ice, s * 1.31, 1.235, 0.741, 0.079, 0.151, 0.03, light)
    // A ring assembled from hewn, overlapping segments.
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) * Math.PI) / 5
      const point = (f) => [s * Math.sin(a + f) * 0.28, 2.014 + Math.cos(a + f) * 0.344, 0.471]
      link(0, i % 2 ? gold : brass, point(-0.4), point(0.4), 0.072, alloy, 1)
    }
  }
  stone(0, onyx, 0, 2.014, 0.443, 0.315, 0.368, 0.078)
  stone(3, ice, 0, 2.014, 0.521, 0.181, 0.267, 0.091, light)
  stone(3, onyx, 0, 2.014, 0.593, 0.135, 0.212, 0.07, rock)
  stone(3, ice, 0, 2.014, 0.651, 0.061, 0.131, 0.041, light)
  for (const s of sides) {
    const arm = s > 0 ? 5 : 4
    slab(0, shadow, s * 0.39, 1.196, 0.152, 0.292, 0.241, 0.288)
    stone(0, brass, s * 0.317, 1.349, 0.378, 0.125, 0.161, 0.081, alloy)
    slab(arm, iron, s * 1.191, 1.784, 0.062, 0.304, 0.235, 0.293)
    for (let k = 0; k < 2; k++) {
      const x = s * (0.693 + k * 0.143)
      thorn(
        0,
        slate,
        [x * 0.72, 1.893, 0.117],
        [x * 0.869, 2.137, 0.294],
        [x, 2.281, 0.436],
        0.146,
        rock,
      )
      thorn(
        0,
        brass,
        [s * 0.238, 1.833, 0.461],
        [x * 0.659, 1.923, 0.406],
        [x, 2.216, 0.36],
        0.046,
        alloy,
      )
    }
    thorn(
      1,
      brass,
      [s * 0.046, 2.732, 0.516],
      [s * 0.249, 2.794, 0.413],
      [s * 0.37, 2.852, 0.353],
      0.063,
      alloy,
    )
  }
  const coarse = geometryCount()
  for (const s of sides) {
    const arm = s > 0 ? 5 : 4
    for (let j = 0; j < 3; j++) {
      const x = s * (1.12 + j * 0.157)
      const a = [x, 1.375, 0.68 - 0.04 * Math.abs(j - 1)]
      stroke(arm, ice, a, [x + s * 0.061, 1.241, 0.719], 0.017)
      stroke(arm, ice, [x + s * 0.061, 1.241, 0.719], [x - s * 0.03, 1.06, 0.676], 0.013)
      const h = 2.268 + 0.094 * j
      thorn(
        arm,
        iron,
        [s * 1.35, h, 0.011],
        [s * 1.49, h + 0.04, 0.028],
        [s * (1.618 - j * 0.017), h + 0.01, 0.042],
        0.086,
        rock,
      )
    }
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 6 + 0.171
      const ray = (r) => [s * r * Math.sin(a), 2.014 + r * 1.208 * Math.cos(a), 0.56]
      stroke(0, j % 2 ? gold : ice, ray(0.257), ray(0.315), 0.013, j % 2 ? alloy : light)
    }
    stone(arm, brass, s * 1.042, 2.351, 0.497, 0.196, 0.25, 0.093, alloy)
    stone(arm, ice, s * 1.042, 2.351, 0.579, 0.058, 0.139, 0.026, light)
    for (let i = 0; i < (low ? 3 : 7); i++) {
      const t = i * 0.53
      const x = s * (0.825 + i * 0.081)
      thorn(
        arm,
        i % 3 ? silver : ice,
        [x, 2.441, 0.31],
        [x + s * 0.096, 2.568 + 0.08 * Math.sin(t), 0.311],
        [x + s * 0.14, 2.74 + 0.105 * Math.sin(t), 0.244],
        0.056,
        i % 3 ? rock : light,
      )
    }
    if (!low) {
      const leg = arm + 2
      for (let j = 0; j < 3; j++) {
        // Protruding blocks wrap around the wrist and overlap the palm.
        const z = 0.097 + 0.208 * j
        stone(arm, j % 2 ? slate : shadow, s * 1.674, 1.177, z, 0.098, 0.266, 0.201, rock)
        stroke(arm, ice, [s * 1.769, 1.255, z - 0.041], [s * 1.773, 1.133, z + 0.019], 0.009)
        const y = 1.664 + j * 0.136
        thorn(
          0,
          slate,
          [s * 0.227, y - 0.061, 0.392],
          [s * 0.465, y + 0.071, 0.369],
          [s * 0.632, y + 0.146, 0.31],
          0.108,
          rock,
        )
        const a = s * (0.981 + j * 0.109)
        thorn(
          arm,
          ice,
          [a, 2.572, 0.094],
          [a + s * 0.058, 2.724, 0.086],
          [a + s * 0.136, 2.957 - j * 0.101, -0.077],
          0.061,
          light,
        )
        thorn(
          leg,
          iron,
          [s * 0.59, 0.469, -0.056],
          [s * 0.724, 0.61 + j * 0.093, 0.14],
          [s * 0.807, 0.796 + j * 0.087, 0.074],
          0.092,
          rock,
        )
      }
      // The centre of the seal is supported by four independent curved prongs.
      for (const t of sides) {
        sweep(
          0,
          silver,
          [
            [s * 0.238, 2.014 + t * 0.145, 0.495, 0.053],
            [s * 0.213, 2.014 + t * 0.133, 0.57, 0.049],
            [s * 0.148, 2.014 + t * 0.107, 0.638, 0.031],
            [s * 0.102, 2.014 + t * 0.044, 0.646, 0.001],
          ],
          6,
          alloy,
        )
      }
      link(0, brass, [s * 0.545, 2.312, -0.311], [s * 0.151, 2.407, 0.364], 0.074, alloy, 0.95)
      stone(0, ice, s * 0.297, 1.361, 0.45, 0.051, 0.066, 0.023, light)
      for (let i = 0; i < 5; i++) {
        const a = i * 0.93,
          x = s * (0.436 + 0.157 * Math.sin(a)),
          y = 1.69 + i * 0.138
        stroke(0, ice, [x, y, 0.326], [x * 0.66, y - 0.098, 0.42], 0.013)
        stone(
          arm,
          gold,
          s * (0.986 + i * 0.143),
          1.446,
          0.248 + Math.sqrt(Math.max(0.04, 0.39 ** 2 - (i * 0.143 - 0.29) ** 2)),
          0.036,
          0.046,
          0.039,
          alloy,
        )
      }
      for (let i = 0; i < 5; i++) {
        const x = s * (0.081 + 0.036 * i)
        stroke(1, silver, [x, 2.558, 0.481], [x * 0.92, 2.393, 0.491], 0.013, alloy)
      }
    }
  }
  return coarse
}

function carapace({ sweep, slab, link, stone, stroke, thorn, low, geometryCount }, beetle) {
  const jade = beetle ? 0x035951 : 0x521a16,
    glint = beetle ? 0x199377 : 0x8f291e,
    night = beetle ? 0x062a31 : 0x1b101e,
    joint = beetle ? 0x145043 : 0x3b2024,
    glow = beetle ? 0x78ffca : 0xff7134,
    ore = beetle ? gold : 0xb66636
  const facets = low ? 7 : 11
  const legs = beetle ? 3 : 4
  // Raised coxae and folded knee plates, extended tibiae and narrow tarsi
  // give each foot its own silhouette in a side view.
  const limb = (s, i) => 4 + 2 * i + (s > 0 ? 1 : 0)
  const legPath = (s, i) => {
    const f = 1 - (2 * i) / (legs - 1),
      k = beetle ? 0.91 : 1
    return [
      [s * 0.25, beetle ? 0.677 : 0.48, f * 0.467],
      [s * 0.76 * k, beetle ? 0.895 : 0.706, f * 0.69],
      [s * (1.139 - 0.115 * f * f) * k, beetle ? 1.049 : 0.822, f * 0.826],
      [s * (1.296 - 0.134 * f * f) * k, 0.234, f * 1.118],
      [s * (1.424 - 0.152 * f * f) * k, 0.012, f * 1.244],
    ]
  }
  for (const s of sides) {
    for (let i = 0; i < legs; i++) {
      const [base, elbow, knee, ankle, tip] = legPath(s, i)
      const part = limb(s, i)
      sweep(
        part,
        joint,
        [
          [...base, 0.126],
          [...elbow, 0.106],
          [...knee, 0.114, 0.118, ore],
          [...ankle, 0.059, 0.06, night],
          [...tip, 0.002],
        ],
        low ? 5 : 7,
        shell,
      )
      thorn(
        part,
        jade,
        elbow,
        knee,
        [knee[0] + s * 0.166, knee[1] + 0.114, knee[2] + 0.075],
        0.12,
        shell,
      )
      link(part, night, knee, ankle, 0.081, edge, 0.66)
      thorn(part, ore, [ankle[0], ankle[1] + 0.114, ankle[2]], ankle, tip, 0.059, alloy)
    }
  }

  if (beetle) {
    // Two independently animated elytra close over the abdomen, each
    // with its own raised, gold-trimmed seam running the length of it.
    slab(0, night, 0, 0.648, -0.308, 0.72, 0.422, 0.944, shell, facets)
    slab(0, jade, 0, 0.795, 0.352, 0.742, 0.479, 0.468, shell, facets)
    for (let k = 0; k < 4; k++)
      stone(0, k % 2 ? joint : night, 0, 0.495, -0.928 + 0.277 * k, 0.637, 0.197, 0.266, shell)
    sweep(
      3,
      night,
      [
        [0, 0.65, -1.315, 0.003],
        [0, 0.82, -1.02, 0.323, 0.272],
        [0, 1.109, -0.38, 0.158, 0.143],
        [0, 1.253, 0.13, 0.13],
      ],
      facets,
      shell,
    )
    for (const s of sides) {
      const wing = s < 0 ? 12 : 13
      sweep(
        wing,
        jade,
        [
          [s * 0.073, 0.631, -1.334, 0.001],
          [s * 0.185, 0.815, -1.211, 0.181, 0.174, night],
          [s * 0.281, 0.922, -1.013, 0.265, 0.248],
          [s * 0.36, 1.003, -0.651, 0.343, 0.305, glint],
          [s * 0.398, 1.034, -0.303, 0.376, 0.314],
          [s * 0.37, 1.039, 0.006, 0.35, 0.25],
          [s * 0.216, 0.96, 0.218, 0.194, 0.215, night],
          [s * 0.163, 0.866, 0.293, 0.001],
        ],
        facets,
        shell,
      )
      sweep(
        wing,
        ore,
        [
          [s * 0.066, 0.733, -1.282, 0.016],
          [s * 0.11, 0.985, -1.098, 0.049],
          [s * 0.14, 1.203, -0.657, 0.052],
          [s * 0.14, 1.273, -0.299, 0.05],
          [s * 0.102, 1.192, 0.028, 0.031],
          [s * 0.094, 1.103, 0.19, 0.012],
        ],
        low ? 4 : 6,
        alloy,
      )
      // Curled cheek-guards frame the face. The inner mandibular teeth
      // are a separate jaw group and close just before the charge.
      thorn(
        1,
        ore,
        [s * 0.533, 0.854, 0.489],
        [s * 0.492, 0.869, 0.793],
        [s * 0.553, 1.124, 1.037],
        0.153,
        alloy,
      )
      sweep(
        2,
        night,
        [
          [s * 0.184, 0.621, 0.742, 0.117],
          [s * 0.316, 0.592, 1.054, 0.13, 0.126, ore],
          [s * 0.437, 0.642, 1.274, 0.113],
          [s * 0.33, 0.768, 1.499, 0.079, 0.064, ore],
          [s * 0.151, 0.927, 1.568, 0.002],
        ],
        facets,
        shell,
      )
      thorn(
        2,
        ivory,
        [s * 0.36, 0.648, 1.274],
        [s * 0.235, 0.669, 1.292],
        [s * 0.144, 0.712, 1.367],
        0.061,
        alloy,
      )
    }
    // Pronotum rises over a long bifurcated rhinoceros horn.
    sweep(
      0,
      jade,
      [
        [0, 0.922, 0.006, 0.648, 0.376],
        [0, 0.956, 0.182, 0.764, 0.451],
        [0, 0.91, 0.408, 0.708, 0.452],
        [0, 0.847, 0.641, 0.492, 0.361],
        [0, 0.766, 0.722, 0.242, 0.196],
      ],
      facets,
      shell,
    )
    sweep(
      0,
      gold,
      [
        [0, 0.96, 0.125, 0.781, 0.48],
        [0, 0.957, 0.167, 0.792, 0.487],
        [0, 0.951, 0.213, 0.781, 0.479],
      ],
      facets,
      alloy,
    )
    slab(1, joint, 0, 0.804, 0.796, 0.459, 0.306, 0.371, shell, facets)
    sweep(
      1,
      night,
      [
        [0, 0.858, 0.81, 0.199, 0.152],
        [0, 0.984, 1.012, 0.146, 0.152, ore],
        [0, 1.183, 1.334, 0.108, 0.121],
        [0, 1.436, 1.488, 0.089, 0.106],
        [0, 1.659, 1.455, 0.067, 0.071, ore],
        [0, 1.778, 1.34, 0.002],
      ],
      facets,
      shell,
    )
    for (const s of sides) {
      thorn(
        1,
        ore,
        [s * 0.018, 1.446, 1.472],
        [s * 0.14, 1.68, 1.433],
        [s * 0.209, 1.865, 1.316],
        0.061,
        alloy,
      )
      thorn(
        0,
        ore,
        [s * 0.522, 1.051, 0.312],
        [s * 0.216, 1.294, 0.357],
        [0, 1.332, 0.52],
        0.046,
        alloy,
      )
    }
    stone(1, glow, 0, 1.054, 1.145, 0.073, 0.108, 0.041, light)
    stone(0, ore, 0, 1.373, 0.377, 0.137, 0.078, 0.243, alloy)
    stone(0, glow, 0, 1.43, 0.385, 0.082, 0.034, 0.138, light)
  } else {
    // A low, broad abdomen with overlapping sclerites and exposed hot
    // membranes. The tail follows a continuous arc through all segments.
    sweep(
      0,
      night,
      [
        [0, 0.557, -0.988, 0.09, 0.104],
        [0, 0.574, -0.78, 0.349, 0.248],
        [0, 0.564, -0.336, 0.525, 0.286],
        [0, 0.554, 0.22, 0.568, 0.349],
        [0, 0.576, 0.642, 0.423, 0.245],
        [0, 0.531, 0.832, 0.07, 0.128],
      ],
      facets,
      shell,
    )
    for (let i = 0; i < 5; i++) {
      const z = 0.306 - i * 0.235,
        w = 0.57 - 0.235 * (i / 4) ** 2
      sweep(
        0,
        i % 2 ? jade : joint,
        [
          [0, 0.56, z - 0.236, w * 0.65, 0.201],
          [0, 0.604, z - 0.178, w, 0.303],
          [0, 0.633, z, w * 0.941, 0.264],
          [0, 0.611, z + 0.061, w * 0.783, 0.177],
        ],
        facets,
        shell,
      )
      stone(0, ore, 0, 0.903, z - 0.102, 0.094, 0.034, 0.181, alloy)
    }
    slab(1, night, 0, 0.556, 0.642, 0.483, 0.292, 0.303, shell)
    for (const s of sides) {
      const arm = s < 0 ? 12 : 13
      link(arm, joint, [s * 0.25, 0.49, 0.435], [s * 0.826, 0.417, 0.65], 0.18)
      link(arm, jade, [s * 0.634, 0.412, 0.574], [s * 1.072, 0.715, 1.021], 0.156)
      // Two crescent claws encircle an obvious gap, even at phone scale.
      sweep(
        arm,
        jade,
        [
          [s * 0.827, 0.543, 0.784, 0.104, 0.123],
          [s * 1.016, 0.626, 0.993, 0.26, 0.239],
          [s * 1.062, 0.682, 1.257, 0.253, 0.274, night],
          [s * 1.157, 0.718, 1.502, 0.176, 0.198],
          [s * 1.043, 0.792, 1.742, 0.124, 0.111, glint],
          [s * 0.71, 0.891, 1.839, 0.002],
        ],
        facets,
        shell,
      )
      sweep(
        arm,
        night,
        [
          [s * 0.976, 0.645, 1.053, 0.176],
          [s * 0.733, 0.678, 1.199, 0.16],
          [s * 0.598, 0.719, 1.408, 0.104, 0.115, ore],
          [s * 0.701, 0.786, 1.606, 0.002],
        ],
        facets,
        shell,
      )
      thorn(
        arm,
        glow,
        [s * 1.069, 0.828, 0.968],
        [s * 1.097, 0.929, 1.272],
        [s * 1.167, 0.896, 1.485],
        0.045,
        light,
      )
      thorn(
        2,
        ore,
        [s * 0.187, 0.599, 0.774],
        [s * 0.204, 0.448, 0.965],
        [s * 0.04, 0.357, 1.003],
        0.088,
        alloy,
      )
    }
    const nodes = [
      [0, 0.55, -0.69, 0.206],
      [0, 0.71, -1.065, 0.173],
      [0, 0.988, -1.273, 0.155],
      [0, 1.354, -1.343, 0.156],
      [0, 1.714, -1.284, 0.146],
      [0, 1.973, -1.028, 0.144],
      [0, 2.075, -0.69, 0.137],
      [0, 2.018, -0.351, 0.152],
      [0, 1.877, -0.057, 0.125],
    ]
    sweep(3, night, nodes, low ? 6 : 9, shell)
    for (let i = 1; i < nodes.length; i++) {
      const [x, y, z, r] = nodes[i]
      const [a, b, c] = nodes[i - 1]
      link(
        3,
        i % 2 ? joint : jade,
        [a, b + (b - y) * 0.141, c + (c - z) * 0.141],
        [x, y + (y - b) * 0.14, z + (z - c) * 0.14],
        r * 1.46,
        shell,
        0.88,
      )
      sweep(
        3,
        i % 2 ? ore : glow,
        [
          [x, y + (b - y) * 0.164, z + (c - z) * 0.164, r * 0.978],
          [x, y, z, r * 1.168],
          [x, y + (y - b) * 0.14, z + (z - c) * 0.14, r * 0.964],
        ],
        low ? 6 : 10,
        i % 2 ? alloy : light,
      )
      thorn(3, ore, [0, y, z], [0, y + 0.106, z - 0.095], [0, y + 0.108, z - 0.114], 0.079, alloy)
    }
    slab(3, jade, 0, 1.822, -0.025, 0.197, 0.206, 0.231, shell)
    sweep(
      3,
      ore,
      [
        [0, 1.88, -0.124, 0.13],
        [0, 1.864, 0.133, 0.141],
        [0, 1.729, 0.339, 0.091],
        [0, 1.538, 0.368, 0.053],
        [0, 1.264, 0.251, 0.002],
      ],
      facets,
      alloy,
    )
    for (const s of sides)
      thorn(
        3,
        glow,
        [s * 0.119, 1.881, 0.048],
        [s * 0.111, 1.757, 0.335],
        [s * 0.016, 1.303, 0.291],
        0.057,
        light,
      )
    thorn(3, ore, [0, 1.984, -0.128], [0, 2.039, 0.09], [0, 1.808, 0.339], 0.107, alloy)
  }

  for (const s of sides) {
    const y = beetle ? 0.856 : 0.66
    const x = s * (beetle ? 0.263 : 0.235)
    const z = beetle ? 1.017 : 0.876
    stone(1, onyx, x, y, z, 0.148, 0.105, 0.095, edge)
    stone(1, glow, x + s * 0.011, y, z + 0.081, 0.138, 0.063, 0.071, light)
    thorn(
      1,
      ore,
      [s * 0.385, y + 0.067, z - 0.144],
      [x, y + 0.071, z + 0.092],
      [s * 0.081, y + 0.009, z + 0.121],
      0.074,
      alloy,
    )
  }
  const coarse = geometryCount()
  for (const s of sides) {
    const arm = s < 0 ? 12 : 13
    for (let i = 0; i < legs; i++) {
      const [base, elbow, knee, ankle] = legPath(s, i)
      const part = limb(s, i)
      stroke(part, ore, elbow, knee, 0.039, alloy)
      stone(
        part,
        glow,
        knee[0] + s * 0.059,
        knee[1] + 0.022,
        knee[2] + 0.041,
        0.055,
        0.033,
        0.047,
        light,
      )
      if (!low) {
        link(part, joint, base, elbow, 0.133, shell, 0.85)
        slab(part, jade, knee[0], knee[1] - 0.062, knee[2], 0.122, 0.167, 0.13, shell, 6)
        link(part, brass, elbow, knee, 0.088, alloy, 0.81)
        for (let j = 1; j <= 3; j++) {
          const P = knee.map((v, k) => v + (ankle[k] - v) * 0.19 * j)
          const [x, y, z] = P
          thorn(
            part,
            joint,
            P,
            [x + s * 0.097, y, z - 0.053],
            [x + s * 0.196, y - 0.039, z - 0.104],
            0.056,
            edge,
          )
        }
      }
    }
    if (beetle) {
      for (let i = 0; i < 4; i++) {
        const z = -0.053 - i * 0.246,
          y = 1.347 - i * i * 0.021
        // Raised veins catch grazing light on each of the closed wing covers.
        const blade = s * (0.706 - i * i * 0.014)
        sweep(
          arm,
          ore,
          [
            [s * 0.146, y - 0.09, z, 0.018],
            [s * 0.366, y, z - 0.045, 0.031],
            [blade * 0.832, y - 0.064, z - 0.176, 0.035],
            [blade, y - 0.197, z - 0.241, 0.027],
            [blade * 0.956, y - 0.323, z - 0.212, 0.001],
          ],
          low ? 4 : 6,
          alloy,
        )
        stone(arm, glow, blade * 0.91, y - 0.133, z - 0.196, 0.062, 0.064, 0.069, light)
      }
      if (!low) {
        for (let j = 0; j < 4; j++) {
          const x = s * (0.272 + j * 0.115),
            y = 1.399 - 0.062 * j
          sweep(
            0,
            j === 2 ? glow : ore,
            [
              [x * 0.403, 1.407, 0.411, 0.015],
              [x * 0.81, y, 0.422, 0.024],
              [x, y - 0.057, 0.406, 0.02],
              [x * 1.054, y - 0.12, 0.517, 0.011],
            ],
            5,
            j === 2 ? light : alloy,
          )
        }
        for (let j = 0; j < 6; j++) {
          const z = 0.538 - j * 0.187
          const x = s * (0.714 - 0.354 * (j - 2.5) ** 2 * 0.041)
          stone(0, brass, x * 0.89, 0.728, z, 0.089, 0.112, 0.124, alloy)
        }
        for (let j = 0; j < 4; j++) {
          const x = 0.462 + 0.163 * Math.cos(j * 0.746)
          const y = 1.257 - 0.138 * Math.cos(j * 0.746)
          sweep(
            arm,
            glint,
            [
              [s * x, y, -0.03, 0.014],
              [s * (x - 0.034), y + 0.003, -0.461, 0.023],
              [s * (x - 0.151), y - 0.163, -0.899, 0.021],
              [s * 0.147, y - 0.384, -1.143, 0.009],
            ],
            5,
            shell,
          )
        }
        thorn(
          1,
          ore,
          [s * 0.308, 0.832, 0.842],
          [s * 0.571, 1.267, 0.916],
          [s * 0.681, 1.416, 1.263],
          0.035,
          alloy,
        )
        stone(1, glow, s * 0.681, 1.416, 1.263, 0.035, 0.041, 0.033, light)
        for (let i = 0; i < 3; i++) {
          const y = 1.221 + 0.161 * i
          const z = 1.369 + 0.095 * Math.sin(i)
          thorn(
            1,
            glow,
            [s * 0.052, y - 0.09, z - 0.035],
            [s * 0.085, y, z],
            [s * 0.037, y + 0.19, z + 0.11],
            0.017,
            light,
          )
        }
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const z = 0.23 - 0.24 * i
        const x = s * (0.414 - i * i * 0.009)
        thorn(
          0,
          glow,
          [x * 0.44, 0.851, z],
          [x, 0.824, z - 0.071],
          [x * 1.152, 0.724, z - 0.176],
          0.029,
          light,
        )
        thorn(
          0,
          ore,
          [x * 0.66, 0.791, z],
          [x, 0.888, z - 0.13],
          [x * 1.11, 0.932, z - 0.258],
          0.059,
          alloy,
        )
      }
      for (let i = 0; i < 3; i++)
        stone(
          1,
          glow,
          s * (0.172 - 0.045 * i),
          0.731 + 0.038 * i,
          0.866 - i * 0.037,
          0.024,
          0.026,
          0.037,
          light,
        )
      if (!low) {
        for (let i = 0; i < 3; i++) {
          const t = i * 0.064
          thorn(
            arm,
            ore,
            [s * (1.116 - t), 0.737, 1.457 + t],
            [s * (1.019 - t), 0.769, 1.488 + t],
            [s * (0.952 - t), 0.761, 1.442 + t],
            0.056,
            alloy,
          )
        }
        for (let i = 0; i < 4; i++) {
          const x = 1.182 + 0.103 * Math.sin(0.8 * i),
            z = 0.978 + i * 0.145
          thorn(
            arm,
            ore,
            [s * x, 0.725, z],
            [s * (x + 0.113), 0.762, z + 0.011],
            [s * (x + 0.19), 0.813, z - 0.061],
            0.061,
            alloy,
          )
          stroke(arm, glow, [s * 0.793, 0.735, z], [s * 0.892, 0.803, z + 0.092], 0.017)
        }
        for (let i = 0; i < 3; i++) {
          const z = -0.932 + 0.254 * i
          stone(3, glow, s * 0.164, 2.018, z, 0.061, 0.072, 0.134, light)
        }
      }
    }
  }
  return coarse
}

export function groundRelic(api, id, low) {
  const kit = tools(api, low)
  const golem = id === 'colossus',
    beetle = id === 'scarab'
  const coarse = golem ? colossus(kit) : carapace(kit, beetle)
  const model = api.geometry()
  model.userData.coarse = coarse
  model.userData.anatomy = [golem ? 5 : beetle ? 6 : 7, 0, 0]
  model.userData.pawWidth = golem ? 0.407 : beetle ? 1.141 : 1.272
  return model
}
