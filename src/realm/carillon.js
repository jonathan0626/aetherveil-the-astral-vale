import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { sin, cos, PI } = Math
const both = [-1, 1]
const tau = PI * 2
const slate = 0x404459,
  limestone = 0xb8aec0,
  pearl = 0xfdecdb
const navy = 0x182441,
  enamel = 0x24568b,
  indigo = 0x2f3964
const gold = 0xffc865,
  brass = 0xcc8545,
  amber = 0xffb555,
  ice = 0x86eaff
const axle = 11.62,
  bellZ = -6.2
const apse = -10.8,
  aisle = 8

function workshop(site, low) {
  const solids = [],
    lintels = [],
    stone = [],
    light = [],
    mount = [],
    trim = [],
    haze = []
  const block = new T.BoxGeometry()
  const shard = new T.OctahedronGeometry()
  const post = new T.CylinderGeometry(1, 1, 1, low ? 6 : 10, 1, true)
  const glow = new T.PlaneGeometry()
  const unit = new T.Object3D()
  function put(parts, g, color, x, y, z, w = 1, h = w, d = w, roll = 0, yaw = 0, pitch = 0) {
    unit.position.set(x, y, z)
    unit.rotation.set(pitch, yaw, roll, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    parts.push({ g, color: new T.Color(color), matrix: unit.matrix.clone() })
  }
  function solid(x, z, r, top, bottom) {
    const collider = { x: site.x + x, z: site.z + z, r, top: site.y + top }
    if (bottom !== undefined) collider.bottom = site.y + bottom
    solids.push(collider)
  }
  function lintel(x, z, w, d, bottom, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w, d, bottom: site.y + bottom, top: site.y + top })
  }
  function lathe(profile, count = low ? 8 : 12) {
    return new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      count,
    )
  }
  return {
    put,
    solid,
    lintel,
    lathe,
    block,
    shard,
    post,
    glow,
    stone,
    light,
    mount,
    trim,
    haze,
    solids,
    lintels,
    low,
  }
}

// Two circular arcs meet at the keystone. Use the same cross section for the
// inner edge, the stone voussoirs and both brass reveals.
function ogive(span, rise, start, end, steps) {
  const shape = new T.Shape()
  for (const i of [start, end]) {
    const w = span + i
    const h = rise + i
    const r = (h * h + w * w) / (2 * w)
    const turn = Math.atan2(h, r - w)
    for (let j = -steps; j <= steps; j++) {
      const t = (1 - Math.abs(j) / steps) * turn
      const x = Math.sign(j) * (w - r * (1 - cos(t))) * (i === start ? 1 : -1)
      if (j === -steps && i === start) shape.moveTo(x, 0)
      else shape.lineTo(x, r * sin(t))
    }
  }
  const g = new T.ExtrudeGeometry(shape, { bevelEnabled: false, depth: 1 })
  return g.translate(0, 0, -0.5)
}

