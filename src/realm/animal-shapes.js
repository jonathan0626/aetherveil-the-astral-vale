// The silhouette, gait and tell are authored together. Joint signs mirror
// paired parts so each animal uses one pose, even with six legs or a fan
// of primary feathers. Fine whiskers and coverts live in the close LOD.
const ink = 0x14152a, gold = 0xffb946, snow = 0xfffcdd, blue = 0x3de6ff
const sides = [-1, 1]
const { sin, cos, PI } = Math
// Head pivots in the sagittal plane. Ears and gills are rooted on a moving
// head but can still turn independently of the muzzle.
export const crestNecks = { hare: [0.335, 0.145], newt: [0.213, 0.232] }

function eye(a, s, x, y, z, r, iris) {
  const { round, detail } = a
  round(ink, s * x, y, z, r, r * 1.14, r)
  detail()
  round(iris, s * (x + 0.32 * r), y, z + r * 0.53, r * 0.78, r * 0.91, r * 0.51, 0, 0, s * 0.56, 0.22)
  round(ink, s * (x + 0.49 * r), y + r * 0.1, z + r * 0.77, r * 0.51, r * 0.73, r * 0.38)
  round(snow, s * (x + 0.37 * r), y + r * 0.51, z + r * 1.02, r * 0.18, r * 0.18, r * 0.21, 0, 0, 0, 0.8)
  detail(false)
}

function hare(a) {
  const { round, beam, shape, petal, bind, detail, low } = a
  const pearl = 0xdeeeff, silver = 0x85aad2, iris = 0x1888c2
  round(pearl, 0, 0.294, -0.069, 0.205, 0.24, 0.314, 0, -0.138)
  round(snow, 0, 0.27, 0.14, 0.178, 0.206, 0.146)
  bind(4, 0, 0.285, -0.316)
  round(snow, 0, 0.321, -0.397, 0.095, 0.105, 0.11)
  for (const s of sides) {
    bind(s * 2, s * 0.115, 0.245, -0.16)
    round(silver, s * 0.142, 0.177, -0.172, 0.099, 0.172, 0.166, 0, -0.37)
    round(pearl, s * 0.148, 0.076, -0.143, 0.079, 0.062, 0.176)
    bind(-s * 2, s * 0.098, 0.263, 0.154)
    round(pearl, s * 0.102, 0.165, 0.158, 0.066, 0.151, 0.069, 0, -0.22)
    round(snow, s * 0.107, 0.057, 0.197, 0.061, 0.052, 0.089)
    bind(3, 0, ...crestNecks.hare)
    round(snow, s * 0.059, 0.392, 0.384, 0.081, 0.056, 0.072)
    eye(a, s, 0.13, 0.495, 0.367, 0.046, iris)
    // Blue down and a forked, luminous ear tip.
    bind(s * 5, s * 0.081, 0.586, 0.195)
    shape(petal, iris, s * 0.075, 0.574, 0.204, 0.088, 0.48, 0.05, -s * 0.215, -0.24)
    shape(petal, pearl, s * 0.075, 0.58, 0.224, 0.083, 0.401, 0.053, -s * 0.215, -0.24)
    shape(petal, 0xf795bb, s * 0.079, 0.606, 0.26, 0.047, 0.323, 0.023, -s * 0.215, -0.24)
    detail()
    beam(blue, [s * 0.161, 0.946, 0.12], [s * 0.203, 1.012, 0.108], 0.019, true, 0.65)
    bind(3, 0, ...crestNecks.hare)
    for (let k = 0; k < (low ? 1 : 3); k++)
      beam(0xc9d5eb, [s * 0.066, 0.41, 0.44], [s * 0.269, 0.379 + k * 0.027, 0.434], 0.003, true)
    detail(false)
  }
  bind(3, 0, ...crestNecks.hare)
  round(pearl, 0, 0.481, 0.263, 0.196, 0.185, 0.176)
  round(ink, 0, 0.421, 0.444, 0.033, 0.021, 0.023)
  shape(a.crystal, blue, 0, 0.578, 0.417, 0.026, 0.05, 0.016, 0, -0.63, 0, 0.75)
}

