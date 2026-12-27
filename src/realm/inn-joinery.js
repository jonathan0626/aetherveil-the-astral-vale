// The moon and key hooks occupy the former shelving behind the desk.
// Keep all the joinery in the existing static market batches.
const { sin, cos, PI } = Math
const gold = 0xe4a859,
  bright = 0xffdaa0,
  walnut = 0x542836,
  oak = 0xb26b42,
  enamel = 0x183558
const sides = [-1, 1]

export function dressInn(p, w, d, { block, panel, lathe }, low) {
  const rear = -d + 0.49

  const trim = (x, y, z, width, height, color = gold, mat = 'glow') =>
    panel(
      mat,
      color,
      p(x - width / 2, y, z),
      p(x + width / 2, y, z),
      p(x + width / 2, y + height, z),
      p(x - width / 2, y + height, z),
    )
  function star(x, y, z, r, color) {
    for (const s of sides) {
      const at = (u, v) => p(x + u * r * s, y + v * r * s, z)
      panel('glow', color, at(0, -1), at(0.18, -0.21), at(0, 1))
      panel('glow', color, at(-0.78, 0), at(0, -0.21), at(0, 0.21))
    }
  }
  function ring(x, y, z, radius, width, count, color) {
    const at = (i, r) => p(x + cos((i * PI * 2) / count) * r, y + sin((i * PI * 2) / count) * r, z)
    for (let i = 0; i < count; i++)
      panel(
        'glow',
        color,
        at(i, radius - width),
        at(i, radius),
        at(i + 1, radius),
        at(i + 1, radius - width),
      )
  }

  // Three arches with a recessed lining, a rolled lip and brass bead.
  function recess(x, rise, radius) {
    const steps = low ? 10 : 18
    const spring = 2.48
    const curve = (i, t, depth) =>
      p(
        x + cos((i * PI) / steps) * (radius + t),
        spring + sin((i * PI) / steps) * (rise + t),
        rear + depth,
      )
    const base = p(x, spring, rear)
    panel(
      'cloth',
      enamel,
      p(x - radius, 1.05, rear),
      p(x + radius, 1.05, rear),
      curve(0, 0, 0),
      curve(steps, 0, 0),
      1,
      1,
      0.12,
      1.5,
    )
    for (let i = 0; i < steps; i++) {
      panel('cloth', enamel, base, curve(i, 0, 0), curve(i + 1, 0, 0), null, 1, 1, 1.5, 1.5)
      panel(
        'wood',
        walnut,
        curve(i, 0, 0),
        curve(i, 0, 0.16),
        curve(i + 1, 0, 0.16),
        curve(i + 1, 0, 0),
      )
      panel(
        'glow',
        gold,
        curve(i, 0, 0.16),
        curve(i, 0.027, 0.16),
        curve(i + 1, 0.027, 0.16),
        curve(i + 1, 0, 0.16),
      )
      panel(
        'wood',
        oak,
        curve(i, 0.027, 0.16),
        curve(i, 0.13, 0.08),
        curve(i + 1, 0.13, 0.08),
        curve(i + 1, 0.027, 0.16),
      )
    }
    for (const side of sides)
      trim(x + side * (radius + 0.014), 1.05, rear + 0.16, 0.027, spring - 1.05)
  }
  function cabinet() {
    block(p, 'wood', walnut, 0, 0.08, rear - 0.17, 7.54, 3.58, 0.318)
    block(p, 'wood', oak, 0, 1, rear, 7.7, 0.1, 0.46)
    block(p, 'wood', oak, 0, 3.48, rear, 7.84, 0.17, 0.54, 7.63, 0.45)
    trim(0, 3.58, rear + 0.27, 7.7, 0.026)
    for (const x of [-3.63, -1.32, 1.32, 3.63]) {
      block(p, 'wood', walnut, x, 0.1, rear + 0.06, 0.21, 3.4, 0.18)
      block(p, 'wood', oak, x, 2.45, rear + 0.06, 0.26, 0.18, 0.2, 0.36, 0.28)
      trim(x, 2.48, rear + 0.22, 0.31, 0.032)
      if (!low) {
        block(p, 'wood', oak, x, 1.09, rear + 0.04, 0.32, 0.32, 0.31, 0.24, 0.24)
        trim(x, 1.4, rear + 0.18, 0.026, 0.98)
      }
    }
    recess(0, 0.91, 1.2)
    const z = rear + 0.038
    const steps = low ? 18 : 32
    ring(0, 2.4, z, 0.91, 0.021, steps, 0xd48944)
    if (!low) ring(0, 2.4, z, 0.855, 0.01, steps, 0xaa6840)
    // Two curves meet at both horns. Expose the dark velvet between them.
    const crescent = (i, outer) => {
      const arc = ((i / steps - 0.5) * PI * 2) / 3
      const x = 0.59 * (outer ? -cos(2 * arc) : 1 - cos(arc)),
        y = -0.59 * sin(outer ? 2 * arc : arc)
      return p(0.93 * x + 0.36 * y, 2.441 + 0.93 * y - 0.36 * x, z + 0.026)
    }
    for (let i = 0; i < steps; i++) {
      const a = crescent(i, true),
        b = crescent(i, false),
        c = crescent(i + 1, false),
        e = crescent(i + 1, true)
      if (i !== 0) panel('glow', bright, a, c, b)
      if (i !== steps - 1) panel('glow', bright, a, e, c)
    }
    star(0.32, 2.38, z + 0.06, 0.255, bright)
    for (const s of sides) {
      star(0.91 * s, 2.4, z + 0.06, 0.137, bright)
      star(0.6 * s, 2.91, z + 0.06, 0.08, gold)
      const u = s * 2.475
      recess(u, 0.65, 1.03)
      // Leave a couple of pegs vacant on the two room racks.
      for (const y of [1.78, 2.49]) {
        block(p, 'wood', oak, u, y, rear + 0.045, 1.98, 0.095, 0.08)
        for (let j = -1; j <= 1; j++) {
          const x = u + j * 0.55
          trim(x, y + 0.015, z + 0.08, 0.061, 0.064, bright)
          if ((y > 2 && j === 1 && s > 0) || (y < 2 && j === -1 && s < 0)) continue
          ring(x, y - 0.014, z + 0.117, 0.103, 0.028, low ? 6 : 10, bright)
          if (!low) block(p, 'brass', gold, x, y - 0.391, z + 0.097, 0.05, 0.294, 0.026)
          trim(x, y - 0.391, z + 0.112, 0.037, 0.294)
          trim(x + 0.05, y - 0.366, z + 0.113, 0.061, 0.082, bright)
          if (!low) {
            trim(x, y - 0.175, z + 0.117, 0.081, 0.035, bright)
            trim(x + 0.05, y - 0.31, z + 0.118, 0.061, 0.018, walnut)
          }
        }
      }
    }
  }

  function counter() {
    // Five inset panels echo the night sky behind Rowan.
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.073
      block(p, 'wood', oak, x, 0.178, -5.996, 1.012, 0.605, 0.088, 0.965, 0.072)
      trim(x, 0.227, -5.938, 0.889, 0.502, walnut, 'cloth')
      for (const y of [0.226, 0.718]) trim(x, y, -5.928, 0.89, 0.012, gold)
      star(x, 0.479, -5.922, i % 2 ? 0.167 : 0.108, bright)
      if (!low && i % 2) ring(x, 0.479, -5.92, 0.208, 0.014, 16, gold)
      for (const s of sides) trim(x + s * 0.354, 0.465, -5.92, 0.024, 0.024, bright)
    }
    trim(0, 1.117, -5.889, 5.88, 0.018, gold)
    block(p, 'wood', walnut, 0, 0.088, -5.984, 5.71, 0.082, 0.15)

    // A turned desk bell with a weighted base and separate button.
    lathe(...p(1.52, 1.19, -6.28), low ? 10 : 18, [
      [0, 0.226],
      [0.043, 0.24, 'wood', walnut],
      [0.055, 0.225, 'glow', gold],
      [0.068, 0.198, 'wood', walnut],
      [0.086, 0.198, 'brass', gold],
      [0.103, 0.209, 'glow', bright],
      [0.141, 0.185, 'brass', gold],
      [0.181, 0.182, 'brass', gold],
      [0.237, 0.151, 'brass', gold],
      [0.276, 0.082, 'brass', bright],
      [0.284, 0.028, 'brass', bright],
      [0.321, 0.028, 'wood', walnut],
      [0.326, 0.075, 'brass', gold],
      [0.362, 0.072, 'glow', gold],
      [0.378, 0, 'glow', bright],
    ])
  }

  function register() {
    // A register opened to the last signatures. The leaves taper towards the fold.
    block(p, 'wood', 0x802330, -1.387, 1.19, -6.32, 0.94, 0.048, 0.68)
    for (const s of sides) {
      const leaf = (x, t, h = 0) => p(-1.387 + s * x, 1.255 + 0.093 * x + h, -6.32 + s * t)
      panel(
        'glow',
        0xe6c79e,
        leaf(0.009, 0.312),
        leaf(0.432, 0.312),
        leaf(0.432, -0.312),
        leaf(0.009, -0.312),
      )
      panel(
        'wood',
        bright,
        leaf(0.009, 0.312, -0.018),
        leaf(0.432, 0.312, -0.056),
        leaf(0.432, 0.312),
        leaf(0.009, 0.312),
      )
      panel(
        'wood',
        bright,
        leaf(0.009, -0.312),
        leaf(0.432, -0.312),
        leaf(0.432, -0.312, -0.056),
        leaf(0.009, -0.312, -0.018),
      )
      panel(
        'wood',
        bright,
        leaf(0.432, 0.312, -0.056),
        leaf(0.432, -0.312, -0.056),
        leaf(0.432, -0.312),
        leaf(0.432, 0.312),
      )
      for (let i = 0; i < 6; i++) {
        const t = i * 0.085 - 0.211
        const end = 0.275 + 0.1 * sin(i + 2 * s)
        panel(
          'wood',
          walnut,
          leaf(0.061, t, 0.005),
          leaf(end, t, 0.005),
          leaf(end, t - 0.009, 0.005),
          leaf(0.061, t - 0.009, 0.005),
        )
      }
    }
    if (!low) {
      // The bound ribbon falls over the front edge of the desk.
      const ribbon = (x, y, t) => p(-1.36 + x, y, t)
      panel(
        'cloth',
        0xad3340,
        ribbon(0, 1.273, -6.57),
        ribbon(0.047, 1.273, -6.57),
        ribbon(0.047, 1.273, -5.999),
        ribbon(0, 1.273, -5.999),
      )
      panel(
        'cloth',
        0xad3340,
        ribbon(0, 1.273, -5.999),
        ribbon(0.047, 1.273, -5.999),
        ribbon(0.037, 1.197, -5.886),
        ribbon(-0.01, 1.197, -5.886),
      )
      panel(
        'cloth',
        0xad3340,
        ribbon(-0.01, 1.197, -5.886),
        ribbon(0.037, 1.197, -5.886),
        ribbon(0.052, 1.001, -5.86),
        ribbon(0.005, 1.022, -5.86),
      )
      lathe(...p(-2.12, 1.19, -6.46), 8, [
        [0, 0.093],
        [0.11, 0.118, 'cloth', enamel],
        [0.157, 0.057, 'cloth', enamel],
        [0.184, 0.062, 'glow', gold],
        [0.186, 0, 'wood', walnut],
      ])
      const quill = (u, v) => p(-2.12 - v * 0.42 + u, 1.37 + v + 0.42 * u, -6.46)
      for (const side of sides) {
        const edges = [0.004, 0.067, 0.098, 0.101, 0.083, 0.064, 0.025, 0.006]
        for (let i = 0; i < edges.length - 1; i++) {
          const h = 0.065 + i * 0.077
          panel(
            'cloth',
            side === 1 ? 0xfff0cd : 0xe9b884,
            quill(0, h),
            quill(side * edges[i], h + 0.012),
            quill(side * edges[i + 1] * 0.94, h + 0.11),
            quill(0, h + 0.077),
          )
        }
      }
      panel(
        'glow',
        bright,
        quill(-0.009, 0),
        quill(0.009, 0),
        quill(0.006, 0.51),
        quill(-0.006, 0.51),
      )
    }
  }
  // Gather each half-curtain at its tie. Pleats carry through to the hem,
  // where the hanging linen flares again over the window sill.
  function curtains(side) {
    for (const windowZ of [-2.31, -6.63]) {
      const frame = (x, y, t) => p(side * (w / 2 - t), y, windowZ + side * x)
      block(frame, 'wood', walnut, 0, 3.09, 0.31, 2.22, 0.095, 0.14)
      for (const sign of sides) {
        const folds = low ? 4 : 8
        const at = (i, y, width, offset) =>
          frame(sign * (offset + (width * i) / folds), y, 0.414 + (i % 2 ? 0.075 : -0.028))
        for (let i = 0; i < folds; i++) {
          const tint = i % 2 ? 0x782938 : 0xab3647
          const top = (j) => at(j, 3.15, 0.65, 0.374)
          const waist = (j) => at(j, 2.03, 0.184, 0.748)
          const hem = (j) => at(j, 1.18 + 0.05 * (j % 2), 0.437, 0.565)
          panel('cloth', tint, top(i), top(i + 1), waist(i + 1), waist(i))
          panel('cloth', tint, waist(i), waist(i + 1), hem(i + 1), hem(i))
        }
        block(frame, 'brass', gold, sign * 0.83, 1.99, 0.429, 0.226, 0.073, 0.145)
        const tie = (u, v) => frame(sign * 0.83 + u, 2.026 + v, 0.51)
        panel('glow', gold, tie(-0.11, -0.02), tie(0.11, -0.02), tie(0.11, 0.02), tie(-0.11, 0.02))
        panel('glow', bright, tie(-0.031, 0), tie(0, -0.065), tie(0.031, 0), tie(0, 0.065))
      }
    }
  }

  function diningTable(table) {
    block(p, 'cloth', 0x85303a, table, 0.99, -2.3, 0.66, 0.008, 2.38)
    for (const sign of sides) {
      const x = table + sign * 0.26
      const end = (u, h) => p(table + u, h, -2.3 + sign * 1.193)
      panel(
        'cloth',
        0x85303a,
        end(-0.33, 0.998),
        end(0.33, 0.998),
        end(0.33, 0.713),
        end(-0.33, 0.713),
      )
      panel('cloth', 0x85303a, end(-0.33, 0.713), end(0.33, 0.713), end(0, 0.56))
      panel(
        'glow',
        gold,
        p(x - 0.01, 0.999, -1.115),
        p(x + 0.01, 0.999, -1.115),
        p(x + 0.01, 0.999, -3.485),
        p(x - 0.01, 0.999, -3.485),
      )
    }
    // Labels sit below even the shortest bottle's shoulder and face both benches.
    for (let i = 0; i < 3; i++) {
      const at = (u, v, y = 1.002) => p(table + 0.19 * (i - 1) + u, y, -2 + i * 0.34 + v)
      lathe(...at(0, 0), 6, [
        [0.046, 0.099],
        [0.13, 0.102, 'wood', 0xe7bb7a],
      ])
      for (const s of sides) {
        const sticker = (u, v) => at(0.104 * s, s * u, 1.09 + v)
        panel(
          'cloth',
          walnut,
          sticker(0, -0.036),
          sticker(-0.026, 0),
          sticker(0, 0.036),
          sticker(0.026, 0),
        )
      }
      if (!low) {
        // Octagonal coasters beneath the drinks.
        for (let k = 0; k < 8; k++) {
          const rim = (j) => at(0.128 * cos((j * PI) / 4), 0.128 * sin((j * PI) / 4))
          panel('wood', walnut, at(0, 0), rim(k + 1), rim(k))
        }
      }
    }
    // A candle on a brass saucer. The flame uses the lamp batch.
    lathe(...p(table, 1, -2.958), low ? 6 : 10, [
      [0, 0.14],
      [0.05, 0.173, 'brass', gold],
      [0.026, 0.07, 'glow', gold],
      [0.24, 0.062, 'glow', bright],
      [0.25, 0.016, 'wood', walnut],
      [0.31, 0.04, 'glow', 0xff932b],
      [0.425, 0, 'glow', 0xffefb3],
    ])
  }

  cabinet()
  counter()
  register()
  for (const side of sides) {
    curtains(side)
    diningTable(side * 3.6)
  }
}
