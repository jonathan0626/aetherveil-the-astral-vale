// Reed's crest, coat and pipe use the town atelier's shared wardrobe shader.
const iris = 1,
  ink = 2,
  feather = 4,
  metal = 5,
  cloth = 6
const snow = 0xfffbea,
  down = 0xcee2e4,
  dusk = 0x52627a,
  midnight = 0x17233a
const vermilion = 0xe74132,
  amber = 0xffb548,
  brass = 0xc5803a,
  gold = 0xffda7b
const pine = 0x114652,
  jade = 0x158071,
  silk = 0x67d6b6,
  leather = 0x773a2d
const sides = [-1, 1]

function plumage({ bind, form, gem, lens, low }, b) {
  bind(b.head)
  form(snow, feather, 0, 1.268, 0, 0.313, 0.283, 0.271)
  // Flame crest and trailing nape plumes have different silhouettes in profile.
  form(0x982133, feather, 0, 1.49, -0.064, 0.16, 0.072, 0.192, 0, 0.223)
  form(vermilion, feather, 0, 1.534, -0.033, 0.124, 0.053, 0.235, 0, 0.31)
  form(0xff6241, feather, 0, 1.573, -0.127, 0.071, 0.038, 0.194, 0, 0.423)
  for (const s of sides) {
    form(vermilion, feather, s * 0.088, 1.509, -0.084, 0.065, 0.042, 0.198, 0, 0.177, -s * 0.29)
    form(midnight, feather, s * 0.201, 1.296, 0.111, 0.114, 0.094, 0.145, s * 0.14, 0, s * 0.56)
    form(down, feather, s * 0.185, 1.162, 0.088, 0.123, 0.093, 0.163, s * 0.23)
    form(snow, feather, s * 0.162, 1.162, 0.114, 0.128, 0.087, 0.139, s * 0.22)
    gem(snow, feather, s * 0.25, 1.161, 0.122, 0.113, 0.047, 0.067, -s * 0.12, 0, s * 0.58)
    gem(down, feather, s * 0.222, 1.115, 0.09, 0.11, 0.057, 0.066, -s * 0.29, 0, s * 0.64)
    form(midnight, feather, s * 0.24, 1.346, -0.083, 0.076, 0.061, 0.197, 0, 0.26, s * 0.24)
    gem(midnight, feather, s * 0.178, 1.413, -0.254, 0.061, 0.046, 0.234, 0, 0.195, s * 0.19)
    gem(dusk, feather, s * 0.215, 1.39, -0.218, 0.039, 0.025, 0.18, 0, 0.084, s * 0.17)
    form(snow, feather, s * 0.146, 1.384, 0.202, 0.1, 0.02, 0.034, -s * 0.013, 0, s * 0.6)
    if (!low) {
      for (let i = 0; i < 3; i++) {
        gem(
          0xe49d70,
          0,
          s * (0.186 + i * 0.021),
          1.157 + i * 0.007,
          0.251 - i * 0.007,
          0.005,
          0.015,
          0.005,
          -s * 0.47,
        )
      }
    }
  }
  // Two tapering halves of the bill, separated by a chestnut cutting edge.
  gem(0xb96525, 0, 0, 1.153, 0.267, 0.089, 0.043, 0.232, 0, 0.107)
  gem(leather, 0, 0, 1.165, 0.269, 0.095, 0.032, 0.229, 0, 0.16)
  gem(amber, 0, 0, 1.182, 0.266, 0.098, 0.068, 0.237, 0, 0.2)
  for (const s of sides)
    form(leather, 0, s * 0.047, 1.198, 0.31, 0.009, 0.007, 0.019, 0, 0.24, -s * 0.23)
  bind(b.eyes)
  for (const s of sides) {
    const x = s * 0.14,
      yaw = s * 0.345
    lens(0x0d1525, ink, x, 1.263, 0.229, 0.076, 0.098, 0.042, 0, 0, yaw)
    lens(amber, iris, x + s * 0.005, 1.26, 0.246, 0.063, 0.083, 0.035, 0, 0, yaw)
    lens(0x15102a, ink, x + s * 0.003, 1.269, 0.263, 0.047, 0.062, 0.024, 0, 0, yaw)
    form(0xffffff, 0, x - 0.009, 1.294, 0.282 + s * 0.004, 0.017, 0.018, 0.009)
    form(0xabf6ff, 0, x + 0.024, 1.25, 0.282 - s * 0.005, 0.008, 0.008, 0.005)
  }
}