function bird(a, kite) {
  const { bind, round, beam, shape, detail, petal, crystal } = a
  const back = kite ? 0x173865 : 0x096775, mantle = kite ? 0x3867ad : 0x20cfaa
  const edge = kite ? 0x92ffed : 0xffca44, throat = kite ? snow : 0xd62869
  const k = kite ? 1 : 0.54
  const tuck = kite ? 0.13 : 0.73
  round(back, 0, 0, 0, 0.265 * k, 0.248 * k, 0.522 * k, 0, -tuck)
  round(throat, 0, -0.056 * k, 0.178 * k, 0.223 * k, 0.218 * k, 0.314 * k, 0, -tuck)
  bind(3, 0, 0.025 * k, 0.28 * k)
  const y = kite ? 0.092 : 0.159, z = kite ? 0.411 : 0.172
  round(kite ? 0xc0e8fa : mantle, 0, y, z, 0.204 * k, 0.222 * k, 0.228 * k)
  for (const s of sides) {
    round(back, s * 0.141 * k, y - 0.012 * k, z + 0.094 * k,
      0.086 * k, 0.121 * k, 0.124 * k, -s * 0.3, -0.48)
    eye(a, s, 0.164 * k, y + 0.018 * k, z + 0.168 * k, 0.053 * k, kite ? gold : snow)
    shape(petal, mantle, s * 0.05 * k, y + 0.102 * k, z - 0.036 * k,
      0.051 * k, 0.291 * k, 0.047 * k, -0.31 * s, -0.92)
    detail()
    shape(crystal, edge, s * 0.095 * k, y + 0.119 * k, z + 0.197 * k,
      0.021 * k, 0.088 * k, 0.023 * k, -1.24 * s, 0, 0.5 * s, 0.43)
    detail(false)
  }
  if (kite) {
    round(gold, 0, y - 0.036, z + 0.216, 0.085, 0.084, 0.138)
    beam(ink, [0, y - 0.051, z + 0.309], [0, y - 0.178, z + 0.32], 0.061, true)
  } else {
    beam(ink, [0, y, z + 0.07], [0, y - 0.025, z + 0.394], 0.025, true)
    // Only the courier carries the bright pollen pearl to the other bloom.
    bind(7, 0, y - 0.022, z + 0.344)
    round(gold, 0, y - 0.022, z + 0.344, 0.052, 0.052, 0.052, 0, 0, 0, 1.92)
  }
  for (const s of sides) {
    bind(4, 0, 0, -0.235 * k)
    for (let i = 0; i < 3; i++) {
      const span = (0.59 + i * 0.128) * k
      shape(petal, i === 2 ? edge : back, s * (0.058 + i * 0.063) * k, -0.032 * k, -0.224 * k,
        0.082 * k, span, 0.027 * k, -s * (0.046 + i * 0.13), kite ? -1.56 : -2.13)
    }
    bind(s, s * 0.148 * k, 0.074 * k, 0.073 * k)
    round(back, s * 0.475 * k, 0.076 * k, 0, 0.495 * k, 0.077 * k, 0.282 * k, s * 0.065)
    for (let i = 0; i < 8; i++) {
      const span = k * (0.67 + sin(0.22 + i * 0.33) * 0.44)
      const x = k * (0.26 + i * 0.078), z0 = k * (0.125 - i * 0.029)
      const sweep = -0.88 + i * 0.126
      shape(petal, i % 2 ? back : mantle, s * x, 0.08 * k, z0,
        0.122 * k, span, 0.031 * k, -s * 1.53, sweep, PI / 2)
      detail()
      shape(petal, i % 3 ? mantle : edge, s * x, 0.119 * k, z0,
        0.098 * k, span * 0.65, 0.033 * k, -s * 1.53, sweep, PI / 2, 0.19)
      detail(false)
    }
    // Pale leading band and pointed primary tips.
    beam(edge, [s * 0.18 * k, 0.1 * k, 0.202 * k], [s * 1.32 * k, 0.142 * k, 0.12 * k],
      0.056 * k, true, 0.47)
  }
}

