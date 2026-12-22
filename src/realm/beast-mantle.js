// Body details share the base skin's indexed buffers. The shoulder and chest
// stay anchored; paired talons tuck as the creature winds up its next shot.
const ink = 0x11142a,
  bronze = 0xac6028,
  gold = 0xf4bd66,
  ivory = 0xffe8b9
const { sin, cos } = Math

function breast(a, plumage, lining, gemstone, boss) {
  const { pair, plume, loft, scale, jewel } = a
  loft(plumage, [
    [-1.54, -0.65, 0, 0],
    [-1.15, -0.72, 0.58, 0.56],
    [-0.72, -0.71, 0.78, 0.87],
    [-0.36, -0.73, 0.69, 0.83],
    [0.02, -0.79, 0.55, 0.57],
    [0.27, -0.67, 0.22, 0.41],
    [0.34, -0.61, 0, 0],
  ])
  for (let row = 0; row < 4; row++) {
    const height = -0.66 - 0.205 * row
    const z = 0.26 - 0.021 * row * row
    const count = 3 - row
    for (let k = -count; k <= count; k++) {
      const side = Math.abs(k)
      scale(
        side % 2 ? lining : plumage,
        k * 0.144,
        height + side * 0.058,
        z - side * side * 0.053,
        0.146,
        0.277,
        k * 0.2,
      )
    }
  }
  pair(() => {
    plume(bronze, [0.02, -1.18, 0.2], [0.78, -0.76, 0.3], [0.74, -0.26, -0.52], 0.087)
    plume(gold, [0.02, -1.16, 0.24], [0.78, -0.72, 0.35], [0.75, -0.24, -0.47], 0.036)
    if (boss) {
      for (let j = 0; j < 4; j++) {
        jewel(
          gemstone,
          0.16 + j * 0.129,
          -1.05 + j * 0.115,
          0.256 - 0.029 * j * j,
          0.026,
          0.041,
          0.034,
          -0.5,
          true,
        )
      }
      plume(lining, [0.21, -0.8, -0.81], [0.76, -1.59, -0.76], [0.37, -1.94, -1.57], 0.214, 4)
    }
  })
}
function talons(a, color, tip, x, y) {
  a.pair(() => {
    a.plume(color, [0.49, -0.63, -0.66], [0.81, -0.96, -0.26], [x, y, 0.11], 0.204, 6, false, true)
    a.jewel(color, x, y, 0.12, 0.17, 0.13, 0.18, -0.38, false, 6)
    for (let i = -1; i <= 1; i++) {
      const dx = x + i * 0.105
      a.plume(
        tip,
        [dx, y, 0.14],
        [dx + i * 0.056, y - 0.18, 0.48],
        [dx + i * 0.045, y - 0.32, 0.29],
        0.058,
        6,
        false,
        true,
      )
    }
  })
}
function tide(a, boss) {
  const teal = 0x126073,
    blue = 0x12244c,
    foam = 0x6cfce4
  // The ventral gills continue into whip-like trailing cephalic fins.
  a.pair(() => {
    for (let i = 0; i < 4; i++) {
      a.plume(
        i % 2 ? teal : blue,
        [0.05, -0.21 - i * 0.052, 0.87 - i * 0.085],
        [0.49, -0.35 - i * 0.092, 0.78 - i * 0.09],
        [0.63, -0.24 - i * 0.082, 0.47 - i * 0.16],
        0.043,
      )
    }
    a.plume(
      teal,
      [0.22, -0.3, 0.56],
      [0.67, -1.29, 0.36],
      [0.31, -1.84, -1.3],
      0.11,
      4,
      false,
      true,
    )
    a.plume(foam, [0.24, -0.31, 0.61], [0.68, -1.27, 0.41], [0.31, -1.84, -1.28], 0.024, 4, true)
    a.plume(blue, [0.5, -0.28, 0.47], [1, -0.91, 0.4], [1.65, -0.96, -0.72], 0.17, 4)
    for (let i = 0; i < (boss ? 6 : 4); i++) {
      a.jewel(
        foam,
        0.57 + i * 0.14,
        -0.44 - 0.117 * i,
        0.5 - 0.03 * i * i,
        0.04,
        0.05,
        0.029,
        0,
        true,
        4,
      )
    }
    // Taper the caudal sail to a forked fluke.
    a.plume(teal, [0.04, -1.49, -1.98], [0.35, -1.36, -2.43], [0.88, -1.73, -2.51], 0.14, 4)
    for (let i = 0; i < 7; i++) {
      const x = 0.077 + i * 0.067
      a.scale(i % 2 ? teal : blue, x, 0.36 - 0.016 * i, 0.689 - x * x * 0.65, 0.074, 0.146, 0.66)
    }
    for (let j = 0; j < (a.low ? 2 : 4); j++) {
      for (let k = 0; k < (boss ? 11 : 8) - j * 2; k++) {
        const x = 0.86 + k * 0.13
        const y = 0.273 + (0.075 * k * k) / 14 - 0.072 * j
        const z = 0.25 - 0.017 * k - 0.072 * j
        a.jewel(j % 2 ? 0x74aebe : foam, x, y, z, 0.017, 0.034, 0.013, 0.27, j % 2 === 0, 1)
      }
    }
  })
  a.lens(ink, 0, -0.175, 0.906, 0.209, 0.031, 0.048)
}
function antlers(a, boss) {
  const fir = 0x06382f,
    leaf = 0x47b964,
    lime = 0xb5ff68
  breast(a, fir, leaf, lime, boss)
  a.pair(() => {
    // Tiered leaves overlap the cheek and blend into the mantle.
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 6 - j; i++) {
        const t = 0.19 + i * 0.3,
          r = 0.995 - j * 0.206
        const x = cos(t) * r + 0.19
        const y = -sin(t) * r - 0.08
        const z = 0.4 + j * 0.095 - i * 0.022
        a.scale([fir, 0x238955, leaf][j], x, y, z, 0.155, 0.424, 1.25 - t, 4)
        if (!a.low)
          a.scale(i % 2 ? 0xc19044 : lime, x, y - 0.05, z + 0.09, 0.023, 0.27, 1.25 - t, 4)
      }
    }
    a.plume(fir, [0.22, 0.04, 0.65], [0.67, -0.03, 0.71], [0.81, -0.58, 0.22], 0.153)
    for (let i = 0; i < 3; i++)
      a.scale(0x96d3b5, 0.25 + 0.064 * i, -0.19 - 0.054 * i, 0.834 - 0.048 * i, 0.042, 0.137, 0.33)
    a.lens(ink, 0.072, -0.401, 1.126, 0.035, 0.022, 0.008, 0.31)
    a.plume(0x768c72, [0.013, -0.49, 1.05], [0.17, -0.561, 0.976], [0.166, -0.54, 0.866], 0.028)
    // Side tines and tiny spring leaves at the branching points.
    for (let i = 0; i < (boss ? 3 : 2); i++) {
      const x = 0.45 + i * 0.43,
        y = 0.46 + i * 0.181
      a.plume(
        bronze,
        [x, y, 0.06 - i * 0.123],
        [x - 0.22, y + 0.32, 0.12 - i * 0.14],
        [x - 0.097, y + 0.58, -0.17],
        0.072,
        0,
        false,
        true,
      )
      for (let j = 0; j < 3; j++) {
        a.scale(
          j % 2 ? leaf : 0x318957,
          x - 0.095 + j * 0.042,
          y + 0.28 + j * 0.08,
          0.086 - i * 0.11,
          0.063,
          0.196,
          j % 2 ? 2.32 : -2.27,
        )
      }
    }
    if (boss) {
      a.plume(gold, [1.9, 1.09, -0.3], [1.81, 0.87, -0.28], [1.79, 0.515, -0.32], 0.02, 4)
      a.jewel(lime, 1.79, 0.41, -0.32, 0.073, 0.145, 0.056, 0.09, true, 4)
    }
  })
}
function fireDrake(a, boss) {
  const iron = 0x451426,
    scarlet = 0x9b2115,
    ember = 0xff762a
  breast(a, iron, scarlet, ember, boss)
  talons(a, iron, ivory, 0.79, -1.2)
  // A descending row of dorsal spines and scalloped flashes on the jowls.
  for (let i = 0; i < 5; i++)
    a.plume(
      i % 2 ? scarlet : iron,
      [0, 0.67 - i * 0.093, 0.24 - 0.26 * i],
      [0, 1.02 - i * 0.106, 0.15 - 0.26 * i],
      [0, 1.33 - i * 0.107, -0.16 - 0.25 * i],
      0.158,
    )
  a.pair(() => {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - j; i++) {
        const x = 0.13 + i * 0.121
        a.scale(
          j % 2 ? 0xc63b1f : iron,
          x,
          0.46 + j * 0.124 - 0.021 * i,
          0.78 - 0.24 * j - 0.037 * i * i,
          0.103,
          0.165,
          2.87 - x,
        )
      }
    for (let i = 0; i < 4; i++) {
      a.scale(
        i % 2 ? iron : scarlet,
        0.424 + i * 0.071,
        -0.14 - 0.079 * i,
        0.88 - i * 0.127,
        0.107,
        0.246,
        1.23,
      )
      a.scale(
        ember,
        0.424 + i * 0.071,
        -0.139 - 0.079 * i,
        0.926 - i * 0.127,
        0.032,
        0.177,
        1.23,
        0,
        4,
      )
    }
    a.lens(iron, 0.14, -0.183, 1.2, 0.088, 0.052, 0.025, 0.41)
    a.lens(ember, 0.14, -0.181, 1.219, 0.059, 0.023, 0.018, 0.41, true)
    a.plume(iron, [0.076, -0.307, 1.18], [0.27, -0.291, 1.22], [0.411, -0.183, 0.804], 0.051)
    a.plume(iron, [0.53, -0.07, -0.16], [1.33, 0.87, -0.28], [1.76, 1.19, -0.53], 0.106, 1)
    a.plume(ember, [0.41, -0.67, -0.38], [1.01, 0.53, -0.41], [1.76, 1.19, -0.53], 0.051, 1, true)
    for (let i = 0; i < 4; i++) {
      const x = 2.57 - i * 0.51,
        y = 0.02 - i * 0.31,
        z = -0.57 - 0.09 * i
      a.plume(
        iron,
        [x, y, z],
        [x - 0.05, y - 0.061, z + 0.01],
        [x + 0.057, y - 0.173, z + 0.073],
        0.06,
        1,
        false,
        true,
      )
      if (!a.low) a.jewel(gold, x, y, z + 0.01, 0.072, 0.073, 0.046, 0.27, false, 1)
    }
  })
}
function winter(a, boss) {
  const blue = 0x153775,
    snow = 0xc0f3ff,
    sky = 0x58cfff
  breast(a, blue, snow, sky, boss)
  talons(a, blue, sky, 0.614, -1.32)
  a.pair(() => {
    for (let i = 0; i < 5; i++) {
      a.scale(
        i % 2 ? 0x429ad8 : snow,
        0.32 + 0.038 * i,
        0.198 - 0.105 * i,
        0.783 - i * 0.019,
        0.159,
        0.53,
        1.86 - i * 0.26,
      )
      if (!a.low)
        a.scale(
          blue,
          0.375 + 0.038 * i,
          0.198 - 0.105 * i,
          0.857 - i * 0.019,
          0.041,
          0.38,
          1.85 - i * 0.26,
        )
    }
    a.lens(0x040723, 0.092, -0.131, 1.292, 0.073, 0.037, 0.033, -0.19)
    a.plume(snow, [0.018, -0.266, 1.136], [0.12, -0.392, 1.24], [0.39, -0.197, 0.971], 0.076)
    for (let i = 0; i < 3; i++) {
      a.jewel(snow, 0.081 + i * 0.081, -0.462, 1.15, 0.034, 0.065, 0.029, 0.096, false, 5)
      a.plume(
        snow,
        [0.47 + i * 0.09, 0.374, 0.36],
        [0.68 + i * 0.03, 0.661, 0.293],
        [0.898, 0.958 + i * 0.091, 0.147],
        0.056,
      )
    }
    for (let i = 0; i < 9; i++) {
      const t = -0.485 + i * 0.254
      const x = cos(t) * 0.826,
        y = -sin(t) * 0.9 - 0.158
      a.scale(i % 2 ? snow : blue, x, y, 0.223, 0.193, 0.56, 1.4 - t, 4)
      a.scale(sky, x, y, 0.311, 0.053, 0.38, 1.4 - t, 4, 4)
    }
    if (boss) {
      a.plume(snow, [0.61, 0.23, -0.91], [1.43, 1.12, -0.72], [1.61, 1.42, -1], 0.189)
      a.plume(blue, [0.79, 0.13, -0.94], [1.66, 0.67, -0.56], [1.95, 0.5, -1.11], 0.146)
    }
  })
}
function eagle(a, boss) {
  const deep = 0x182541,
    lightning = 0xffdb4f
  talons(a, gold, ink, 0.51, -1.08)
  a.pair(() => {
    a.plume(bronze, [0.048, -0.17, 1.109], [0.052, -0.411, 1.147], [0.001, -0.561, 0.977], 0.053)
    a.lens(deep, 0.115, 0.018, 1.016, 0.036, 0.057, 0.026, 0.646)
    for (let i = 0; i < 4; i++) {
      a.scale(
        i % 2 ? deep : bronze,
        0.25 + 0.027 * i,
        -0.053 - i * 0.136,
        0.77 - i * 0.059,
        0.107,
        0.374,
        1.38 - i * 0.26,
      )
    }
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 7 - j; i++) {
        const t = 0.28 - i * 0.188,
          r = 1.53 - j * 0.29
        const x = 0.14 + r * cos(t),
          y = -0.144 + r * sin(t)
        a.scale([deep, bronze, gold][j], x, y, 0.04 + 0.056 * j, 0.182, 0.484, 1.84 - i * 0.196, 1)
        if (!a.low)
          a.scale(
            i % 2 ? ivory : lightning,
            x,
            y,
            0.146 + 0.055 * j,
            0.026,
            0.3,
            1.84 - i * 0.196,
            1,
          )
      }
    }
    for (let i = 0; i < 4; i++) {
      a.scale(
        i % 2 ? ivory : gold,
        0.091 + i * 0.049,
        -0.127 - 0.169 * i,
        0.613 - i * 0.056,
        0.108,
        0.336,
        0.22 + 0.09 * i,
        4,
      )
    }
    if (boss) {
      a.plume(deep, [0.064, -0.51, -0.85], [0.53, -1.38, -1.12], [0.19, -1.93, -1.66], 0.168, 4)
      a.plume(gold, [0.04, -0.64, -0.78], [0.51, -1.39, -1.05], [0.19, -1.89, -1.55], 0.049, 4)
    }
  })
}

export const mantles = {
  mirror: tide,
  briar: antlers,
  ember: fireDrake,
  frost: winter,
  storm: eagle,
}