function abbey(t) {
  const { low, put, solid, lintel, lathe, block, shard, post, stone, light, mount, trim } = t
  const base = lathe([
    [1.13, -0.22],
    [1.13, 0.42],
    [0.9, 0.6],
    [0.9, 0.94],
    [0.73, 1.12],
    [0.68, 1.15],
  ])
  const capital = lathe([
    [0.65, 0],
    [0.77, 0.32],
    [0.94, 0.56],
    [0.94, 0.76],
    [1.12, 0.86],
    [1.12, 1.08],
    [0, 1.08],
  ])
  const roof = lathe([
    [0.96, 0],
    [0.96, 0.15],
    [0.64, 0.52],
    [0.33, 1.8],
    [0.02, 4.05],
  ])
  const flute = new T.CylinderGeometry(0.112, 0.159, 1, low ? 4 : 5, 1, true)
  const breakStone = new T.DodecahedronGeometry()
  function column(x, z, h, spire) {
    put(stone, base, slate, x, 0, z)
    put(stone, post, limestone, x, h / 2 + 0.05, z, 0.68, h - 2, 0.68)
    put(stone, capital, slate, x, h - 1.06, z)
    for (const y of [1.12, h - 1.04]) put(mount, post, gold, x, y, z, 0.767, 0.112, 0.767)
    put(mount, post, gold, x, h - 0.34, z, 1.01, 0.112, 1.01)
    for (let i = 0; i < 8; i += low ? 2 : 1) {
      const a = (i * PI) / 4
      put(trim, flute, pearl, x + 0.66 * sin(a), h / 2 + 0.07, z + 0.66 * cos(a), 1, h - 2.2, 1)
    }
    let top = h
    if (spire) {
      const high = h + spire
      put(stone, post, limestone, x, h + spire / 2, z, 0.75, spire, 0.75)
      put(stone, roof, navy, x, high, z, 1.12, 1.25, 1.12)
      put(mount, post, brass, x, high + 0.2, z, 1, 0.23, 1)
      put(mount, shard, gold, x, high + 5.25, z, 0.16, 0.74, 0.16)
      put(light, shard, amber, x, high + 5.69, z, 0.125, 0.24, 0.125)
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2
        put(
          mount,
          shard,
          navy,
          x + 0.75 * sin(a),
          high - spire * 0.51,
          z + 0.75 * cos(a),
          0.29,
          spire * 0.43,
          0.14,
          0,
          a,
        )
        put(
          light,
          shard,
          ice,
          x + 0.82 * sin(a),
          high - spire * 0.51,
          z + 0.82 * cos(a),
          0.143,
          spire * 0.32,
          0.1,
          0,
          a,
        )
      }
      top = high + 5.1
    } else {
      put(stone, breakStone, limestone, x, h + 0.18, z, 0.86, 0.48, 0.65, 0.21, x)
      top += 0.49
    }
    solid(x, z, 0.93, top)
  }
  // Group lintels by their actual height so a rider can thread the arches.
  function rib(span, rise) {
    const steps = low ? 5 : 9
    const body = ogive(span, rise, -0.51, 0.59, steps)
    const bevel = ogive(span, rise, -0.31, 0.33, steps)
    const line = ogive(span, rise, -0.19, -0.08, steps)
    return (x, z, y, yaw = 0) => {
      put(stone, body, slate, x, y, z, 1, 1, 1.22, 0, yaw)
      put(stone, bevel, limestone, x, y, z, 1, 1, 1.35, 0, yaw)
      put(mount, line, gold, x, y, z, 1, 1, 1.38, 0, yaw)
      put(mount, shard, brass, x, y + rise, z, 0.53, 1.31, 0.91, 0, yaw)
      put(
        light,
        shard,
        amber,
        x + 0.85 * sin(yaw),
        y + rise,
        z + 0.85 * cos(yaw),
        0.19,
        0.45,
        0.18,
        0,
        yaw,
      )
      const r = (rise * rise + span * span) / (span * 2)
      const arc = Math.atan2(rise, r - span)
      for (const s of both)
        for (let i = 0; i < steps; i++) {
          const a = (i * arc) / steps,
            b = ((i + 1) * arc) / steps
          const mid = s * (span - r * (1 - (cos(a) + cos(b)) * 0.5))
          const width = r * (cos(a) - cos(b)) + 0.75
          lintel(
            x + mid * cos(yaw),
            z - mid * sin(yaw),
            yaw ? 1.25 : width,
            yaw ? width : 1.25,
            y + r * sin(a) - 0.42,
            y + r * sin(b) + 0.42,
          )
        }
    }
  }
  const main = rib(aisle, 9.5)
  const side = rib(4, 5.4)
  main(0, apse, 9)
  for (const s of both) {
    const x = aisle * s
    column(x, apse, 9, s < 0 ? 6.2 : 4.25)
    for (let j = 1; j <= 3; j++) {
      const z = apse + j * 8
      const broken = j === 3 && s === 1
      column(x, z, broken ? 3.65 : 7.25, j === 1 ? 2.96 : 0)
      if (!broken) side(x, z - 4, 7.25, (-s * PI) / 2)
    }
    // The western cloister is intact. The eastern one ends in a broken pier.
    side(12 * s, apse, 7.25)
    column(16 * s, apse, 7.25, s < 0 ? 2.5 : 0)
    column(16 * s, apse + 8, s < 0 ? 7.25 : 3.1, 0)
    if (s < 0) side(16 * s, apse + 4, 7.25, PI / 2)
    for (const z of [-10.8, -2.8, 5.2]) {
      put(stone, block, slate, 10.11 * s, 0.49, z, 2.45, 1.16, 1.14)
      put(stone, block, limestone, 10.11 * s, 1.08, z, 2.59, 0.22, 1.21)
      lintel(10.11 * s, z, 2.48, 1.2, -0.21, 1.2)
    }
  }
}