function fieldCoat({ bind, form, vessel, gem, cord, low }, b) {
  bind(b.body)
  form(snow, feather, 0, 1.019, 0.038, 0.144, 0.172, 0.137)
  vessel(
    jade,
    cloth,
    0,
    0,
    0,
    [
      [0.394, 0],
      [0.394, 0.286],
      [0.446, 0.276],
      [0.631, 0.225],
      [0.806, 0.252],
      [0.923, 0.211],
      [0.975, 0.142],
    ],
    0.926,
  )
  vessel(
    pine,
    cloth,
    0,
    0.394,
    0,
    [
      [0, 0.289],
      [0.046, 0.281],
    ],
    0.929,
  )
  vessel(
    gold,
    metal,
    0,
    0.436,
    0,
    [
      [0, 0.283],
      [0.011, 0.28],
    ],
    0.929,
  )
  vessel(
    leather,
    cloth,
    0,
    0.573,
    0,
    [
      [0, 0.246],
      [0.063, 0.236],
    ],
    0.941,
  )
  // A short mantlet keeps the long white throat visible above the lapels.
  vessel(
    pine,
    cloth,
    0,
    0.848,
    0,
    [
      [0, 0.218],
      [0, 0.286],
      [0.068, 0.252],
      [0.116, 0.164],
      [0.121, 0],
    ],
    0.914,
  )
  vessel(
    gold,
    metal,
    0,
    0.853,
    0,
    [
      [0, 0.286],
      [0.009, 0.283],
    ],
    0.917,
  )
  for (const s of sides) {
    cord(
      silk,
      cloth,
      [
        [s * 0.157, 0.939, 0.128],
        [s * 0.123, 0.853, 0.239],
        [s * 0.061, 0.795, 0.227],
        [0, 0.763, 0.229],
      ],
      0.016,
    )
    for (let i = 0; i < 4; i++) {
      const x = 0.047 + 0.043 * i
      gem(
        i % 2 ? gold : silk,
        i % 2 ? metal : cloth,
        s * x,
        0.479 + (i % 2) * 0.013,
        Math.sqrt(0.271 ** 2 - x ** 2) * 0.933,
        0.012,
        0.022,
        0.011,
        -s * 0.29,
      )
    }
    if (!low) {
      // Reed leaves embroidered on the back of the coat.
      for (let i = 0; i < 3; i++)
        gem(
          silk,
          cloth,
          s * (0.047 + i * 0.027),
          0.67 + i * 0.041,
          -0.22,
          0.02,
          0.055,
          0.016,
          -s * 0.66,
        )
    }
    form(snow, feather, s * 0.081, 0.988, 0.09, 0.073, 0.115, 0.076, -s * 0.51)
    gem(down, feather, s * 0.048, 0.959, 0.153, 0.061, 0.108, 0.035, -s * 0.24)
  }
  gem(brass, metal, 0, 0.604, 0.226, 0.067, 0.05, 0.022)
  gem(silk, 0, 0, 0.604, 0.241, 0.032, 0.027, 0.016)
  gem(gold, metal, 0, 0.771, 0.249, 0.045, 0.059, 0.018)
  gem(vermilion, ink, 0, 0.771, 0.264, 0.027, 0.04, 0.009)
  gem(gold, metal, 0, 0.777, -0.233, 0.031, 0.051, 0.015)
  gem(silk, 0, 0, 0.777, -0.244, 0.017, 0.03, 0.009)
  bind(b.tail)
  for (let i = -2; i <= 2; i++) {
    form(
      i % 2 ? dusk : midnight,
      feather,
      0.052 * i,
      0.463,
      -0.336,
      0.064,
      0.057,
      0.23 - 0.027 * Math.abs(i),
      0,
      -0.54,
      -i * 0.21,
    )
  }
}