function mantis(a) {
  const { bind, beam, shape, round, detail, petal, crystal } = a
  const body = 0x439369, bloom = 0xff9fca, dark = 0xa72961
  round(body, 0, 0.405, -0.154, 0.17, 0.148, 0.389, 0, 0.48)
  beam(body, [0, 0.407, -0.023], [0, 0.771, 0.195], 0.081)
  for (const s of sides) {
    bind()
    shape(petal, bloom, s * 0.06, 0.413, -0.063, 0.127, 0.604, 0.061,
      -s * 0.535, -1.005)
    shape(petal, snow, s * 0.031, 0.4, -0.09, 0.111, 0.616, 0.048,
      -s * 0.133, -0.88)
    // Long femur, bowed shin and a hooked foot on each walking leg.
    for (const j of [-1, 1]) {
      const hip = [0.086 * s, 0.402, j * 0.102]
      const knee = [s * 0.32, 0.487, j * 0.32]
      const foot = [s * 0.428, 0.024, j * 0.415]
      bind(2 * s * j, ...hip)
      beam(body, hip, knee, 0.044)
      beam(body, knee, foot, 0.035, true)
      beam(dark, foot, [s * 0.446, 0.013, j * 0.47], 0.022, true)
      shape(petal, bloom, ...knee, 0.062, 0.23, 0.04, -s * 2.94, j * 0.2)
    }
    // Folded forelegs are a flower until both scythes rise in warning.
    bind(6, 0, 0.69, 0.13)
    beam(body, [s * 0.047, 0.698, 0.155], [s * 0.238, 0.771, 0.487], 0.052)
    shape(petal, dark, s * 0.244, 0.786, 0.484, 0.084, 0.39, 0.067, s * 3.08, -0.48)
    shape(petal, bloom, s * 0.233, 0.784, 0.501, 0.08, 0.36, 0.063, s * 3.08, -0.41)
    beam(snow, [s * 0.221, 0.515, 0.354], [s * 0.188, 0.419, 0.189], 0.044, true)
    detail()
    for (let i = 0; i < 4; i++)
      beam(gold, [s * 0.239, 0.573 + i * 0.044, 0.317 + i * 0.02],
        [s * 0.207, 0.595 + i * 0.045, 0.241 + i * 0.02], 0.019, true)
    detail(false)
    bind(3, 0, 0.722, 0.17)
    beam(dark, [s * 0.078, 0.89, 0.198], [s * 0.236, 1.245, 0.083], 0.013, true)
    shape(crystal, gold, s * 0.236, 1.23, 0.083, 0.023, 0.039, 0.023, -s * 0.35, 0, 0, 0.64)
    shape(petal, snow, s * 0.046, 0.846, 0.174, 0.09, 0.315, 0.069, -s * 0.67, -0.29)
    eye(a, s, 0.146, 0.89, 0.322, 0.079, 0x5dfbc2)
  }
  round(snow, 0, 0.849, 0.239, 0.195, 0.14, 0.141)
  shape(crystal, dark, 0, 0.832, 0.369, 0.082, 0.062, 0.019)
}

function pangolin(a) {
  const { round, shape, beam, bind, petal, detail, low } = a
  const coal = 0x2f243b, armour = [0x855033, 0xb0673c, 0x70464f]
  round(coal, 0, 0.296, -0.017, 0.323, 0.322, 0.499)
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    const z = 0.292 - i * 0.135
    const size = 0.75 + 0.25 * sin(t * PI)
    const y = 0.456 + 0.157 * sin(t * PI)
    for (let j = -2; j <= 2; j++) {
      const x = j * size * 0.127
      detail(Math.abs(j) === 1 && i % 2 === 1)
      shape(petal, armour[(i + j + 3) % 3], x, y - j * j * 0.032, z + Math.abs(j) * 0.049,
        0.147 * size, 0.294, 0.068, -j * 0.4, -1.29 - 0.76 * t)
      if (!low || j === 0) {
        detail()
        beam(j ? 0xce924b : gold, [x, y + 0.048 - j * j * 0.032, z + 0.03],
          [x, y + 0.106 - j * j * 0.032 - 0.079 * t, z - 0.15], 0.014, true, j ? 0 : 0.42)
      }
    }
  }
  detail(false)
  bind(4, 0, 0.262, -0.32)
  for (let j = 0; j < 6; j++) {
    const r = 0.219 - 0.032 * j
    round(armour[j % 3], 0, 0.269 - j * 0.041, -0.447 - j * 0.094,
      r, r * 0.77, r + 0.036, 0, -0.41)
  }
  for (const s of sides) {
    for (const j of [-1, 1]) {
      bind(s * j * 2, s * 0.195, 0.244, j * 0.257)
      round(coal, s * 0.197, 0.169, j * 0.242, 0.103, 0.159, 0.103)
      round(armour[2], s * 0.2, 0.064, j * 0.255, 0.091, 0.061, 0.134)
      detail()
      for (let i = -1; i <= 1; i++)
        beam(0xf8dfa6, [s * 0.2 + 0.051 * i, 0.065, j * 0.24 + 0.071],
          [s * 0.2 + 0.07 * i, 0.01, j * 0.24 + 0.203], 0.027, true)
      detail(false)
    }
    bind(3, 0, 0.29, 0.244)
    eye(a, s, 0.141, 0.364, 0.519, 0.046, gold)
    round(coal, s * 0.179, 0.379, 0.379, 0.052, 0.075, 0.055)
  }
  round(0xe49755, 0, 0.302, 0.451, 0.182, 0.148, 0.247, 0, 0.18)
  round(0xfac585, 0, 0.25, 0.626, 0.107, 0.089, 0.148, 0, 0.38)
  round(ink, 0, 0.216, 0.769, 0.049, 0.044, 0.055)
}