function rose(t) {
  const { put, low, solid, stone, light, mount, trim, shard, block } = t
  const heart = 8.45
  function hoop(parts, r, w, color, depth = 0) {
    put(parts, new T.TorusGeometry(r, w, low ? 4 : 6, low ? 48 : 72), color, 0, heart, apse + depth)
  }
  hoop(stone, 6, 0.38, navy)
  hoop(mount, 6.23, 0.11, gold, 0.272)
  hoop(mount, 5.74, 0.088, gold, 0.255)
  hoop(mount, 3.29, 0.134, brass)
  // Open centre and pierced cusps let the sky show through between each petal.
  const tear = new T.Shape()
  tear.moveTo(0, 3.29)
  tear.quadraticCurveTo(-1.04, 4.52, 0, 5.74)
  tear.quadraticCurveTo(1.04, 4.52, 0, 3.29)
  const frame = new T.ExtrudeGeometry(tear, {
    depth: 0.19,
    bevelEnabled: false,
    curveSegments: low ? 3 : 5,
  }).translate(0, 0, -0.095)
  for (let i = 0; i < 20; i++) {
    const angle = (tau * i) / 20
    put(mount, frame, brass, 0, heart, apse, 1, 1, 1, -angle)
    const pane = i % 5 === 0 ? amber : i % 2 === 0 ? ice : 0x486cca
    put(
      light,
      frame,
      pane,
      0.35 * sin(angle),
      heart + 0.35 * cos(angle),
      apse,
      0.81,
      0.925,
      1.22,
      -angle,
    )
    put(
      trim,
      shard,
      pearl,
      4.61 * sin(angle),
      heart + 4.61 * cos(angle),
      apse + 0.132,
      0.056,
      0.36,
      0.031,
      -angle,
    )
    put(
      mount,
      shard,
      gold,
      6 * sin(angle),
      heart + 6 * cos(angle),
      apse + 0.34,
      0.19,
      0.49,
      0.21,
      -angle,
    )
    solid(
      4.71 * sin(angle),
      apse,
      0.48,
      heart + 4.71 * cos(angle) + 1.53,
      heart + 4.71 * cos(angle) - 1.53,
    )
    solid(6 * sin(angle), apse, 0.43, heart + 6 * cos(angle) + 0.49, heart + 6 * cos(angle) - 0.49)
  }
  for (const s of both) {
    put(stone, block, slate, 6.96 * s, heart, apse, 2.17, 0.51, 0.86)
    put(mount, block, brass, 6.96 * s, heart, apse + 0.39, 2.17, 0.096, 0.15)
  }
  put(mount, block, brass, 0, 16.23, apse, 0.086, 3.19, 0.14)
  put(light, shard, ice, 0, 15.78, apse, 0.26, 0.74, 0.26)
}

