import * as T from 'three'
import { prng } from './valley.js'

const { sin, cos, PI } = Math
const midnight = 0x1b2741,
  enamel = 0x125764,
  brass = 0xda9650,
  gilt = 0xffd977,
  granite = 0x656780,
  verdigris = 0x318e8a,
  moon = 0x30beff,
  amber = 0xff961c

function meridian(k) {
  const { detail, put, box, gem } = k
  const tile = new T.CircleGeometry(1, 4).rotateX(-PI / 2)
  // Pierced compass rose, aligned with the north-south sight line.
  put(detail, k.paving, granite, 0, -0.103, 0.14, 14.11, 0.264, 9.71)
  put(detail, box, midnight, 0, -0.105, 12.79, 9.79, 0.259, 20.37)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const z = 5.18 + i * 1.528
      put(detail, box, i % 2 ? 0x3f516b : 0x3d4d67, s * 1.74, -0.05, z, 3.411, 0.183, 1.492)
      put(detail, box, i % 2 ? 0x45657a : 0x407288, s * 4.26, -0.047, z, 1.086, 0.178, 1.492)
      put(detail, tile, gilt, s * 4.26, 0.054, z, 0.154, 1, 0.359)
    }
    for (const x of [3.58, 4.85]) put(detail, box, brass, s * x, 0.049, 13.46, 0.061, 0.029, 18.31)
  }
  for (const [r, h, c] of [
    [5.82, 0.052, midnight],
    [5.64, 0.059, brass],
    [5.55, 0.063, 0x264559],
    [4.41, 0.069, brass],
    [4.32, 0.079, 0x2f4763],
    [2.09, 0.083, enamel],
  ]) {
    put(detail, k.circle, c, 0, h, 0, r, r, r, 0, 0, -PI / 2)
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24
    const radial = (r, h, c, w, d) => put(detail, tile, c, r * sin(a), h, r * cos(a), w, 1, d, 0, a)
    radial(5.07, 0.082, i % 3 ? brass : gilt, i % 3 ? 0.041 : 0.163, i % 3 ? 0.189 : 0.433)
    if (i % 3) continue
    radial(2.78, 0.098, i % 6 ? verdigris : brass, i % 6 ? 0.29 : 0.44, i % 6 ? 0.86 : 1.43)
    if (!(i % 6)) radial(2.74, 0.107, midnight, 0.265, 1.084)
  }
  for (let i = 0; i < 10; i++) {
    const z = 6.68 + i * 1.55
    put(detail, gem, i % 3 ? brass : gilt, 0, 0.053, z, 0.14, 0.021, i % 3 ? 0.219 : 0.45)
  }
}