function newt(a) {
  const { bind, shape, beam, round, detail, petal, crystal } = a
  const coal = 0x322949, copper = 0xce4325, fire = 0xff811c
  round(coal, 0, 0.192, -0.059, 0.195, 0.162, 0.433)
  round(copper, 0, 0.132, 0.05, 0.19, 0.106, 0.39)
  for (let i = 0; i < 8; i++) {
    const z = 0.219 - i * 0.106
    shape(crystal, i % 2 ? fire : gold, 0, 0.293 - Math.max(0, i - 4) * 0.03, z,
      0.041, 0.156 - i * 0.009, 0.076, 0, -0.51, 0, 0.53)
  }
  bind(4, 0, 0.181, -0.312)
  for (let i = 0; i < 8; i++) {
    const r = 0.128 - 0.013 * i
    const y = 0.151 - 0.012 * i
    const x = 0.116 * sin(i * 0.65)
    const z = -0.412 - i * 0.106
    round(i > 5 ? copper : coal, x, y, z, r, r, r + 0.085)
    if (i % 2 === 0) round(fire, x, y + r, z, 0.026, 0.021, 0.05, 0, 0, 0, 0.83)
  }
  for (const s of sides) {
    for (const j of [-1, 1]) {
      bind(2 * s * j, s * 0.106, 0.193, j * 0.193)
      const elbow = [s * 0.273, 0.168, j * 0.138]
      beam(coal, [s * 0.108, 0.192, j * 0.242], elbow, 0.062)
      beam(copper, elbow, [s * 0.313, 0.043, j * 0.297], 0.047)
      round(fire, s * 0.333, 0.029, j * 0.317, 0.082, 0.029, 0.069)
      detail()
      for (let n = -1; n <= 1; n++)
        beam(gold, [s * 0.338, 0.025, j * 0.31 + n * 0.032],
          [s * 0.438, 0.021, j * 0.333 + n * 0.063], 0.016, true)
      detail(false)
    }
    bind(s * 5, s * 0.143, 0.284, 0.247)
    for (let j = 0; j < 5; j++) {
      const tilt = -s * (0.45 + j * 0.274)
      const h = 0.33 + 0.055 * sin(j * 1.26)
      shape(petal, copper, s * 0.142, 0.264, 0.248, 0.064, h, 0.027, tilt, -0.328)
      shape(petal, fire, s * 0.149, 0.267, 0.268, 0.045, h * 0.88, 0.017, tilt, -0.327, 0, 0.91)
      detail()
      beam(gold, [s * 0.145, 0.276, 0.288],
        [s * 0.145 - sin(tilt) * h * 0.86, 0.276 + cos(tilt) * h * 0.86, 0.169], 0.011, true, 1)
      detail(false)
    }
    bind(3, 0, ...crestNecks.newt)
    eye(a, s, 0.175, 0.351, 0.456, 0.069, gold)
    for (let k = 0; k < 3; k++)
      round(gold, s * (0.21 - k * 0.013), 0.232 + k * 0.009, 0.47 + k * 0.03,
        0.016, 0.015, 0.017, 0, 0, 0, 0.5)
  }
  round(copper, 0, 0.199, 0.437, 0.237, 0.072, 0.213)
  round(coal, 0, 0.282, 0.421, 0.253, 0.103, 0.233)
  round(fire, 0, 0.213, 0.574, 0.173, 0.014, 0.087)
}

export const animalShapes = {
  hare, kite: (a) => bird(a, true), sunbird: (a) => bird(a, false), mantis, pangolin, newt,
}