function chime(t) {
  const { put, lathe, solid, low, shard, post } = t
  const cup = [],
    fire = [],
    striker = []
  const slices = low ? 28 : 48
  const turned = (parts, metal, profile) => put(parts, lathe(profile, slices), metal, 0, 0, 0)
  // The flared sound bow continues up inside the bell. Looking up from the
  // floor reveals the dark cavity, second rim and the pendulum socket.
  turned(cup, navy, [
    [0.03, -1.08],
    [1.2, -1.41],
    [1.54, -1.77],
    [1.9, -4.31],
    [2.12, -5.24],
    [2.93, -6.76],
  ])
  turned(cup, gold, [
    [2.93, -6.76],
    [3.24, -6.76],
    [3.43, -6.62],
    [3.38, -6.46],
    [3.02, -6.24],
  ])
  turned(cup, brass, [
    [3.02, -6.24],
    [2.57, -5.6],
    [2.4, -5.13],
    [2.34, -4.98],
  ])
  turned(cup, enamel, [
    [2.34, -4.98],
    [2.16, -4.24],
    [1.9, -1.95],
    [1.82, -1.81],
  ])
  turned(cup, brass, [
    [1.82, -1.81],
    [1.66, -1.33],
    [1.1, -1.02],
    [0.43, -0.82],
    [0, -0.82],
  ])
  // Rolled edges give the crown, frieze and rim their own highlights.
  for (const [r, y, w, c] of [
    [3.06, -6.19, 0.09, gold],
    [2.61, -5.57, 0.085, gold],
    [2.42, -5.1, 0.08, pearl],
    [2.34, -4.93, 0.075, gold],
    [1.93, -2.03, 0.09, gold],
    [1.82, -1.79, 0.085, pearl],
    [1.66, -1.31, 0.07, gold],
  ]) {
    turned(cup, c, [
      [r - w, y - w],
      [r + w, y - w * 0.6],
      [r + w, y + w * 0.67],
      [r - w, y + w],
    ])
  }
  turned(fire, ice, [
    [2.685, -6.45],
    [2.77, -6.58],
  ])
  const bail = new T.TorusGeometry(0.61, 0.139, low ? 5 : 8, low ? 16 : 24)
  for (const a of [0, PI / 2]) put(cup, bail, gold, 0, -0.44, 0, 1, 1, 1, 0, a)
  put(cup, shard, gold, 0, 0.08, 0, 0.37, 0.54, 0.37)
  put(fire, shard, ice, 0, 0.74, 0, 0.18, 0.42, 0.18)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    put(
      cup,
      shard,
      i % 2 ? gold : pearl,
      2.81 * sin(a),
      -5.84,
      2.81 * cos(a),
      0.162,
      0.36,
      0.096,
      0,
      a,
      -0.62,
    )
    put(cup, shard, gold, 1.83 * sin(a), -1.58, 1.83 * cos(a), 0.078, 0.27, 0.069, 0, a, -0.32)
    if (i % 4 === 2) {
      put(cup, shard, gold, 2.1 * sin(a), -3.48, 2.1 * cos(a), 0.148, 1.52, 0.11, 0, a, -0.13)
      put(fire, shard, ice, 2.19 * sin(a), -3.5, 2.19 * cos(a), 0.052, 0.61, 0.048, 0, a, -0.13)
    }
  }
  // Recessed enamel sunbursts appear on all four compass faces.
  const medallion = new T.TorusGeometry(0.73, 0.075, low ? 4 : 6, low ? 20 : 32)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    put(cup, medallion, gold, 2.09 * sin(a), -3.5, 2.09 * cos(a), 1, 1, 1, 0, a, -0.13)
    for (let j = 0; j < 8; j++) {
      const angle = (j * PI) / 4
      const dx = 0.69 * sin(angle)
      const reach = 2.16 - 0.108 * cos(angle)
      put(
        cup,
        shard,
        gold,
        reach * sin(a) + dx * cos(a),
        -3.5 + 0.69 * cos(angle),
        reach * cos(a) - dx * sin(a),
        0.126,
        j % 2 ? 0.41 : j % 4 ? 0.55 : 0.81,
        0.088,
        -angle,
        a,
        -0.13,
      )
    }
    put(cup, shard, pearl, 2.14 * sin(a), -3.5, 2.14 * cos(a), 0.37, 0.61, 0.34, 0, a)
    put(fire, shard, ice, 2.305 * sin(a), -3.5, 2.305 * cos(a), 0.242, 0.41, 0.25, 0, a)
  }
  put(striker, post, brass, 0, -4, 0, 0.111, 6.48, 0.111)
  put(striker, shard, gold, 0, -6.97, 0, 0.55, 0.92, 0.55)
  put(striker, bail, pearl, 0, -7.54, 0, 0.94, 1.26, 0.69)
  put(striker, shard, gold, 0, -8.23, 0, 0.19, 0.42, 0.19)
  put(striker, shard, ice, 0, -7.56, 0, 0.31, 0.59, 0.31)
  solid(0, bellZ, 3.34, axle - 5.02, axle - 6.82)
  solid(0, bellZ, 2.18, axle - 1.28, axle - 5.02)
  solid(0, bellZ, 1.13, axle + 0.95, axle - 1.28)
  solid(0, bellZ, 0.68, axle - 6.81, axle - 8.66)
  return { cup, fire, striker }
}