// Turned bases and the corresponding floor lines lead to one another.
// The narrowest path through the court remains free of raised geometry.
function instrument(k, side) {
  const { detail, shell, lit, put, turn, gem, torus, solid, rod, ball } = k
  const x = side * 10,
    z = side ? 3 : 0
  const tint = side < 0 ? moon : side ? amber : 0xffc76e
  const channel = side < 0 ? 0 : side ? 1 : 2
  const batch = k.aligned[channel]
  const top = side ? 1.13 : 1.02
  solid(x, z, 0.9, side ? 2.47 : 2.19)
  const profile = [
    [1.104, 0.008],
    [1.104, 0.178],
    [0.907, 0.25],
    [0.82, 0.373],
    [0.581, 0.42],
    [0.511, 0.73],
    [0.732, 0.924],
    [0.87, 0.952],
    [0.874, 1.046],
    [0.702, 1.142],
    [0.015, 1.142],
  ]
  put(shell, turn(profile, 12), midnight, x, 0, z, 1, top, 1)
  const band = new T.CylinderGeometry(1, 1, 1, 12, 1, true)
  for (const [h, r] of [
    [0.19, 1.093],
    [0.383, 0.83],
    [0.712, 0.568],
    [1.023, 0.884],
    [1.149, 0.722],
  ]) {
    put(detail, band, brass, x, h * top, z, r, 0.046, r)
  }
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    put(
      detail,
      gem,
      brass,
      x + 0.582 * sin(a),
      0.568 * top,
      z + 0.582 * cos(a),
      0.091,
      0.224,
      0.126,
      0,
      a,
    )
    put(
      lit,
      gem,
      tint,
      x + 0.873 * sin(a),
      0.993 * top,
      z + 0.873 * cos(a),
      0.066,
      0.049,
      0.034,
      0,
      a,
    )
    put(
      detail,
      gem,
      gilt,
      x + 0.583 * sin(a),
      1.155 * top,
      z + 0.583 * cos(a),
      0.038,
      0.026,
      0.127,
      0,
      a,
    )
  }
  const y = side ? 2.094 : 1.91
  // Opposing gilded arcs form balancing forks around each prism.
  put(shell, torus, brass, x, y, z, 0.857, 0.857, 0.857, 0, -side * 0.37)
  for (const s of [-1, 1]) {
    const u = x + s * 0.842 * cos(side * 0.37),
      v = z + s * 0.842 * sin(side * 0.37)
    rod(detail, gilt, [x + 0.45 * s, 1.114 * top, z], [u, y, v], 0.047)
    put(detail, k.rock, brass, u, y, v, 0.104)
    put(detail, gem, gilt, u, y, v, 0.233, 0.055, 0.054, 0, -side * 0.37)
  }
  put(lit, gem, tint, x, y + 0.861, z, 0.082, 0.184, 0.084)
  put(detail, gem, gilt, x, y + 0.866, z, 0.161, 0.038, 0.038)
  if (side) {
    put(detail, k.prism, side < 0 ? 0x176499 : 0xcb671d, x, y, z, 0.355, 0.604, 0.355)
    put(lit, gem, tint, x, y, z + 0.301, 0.085, 0.207, 0.058)
    put(detail, torus, gilt, x, y, z, 0.443, 0.443, 0.443, 0, 0.5, 0.96)
    for (const y0 of [y - 0.582, y + 0.582]) put(detail, gem, brass, x, y0, z, 0.126, 0.146, 0.124)
    put(batch, k.prism, side < 0 ? 0x127adc : 0xf9781e, x, y, z, 0.383, 0.618, 0.383)
    put(batch, gem, 0xc6f1ff, x, y, z + 0.394, 0.076, 0.251, 0.049)
    put(batch, gem, 0xc6f1ff, x, y, z + 0.394, 0.17, 0.065, 0.049)
    const a = PI / 2 - Math.atan2(3, 10)
    // A dashed line of light travels from each prism back to the central dial.
    for (let j = 1; j <= 8; j++) {
      const t = j / 9
      put(batch, gem, tint, x * t, 0.144, 3 * t, 0.105, 0.035, 0.485, 0, side * a)
    }
    put(batch, gem, tint, x, y + 1.46, z, 0.224, 0.508, 0.249)
    put(batch, gem, tint, x, y + 1.46, z, 0.472, 0.151, 0.116)
  } else {
    put(detail, ball, enamel, x, y, z, 0.337)
    put(detail, torus, gilt, x, y, z, 0.351, 0.351, 0.351, 0.5, 0.36, 1.03)
    put(batch, ball, 0x1b8caf, x, y, z, 0.356)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      put(
        batch,
        gem,
        i % 2 ? moon : amber,
        1.47 * sin(a),
        0.144,
        1.47 * cos(a),
        0.114,
        0.035,
        0.366,
        0,
        a,
      )
    }
  }
  put(batch, torus, tint, x, y, z, 0.915, 0.915, 0.915, 0, -side * 0.37)
  put(batch, torus, tint, x, 0.166, z, 1.184, 1.184, 1.184, 0, 0, PI / 2)
  k.flares.push([x, y, z + 0.38, 2.65, channel + 1])
}

function flowers(k, random, x, z, amount, radius, h) {
  const { detail, lit, put, gem, rock } = k
  for (let i = 0; i < amount; i++) {
    const a = i * 2.399,
      r = radius * Math.sqrt((i + 0.4) / amount)
    const u = x + r * cos(a),
      v = z + r * sin(a)
    const top = h + 0.24 + random() * 0.32
    put(
      detail,
      k.low ? gem : rock,
      i % 2 ? 0x186567 : 0x1b4855,
      u,
      h + 0.13,
      v,
      0.624,
      0.266 + random() * 0.149,
      0.548,
    )
    if (k.low && i % 2) continue
    for (let j = 0; j < 5; j++) {
      const b = (j * 2 * PI) / 5 + i
      const blue = i % 3 ? 0x4eaada : 0x9e84f1
      put(
        detail,
        petal,
        j % 2 ? blue : 0x81cafa,
        u + 0.124 * sin(b),
        top,
        v + 0.124 * cos(b),
        0.104,
        0.219,
        0.116,
        0,
        b,
        0.816,
      )
    }
    put(lit, gem, i % 3 ? moon : 0xc4abff, u, top + 0.059, v, 0.106, 0.169, 0.106)
  }
}

