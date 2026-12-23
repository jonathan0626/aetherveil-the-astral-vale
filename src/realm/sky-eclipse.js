// Two dark sickles suspended beside an astrolabe. The iris stays in an
// open circle of sky, separate from the metalwork in every wing pose.
const gold = 0xe9af60
const onyx = 0x231d3c
const lapis = 0x615399
const light = 0xffdf9a
const tau = Math.PI * 2
const { sin, cos } = Math

// A cast band with a chamfered lip and a polished leading edge.
function band(a, radius, depth, width, metal, motion = 0, finish = 0) {
  const n = a.low ? 36 : 64
  const section = [
    [-1, 0],
    [-0.71, 0.36],
    [0.48, 0.31],
    [1, 0],
    [0, -0.63],
  ]
  const base = a.count()
  for (let i = 0; i < n; i++) {
    const t = (i * tau) / n
    for (const [j, [dx, dz]] of section.entries()) {
      const r = radius + width * dx
      const k = a.vertex(
        r * cos(t),
        r * sin(t),
        depth + width * dz,
        j === 1 ? light : metal,
        motion,
        finish,
        j === 4 ? 0.55 : 0.95,
      )
      const next = base + ((i + 1) % n) * 5 + j
      const step = j === 4 ? -4 : 1
      a.tri(k, k + step, next)
      a.tri(k + step, next + step, next)
    }
  }
}

function lid(a, side) {
  const segments = a.low ? 12 : 22
  const rows = a.low ? 4 : 7
  for (let i = 0; i <= segments; i++) {
    const u = i / segments,
      theta = (u - 0.5) * Math.PI * 0.96
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const phi = 0.69 + v * 1.59 + 0.105 * cos(2 * theta)
      const r = 0.936 + 0.036 * sin(v * Math.PI)
      const k = a.vertex(
        r * sin(theta),
        r * cos(theta) * sin(phi) * side,
        r * cos(theta) * cos(phi),
        j === 0 ? gold : j === 1 ? lapis : onyx,
        7,
        0,
        0.92 - 0.26 * v,
      )
      if (i && j) {
        a.tri(k - rows - 2, k - 1, k)
        a.tri(k - rows - 2, k, k - rows - 1)
      }
    }
  }
}

// Bent airfoils, inlaid across their bevel instead of overlaid strips.
function pinion(a, boss, lower) {
  const count = a.low ? 12 : 20
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      s = 1 - t
    const rise = lower ? -0.83 : boss ? 1.78 : 1.31
    const x = 1.221 + s * t * 1.48 + t * t * (lower ? 1.24 : 1.72)
    const y = (lower ? -0.25 : 0.08) * s * s + s * t * (lower ? -0.84 : -0.34) + rise * t * t
    const z = -0.056 - sin(Math.PI * t) * 0.36 - t * 0.34
    const width = 0.056 * s + sin(t * Math.PI) ** 0.7 * (lower ? 0.212 : 0.342) + 0.006
    const slope = 2 * s * (lower ? -0.17 : -0.25) + 2 * t * (rise + (lower ? 0.42 : 0.17))
    const horizontal = 1.48 * (s - t) + 2 * t * (lower ? 1.24 : 1.72)
    const d = width / Math.hypot(slope, horizontal)
    const root = a.count()
    const profile = [
      [-1, 0, gold],
      [-0.85, 0.32, light],
      [-0.725, 0.325, onyx],
      [0.03, 0.51, lapis],
      [0.71, 0.28, onyx],
      [1, 0, 0xb89aff],
      [0.35, -0.43, onyx],
      [-0.62, -0.42, lapis],
    ]
    for (const [j, [w, h, pigment]] of profile.entries()) {
      a.vertex(
        x - slope * d * w,
        y + horizontal * d * w,
        z + h * width,
        pigment,
        10,
        14,
        0.97 - 0.25 * t,
        t,
        Math.min(1, 0.5 + 0.5 * w),
      )
      if (i) a.seam(root, j, profile.length)
    }
  }
}

export function eclipse(a, boss) {
  const { low, sweep, pair } = a
  const n = low ? 14 : 20
  const eye = []
  for (let i = 0; i <= n; i++) {
    const t = (i * Math.PI) / n
    eye.push([0, 0, -0.89 * cos(t), i === n ? 0 : 0.89 * sin(t)])
  }
  sweep(onyx, eye, 0, 1, low ? 22 : 32)
  for (const side of [-1, 1]) lid(a, side)
  band(a, 1.055, -0.035, 0.058, gold)
  if (boss) {
    band(a, 1.41, -0.54, 0.024, 0x8157bf, 2, 2)
    const petals = 6
    for (let i = 0; i < petals; i++) {
      const t = (tau * i) / petals
      a.jewel(gold, 1.412 * sin(t), 1.412 * cos(t), -0.534, 0.068, 0.141, 0.064, -t, false, 2)
    }
  }
  pair(() => {
    pinion(a, boss, false)
    pinion(a, boss, true)
    sweep(
      gold,
      [
        [0, -1.69, 0.15, 0],
        [0.18, -1.25, 0.183, 0.091],
        [0.54, -0.914, 0.35, 0.114],
        [0.79, -0.687, 0.32, 0.076],
        [0.936, -0.389, 0.25, 0],
      ],
      0,
      0,
    )
    sweep(
      gold,
      [
        [0.079, 1.07, -0.03, 0],
        [0.339, 0.998, 0.052, 0.108],
        [0.597, 1.12, 0.089, 0.113],
        [0.765, 1.342, 0.04, 0.075],
        [0.873, boss ? 1.788 : 1.495, -0.056, 0],
      ],
      0,
      0,
    )
  })
  a.jewel(onyx, 0, -1.247, 0.168, 0.248, 0.613, 0.163, 0, false)
  a.jewel(0xdca1ff, 0, -1.23, 0.32, 0.09, 0.285, 0.052, 0, true)
  if (boss) {
    a.jewel(gold, 0, 1.396, 0.116, 0.146, 0.412, 0.102)
    a.jewel(0xf4c4ff, 0, 1.404, 0.225, 0.075, 0.226, 0.046, 0, true)
  }
}
