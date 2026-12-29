const { sin, cos, PI } = Math

function bed(a, kind) {
  const { bind, shape, round, detail, beam, petal, ring, crystal, pebble, low } = a
  const hot = kind === 'grubs', snow = kind === 'clover'
  const stone = snow ? 0xb6cde7 : hot ? 0x432941 : 0x527751
  const rim = snow ? 0xdbeef9 : hot ? 0x92553f : 0x91b065
  const glow = snow ? 0xff789d : hot ? 0xff911f : 0xffd653
  round(stone, 0, -0.024, 0, 0.567, 0.116, 0.528)
  for (let i = 0; i < 11; i++) {
    const theta = 2 * PI * i / 11
    const r = 0.477 + 0.049 * sin(i * 4.1)
    const x = r * sin(theta), z = r * cos(theta)
    shape(pebble, i % 3 ? stone : rim, x, 0.044, z, 0.144, 0.098 + 0.032 * sin(i * 2), 0.163,
      0.4 * sin(i), 0, theta)
    detail()
    if (!hot) {
      const leaf = snow ? 0x387d8d : 0x178549
      shape(petal, leaf, x * 0.59, 0.049, z * 0.59, 0.065, 0.284, 0.029,
        -cos(theta) * 0.63, sin(theta) * 1.14)
    } else {
      shape(crystal, 0xa63e23, x * 0.72, 0.106, z * 0.72, 0.075, 0.041, 0.04, 0, 0, theta, 0.5)
    }
    detail(false)
  }
  if (snow) {
    for (let i = 0; i < 5; i++) {
      const x = sin(i * 2.4) * 0.18, z = cos(i * 2.4) * 0.15
      const y = 0.263 + sin(i) * 0.077
      bind(8, 0, 0.073, 0)
      beam(0x349270, [0, 0.057, 0], [x, y, z], 0.017)
      for (let j = 0; j < 3; j++) {
        const w = j * (2 * PI / 3) + i
        shape(petal, j ? 0x3cc480 : 0xa3ffad, x, y - 0.069, z,
          0.087, 0.17, 0.039, sin(w) * 0.98, cos(w))
      }
      round(glow, x, y + 0.069, z, 0.061, 0.091, 0.061, 0, 0, 0, 0.61)
      detail()
      for (let j = 0; j < 4; j++)
        shape(crystal, 0xffd6cc, x + 0.054 * cos(j * 1.57), y + 0.105, z + 0.054 * sin(j * 1.57),
          0.019, 0.043, 0.019, 0, 0, 0, 0.87)
      detail(false)
    }
  } else if (!hot) {
    beam(0x13725c, [0, 0.056, 0], [-0.087, 0.543, -0.04], 0.036)
    beam(0x60a041, [-0.087, 0.543, -0.04], [0, 0.918, 0], 0.026)
    for (let i = 0; i < 5; i++) {
      const t = 1.257 * i
      shape(petal, i % 2 ? 0x7db038 : 0x299e64, 0, 0.16 + i * 0.062, 0, 0.113, 0.54, 0.038,
        sin(t), cos(t))
      shape(petal, 0xc64295, 0, 0.817, 0, 0.164, 0.42, 0.057, sin(t) * 1.34, cos(t) * 1.28)
    }
    bind(8, 0, 0.804, 0)
    for (let i = 0; i < 5; i++) {
      const t = 1.257 * i + 0.43
      shape(petal, 0xffbada, 0, 0.833, 0, 0.126, 0.297, 0.047, sin(t), cos(t))
    }
    round(glow, 0, 1.002, 0, 0.109, 0.102, 0.119, 0, 0, 0, 1.4)
  } else {
    bind(8, 0, 0.05, 0)
    round(0xef4814, 0, 0.104, 0, 0.338, 0.038, 0.328, 0, 0, 0, 1.34)
    shape(ring, glow, 0, 0.129, 0, 0.291, 0.29, 0.263, 0, PI / 2, 0, 2.1)
    for (let i = 0; i < (low ? 5 : 9); i++) {
      const t = i * 2.41
      shape(petal, i % 2 ? 0xfe4816 : 0xffb433, 0.18 * cos(t), 0.087, 0.18 * sin(t),
        0.069, 0.284 + 0.114 * sin(4.31 * i), 0.05, 0.38 * sin(t), 0.36 * cos(t), 0, 0.97)
    }
  }
  // A hovering compass diamond only appears on the selected bed. No
  // world-space label, DOM polling, extra particle system or point lights.
  const y = !hot && !snow ? 1.653 : 1.074
  bind(9, 0, y, 0)
  shape(ring, 0xffb033, 0, y, 0, 0.214, 0.214, 0.129, 0, 0, 0, 1.43)
  shape(crystal, 0xffdf88, 0, y, 0, 0.073, 0.154, 0.071, 0, 0, 0, 1.41)
  shape(crystal, 0xffb033, 0, y - 0.264, 0, 0.041, 0.066, 0.044, 0, 0, 0, 1.1)
}

export const forageShapes = {
  clover: (a) => bed(a, 'clover'),
  nectar: (a) => bed(a, 'nectar'),
  grubs: (a) => bed(a, 'grubs'),
}
