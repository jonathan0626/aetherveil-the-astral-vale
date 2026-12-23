import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { PI, sin, cos } = Math
const tau = PI * 2
const walnut = 0x502725,
  cedar = 0x995132,
  umber = 0x2e1921
const brass = 0xcf8839,
  gold = 0xffcc74,
  cream = 0xffedbd,
  wine = 0x842038
const night = 0x1a1c36,
  slate = 0x284758
const sides = [-1, 1]

// The runner is woven around a blank bar. The organ plays the missing notes.
// Paint plank grain, inlay, candle pools and the workshop score only on load.
function painted(size, draw) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  g.scale(size / 1000, size / 1000)
  draw(g)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
function runner(g) {
  const rand = prng(2316)
  g.fillStyle = '#1f141c'
  g.fillRect(0, 0, 1000, 1000)
  for (let i = 0; i < 32; i++) {
    const x = i * 31.25
    for (let y = -133 * rand(); y < 1000; y += 167) {
      g.fillStyle = ['#703825', '#572a21', '#814328', '#66352b'][Math.floor(rand() * 4)]
      g.fillRect(x + 1, y + 1, 30, 166)
      g.fillStyle = '#e1a26266'
      g.fillRect(x + 1, y + 1, 1, 165)
      for (let n = 0; n < 42; n++) {
        g.fillStyle = rand() < 0.5 ? '#24162b38' : '#e192391c'
        g.fillRect(x + 2 + 26 * rand(), y + 4 + 105 * rand(), 1, 53 * rand())
      }
    }
  }
  const carpet = g.createLinearGradient(345, 0, 655, 0)
  for (const [x, c] of [
    [0, '#501128'],
    [0.3, '#861931'],
    [0.52, '#ad2938'],
    [0.74, '#861931'],
    [1, '#501128'],
  ])
    carpet.addColorStop(x, c)
  g.fillStyle = '#251326'
  g.fillRect(342, 179, 316, 830)
  g.fillStyle = carpet
  g.fillRect(345, 182, 310, 815)
  g.strokeStyle = '#dfa955'
  for (const offset of [6, 11, 36, 40]) {
    g.lineWidth = offset === 11 ? 4 : 1.8
    g.strokeRect(345 + offset, 182 + offset, 310 - 2 * offset, 815 - 2 * offset)
  }
  for (const x of [369, 631])
    for (let j = 0; j < 30; j++) {
      const y = 201 + j * 26
      g.beginPath()
      g.moveTo(x, y - 10)
      g.lineTo(x + 8, y)
      g.lineTo(x, y + 10)
      g.lineTo(x - 8, y)
      g.closePath()
      g.stroke()
      g.fillStyle = '#efb974'
      g.fillRect(x - 2, y - 2, 4, 4)
    }
  for (const dy of [306, 500, 694, 888]) {
    g.save()
    g.translate(500, dy)
    for (let i = 0; i < 8; i++) {
      g.rotate(PI / 4)
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(-5, -22, -30, -44, 0, -76)
      g.bezierCurveTo(30, -44, 5, -22, 0, 0)
      g.strokeStyle = '#edb060a1'
      g.stroke()
      g.fillStyle = '#f9c4786b'
      g.fillRect(-3, -65, 6, 7)
    }
    g.beginPath()
    g.arc(0, 0, 22, 0, tau)
    g.fillStyle = '#47112b'
    g.fill()
    g.stroke()
    g.restore()
  }
  for (let i = 0; i < 980; i += 2) {
    g.fillStyle = '#24152114'
    g.fillRect(345, 183 + i, 310, 1)
  }
  const pool = (x, y, r, c) => {
    const spot = g.createRadialGradient(x, y, 0, x, y, r)
    spot.addColorStop(0, c)
    spot.addColorStop(1, '#0000')
    g.fillStyle = spot
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  g.globalCompositeOperation = 'multiply'
  for (let i = 0; i < 10; i++) {
    const shade = '#29132835'
    pool(i * 115, 40, 216, shade)
    pool(8, i * 115, 218, shade)
    pool(992, i * 115, 218, shade)
  }
  g.globalCompositeOperation = 'screen'
  for (const x of [274, 726]) for (const y of [282, 568, 825]) pool(x, y, 155, '#ff8a166e')
  for (const x of [70, 930]) for (const y of [310, 610]) pool(x, y, 194, '#238ae074')
  pool(500, 1010, 240, '#ffb6585b')
}
function score(g) {
  g.fillStyle = '#dfae6a'
  g.fillRect(0, 0, 1000, 1000)
  g.fillStyle = '#fff0c1'
  g.fillRect(18, 15, 964, 966)
  g.strokeStyle = g.fillStyle = '#54232c'
  g.lineWidth = 4
  for (let k = 0; k < 5; k++) {
    const y = 121 + 172 * k
    for (let i = 0; i < 5; i++) g.fillRect(64, y + i * 19, 870, 3)
    for (let i = 0; i < 13; i++) {
      const x = 94 + i * 66,
        h = y + 19 * ((i * 3 + k) % 5)
      g.beginPath()
      g.ellipse(x, h, 16, 10, -0.4, 0, tau)
      g.fill()
      g.fillRect(x + 12, h - 60, 5, 60)
      if (i % 4 === 0) g.fillRect(x - 27, y, 4, 76)
    }
  }
}

// Bend the note head and flag into one instanced ornament. Rebuild neither
// geometry nor buffers as the phrases move between the two side ranks.
function phrase(count) {
  const head = new T.IcosahedronGeometry(1)
  const bar = new T.BoxGeometry()
  const shape = assembleStatic([
    {
      g: head,
      matrix: new T.Matrix4().makeRotationZ(0.47).scale(new T.Vector3(0.102, 0.073, 0.067)),
    },
    { g: bar, matrix: new T.Matrix4().makeScale(0.03, 0.32, 0.03).setPosition(0.079, 0.17, 0) },
    {
      g: bar,
      matrix: new T.Matrix4()
        .makeRotationZ(-0.39)
        .scale(new T.Vector3(0.17, 0.07, 0.033))
        .setPosition(0.15, 0.294, 0),
    },
  ])
  const notes = new T.InstancedMesh(shape, new T.MeshBasicMaterial({ color: 0xffd365 }), count)
  notes.name = 'The returning refrain'
  notes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  notes.boundingSphere = new T.Sphere(new T.Vector3(0, 3.8, -3), 6)
  return notes
}

export function songhall(site, low, tex, gleam) {
  const group = new T.Group()
  group.name = site.en || 'Songhall'
  group.position.set(site.x, site.y, site.z)
  const solids = [],
    lintels = []
  function wall(x, z, w, d, bottom, top) {
    lintels.push({ x: x + site.x, z: z + site.z, w, d, bottom: site.y + bottom, top: site.y + top })
  }
  function post(x, z, r, top) {
    solids.push({ x: x + site.x, z: z + site.z, r, top: top + site.y })
  }
  const shell = [],
    trim = [],
    inside = [],
    glazing = [],
    fire = [],
    organ = [],
    aureoles = []
  const cube = new T.BoxGeometry(),
    gem = new T.OctahedronGeometry()
  const reed = new T.CylinderGeometry(1, 1, 1, low ? 12 : 24, low ? 2 : 5)
  const rod = new T.CylinderGeometry(1, 1, 1, low ? 6 : 8)
  const cone = new T.ConeGeometry(1, 1, low ? 6 : 7)
  const disk = new T.CylinderGeometry(1, 1, 1, low ? 24 : 40).rotateX(PI / 2)
  const wire = new T.TorusGeometry(1, 0.038, 4, low ? 18 : 32)
  const transform = new T.Object3D()
  function add(batch, g, c, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(rx, ry, rz, 'ZYX')
    transform.updateMatrix()
    batch.push({ g, color: new T.Color(c), matrix: transform.matrix.clone() })
  }
  const box = (batch, c, x, y, z, w, h, d, rz = 0) =>
    add(batch, cube, c, x, y, z, w, h, d, 0, 0, rz)
  function brace(batch, c, x, y, a, b, z, r) {
    box(
      batch,
      c,
      (x + a) / 2,
      (y + b) / 2,
      z,
      Math.hypot(a - x, b - y) + r * 0.36,
      r,
      r,
      Math.atan2(b - y, a - x),
    )
  }
  function lantern(x, y, z) {
    add(trim, rod, brass, x, y - 0.45, z, 0.34, 0.12)
    add(glazing, rod, 0xffbf57, x, y, z, 0.23, 0.82)
    add(trim, cone, slate, x, y + 0.59, z, 0.42, 0.49)
    for (const s of sides) box(trim, umber, x + 0.24 * s, y, z + 0.11, 0.038, 0.86, 0.046)
    aureoles.push(x, y, z + 0.24)
  }
  function candle(x, y, z, h) {
    add(inside, rod, brass, x, y, z, 0.126, 0.062)
    add(inside, rod, cream, x, y + h * 0.5, z, 0.066, h)
    add(fire, gem, 0xffde84, x, y + h + 0.13, z, 0.065, 0.174, 0.065)
    aureoles.push(x, y + h + 0.11, z)
  }
  function harp(x, y, z, r, batch) {
    for (const s of sides) {
      const a = s * r
      brace(batch, brass, x, y, x + a * 0.68, y + r * 0.46, z, r * 0.1)
      brace(batch, gold, x + a * 0.68, y + r * 0.46, x + a * 0.94, y + 1.71 * r, z, r * 0.106)
      brace(batch, brass, x + a * 0.94, y + 1.71 * r, x + a * 0.72, y + r * 1.96, z, r * 0.09)
      brace(batch, gold, x, y + r * 1.25, x + a * 0.84, y + r * 1.51, z, r * 0.09)
      add(batch, gem, gold, x + a * 0.72, y + r * 1.96, z, r * 0.105, r * 0.165, r * 0.105)
    }
    for (let i = -3; i <= 3; i++) {
      const a = Math.abs(i) * 0.13
      box(
        batch,
        cream,
        x + i * r * 0.18,
        y + (0.66 + a * 0.69) * r,
        z,
        0.021 * r,
        (1.32 - 0.47 * a) * r,
        0.021 * r,
      )
    }
    add(batch, gem, gold, x, y, z, 0.17 * r, 0.25 * r, 0.09 * r)
  }
  // South doors stay open. Pitched roof strips reproduce the slope for
  // broom landings and leave the vaulted space beneath the rafters usable.
  wall(0, -7, 14.4, 0.48, 0, 6)
  wall(0, 7, 14.4, 0.48, 4.65, 6)
  for (const s of sides) {
    wall(7 * s, 0, 0.48, 14, 0, 6)
    wall(4.91 * s, 7, 4.6, 0.48, 0, 4.65)
    wall(2.634 * s, 7.37, 0.53, 0.58, 0, 4.65)
    for (let i = 0; i < 16; i++) {
      const x = i * 0.5 + 0.25,
        y = 10.28 - x * 0.625
      wall(s * x, 0, 0.5, 16.65, y - 0.34, y + 0.34)
      if (i < 14) for (const z of [-7, 7]) wall(s * x, z, 0.5, 0.48, 5.88, y)
    }
    for (const z of [-5, 0, 5]) {
      wall(5.21 * s, z, 3.45, 0.31, 5.6, 7.6)
      wall(s * 6.44, z, 0.7, 0.61, 0, 5.92)
    }
    box(shell, walnut, 7 * s, 3, 0, 0.48, 6, 14)
    box(shell, cedar, 4.91 * s, 2.4, 7, 4.6, 4.8, 0.48)
    const pitch = -s * Math.atan(0.625)
    box(shell, slate, 4 * s, 7.78, 0, 9.62, 0.39, 16.65, pitch)
    for (const z of [-8.26, 8.26]) {
      box(shell, umber, 4 * s, 7.78, z, 9.71, 0.52, 0.23, pitch)
      box(trim, brass, 4 * s, 7.78, z + Math.sign(z) * 0.13, 9.7, 0.074, 0.052, pitch)
    }
    for (let i = 1; i <= 15; i++)
      box(
        trim,
        i % 3 ? 0x33556a : 0x3b6372,
        0.5 * i * s,
        10.54 - 0.3125 * i,
        0,
        0.074,
        0.087,
        16.36,
        pitch,
      )
    for (let z = -7.5; z < 8; z += 1.5) box(trim, slate, 4 * s, 8.066, z, 9.53, 0.11, 0.12, pitch)
    for (const z of [-7.3, 7.3]) {
      box(shell, umber, 6.97 * s, 2.98, z, 0.49, 6, 0.61)
      box(shell, umber, 2.59 * s, 2.47, z, 0.43, 4.94, 0.53)
      for (const y of [0.28, 4.36]) box(trim, brass, 2.59 * s, y, z, 0.48, 0.11, 0.58)
      brace(trim, umber, 6.92 * s, 1, 3.08 * s, 4.54, z, 0.21)
    }
  }
  box(shell, walnut, 0, 3, -7, 14, 6, 0.48)
  // Timber wainscot and carved panels frame the daylight through the door.
  for (const s of sides) {
    for (let i = 0; i < 13; i++)
      box(trim, walnut, s * (2.93 + i * 0.314), 5.36, 7.31, 0.244, 0.71, 0.09)
    brace(trim, brass, s * 2.93, 4.93, s * 4.43, 5.77, 7.4, 0.055)
    brace(trim, brass, s * 6.74, 4.93, s * 5.24, 5.77, 7.4, 0.055)
    box(trim, slate, s * 4.92, 0.82, 7.59, 4.05, 0.36, 0.38)
    for (let j = 0; j < 3; j++) {
      box(trim, walnut, s * 4.78, 1.18 + 0.14 * j, 7.74, 2.46, 0.104, 0.15)
    }
  }
  const paving = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  const moss = [0x716171, 0x877060, 0x977a65, 0x555463]
  const rand = prng(43651)
  for (let j = 0; j < 17; j++) {
    for (let i = -2; i <= 2; i++) {
      if (j > 13 && rand() > 0.42) continue
      add(
        trim,
        paving,
        moss[Math.floor(rand() * 4)],
        i * 0.914 + (j % 2) * 0.32 - 0.16,
        0.024,
        8.24 + j * 0.79,
        0.861,
        1,
        0.765,
      )
    }
  }
  for (const s of sides)
    for (let j = 0; j < 9; j++) {
      const x = (2.69 + rand() * 0.75) * s,
        z = 8.9 + rand() * 7.3
      for (let i = 0; i < (low ? 3 : 7); i++) {
        const a = rand() * tau
        add(
          trim,
          gem,
          i % 2 ? 0x37865c : 0x497467,
          x + 0.14 * sin(a),
          0.164,
          z + 0.14 * cos(a),
          0.084,
          0.31,
          0.077,
          0.73 * cos(a),
          0,
          0.73 * sin(a),
        )
      }
      add(trim, gem, j % 2 ? wine : 0xfbc07b, x, 0.346, z, 0.091, 0.12, 0.091)
    }
  box(shell, walnut, 0, 5.33, 7, 14, 1.35, 0.48)
  for (const z of [-7, 7]) {
    for (let j = 0; j < 10; j++) {
      const w = 13.44 - j * 1.35
      box(shell, j % 2 ? cedar : walnut, 0, 6.13 + 0.42 * j, z, w, 0.43, 0.42)
    }
    box(shell, umber, 0, 4.76, z, 14.59, 0.38, 1.05)
    box(shell, umber, 0, 5.89, z, 14.61, 0.27, 0.81)
  }

  box(shell, brass, 0, 10.47, 0, 0.31, 0.3, 16.95)
  for (const z of [-8, 8]) {
    add(trim, rod, brass, 0, 10.91, z, 0.076, 1.32)
    add(trim, gem, gold, 0, 11.63, z, 0.215, 0.55, 0.215)
  }
  // Gilt lyre above the doors, repeated as two playable-size instruments inside.
  add(shell, disk, night, 0, 7.42, 7.33, 1.74, 1.74, 0.36)
  for (const r of [1.36, 1.69]) add(trim, wire, brass, 0, 7.42, 7.55, r)
  harp(0, 6.44, 7.62, 1.04, trim)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    add(
      glazing,
      gem,
      0xfba237,
      1.54 * sin(a),
      7.42 + 1.54 * cos(a),
      7.56,
      0.058,
      0.092,
      0.04,
      0,
      0,
      -a,
    )
  }
  for (const s of sides) {
    // Tall windows facing the trail, framed by stained-glass lozenges.
    const x = s * 4.87
    box(shell, umber, x, 2.83, 7.55, 2.05, 3.35, 0.21)
    box(glazing, 0xffbd5b, x, 2.83, 7.67, 1.63, 2.91, 0.05)
    for (let i = -1; i <= 1; i++) box(trim, walnut, x + i * 0.55, 2.83, 7.74, 0.072, 3.05, 0.09)
    for (let i = -2; i <= 2; i++) box(trim, walnut, x, 2.83 + i * 0.62, 7.75, 1.72, 0.057, 0.07)
    for (const y of [1.23, 4.38]) box(trim, brass, x, y, 7.76, 2.26, 0.11, 0.18)
    box(trim, walnut, s * 3.25, 2.29, 7.63, 1.18, 4.46, 0.16)
    for (let i = 0; i < 5; i++)
      box(trim, cedar, s * (2.81 + 0.217 * i), 2.29, 7.734, 0.19, 4.15, 0.058)
    for (const y of [0.51, 3.83]) box(trim, brass, s * 3.25, y, 7.81, 1.2, 0.12, 0.095)
    add(trim, wire, brass, s * 2.99, 1.51, 7.89, 0.18, 0.18, 0.54)
    box(trim, walnut, s * 3.32, 4.62, 8.08, 0.22, 0.23, 1.31)
    box(trim, brass, s * 3.32, 4.11, 8.53, 0.04, 1.02, 0.04)
    lantern(s * 3.32, 3.39, 8.53)
    for (const z of [-5, 0, 5]) {
      const side = 6.45 * s
      box(inside, umber, side, 2.95, z, 0.65, 5.9, 0.61)
      box(trim, umber, s * 7.31, 2.95, z, 0.36, 5.9, 0.61)
      for (const y of [0.27, 4.66, 5.48]) {
        box(inside, cedar, side, y, z, 0.77, 0.31, 0.74)
        box(inside, brass, side, y + 0.18, z, 0.79, 0.07, 0.75)
      }
      brace(inside, cedar, side, 4.61, s * 3.58, 7.81, z, 0.36)
      brace(inside, umber, side, 5.87, 0, 9.88, z, 0.34)
      brace(inside, brass, side, 5.66, 0, 9.67, z, 0.078)
      box(inside, walnut, s * 1.48, 8.75, z, 3.02, 0.18, 0.36)
    }
    for (const z of [-2.51, 2.51]) {
      for (const side of [1, -1]) {
        const q = 7 * s + 0.27 * s * side
        box(glazing, 0x213d91, q, 3.69, z, 0.06, 2.76, 2.93)
        for (let i = -2; i <= 2; i++) {
          box(trim, night, q + s * 0.058 * side, 3.69, z + i * 0.615, 0.051, 2.84, 0.069)
          for (const b of sides)
            add(
              trim,
              cube,
              night,
              q + s * 0.048 * side,
              3.69,
              z + i * 0.615,
              0.061,
              2.88,
              0.027,
              b * 0.194,
            )
          if (!low)
            for (const b of sides)
              add(
                glazing,
                gem,
                0x6386c4,
                q + s * 0.105 * side,
                3.69 + b * 0.977,
                z + i * 0.615,
                0.009,
                0.24,
                0.13,
              )
          const c = i % 2 === 0 ? 0x4fbbc2 : 0x993b59
          add(glazing, gem, c, q + s * 0.117 * side, 3.69, z + i * 0.615, 0.012, 0.689, 0.236)
        }
        for (const y of [2.31, 3, 4.38, 5.07])
          box(trim, brass, q + s * 0.06 * side, y, z, 0.074, 0.063, 3)
      }
      box(inside, walnut, s * 6.59, 1.07, z, 0.23, 2.03, 4.39)
      for (let i = -5; i <= 5; i++)
        box(inside, cedar, s * 6.45, 0.96, z + i * 0.37, 0.17, 1.86, 0.29)
      box(inside, brass, s * 6.44, 1.92, z, 0.21, 0.072, 4.23)
    }
    // A pair of independent standing harps and recessed listening benches.
    const h = 4.85 * s
    harp(h, 0.41, 0.72, 1.12, inside)
    box(inside, walnut, h, 0.21, 0.72, 2.44, 0.42, 1.04)
    box(inside, brass, h, 0.39, 0.72, 2.5, 0.07, 1.08)
    wall(h, 0.72, 2.46, 1.12, 0, 2.58)
    for (const z of [-3.54, 2.16]) {
      const x = 6.15 * s
      box(inside, brass, x, 5.33, z, 0.15, 0.12, 1.42)
      for (let i = 0; i < 7; i++) {
        const height = 3.81 - 0.093 * Math.abs(i - 3)
        add(
          inside,
          rod,
          i % 2 ? wine : 0x591832,
          x,
          5.28 - height * 0.5,
          z + (i - 3) * 0.169,
          0.127,
          height,
          0.112,
        )
        add(inside, rod, gold, x, 5.28 - height, z + (i - 3) * 0.169, 0.13, 0.064, 0.118)
      }
    }
    for (const x of [4.18, 5.24]) box(inside, walnut, s * x, 0.35, 3.69, 0.22, 0.7, 0.67)
    box(inside, wine, 4.71 * s, 0.64, 3.69, 1.95, 0.23, 0.8)
    wall(4.71 * s, 3.69, 1.95, 0.8, 0, 0.76)
    for (const z of [-3.29, 1, 4.61]) {
      const x = 3.17 * s
      post(x, z, 0.28, 1.91)
      add(inside, rod, brass, x, 0.88, z, 0.053, 1.62)
      for (const y of [0.21, 0.33, 1.08, 1.39]) {
        add(inside, rod, walnut, x, y, z, 0.113, 0.068)
        add(inside, rod, gold, x, y + 0.043, z, 0.139, 0.022)
      }
      for (const branch of sides) brace(inside, brass, x, 1.16, x + branch * 0.26, 1.53, z, 0.044)
      add(inside, rod, brass, x, 0.12, z, 0.32, 0.17)
      box(inside, brass, x, 1.52, z, 0.65, 0.048, 0.07)
      for (let n = -1; n <= 1; n++) candle(x + n * 0.257, 1.55, z, n ? 0.23 : 0.42)
    }
    // Split stone approach with two lantern standards, leaving the main road free.
    for (const z of [10.12, 16.47]) {
      const x = 3.86 * s
      post(x, z, 0.46, 3.52)
      box(shell, 0x564351, x, 0.28, z, 1.02, 0.56, 1.02)
      box(trim, 0x817379, x, 0.48, z, 1.112, 0.128, 1.112)
      for (const side of sides)
        box(trim, walnut, x + side * 0.149, 1.51, z + 0.192, 0.054, 1.85, 0.045)
      box(trim, cedar, x, 1.43, z, 0.38, 2.15, 0.38)
      for (const y of [0.56, 2.48]) box(trim, brass, x, y, z, 0.54, 0.098, 0.54)
      lantern(x, 2.94, z)
    }
    for (const [dx, z, height] of [
      [10.5, 6.8, 8],
      [15.2, 1.4, 12],
      [11, -11, 10],
      [17, -9, 7],
      [8.5, 13, 4.7],
    ]) {
      const x = s * dx
      post(x, z, 0.33, height - 0.45)
      add(shell, rod, walnut, x, height * 0.3, z, 0.31, height * 0.6)
      for (let i = 0; i < 6; i++) {
        const r = height * (0.298 - i * 0.037)
        add(
          shell,
          cone,
          i % 2 ? 0x24525b : 0x34686a,
          x,
          height * (0.275 + 0.113 * i),
          z,
          r,
          height * 0.395,
          r,
          0,
          i,
        )
      }
    }
  }
  // Two tiered chandeliers hang above the player and never block the aisle.
  for (const z of [3.84, -1.98]) {
    add(inside, rod, brass, 0, 8.56, z, 0.046, 3.13)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      candle(1.38 * sin(a), 6.95, z + 1.38 * cos(a), i % 2 ? 0.24 : 0.37)
      add(
        inside,
        rod,
        brass,
        0.69 * sin(a),
        6.93,
        z + 0.69 * cos(a),
        0.038,
        1.41,
        0.038,
        PI / 2,
        0,
        a,
      )
      add(inside, gem, gold, 1.38 * sin(a), 6.72, z + 1.38 * cos(a), 0.091, 0.22, 0.091)
    }
    add(inside, wire, brass, 0, 6.97, z, 1.39, 1.39, 1.39, PI / 2)
    wall(0, z, 2.96, 2.96, 6.5, 9.38)
  }

  // Five ranks of speaking pipes. Dark cut mouths sit above tapered boots,
  // with a tuned lip, an open crown, collars and a separate wooden case.
  wall(0, -5.94, 9.58, 1.98, 0, 5.1)
  wall(0, -5.94, 3.3, 1.98, 5.1, 8.48)
  wall(0, -4.17, 4.04, 1.92, 0, 1.96)
  box(inside, walnut, 0, 1.13, -5.81, 9.6, 2.26, 1.67)
  for (const y of [0.22, 1.72, 2.11]) box(inside, brass, 0, y, -4.93, 9.69, 0.095, 0.18)
  const foot = new T.CylinderGeometry(1, 0.29, 1, low ? 7 : 10)
  for (let j = -2; j <= 2; j++) {
    const peak = j === 0 ? 7.43 : Math.abs(j) === 1 ? 5.07 : 4.72
    const w = j === 0 ? 3 : 1.55
    const n = j === 0 ? 9 : 5
    const x0 = j === 0 ? 0 : Math.sign(j) * (2.41 + 1.65 * (Math.abs(j) - 1))
    box(inside, night, x0, (peak + 2.2) / 2, -6.29, w, peak - 1.77, 0.59)
    for (const s of sides) {
      const edge = x0 + s * w * 0.5
      box(inside, cedar, edge, (peak + 2.1) / 2, -5.57, 0.21, peak - 1.72, 0.87)
      box(inside, brass, edge, (peak + 2.1) / 2, -5.09, 0.064, peak - 1.76, 0.13)
      brace(inside, gold, edge, peak - 0.59, x0, peak + 0.53, -5.02, 0.11)
      add(inside, gem, gold, edge, peak - 0.63, -5.03, 0.126, 0.24, 0.13)
    }
    for (let i = 0; i < n; i++) {
      const t = (i - (n - 1) / 2) / n,
        x = x0 + t * w * 0.93,
        r = (0.402 * w) / n
      const top = peak - 1.94 * Math.abs(t)
      const z = -5.39 - 0.64 * Math.abs(t)
      const alloy = i % 2 ? 0xd38e4b : 0xfdd29b
      add(organ, foot, brass, x, 2.43, z, r, 0.59, r)
      add(organ, reed, alloy, x, (top + 2.69) / 2, z, r, top - 2.69, r)
      add(organ, rod, umber, x, top + 0.012, z, 0.88 * r, 0.024)
      if (!low) add(organ, rod, brass, x, top - 0.192, z, r * 1.045, 0.026)
      box(inside, night, x, 2.87, z + r, 0.116, 0.109, 0.016)
      box(inside, gold, x, 2.935, z + r, 0.151, 0.02, 0.024)
      for (const y of [2.73, top - 0.06]) add(organ, rod, brass, x, y, z, r * 1.089, 0.075)
    }
  }
  add(inside, disk, wine, 0, 7.77, -5, 0.46, 0.46, 0.13)
  add(inside, wire, gold, 0, 7.77, -4.88, 0.46)
  add(fire, gem, cream, 0, 7.77, -4.84, 0.255, 0.4, 0.09)
  for (const s of sides) {
    // The red silk behind each rank carries a line of lost chimes.
    for (let i = 0; i < 13; i++) {
      const y = 8.03 - i * 0.174
      const x = s * (1.91 + i * 0.193)
      add(inside, rod, i % 2 ? 0x581025 : wine, x, (4.44 + y) / 2, -6.533, 0.137, y - 4.44, 0.118)
      if (i % 2 === 0) {
        box(inside, brass, x, y - 0.136, -6.393, 0.031, 0.78, 0.061)
        add(inside, gem, gold, x, y - 0.513, -6.372, 0.087, 0.157, 0.071)
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (2.31 + 0.635 * i)
      box(inside, umber, x, 0.99, -4.92, 0.49, 1.14, 0.21)
      box(inside, cedar, x, 0.99, -4.79, 0.38, 1.01, 0.11)
      add(inside, gem, brass, x, 0.98, -4.68, 0.126, 0.32, 0.079)
    }
  }
  box(inside, walnut, 0, 0.53, -4.24, 3.89, 1.06, 1.62)
  box(inside, umber, 0, 0.495, -3.39, 3.66, 0.67, 0.096)
  box(inside, cedar, 0, 0.495, -3.32, 3.4, 0.55, 0.066)
  for (const s of sides) {
    for (const xx of [1.72, 1.84]) box(inside, brass, s * xx, 0.49, -3.309, 0.036, 0.72, 0.052)
    for (let k = 0; k < 5; k++) {
      const x = s * (0.32 + k * 0.29)
      add(inside, gem, k % 2 ? brass : gold, x, 0.47, -3.282, 0.106, 0.162, 0.036)
    }
    for (const y of [0.25, 0.69]) box(inside, brass, 0.81 * s, y, -3.281, 1.75, 0.038, 0.041)
  }
  box(inside, umber, 0, 0.085, -3.36, 4, 0.17, 0.34)
  add(inside, wire, gold, 0, 0.47, -3.235, 0.236)
  add(inside, gem, cream, 0, 0.47, -3.222, 0.135, 0.181, 0.049)
  box(inside, umber, 0, 0.91, -3.48, 3.99, 0.195, 0.49)
  box(inside, brass, 0, 0.943, -3.22, 3.95, 0.041, 0.03)
  box(inside, cedar, 0, 1.23, -4.37, 3.78, 0.46, 0.71)
  box(inside, walnut, 0, 1.461, -3.993, 1.66, 0.046, 0.373)
  box(inside, brass, 0, 1.481, -3.825, 1.64, 0.038, 0.034)
  add(inside, cube, walnut, 0, 1.72, -4.226, 1.539, 0.65, 0.066, -0.38)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 28; i++) {
      const x = (i - 13.5) * 0.094,
        y = 1.038 + 0.105 * j,
        z = -3.51 - 0.323 * j
      box(inside, cream, x, y, z, 0.088, 0.072, 0.385)
      if (i % 7 !== 2 && i % 7 !== 6)
        box(inside, night, x + 0.047, y + 0.049, z - 0.055, 0.048, 0.076, 0.223)
    }
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      add(
        inside,
        rod,
        brass,
        s * (1.438 + 0.18 * (i % 3)),
        1.19 + Math.floor(i / 3) * 0.178,
        -3.94,
        0.078,
        0.185,
        0.078,
        PI / 2,
      )
      add(
        inside,
        rod,
        cream,
        s * (1.438 + 0.18 * (i % 3)),
        1.19 + Math.floor(i / 3) * 0.178,
        -3.84,
        0.052,
        0.02,
        0.052,
        PI / 2,
      )
    }
    for (let i = 0; i < 3; i++) candle(s * (1.23 + i * 0.237), 1.48, -4.23, 0.42 + i * 0.13)
  }

  function batch(name, parts, material, uv = false) {
    const mesh = new T.Mesh(assembleStatic(parts, uv), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, map: tex ?? null })
  if (tex)
    wood.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv = vec2(position.x + position.z, position.y * 6.0 + position.z * .3) * .13;
    `,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      diffuseColor.rgb *= .78 + texture2D(map,vMapUv).rrr * .49;
    `,
      )
    }
  batch('The rafter house', shell, wood).receiveShadow = true
  const timber = batch('Gilt gables', trim, wood)
  const windows = batch(
    'Straw and indigo glass',
    glazing,
    new T.MeshBasicMaterial({ vertexColors: true }),
  )
  // A local light bake keeps wood beneath the eaves in shadow even when the
  // directional map is following the player in another part of the valley.
  const interior = new T.Group()
  group.add(interior)
  function bake(name, parts, metal = false) {
    const mesh = batch(name, parts, new T.MeshBasicMaterial({ vertexColors: true }))
    const { position, normal, color } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = Math.abs(position.getX(i)),
        y = position.getY(i),
        z = position.getZ(i)
      const nx = normal.getX(i),
        ny = normal.getY(i),
        nz = normal.getZ(i)
      const candle =
        1 / (1 + (x - 1.42) ** 2 + (y - 2.01) ** 2 + (z + 4.2) ** 2) +
        1 /
          (1 +
            (x - 3.17) ** 2 +
            (y - 1.93) ** 2 +
            Math.min((z + 3.29) ** 2, (z - 1) ** 2, (z - 4.61) ** 2))
      const blue = 1 / (1 + (x - 6.68) ** 2 + (y - 3.69) ** 2 + (Math.abs(z) - 2.51) ** 2)
      const open = 0.196 + 0.106 * ny + 0.059 * nz + 0.041 * nx + 0.081 * Math.min(y, 2)
      // Narrow vertical skylight and reflected candlelight on the pipe round.
      const shine = metal
        ? 0.11 +
          0.18 * nz +
          1.72 * Math.pow(Math.max(0, 0.54 * nx + 0.841 * nz), 30) +
          0.74 * Math.pow(Math.max(0, -0.66 * nx + 0.75 * nz), 21)
        : 1
      color.setXYZ(
        i,
        Math.min(1, color.getX(i) * (open + 0.82 * candle) * shine + 0.094 * blue),
        Math.min(1, color.getY(i) * (open + 0.37 * candle) * shine + 0.11 * blue),
        Math.min(1, color.getZ(i) * (open + 0.061 * candle) * shine + 0.23 * blue),
      )
    }
    interior.add(mesh)
    return mesh
  }
  bake('Harp gallery and organ console', inside)
  const pipes = bake('Five brass ranks', organ, true)
  const flames = batch('Votive flames', fire, new T.MeshBasicMaterial({ vertexColors: true }))
  const floor = new T.Mesh(
    new T.PlaneGeometry(13.76, 14.72).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: painted(low ? 512 : 1024, runner) }),
  )
  floor.name = 'Burgundy runner'
  floor.position.set(0, 0.028, 0.48)
  const pages = []
  const leaf = new T.PlaneGeometry(0.694, 0.57)
  for (const s of sides)
    add(pages, leaf, cream, s * 0.356, 1.723, -4.09, 1, 1, 1, -0.38, s * 0.17, 0.042 * s)
  const book = batch(
    'Open sheet music',
    pages,
    new T.MeshBasicMaterial({ map: painted(256, score), vertexColors: true }),
    true,
  )
  const clouds = new T.BufferGeometry()
  clouds.setAttribute('position', new T.Float32BufferAttribute(aureoles, 3))
  const halos = new T.Points(
    clouds,
    new T.PointsMaterial({
      map: gleam ?? null,
      transparent: true,
      blending: T.AdditiveBlending,
      color: 0xff951b,
      size: gleam ? 1.27 : 0.07,
      opacity: 0.64,
      depthWrite: false,
    }),
  )
  halos.name = 'Candle bloom'
  const notes = phrase(low ? 12 : 22)
  interior.add(book, floor, halos, flames, notes)
  let last, stage
  function update(time, eye, progress = 0, dusk = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 330 : 308) ** 2
    if (!group.visible) return
    timber.visible = d2 < (low ? 89 : 130) ** 2
    interior.visible = d2 < (low ? 47 : 65) ** 2
    windows.material.color.setScalar(1.18 + 0.71 * dusk)
    if (!interior.visible || (time === last && stage === progress)) return
    last = time
    stage = progress
    const flicker = 0.06 * sin(time * 8) + 0.03 * sin(time * 13.5)
    flames.material.color.setScalar(2.35 + flicker)
    halos.material.opacity = 0.59 + flicker
    pipes.material.color.setScalar(0.99 + 0.12 * progress + flicker)
    notes.visible = progress > 0
    if (!notes.visible) return
    notes.count = progress === 1 ? (low ? 5 : 8) : notes.instanceMatrix.count
    notes.material.color.setScalar(1.95 + 0.42 * sin(time * 2.11))
    notes.material.color.g *= 0.72
    notes.material.color.b *= 0.21
    for (let i = 0; i < notes.count; i++) {
      const a = (time * 0.167 + i * 0.618034) % 1
      const phase = tau * a + i * 0.29
      const s = i % 2 ? 1 : -1
      const k = (0.57 + 0.41 * sin(i * 1.9) ** 2) * Math.min(1, a * 6, (1 - a) * 6)
      transform.position.set(
        s * (0.7 + 1.85 * sin(a * PI)),
        1.34 + 4.79 * a,
        -3.21 + 0.76 * sin(phase),
      )
      transform.rotation.set(0, s * (0.44 + time * 1.68), 0.12 * cos(phase))
      transform.scale.setScalar(k)
      transform.updateMatrix()
      notes.setMatrixAt(i, transform.matrix)
    }
    notes.instanceMatrix.needsUpdate = true
  }
  update(0, site)
  return { group, solids, lintels, update }
}