function wings({ bind, form, gem, low }, b) {
  for (const s of sides) {
    bind(s < 0 ? b.wave : b.carry)
    form(pine, cloth, s * 0.272, 0.791, 0.013, 0.102, 0.159, 0.111, s * 0.22)
    form(snow, feather, s * 0.294, 0.794, -0.012, 0.105, 0.139, 0.125, s * 0.24, 0.33)
    // Layer the dark primaries behind the elbow so the tips fan open
    // independently of the smaller feathers cradling the pipe.
    for (let i = 0; i < 4; i++) {
      const x = s * (0.287 + 0.021 * i)
      form(
        i % 2 ? 0x293756 : midnight,
        feather,
        x,
        0.64 + i * 0.014,
        -0.115 + 0.044 * i,
        0.057,
        0.218 - i * 0.018,
        0.068,
        -s * 0.04,
        0.62 - i * 0.114,
      )
      if (!low)
        gem(
          down,
          feather,
          x + 0.045 * s,
          0.737 + i * 0.014,
          -0.095 + 0.044 * i,
          0.021,
          0.092,
          0.047,
          s * 0.055,
          0.59 - 0.062 * i,
        )
    }
    form(brass, metal, s * 0.342, 0.805, 0.081, 0.047, 0.047, 0.036)
    gem(silk, 0, s * 0.36, 0.812, 0.111, 0.021, 0.028, 0.011)
  }
  bind(b.elbow)
  form(dusk, feather, -0.327, 0.593, 0.089, 0.077, 0.147, 0.073, -0.18, -0.35)
  for (let i = 0; i < 3; i++)
    form(
      midnight,
      feather,
      -0.301 - 0.045 * i,
      0.514,
      0.141,
      0.037,
      0.103,
      0.047,
      0.24 - i * 0.219,
      -0.57,
    )
  bind(b.carry)
  form(dusk, feather, 0.342, 0.683, 0.141, 0.077, 0.07, 0.154, 0, 0, 0.199)
}

function birdCall({ bind, vessel, form, gem, cord }, b) {
  bind(b.wrist)
  const x = 0.37,
    z = 0.267
  // A flared brass bell with finger holes and a jade-inlaid windway.
  vessel(brass, metal, x, 0.527, z, [
    [0, 0.082],
    [0.017, 0.082],
    [0.059, 0.043],
    [0.11, 0.035],
    [0.319, 0.035],
    [0.354, 0.045],
    [0.382, 0.038],
    [0.443, 0.015],
    [0.469, 0.016],
    [0.469, 0],
  ])
  vessel(midnight, ink, x, 0.534, z, [
    [0, 0.072],
    [0.015, 0],
  ])
  for (const y of [0.606, 0.824, 0.892])
    vessel(gold, metal, x, y, z, [
      [0, 0.044],
      [0.012, 0.044],
    ])
  for (let i = 0; i < 3; i++)
    form(midnight, 0, x, 0.749 + 0.027 * i, z + 0.033, 0.009, 0.009, 0.005)
  gem(silk, 0, x, 0.866, z + 0.042, 0.016, 0.025, 0.011)
  cord(
    gold,
    metal,
    [
      [x, 0.61, z],
      [x + 0.099, 0.638, z],
      [x + 0.14, 0.571, z],
    ],
    0.008,
  )
  form(vermilion, cloth, x + 0.14, 0.569, z, 0.023, 0.027, 0.023)
  for (const s of sides)
    gem(silk, cloth, x + 0.14 + s * 0.017, 0.496, z, 0.024, 0.067, 0.025, s * 0.21)
  form(midnight, feather, 0.399, 0.683, 0.268, 0.056, 0.067, 0.067)
  for (let i = 0; i < 3; i++)
    form(
      i === 1 ? dusk : midnight,
      feather,
      0.38,
      0.653 + i * 0.031,
      0.304,
      0.06,
      0.022,
      0.036,
      -0.16,
    )
}

export function reed(a, b) {
  plumage(a, b)
  fieldCoat(a, b)
  wings(a, b)
  birdCall(a, b)
}