const petal = new T.BufferGeometry()
petal.setAttribute(
  'position',
  new T.Float32BufferAttribute([0, -1, 0, 1, 0.22, 0, 0, 1, 0.24, -1, 0.22, 0, 0, 0.09, -0.42], 3),
)
petal.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4])
petal.computeVertexNormals()

function terraces(k) {
  const random = prng(4162)
  const { shell, detail, lit, put, gem, pipe, small, solid, ball, torus } = k
  for (const s of [-1, 1]) {
    for (const [u, z, r, h, count] of [
      [16.44, -3.61, 3.59, 1.95, 21],
      [16.52, 4.99, 2.65, 0.74, 15],
      [8.24, 15.96, 2.68, 0.63, 18],
      [9.06, 20.64, 1.87, 0.34, 11],
    ]) {
      const x = u * s
      put(shell, pipe, granite, x, h * 0.45, z, r, h * 1.1, r)
      solid(x, z, r, h + 0.198)
      put(detail, pipe, midnight, x, h - 0.12, z, r + 0.097, 0.218, r + 0.097)
      put(detail, pipe, brass, x, h - 0.017, z, r + 0.116, 0.076, r + 0.116)
      flowers(k, random, x, z, count, r - 0.383, h)
    }
    // The moon lanterns are kept well below the glide path.
    for (const z of [12.87, 19.44]) {
      const x = (z < 14 ? 8.12 : 6.23) * s
      solid(x, z, 0.37, 3.21)
      put(shell, small, midnight, x, 0.331, z, 0.434, 0.798, 0.434)
      put(shell, small, brass, x, 1.28, z, 0.106, 1.77, 0.106)
      put(detail, small, brass, x, 0.748, z, 0.463, 0.08, 0.463)
      put(detail, gem, enamel, x, 1.285, z, 0.252, 0.641, 0.252)
      put(shell, torus, brass, x, 2.493, z, 0.526)
      put(lit, ball, 0xffc76e, x, 2.489, z, 0.273, 0.331, 0.273)
      put(lit, gem, moon, x, 3.057, z, 0.099, 0.266, 0.099)
      k.flares.push([x, 2.49, z, 2.46, 0])
    }
    // Lamp pennants echo the pale and golden prisms.
    const x = s * 14.92,
      z = -2.6
    solid(x, z, 0.134, 10.19)
    put(shell, small, brass, x, 6.01, z, 0.098, 8.223, 0.098)
    put(lit, gem, moon, x, 10.194, z, 0.217, 0.624, 0.216)
    put(shell, k.box, gilt, x, 9.572, z + 0.39, 2.446, 0.122, 0.122)
    put(shell, k.box, brass, x, 9.572, z + 0.21, 0.15, 0.15, 0.52)
    const veil = new T.PlaneGeometry(1.97, 5.27, 6, 6)
    const p = veil.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        h = p.getY(i)
      p.setXYZ(
        i,
        u + (2.635 - h) * 0.056 * s,
        h - (0.73 * (1 - Math.abs(u)) * (2.635 - h)) / 5.27,
        0.23 * cos(u * 5) + 0.15 * sin(h),
      )
    }
    veil.computeVertexNormals()
    put(shell, veil, s < 0 ? 0x3353ac : 0xb45731, x, 6.949, z + 0.4, 1)
    put(detail, torus, gilt, x, 7.52, z + 0.821, 0.622)
    put(lit, gem, s < 0 ? moon : amber, x, 7.52, z + 0.842, 0.171, 0.975, 0.133)
    put(lit, gem, s < 0 ? moon : amber, x, 7.52, z + 0.842, 0.747, 0.143, 0.103)
  }
}

export function courtyard(k) {
  meridian(k)
  for (const s of [-1, 0, 1]) instrument(k, s)
  terraces(k)
}
