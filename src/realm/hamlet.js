import { festival } from './market-festival.js'
import * as T from 'three'
import { frame, masonry } from './citadel-mesh.js'
import { hamletFinishes } from './hamlet-finishes.js'
import { lightMarket } from './hamlet-light.js'
import { stockStall } from './market-props.js'
import { stalls } from './market-stalls.js'
import { prng } from './valley.js'

const pi = Math.PI
const timber = 0x784537,
  dark = 0x492c31,
  gold = 0xf9bc60,
  bone = 0xfae2b9
const slate = [0x3c637c, 0xa85440, 0x46716e, 0x594975, 0x903f46]
const bottles = [0x71ffca, 0xe68dff, 0xffac4e, 0x55eaff]

export function hamlet(scene, texture, site, low) {
  const root = new T.Group()
  root.position.set(site.x, site.y, site.z)
  root.name = 'Lantern market'
  scene.add(root)
  const materials = hamletFinishes(low)
  const lighting = lightMarket(materials, site, low)
  const { panel, block, lathe, build } = masonry(materials)
  const solids = [],
    lintels = [],
    lights = [],
    random = prng(602)
  const ground = frame(0, 0, 0)
  const solid = ([x, y, z], r, h) =>
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + y + h })
  function box(p, x, z, w, d, y, h) {
    const [a, , b] = p(x, 0, z)
    const swap = Math.abs(p(1, 0, 0)[2] - p(0, 0, 0)[2]) > 0.5
    lintels.push({
      x: a + site.x,
      z: b + site.z,
      w: swap ? d : w,
      d: swap ? w : d,
      bottom: site.y + y,
      top: site.y + h,
    })
  }

  // Exposed braces and rafters are solid on all sides.
  function beam(a, b, w, color = dark, mat = 'wood') {
    const n = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).normalize()
    const u = n.clone().cross(new T.Vector3(0, 0, 1))
    if (u.lengthSq() < 0.00001) u.set(1, 0, 0)
    u.normalize().multiplyScalar(w * 0.5)
    const v = n.clone().cross(u)
    const end = (p) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => new T.Vector3(...p).addScaledVector(u, i).addScaledVector(v, j).toArray())
    const start = end(a),
      finish = end(b)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      panel(mat, color, start[i], start[j], finish[j], finish[i], 0.18, 0.89)
    }
  }

  function lamp([x, y, z], size = 1) {
    const u = size
    lathe(x, y, z, 6, [
      [-0.42 * u, 0],
      [-0.21 * u, 0.18 * u, 'brass', gold],
      [-0.15 * u, 0.16 * u, 'wood', dark],
      [0.21 * u, 0.21 * u, 'glow', 0xffd489, 2],
      [0.26 * u, 0.254 * u, 'brass', gold],
      [0.39 * u, 0.062 * u, 'wood', dark],
      [0.43 * u, 0, 'brass', gold],
    ])
    lights.push(x, y, z)
    lighting.add([x, y, z], size)
  }

  function window(p, x, y, z, w, h, shutters = false) {
    const v = random() < 0.14 ? 0.23 : 1.48
    lighting.add(p(x, y + h * 0.5, z + 0.14), v * 0.61, true)
    panel(
      'panes',
      0xfff2df,
      p(x - w / 2, y, z),
      p(x + w / 2, y, z),
      p(x + w / 2, y + h, z),
      p(x - w / 2, y + h, z),
      1,
      1,
      v,
      v,
    )
    for (const s of [-1, 1]) {
      block(p, 'wood', dark, x + (s * (w + 0.09)) / 2, y, z - 0.03, 0.102, h, 0.14)
      if (shutters) {
        const u = x + s * (w * 0.5 + 0.26)
        block(p, 'wood', 0x496669, u, y, z, 0.31, h, 0.075)
        for (const b of [0.18, h - 0.29])
          block(p, 'wood', timber, u, y + b, z + 0.045, 0.33, 0.1, 0.051)
      }
    }
    block(p, 'wood', timber, x, y - 0.13, z, w + 0.44, 0.14, 0.34)
    block(p, 'wood', dark, x, y + h, z, w + 0.38, 0.14, 0.23)
    if (shutters) {
      block(p, 'wood', timber, x, y - 0.32, z + 0.19, w + 0.33, 0.27, 0.39, w + 0.42, 0.46)
      block(p, 'brass', gold, x, y - 0.21, z + 0.19, w + 0.44, 0.038, 0.49)
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39
        const u = x + 0.082 * (i - 7.5),
          b = y - 0.18,
          d = z + 0.27
        const v = u + 0.17 * Math.sin(a),
          h = b + 0.23 + 0.11 * Math.cos(3 * a),
          tip = d + 0.23 * Math.cos(a)
        panel(
          'cloth',
          i % 2 ? 0x80aa68 : 0x357559,
          p(u, b, d),
          p(u + 0.083, b + 0.11, d),
          p(v, h, tip),
        )
        if (i % 3 === 0) {
          const petal = i % 2 ? 0xffacb4 : 0xfcd063
          panel(
            'cloth',
            petal,
            p(v, h - 0.088, tip),
            p(v + 0.101, h, tip + 0.072),
            p(v, h + 0.077, tip),
            p(v - 0.081, h, tip + 0.072),
          )
        }
      }
    }
  }

  function bottle(p, x, y, z, i) {
    const [u, v, w] = p(x, y, z),
      k = 0.72 + random() * 0.61
    lathe(u, v, w, 6, [
      [0, 0.095],
      [0.21 * k, 0.102, 'glow', bottles[i % 4], 0.76],
      [0.28 * k, 0.044, 'glow', bottles[i % 4]],
      [0.41 * k, 0.043, 'brass', gold],
      [0.42 * k, 0, 'wood', timber],
    ])
  }

  function cask(p, x, z) {
    const [a, , b] = p(x, 0, z)
    lathe(a, 0.04, b, 10, [
      [0, 0.41],
      [0.16, 0.46, 'wood', timber],
      [0.24, 0.48, 'brass', gold],
      [0.58, 0.51, 'wood', timber],
      [0.92, 0.48, 'wood', timber],
      [1, 0.48, 'brass', gold],
      [1.16, 0.415, 'wood', timber],
      [1.17, 0, 'wood', dark],
    ])
    solid([a, 0, b], 0.48, 1.2)
    lighting.occlude(a, b, 0.69, 0.69)
  }

  function inn(p, w, d) {
    block(p, 'wood', timber, 0, 0, -d / 2, w, 0.067, d)
    block(p, 'wood', 0xc98951, 0, 3.93, -d / 2, w, 0.08, d)
    for (const side of [-1, 1]) block(p, 'brass', gold, side * 1.33, 0.067, -3, 0.041, 0.014, 6)
    block(p, 'cloth', 0x833441, 0, 0.068, -3, 2.53, 0.018, 6)
    for (const x of [-2, -1, 0, 1, 2]) {
      block(p, 'wood', 0xb47145, x, 0.21, -5.97, 0.73, 0.49, 0.071)
      block(p, 'brass', gold, x, 0.24, -5.928, 0.036, 0.43, 0.031)
    }
    for (const side of [-1, 1]) {
      block(p, 'stone', bone, (side * w) / 2, 0, -d / 2, 0.29, 4, d)
      for (const z of [-2.31, -6.63]) {
        window((u, h, t) => p(side * (w / 2 - t), h, z + side * u), 0, 1.32, 0.185, 1.48, 1.69)
      }
      block(p, 'stone', bone, side * (w / 4 + 0.88), 0, 0, w / 2 - 1.76, 4, 0.29)
      box(p, (side * w) / 2, -d / 2, 0.32, d, 0, 4)
      box(p, side * (w / 4 + 0.88), 0, w / 2 - 1.76, 0.32, 0, 4)
      block(p, 'wood', dark, side * 1.76, 0, 0, 0.32, 4, 0.51)
      beam(p(side * 1.76, 2.34, 0.16), p(side * 0.58, 3.83, 0.16), 0.21)
      // Oak table with a copper foot and two long benches.
      const x = side * 3.6
      for (const dx of [-1, 0, 1]) {
        const h = dx ? 0.46 : 0.86
        for (const z of [-1.57, -3.08]) block(p, 'wood', dark, x + dx, 0, z, 0.23, h, 0.32)
        block(p, 'wood', timber, x + dx, h, -2.3, dx ? 0.53 : 1.1, 0.13, 2.38)
      }
      box(p, x, -2.3, 2.57, 2.38, 0, 1)
      for (let i = 0; i < 3; i++) bottle(p, x + 0.19 * (i - 1), 1, -2 + i * 0.34, i + 1)
      lamp(p(x, 2.6, -2.3), 1.3)
      cask(p, x, -5.7)
      cask(p, x + side * 0.82, -6.48)
    }
    block(p, 'stone', bone, 0, 0, -d, w, 4, 0.31)
    box(p, 0, -d, w, 0.32, 0, 4)
    block(p, 'wood', timber, 0, 0.06, -6.5, 5.6, 1.04, 0.99)
    block(p, 'wood', dark, 0, 1.06, -6.5, 5.91, 0.13, 1.21)
    block(p, 'brass', gold, 0, 0.84, -5.97, 5.68, 0.057, 0.092)
    box(p, 0, -6.5, 5.9, 1.15, 0, 1.19)
    for (let j = 0; j < 4; j++) {
      const y = 0.63 + 0.72 * j
      block(p, 'wood', dark, 0, y, -d + 0.39, 7, 0.124, 0.56)
      for (let i = 0; i < 17; i++)
        if (random() > 0.27) bottle(p, (i - 8) * 0.38, y + 0.13, -d + 0.48, i + j)
    }
    for (const x of [-3.47, 0, 3.47]) block(p, 'wood', timber, x, 0.37, -d + 0.46, 0.16, 3.1, 0.49)
    for (let i = -2; i <= 2; i++) {
      block(p, 'wood', dark, 0, 3.71, -4.8 + i * 1.84, w, 0.25, 0.24)
      if (i !== 0) {
        beam(p(i, 3.73, -6.32), p(i, 3.18, -6.32), 0.03, gold, 'brass')
        lamp(p(i, 2.91, -6.32), 0.86)
        bottle(p, i, 1.19, -6.48, i + 2)
      }
    }
  }

  function house(x, z, facing, w, d, h, index, open = false) {
    const p = frame(x, 0, z, (facing * pi) / 2)
    const tile = slate[index % slate.length],
      wall = [0xf2cd98, 0xeec9ac, 0xe3b886][index % 3]
    if (open) inn(p, w, d)
    const base = open ? 4 : 0
    block(p, 'stone', wall, 0, base, -d / 2, w, h - base, d)
    box(p, 0, -d / 2, w, d, base, h)
    for (const y of [open ? 4.04 : 3.72, h - 0.29]) {
      block(p, 'wood', dark, 0, y, -d / 2, w + 0.44, 0.29, d + 0.47)
      block(p, 'wood', timber, 0, y + 0.24, -d / 2, w + 0.58, 0.097, d + 0.63)
    }
    for (const side of [-1, 1]) {
      for (const u of [0, -d]) block(p, 'wood', dark, (side * w) / 2, 0, u, 0.32, h, 0.32)
      block(p, 'wood', timber, (side * w) / 2, 0, -d / 2, 0.19, h, 0.23)
      const edge = frame(...p((side * w) / 2, 0, -d / 2), ((facing + side) * pi) / 2)
      for (const i of [-1, 1]) {
        window(edge, i * d * 0.245, 1.24, 0.17, 1.19, 1.58)
        window(edge, i * d * 0.245, 4.76, 0.075, 1.09, 1.67)
      }
      window(p, side * w * 0.329, 1.18, 0.18, 1.17, 1.67, true)
      block(p, 'wood', timber, side * w * 0.21, 0, 0.074, 0.21, h, 0.23)
      beam(p(side * (w / 2 - 0.09), 4.08, 0.084), p(side * w * 0.224, h - 0.34, 0.084), 0.143)
      const back = frame(...p(0, 0, -d), (facing * pi) / 2 + pi)
      for (const y of [1.24, 4.79]) window(back, side * w * 0.259, y, 0.07, 1.23, 1.67)
      if (!open) {
        block(p, 'wood', dark, side * 1.09, 0, 0.14, 0.19, 3.03, 0.24)
        block(p, 'brass', gold, side * 1.17, 2.83, 0.31, 0.12, 0.09, 0.71)
        lamp(p(side * 1.17, 2.42, 0.64), 0.86)
      }
    }
    if (!open) {
      panel(
        'door',
        0xffffff,
        p(-1.05, 0, 0.066),
        p(1.05, 0, 0.066),
        p(1.05, 3.16, 0.066),
        p(-1.05, 3.16, 0.066),
      )
      block(p, 'wood', timber, 0, 3.06, 0.34, 2.91, 0.19, 0.95)
    } else {
      for (const i of [-1, 1]) lamp(p(i * 1.72, 2.82, 0.42))
    }
    for (let j = -1; j <= 1; j++) window(p, j * w * 0.315, 4.64, 0.207, 1.21, 1.85)
    const run = w / 2 + 0.51,
      rise = 3.58 + (index % 3) * 0.67
    if (index % 3 === 1) {
      // Four sloping faces, raised ridge and a flared bell eave.
      block(p, 'roof', tile, 0, h, -d / 2, w + 1.26, 1.02, d + 1.25, w - 0.92, d - 0.93)
      block(p, 'roof', tile, 0, h + 1.02, -d / 2, w - 0.91, rise - 1, d - 0.93, 0.47, 2.51)
      block(p, 'brass', gold, 0, h + rise, -d / 2, 0.55, 0.13, 2.68)
    } else {
      const tip = h + rise
      for (const z0 of [0, -d]) {
        const q = z0 === 0 ? 1 : -1
        panel('stone', wall, p((-q * w) / 2, h, z0), p((q * w) / 2, h, z0), p(0, tip, z0))
        block(p, 'wood', timber, 0, h, z0, 0.21, rise, 0.19)
        for (const s of [-1, 1]) {
          beam(p(s * run, h - 0.19, z0 + q * 0.51), p(0, tip, z0 + q * 0.51), 0.23)
          beam(p(s * run * 0.7, h, z0), p(0, h + rise * 0.53, z0), 0.161)
        }
      }
      window(p, 0, h + 0.44, 0.142, 1.11, 1.47)
      for (const s of [-1, 1])
        panel(
          'shingles',
          tile,
          p(s * run, h - 0.1, 0.58),
          p(s * run, h - 0.1, -d - 0.58),
          p(0, tip, -d - 0.58),
          p(0, tip, 0.58),
          d / 4,
          rise / 3,
        )
      block(p, 'brass', gold, 0, tip, -d / 2, 0.23, 0.154, d + 1.51)
    }
    for (let i = 0; i < 3; i++)
      box(p, 0, -d / 2, w + 1 - i * w * 0.3, d + 0.89, h + (rise * i) / 3, h + (rise * (i + 1)) / 3)
    const chimney = p(w * 0.273, h, -d * 0.7)
    const [cx, , cz] = chimney
    block(p, 'stone', 0xb98262, w * 0.273, h, -d * 0.7, 0.93, rise + 0.85, 1.01)
    block(p, 'stone', bone, w * 0.273, h + rise + 0.72, -d * 0.7, 1.14, 0.29, 1.18)
    lathe(cx, h + rise + 1, cz, 8, [
      [0, 0.29],
      [0.5, 0.29, 'wood', dark],
      [0.54, 0, 'wood', dark],
    ])
    solid(chimney, 0.55, rise + 1.36)
  }

  function stall(counter) {
    const { x, z, hue } = counter
    const p = frame(x, 0, z, pi / 2)
    block(p, 'wood', timber, 0, 0.03, -0.39, 4.49, 0.96, 0.88)
    block(p, 'wood', dark, 0, 0.94, -0.39, 4.63, 0.12, 1.01)
    box(p, 0, -0.39, 4.56, 0.94, 0, 1.06)
    for (const side of [-1, 1]) {
      for (const t of [-2.91, 0.05]) {
        block(p, 'wood', dark, side * 2.13, 0, t, 0.161, 3.22, 0.16)
        solid(p(side * 2.13, 0, t), 0.14, 3.22)
      }
      beam(p(side * 2.13, 3.15, -3), p(side * 2.13, 3.97, -1.58), 0.14)
      beam(p(side * 2.13, 3.97, -1.58), p(side * 2.13, 3.14, 0.39), 0.14)
      lamp(p(side * 1.91, 2.6, 0.23), 0.9)
    }
    box(p, 0, -1.42, 4.78, 3.61, 2.98, 3.93)
    for (let i = 0; i < 11; i++) {
      const x = (i - 5.5) * 0.44,
        tint = i % 2 ? bone : hue
      const edge = (u, h, d) => p(x + u, h, d)
      for (const [a, b, c, d] of [
        [3.08, 0.47, 3.99, -1.58],
        [3.99, -1.58, 3.1, -3.23],
        [2.83, 0.47, 3.1, 0.47],
      ]) {
        panel('cloth', tint, edge(0, a, b), edge(0.44, a, b), edge(0.44, c, d), edge(0, c, d))
      }
      panel('cloth', tint, edge(0.22, 2.66, 0.47), edge(0.44, 2.83, 0.47), edge(0, 2.83, 0.47))
    }
    stockStall(counter, p, { block, panel, lathe, box }, low)
    cask(p, 1.44, -1.83)
  }

  function tower(x, z, r, h, tile) {
    solid([x, 0, z], r + 0.11, h)
    solid([x, 0, z], r * 0.65, h + 3.28)
    solid([x, 0, z], r * 0.31, h + 6.13)
    lathe(x, 0, z, 12, [
      [-0.27, r + 0.15],
      [0.78, r + 0.15, 'stone', 0x928686],
      [1.02, r, 'wood', timber],
      [h - 4, r, 'stone', 0xe7c7a8],
      [h - 3.54, r * 1.1, 'wood', dark],
      [h - 3.38, r * 1.1, 'brass', gold],
      [h, r * 1.1, 'stone', bone],
      [h + 0.17, r * 1.28, 'wood', dark],
      [h + 0.32, r * 1.28, 'brass', gold],
      [h + 1.36, r * 0.82, 'roof', tile],
      [h + 1.53, r * 0.86, 'brass', gold],
      [h + 5.89, 0.31, 'roof', tile],
      [h + 6.17, 0.39, 'brass', gold],
      [h + 7.13, 0, 'brass', gold],
    ])
    for (let i = 0; i < 12; i++) {
      const p = frame(x, 0, z, (i * pi) / 6)
      window(p, 0, h - 2.89, r * 1.1 * 0.966 + 0.036, 0.81, 1.91)
      if (i % 2) window(p, 0, 2.51, r * 0.966 + 0.039, 0.92, 2.11)
      block(p, 'wood', dark, r * 0.257, 0, r * 0.966, 0.18, h - 3.91, 0.22)
    }
  }
  // East and west façades face one another across the main walk.
  block(ground, 'paving', 0xe3d5ca, 0, -0.21, 0, 11.62, 0.234, 56)
  for (const s of [-1, 1]) block(ground, 'stone', bone, s * 3.74, -0.1, 0, 0.28, 0.138, 56)
  block(ground, 'paving', 0xe0cdbb, 0, -0.23, 0, 40, 0.262, 13.92)
  for (const s of [-1, 1]) block(ground, 'paving', 0xb6adb0, s * 13.92, -0.24, 0, 3.21, 0.258, 35)
  for (const counter of stalls) stall(counter)
  tower(-20.42, 0.43, 4.33, 12.44, slate[3])
  tower(21.6, -1.41, 3.24, 11.43, slate[0])
  house(8.5, 0, -1, 11.3, 9.5, 8.14, 5, true)
  for (const side of [-1, 1]) {
    for (const z of [-1, 1]) {
      const index = (side < 0 ? 1 : 0) + (z < 0 ? 2 : 0)
      house(side * 5.65, z * 10.48, -side, 6.79, 6.81, 7.16 + 0.64 * index, index)
      house(side * 5.97, z * 19.15, -side, 7.08, 6.32, 7.41, 4 - index)
      house(side * 16, z * 10.95, -side, 7.46, 6.87, 7.83, 2 + index)
    }
  }

  for (const z of [-18.3, -9.16, 9.16, 18.3]) {
    const wire = (x) => [x, 4.73 + 0.051 * x * x, z]
    for (let i = -6; i < 6; i++) beam(wire(i), wire(i + 1), 0.036)
    for (let i = -3; i <= 3; i++) {
      const [x, y] = wire(i * 1.41)
      lamp([x, y - 0.284, z], 0.69)
      if (i === 3) continue
      // Broad forked pennants carry the colours of the stalls down the lane.
      const loom = (u, v, dz = 0) => [x + u, wire(x + u)[1] - v, z + dz]
      const tint = stalls[(i + 3) % stalls.length].hue
      panel('cloth', tint, loom(0.35, 0), loom(0.35, 0.55), loom(1.06, 0.55), loom(1.06, 0))
      for (const s of [-1, 1]) {
        const u = 0.705 + s * 0.355
        panel('cloth', tint, loom(u, 0.55), loom(u, 0.86), loom(0.705, 0.55))
        for (const dz of [-0.016, 0.016]) {
          panel(
            'cloth',
            gold,
            loom(u, 0.72, dz),
            loom(u, 0.78, dz),
            loom(0.705, 0.48, dz),
            loom(0.705, 0.42, dz),
          )
          panel(
            'cloth',
            bone,
            loom(0.705, 0.13, dz),
            loom(0.705 + s * 0.07, 0.26, dz),
            loom(0.705, 0.38, dz),
          )
        }
      }
    }
  }
  festival({ panel, block, beam, lathe, ground, solid, box, lamp, low })
  build(root)
  for (const m of root.children) m.name = m.name.replace('Citadel', 'Market')
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(lights, 3))
  const light = new T.PointsMaterial({
    map: texture,
    size: 2.37,
    color: 0xffa548,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  // Swing each halo with its lantern, without rebuilding the glow buffer.
  // At the height of the suspension cable displacement falls to zero.
  const wind = { value: 0 }
  for (const m of [materials.cloth, materials.wood, materials.brass, materials.glow, light]) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.marketTime = wind
      shader.vertexShader =
        'uniform float marketTime;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          if (abs(position.x)<4.7 && position.y>3.4 && abs(position.z)>8. && abs(position.z)<20.){
            float drop=clamp(4.73+.051*position.x*position.x-position.y,0.,.85);
            transformed.z+=drop*.21*sin(marketTime*1.7+position.x*.53+position.z*.08);
          }`,
        )
    }
  }
  lighting.build(lintels)
  root.add(new T.Points(g, light))
  return {
    solids,
    lintels,
    update(t, dusk = 0) {
      wind.value = t
      lighting.update(t, dusk)
      light.opacity = 0.66 + 0.29 * dusk + 0.045 * Math.sin(t * 3.2)
      materials.panes.color.setScalar(1 + dusk * 0.72)
      materials.glow.color.setScalar(1.18 + 0.15 * Math.sin(t * 4.6))
    },
  }
}