function paving(t) {
  const { put, lathe, low, post, block, stone, shard, mount, light, trim, solid, haze, glow } = t
  // Leave the arrival pad at z=14 clear of the raised flagstones.
  for (let i = -10; i <= 7; i++) {
    const z = 1.46 * i
    if (Math.abs(z) < 3) continue
    for (let j = -2; j <= 2; j++) {
      put(
        stone,
        block,
        Math.abs(j) === 2 ? indigo : (i + j) % 3 ? 0x505473 : 0x696982,
        j * 1.21,
        -0.096,
        z,
        1.192,
        0.303,
        1.442,
      )
    }
    for (const s of both) {
      put(trim, block, brass, 1.85 * s, 0.061, z, 0.042, 0.012, 1.437)
      put(trim, shard, gold, 2.4 * s, 0.065, z, 0.179, 0.022, 0.37)
    }
  }
  const slices = low ? 32 : 64
  const disk = new T.CylinderGeometry(4.9, 5.12, 0.198, slices)
  put(stone, disk, navy, 0, -0.01, 0)
  for (const [r, w, c] of [
    [4.76, 0.12, brass],
    [4.5, 0.039, pearl],
    [3.53, 0.084, gold],
    [3.34, 0.05, pearl],
    [1.5, 0.09, brass],
    [0.78, 0.065, gold],
  ]) {
    const circle = new T.RingGeometry(r - w, r, slices).rotateX(-PI / 2)
    put(mount, circle, c, 0, 0.1, 0)
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    put(
      trim,
      shard,
      i % 2 ? enamel : gold,
      4 * sin(a),
      0.105,
      4 * cos(a),
      0.154,
      0.033,
      0.363,
      0,
      a,
    )
    if (i % 2) continue
    put(
      mount,
      shard,
      i % 4 ? enamel : brass,
      1.93 * sin(a),
      0.114,
      1.93 * cos(a),
      0.253,
      0.045,
      i % 4 ? 0.7 : 1.25,
      0,
      a,
    )
    if (i % 4 === 0)
      put(light, shard, ice, 1.93 * sin(a), 0.15, 1.93 * cos(a), 0.088, 0.04, 0.77, 0, a)
  }
  put(light, shard, amber, 0, 0.106, 0, 0.47, 0.096, 0.47)
  const stand = lathe([
    [0.46, -0.26],
    [0.43, 0.21],
    [0.23, 0.38],
    [0.17, 0.87],
    [0.36, 1],
    [0.36, 1.16],
    [0, 1.16],
  ])
  const crown = lathe([
    [0, 0],
    [0.37, 0],
    [0.36, 0.093],
    [0.14, 0.24],
    [0, 0.44],
  ])
  for (const s of both) {
    for (const [x, z] of [
      [3.6, 13],
      [3.6, 6.5],
      [5.65, 0],
      [4.82, -6.1],
      [4.8, -12.35],
    ]) {
      put(stone, stand, slate, s * x, 0, z)
      put(mount, post, brass, s * x, 1.14, z, 0.37, 0.107, 0.37)
      put(light, shard, amber, s * x, 1.48, z, 0.32, 0.54, 0.32)
      put(mount, crown, gold, s * x, 1.83, z)
      for (const side of both) {
        put(trim, block, brass, s * x + side * 0.305, 1.49, z, 0.036, 0.72, 0.043)
        if (!low) put(trim, block, brass, s * x, 1.49, z + side * 0.305, 0.036, 0.72, 0.043)
      }
      put(haze, glow, amber, s * x, 1.49, z + 0.22, 2.4, 2.4, 1)
      put(haze, glow, amber, s * x, 0.167, z, 3.32, 3.32, 1, 0, 0, -PI / 2)
      solid(s * x, z, 0.375, 2.17)
    }
  }
}

