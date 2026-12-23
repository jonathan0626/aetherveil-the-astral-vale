import * as T from 'three'
import { workshop } from './frontiers.js'
import { prng } from './valley.js'

const basalt = 0x343049,
  limestone = 0xc7bbcb,
  brass = 0xb58855,
  pearl = 0xffdcac
const lilac = 0xbe92ff
const pi = Math.PI
// A real keystone span with open sky between the intrados and the floating moon.
function voussoir(span, depth, low) {
  const s = new T.Shape()
  s.absarc(0, 0, 6.42, -span, span, false)
  s.absarc(0, 0, 5.02, span, -span, true)
  s.closePath()
  return new T.ExtrudeGeometry(s, {
    depth,
    steps: 1,
    curveSegments: low ? 2 : 4,
    bevelThickness: 0.055,
    bevelSize: 0.04,
    bevelSegments: 1,
  })
}

function moon() {
  const s = new T.Shape()
  s.moveTo(1.2, 1.69)
  s.bezierCurveTo(-1.42, 2.94, -3.52, -0.4, -1.12, -1.91)
  s.bezierCurveTo(-0.13, -2.57, 1.46, -2.2, 1.98, -0.69)
  s.bezierCurveTo(-0.6, -2.12, -1.49, 1.24, 1.2, 1.69)
  return new T.ExtrudeGeometry(s, {
    depth: 0.2,
    curveSegments: 12,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  })
}

export function vesperArch(site, low, texture, glow) {
  const {
    stone,
    light,
    filigree,
    rotor,
    form,
    block,
    column,
    gem,
    spike,
    rock,
    ring,
    branch,
    solid,
    ground,
    bake,
  } = workshop(site, low, texture, glow)
  const rng = prng(40132)
  const z = -13
  const blockCount = 17
  const span = pi / blockCount
  const wedge = voussoir(span * 0.462, 1.8, low)
  for (let i = 0; i < blockCount; i++) {
    const a = (i + 0.5) * span
    const key = i === 8
    const r = key ? 1.08 : 1
    form(
      stone,
      wedge,
      key ? brass : i % 2 ? limestone : 0x988eaa,
      0,
      4,
      z - (key ? 1.14 : 0.9),
      r,
      r,
      key ? 1.27 : 1,
      0,
      0,
      a,
    )
    const x = 5.73 * Math.cos(a),
      y = 4 + 5.73 * Math.sin(a)
    form(filigree, gem, basalt, x, y, z + 1.04, 0.32, 0.46, 0.11, 0, 0, a - pi * 0.5)
    form(
      light,
      gem,
      key ? pearl : lilac,
      x,
      y,
      z + 1.21,
      0.095,
      key ? 0.63 : 0.2,
      0.09,
      0,
      0,
      a - pi * 0.5,
    )
    solid(x, z, 1.01, y + 1, y - 1)
  }
  // The two orbit tracers sit behind the masonry. They read from the trail
  // even with the close-range engravings culled.
  for (const radius of [3.22, 3.58]) form(stone, ring, brass, 0, 5.6, z - 0.55, radius)
  form(rotor, moon(), 0xe7b8ff, 0.03, 0.1, 0, 1, 1, 1, 0, 0, 0.28)
  form(rotor, gem, pearl, 0.87, 0.34, 0.08, 0.23, 0.76, 0.2)
  form(rotor, gem, pearl, 0.87, 0.34, 0.08, 0.64, 0.13, 0.13)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    form(
      rotor,
      gem,
      i % 2 ? lilac : pearl,
      3.4 * Math.sin(a),
      3.4 * Math.cos(a),
      -0.32,
      0.105,
      i % 2 ? 0.21 : 0.43,
      0.105,
      0,
      0,
      -a,
    )
  }
  for (const side of [-1, 1]) {
    const x = side * 5.72
    form(stone, column, basalt, x, 1.94, z, 1.07, 4, 1.07)
    solid(x, z, 1.3, 4.2)
    for (const [y, r, h, c] of [
      [0.23, 1.43, 0.53, basalt],
      [0.61, 1.28, 0.21, limestone],
      [0.83, 1.15, 0.22, brass],
      [3.53, 1.13, 0.14, brass],
      [3.78, 1.28, 0.37, limestone],
    ])
      form(stone, column, c, x, y, z, r, h, r)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      form(
        filigree,
        column,
        brass,
        x + Math.sin(a) * 1.02,
        2.2,
        z + Math.cos(a) * 1.02,
        0.076,
        2.54,
        0.076,
      )
    }
    for (let i = 0; i < 4; i++) {
      const px = side * (8.4 + i * 2.48),
        pz = z + 1.3 - i * 1.88
      const h = [4.9, 7.2, 5.5, 3][i]
      form(stone, column, basalt, px, h * 0.5 - 0.2, pz, 1.48, h + 0.4, 1.48)
      form(stone, column, brass, px, h - 0.38, pz, 1.55, 0.18, 1.55)
      form(stone, spike, 0x59506b, px, h + 0.8, pz, 1.5, 1.72, 1.5)
      solid(px, pz, 1.5, h + 1.65)
      if (i === 1) form(light, gem, lilac, px, h + 2.3, pz, 0.24, 0.78, 0.24)
    }
    // Broken low garden walls open onto the east path and the arrival pad.
    for (const [px, pz, h] of [
      [4.8, -7, 1.16],
      [6.8, -4.8, 1.42],
      [8.9, -3, 2.2],
      [9.8, -0.5, 1.24],
      [14.3, -6, 2.6],
      [16.5, -8.6, 1.7],
    ]) {
      const cx = side * px,
        base = ground(cx, pz)
      form(stone, rock, 0x675a78, cx, base + 0.17, pz, 1.65, h * 0.62, 1.4, 0.13, rng() * pi)
      solid(cx, pz, 1.31, base + h * 0.7)
      for (let i = -1; i <= 1; i++) {
        const a = i * 0.39
        form(
          filigree,
          gem,
          0x765ba4,
          cx + a,
          base + h * 0.6,
          pz,
          0.37,
          h * (i ? 0.72 : 1.07),
          0.4,
          0,
          0.45,
          -a,
        )
        form(
          light,
          gem,
          lilac,
          cx + a * 1.6,
          base + h * (i ? 0.97 : 1.27),
          pz + 0.19,
          0.086,
          0.29,
          0.074,
          0,
          0,
          -a,
        )
      }
    }
    for (let j = 0; j < (low ? 24 : 64); j++) {
      const px = side * (3.4 + rng() * 17),
        pz = -1 - rng() * 17
      const py = ground(px, pz)
      for (let i = -1; i <= 1; i++) {
        const dx = i * 0.23,
          h = 0.32 + rng() * 0.49
        branch(filigree, 0x657077, [px, py - 0.08, pz], [px + dx, py + h, pz], 0.055)
        form(
          filigree,
          gem,
          i ? 0xaa79bc : 0xf3beff,
          px + dx,
          py + h,
          pz,
          0.067,
          0.18,
          0.065,
          0,
          0,
          -dx,
        )
      }
    }
  }
  for (let i = 0; i < 7; i++) {
    const pz = -2 - i * 1.52
    form(stone, block, i % 2 ? 0x9585a1 : 0x867a94, 0, 0.01, pz, 4.55, 0.1, 1.42)
    form(filigree, block, brass, 0, 0.072, pz, 0.45, 0.024, 0.45, 0, pi / 4)
  }
  return bake()
}