function gardens(t) {
  const { put, low, stone, trim, shard, haze, glow } = t
  const rng = prng(4719)
  const ball = new T.IcosahedronGeometry(0.95)
  const petal = new T.TetrahedronGeometry()
  for (const s of both) {
    for (const z of [apse, apse + 8, apse + 16, apse + 24]) {
      // Loose banks of violet alpine bells, interspersed with fallen stone.
      for (let i = 0; i < 5; i++) {
        const x = (8.59 + i * 0.82) * s
        const dz = z + 0.72 + rng()
        put(stone, ball, 0x284957, x, 0.17, dz, 0.95, 0.46, 0.86, 0.33, x)
        if (i % 2 === 0) put(stone, ball, slate, x, 0.3, dz + 0.66, 0.72, 0.49, 0.64, 0.21, x)
        for (let j = 0; j < (low ? 3 : 7); j++) {
          const offset = x + rng() - 0.5,
            y = 0.42 + rng() * 0.56
          const c = rng() > 0.38 ? 0xa28bfd : 0xffc4ed
          put(
            trim,
            shard,
            0x39867a,
            offset,
            0.33,
            dz,
            0.139,
            0.48,
            0.138,
            0.39 - 0.78 * rng(),
            offset,
          )
          put(trim, petal, c, offset, y, dz, 0.175, 0.24, 0.121, 0.31 - 0.62 * rng(), x)
        }
      }
      const y = z === apse ? 9 : z === apse + 24 && s === 1 ? 3.65 : 7.25
      put(haze, glow, ice, 7.51 * s, 0.61, z, 7.6, 1.2, 1)
      // Vary the length and side of the hanging strands on every pier.
      for (let i = 0; i < (low ? 4 : 6); i++) {
        const offset = s * (aisle + 0.91 * cos(i * 1.06)),
          reach = z + 0.91 * sin(i * 1.06)
        const n = (low ? 1 : 4) + Math.floor(rng() * 4)
        for (let j = 0; j < n; j++) {
          const w = 0.22 - (0.117 * j) / n
          put(
            trim,
            shard,
            j === n - 1 ? 0xb098fb : i % 2 ? 0x377e70 : 0x255663,
            offset + 0.1 * sin(j * 1.5),
            y - j * 0.303,
            reach,
            w,
            0.35,
            w,
            0.4 * sin(j),
          )
        }
      }
    }
  }
}

// Three staggered waves start under the mouth of the bell. The ribbons
// expand in a single draw and are dormant after the last overtone.
function soundWaves(low) {
  const count = low ? 48 : 80
  const pos = [],
    indices = []
  for (let wave = 0; wave < 3; wave++) {
    for (let j = 0; j <= count; j++) {
      const a = (tau * j) / count
      const i = pos.length / 3
      for (const edge of [1, 1.077]) pos.push(sin(a) * edge, wave, cos(a) * edge)
      if (j < count) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setIndex(indices)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 21)
  const material = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { age: { value: 0 } },
    vertexShader: `
    uniform float age;
    varying vec2 tint;
    void main(){
      float t=clamp((age-position.y*.59)*.36,0.,1.);
      float edge=(length(position.xz)-1.)/.077;
      vec2 p=normalize(position.xz)*(1.6+17.*t+edge*.75);
      float h=4.1*exp(-t*17.)+.28+.15*sin(position.y+atan(p.x,p.y)*12.);
      tint=vec2(edge,smoothstep(0.,.11,t)*(1.-smoothstep(.21,1.,t)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,h,p.y,1.);
    }`,
    fragmentShader: `
    varying vec2 tint;
    void main(){
      float line=1.-smoothstep(.015,.085,abs(tint.x-.63));
      float aura=max(0.,1.-abs(tint.x-.56)*2.1);
      gl_FragColor=vec4(vec3(.17,.55,1.)*aura+vec3(1.7,1.1,.42)*line,tint.y);
    }`,
  })
  material.forceSinglePass = true
  const waves = new T.Mesh(geometry, material)
  waves.name = 'Three overtones'
  waves.visible = false
  waves.position.z = bellZ
  return waves
}

function marble(texture) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.79,
    map: texture ?? null,
  })
  // The ground's existing mineral map supplies the grain. Object-space
  // projection keeps the size of the stone chips constant across the ruin.
  if (texture)
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      vec3 n=abs(normal);
      vMapUv=(n.y>max(n.x,n.z)?position.xz:n.x>n.z?position.zy:position.xy)*.21;`,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 flecks=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=.42+.68*flecks.r+.38*flecks.b;`,
      )
    }
  return material
}

export function carillon(site, low, texture, tex) {
  const t = workshop(site, low)
  abbey(t)
  rose(t)
  paving(t)
  gardens(t)
  const { cup, fire, striker } = chime(t)
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  function batch(name, parts, material, parent = group) {
    const mesh = new T.Mesh(assembleStatic(parts, !!material.map), material)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
  const bronze = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.32,
  })
  const bells = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.24 })
  const glass = new T.MeshBasicMaterial({ vertexColors: true })
  const glasswork = batch('Rose of the north', t.light, glass)
  batch('Abbey limestone', t.stone, marble(texture)).receiveShadow = true
  batch('Gilded ribs', t.mount, bronze)
  const details = batch('Saxifrage and fluting', t.trim, bronze)
  const shell = batch('The hollow bell', cup, bells)
  const jewel = batch('Enamel studs', fire, glass, shell)
  const pendulum = batch('Crystal pendulum', striker, bells)
  const waves = soundWaves(low)
  group.add(waves)
  const haze =
    tex &&
    batch(
      'Aisle candlelight',
      t.haze,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        vertexColors: true,
        map: tex,
      }),
    )
  if (haze) haze.material.forceSinglePass = true
  let active,
    struck = -100
  function update(time, eye, dusk = 0, lit = false) {
    const range = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = range < (group.visible ? 347 : 326) ** 2
    if (!group.visible) return
    const near = range < (low ? 80 : 120) ** 2
    details.visible = near
    if (lit && active === false) struck = time
    active = lit
    const age = time - struck
    const strength = lit && age >= 0 && age < 6 ? Math.exp(-age * 0.78) : 0
    const phase = age * 5.2
    const swing = strength * sin(phase)
    const y = axle + 0.093 * sin(time * 1.09)
    shell.position.set(0, y, bellZ)
    shell.rotation.z = 0.147 * swing
    pendulum.position.copy(shell.position)
    pendulum.rotation.z = 0.218 * strength * sin(phase - 0.96) * Math.min(1, age * 5)
    waves.visible = near && strength > 0 && age < 4
    if (waves.visible) waves.material.uniforms.age.value = age
    glasswork.material.color.setScalar((lit ? 1.92 : 1.07) + 0.45 * dusk + 2.8 * Math.abs(swing))
    jewel.visible = range < 180 ** 2
    bells.emissive.setRGB(0.042, 0.052, 0.096).multiplyScalar(0.55 + dusk * 0.68 + strength * 2)
    if (haze) {
      haze.visible = near
      haze.material.opacity = 0.37 + 0.25 * dusk + 0.037 * sin(time * 3)
    }
  }
  shell.position.set(0, axle, bellZ)
  pendulum.position.copy(shell.position)
  return { group, solids: t.solids, lintels: t.lintels, update }
}
