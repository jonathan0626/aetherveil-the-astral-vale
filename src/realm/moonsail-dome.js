import * as T from 'three'

const { sin, cos, PI } = Math
const stone = 0x868197,
  chalk = 0xc6c4b6,
  dusk = 0x32324a,
  ink = 0x173547,
  verdigris = 0x127983
const bronze = 0xb56c37,
  gold = 0xffc166,
  warm = 0xff9e42,
  moon = 0x7aeaff

// A lens housing turned in sections around one common optical axis. The
// slightly recessed glass sits inside the thick brass dew shield.
function telescope(k) {
  const { shell, detail, lit, axis, put, turn, gem, ball } = k
  const slope = new T.Vector3(0.52, 0.31, 0.832).normalize()
  const left = new T.Vector3().crossVectors(slope, new T.Vector3(0, 1, 0)).normalize()
  const up = new T.Vector3().crossVectors(left, slope)
  const pivot = new T.Vector3(4, 12.92, -13.1)
  function at(t, a = 0, r = 0) {
    return pivot
      .clone()
      .addScaledVector(slope, t)
      .addScaledVector(left, r * cos(a))
      .addScaledVector(up, r * sin(a))
      .toArray()
  }
  const n = k.low ? 12 : 18
  function lathe(batch, color, p) {
    axis(batch, turn(p, n), color, pivot.toArray(), slope)
  }
  lathe(shell, bronze, [
    [1.34, 0],
    [1.63, 5.36],
    [1.86, 5.62],
    [1.86, 10.38],
    [2.16, 10.64],
    [2.16, 14.13],
  ])
  lathe(shell, ink, [
    [1.9, 6.3],
    [2.058, 10.19],
  ])
  lathe(shell, verdigris, [
    [2.23, 11.53],
    [2.31, 14.06],
  ])
  lathe(shell, dusk, [
    [2.14, 13.54],
    [2.2, 14.79],
    [2.02, 14.79],
    [1.82, 14.06],
  ])
  for (const [t, r, h] of [
    [4.94, 1.77, 0.32],
    [5.69, 1.99, 0.38],
    [6.32, 2.06, 0.13],
    [10.21, 2.21, 0.24],
    [10.86, 2.39, 0.47],
    [11.48, 2.32, 0.17],
    [13.94, 2.49, 0.51],
    [14.64, 2.46, 0.21],
  ]) {
    lathe(shell, gold, [
      [r - 0.23, t - 0.12],
      [r, t],
      [r, t + h],
      [r - 0.28, t + h + 0.09],
    ])
  }
  lathe(lit, 0x36acfc, [
    [1.97, 14.32],
    [1.3, 14.51],
    [0.01, 14.54],
  ])
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 7
    k.rod(detail, gold, at(6.31, a, 1.921), at(10.29, a, 2.09), 0.062)
    put(detail, gem, gold, ...at(14.21, a, 2.48), 0.123)
    put(lit, gem, moon, ...at(13.13, a, 2.32), 0.118)
  }
  put(lit, ball, 0xdcffff, ...at(14.56, 1.97, 1.08), 0.25)
  // Collision widens with the barrel. These segments have no support below them.
  for (let t = 6; t <= 15; t += 2) {
    const [x, y, z] = at(t)
    k.solid(x, z, 2.04, y + 2.28, y - 2.38)
  }
}

function lancet() {
  const s = new T.Shape()
  s.moveTo(-1, 0)
  s.lineTo(-1, 2.6)
  s.bezierCurveTo(-1, 3.66, -0.5, 4.24, 0, 4.54)
  s.bezierCurveTo(0.5, 4.24, 1, 3.66, 1, 2.6)
  s.lineTo(1, 0)
  return new T.ShapeGeometry(s, 7)
}

function gallery(k) {
  const { shell, detail, lit, put, turn, gem, box, pipe, solid } = k
  const glass = lancet(),
    center = -16
  const ring = (r, h, a) => [r * sin(a), h, center + r * cos(a)]
  const body = (batch, c, p) => put(batch, turn(p, k.low ? 24 : 32), c, 0, 0, center, 1)
  // Recessed masonry ledges frame the tall, illuminated lancets.
  body(shell, stone, [
    [10.6, -0.29],
    [10.6, 0.56],
    [10.24, 0.81],
    [10.24, 1.48],
    [9.85, 1.71],
    [9.85, 7.23],
    [10.39, 7.81],
    [10.39, 9.18],
  ])
  body(shell, dusk, [
    [10.41, 1.39],
    [10.41, 1.54],
    [10.08, 1.81],
    [9.992, 1.81],
  ])
  body(shell, ink, [
    [10.08, 7.21],
    [10.65, 7.62],
    [10.65, 7.96],
    [10.49, 8.02],
    [10.49, 9.36],
    [10.71, 9.48],
  ])
  for (const y of [0.72, 7.66, 8.18, 9.21]) {
    const r = y < 2 ? 10.59 : 10.71
    body(detail, gold, [
      [r - 0.18, y - 0.058],
      [r, y],
      [r, y + 0.082],
      [r - 0.3, y + 0.14],
    ])
  }
  solid(0, center, 10.4, 10.84)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8,
      b = a + PI / 16
    put(shell, box, chalk, ...ring(9.92, 4.45, b), 0.63, 6.29, 0.72, 0, b)
    for (const h of [1.88, 6.73, 7.22])
      put(detail, box, bronze, ...ring(9.98, h, b), 0.8, 0.173, 0.88, 0, b)
    put(detail, box, ink, ...ring(10.314, 4.35, b), 0.271, 4.58, 0.09, 0, b)
    put(detail, gem, gold, ...ring(10.36, 4.76, b), 0.18, 0.54, 0.1, 0, b)
    put(detail, gem, gold, ...ring(10.56, 8.71, b), 0.59, 0.39, 0.114, 0, b)
    put(lit, gem, warm, ...ring(10.67, 8.71, b), 0.33, 0.21, 0.072, 0, b)
    if (i === 0 || i === 1 || i === 15) continue
    put(shell, glass, dusk, ...ring(9.93, 2.19, a), 1.326, 1.073, 1, 0, a)
    put(lit, glass, warm, ...ring(9.99, 2.41, a), 1.075, 0.948, 1, 0, a)
    put(detail, box, bronze, ...ring(10.072, 4.37, a), 0.117, 4.16, 0.071, 0, a)
    for (const h of [3.28, 4.32, 5.36])
      put(detail, box, bronze, ...ring(10.07, h, a), h > 5 ? 1.95 : 2.21, 0.095, 0.069, 0, a)
    put(detail, box, chalk, ...ring(9.986, 2.18, a), 2.68, 0.26, 0.62, 0, a)
  }
  // A pair of star maps inlaid between the dial and the lancets.
  for (const side of [-1, 1]) {
    const points =
      side === 1
        ? [
            [0.31, 3.22],
            [0.43, 4.01],
            [0.37, 4.79],
            [0.46, 5.34],
            [0.41, 6.26],
          ]
        : [
            [0.44, 3.28],
            [0.33, 3.91],
            [0.46, 4.6],
            [0.34, 5.24],
            [0.44, 6.13],
          ]
    let prev
    for (const [a, h] of points) {
      const p = ring(9.986, h, a * side)
      if (prev) k.rod(detail, gold, prev, p, 0.023)
      put(lit, gem, side > 0 ? warm : moon, ...p, 0.127, 0.235, 0.106)
      prev = p
    }
  }
  // Books of astronomical observations are kept in the two side turrets.
  for (const side of [-1, 1]) {
    const x = side * 10.95,
      z = side < 0 ? -13.8 : -17.5,
      y = side < 0 ? 10.28 : 5.88
    put(shell, pipe, chalk, x, y * 0.49, z, 3.51, y * 1.038, 3.51)
    solid(x, z, 3.55, y + 1)
    solid(x, z, 2.54, y + 4.77, y + 0.91)
    for (const h of [0.36, 1.12, y - 1, y - 0.28]) {
      put(shell, pipe, h < 1 ? stone : ink, x, h, z, 3.69, 0.37, 3.69)
      put(detail, pipe, gold, x, h + 0.203, z, 3.74, 0.079, 3.74)
    }
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9
      const pillar = (r, h) => [x + r * sin(a), h, z + r * cos(a)]
      const hh = (y - 3.35) / 4.54
      put(shell, glass, ink, ...pillar(3.553, 1.52), 0.87, hh, 1, 0, a)
      put(lit, glass, warm, ...pillar(3.61, 1.68), 0.67, hh * 0.9, 1, 0, a)
      put(detail, box, bronze, ...pillar(3.648, y * 0.493), 0.089, y - 3.64, 0.081, 0, a)
    }
    const roof = [
      [3.98, 0],
      [3.64, 0.54],
      [3.05, 0.887],
      [2.18, 1.643],
      [1.26, 2.68],
      [0.49, 3.98],
      [0.01, 5.11],
    ]
    put(shell, turn(roof, 18), side < 0 ? verdigris : ink, x, y, z, 1)
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9
      k.curve(
        detail,
        gold,
        roof.map(([r, h]) => [x + r * sin(a), y + h, z + r * cos(a)]),
        0.067,
      )
    }
    put(shell, pipe, gold, x, y + 4.88, z, 0.09, 2.74, 0.09)
    put(lit, gem, moon, x, y + 6.02, z, 0.328, 0.794, 0.328)
    k.flares.push([x, y + 6.02, z, 2.5, 0])
  }
}

// The ribs, courses and copper skin share one profile. Radial copper seams
// stand slightly proud of the skin to keep their highlight from grazing angles.
function dome(k) {
  const { shell, detail, lit, put, turn, curve, gem, pipe } = k
  const z = -16
  const skin = [
    [10.82, 9.44],
    [10.23, 9.99],
    [9.93, 10.74],
    [9.61, 12.12],
    [8.71, 14.42],
    [7.43, 16.27],
    [5.66, 17.82],
    [3.73, 18.87],
    [1.76, 19.46],
    [0.53, 19.89],
    [0.01, 20.87],
  ]
  const n = k.low ? 32 : 40
  put(shell, turn(skin, n), verdigris, 0, 0, z, 1)
  for (const [r, h] of [skin[0], skin[2], skin[5], skin[8]]) {
    put(
      shell,
      turn(
        [
          [r - 0.14, h - 0.18],
          [r + 0.17, h],
          [r + 0.107, h + 0.112],
          [r - 0.3, h + 0.21],
        ],
        n,
      ),
      bronze,
      0,
      0,
      z,
      1,
    )
    put(
      detail,
      turn(
        [
          [r + 0.189, h],
          [r + 0.161, h + 0.059],
        ],
        n,
      ),
      gold,
      0,
      0,
      z,
      1,
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    const rib = skin.map(([r, h]) => [r * sin(a), h, z + r * cos(a)])
    curve(shell, bronze, rib, 0.149)
    curve(
      detail,
      gold,
      rib.map(([x, h, v]) => [x + 0.115 * sin(a), h + 0.063, v + 0.115 * cos(a)]),
      0.067,
    )
    const b = a + PI / 16
    put(lit, gem, moon, 9.66 * sin(b), 12.36, z + 9.66 * cos(b), 0.226, 0.537, 0.229, 0, b)
    for (let j = 0; j < 4; j++) {
      const angle = a + ((j + 0.5) * PI) / 32
      put(
        detail,
        gem,
        bronze,
        10.035 * sin(angle),
        10.38,
        z + 10.035 * cos(angle),
        0.163,
        0.268,
        0.187,
        0,
        angle,
      )
    }
  }
  k.solid(0, z, 8.65, 15.64, 10.6)
  k.solid(0, z, 6, 18.05, 15)
  k.solid(0, z, 2.51, 20.44, 17.8)
  put(shell, pipe, ink, 0, 19.61, z, 1.92, 0.49, 1.92)
  put(shell, pipe, gold, 0, 19.86, z, 1.966, 0.119, 1.966)
  put(shell, pipe, bronze, 0, 20.61, z, 0.171, 2.06, 0.171)
  put(shell, k.torus, gold, 0, 22.11, z, 1.22)
  put(lit, gem, moon, 0, 22.11, z, 0.326, 1.77, 0.274)
  put(lit, gem, moon, 0, 22.11, z, 1.66, 0.24, 0.24)
  k.flares.push([0, 22.11, z, 3.1, 0])
}

function rose(k) {
  const { shell, detail, lit, put, gem, torus, plate } = k
  const y = 4.56
  const mark = [shell, detail, lit].map((list) => list.length)
  put(shell, plate, dusk, 0, y, -6.05, 3.86, 3.86, 1.2)
  put(shell, plate, ink, 0, y, -5.448, 3.48, 3.48, 0.17)
  put(shell, torus, bronze, 0, y, -5.37, 3.79)
  put(shell, torus, gold, 0, y, -5.279, 3.62)
  put(detail, torus, gold, 0, y, -5.267, 2.68)
  put(detail, torus, bronze, 0, y, -5.21, 1.41)
  for (let j = 0; j < 48; j++) {
    const a = (PI * j) / 24
    const point = (r) => [r * sin(a), y + r * cos(a)]
    put(
      detail,
      gem,
      gold,
      ...point(3.21),
      -5.339,
      j % 4 ? 0.053 : 0.17,
      j % 4 ? 0.146 : 0.304,
      0.088,
      -a,
    )
    if (j % 4) continue
    put(lit, gem, j % 8 ? 0xdb8638 : 0x4daae8, ...point(2.01), -5.292, 0.267, 0.528, 0.118, -a)
    put(detail, gem, bronze, ...point(1.23), -5.221, 0.087, 1.39, 0.081, -a + PI / 12)
  }
  put(lit, plate, 0xffd897, 0, y, -5.241, 1.04, 1.04, 0.157)
  put(shell, plate, ink, 0.386, y + 0.09, -5.066, 0.992, 0.992, 0.21)
  put(lit, gem, moon, 0.54, y + 0.101, -4.926, 0.188, 0.627, 0.105)
  put(lit, gem, moon, 0.54, y + 0.101, -4.926, 0.569, 0.145, 0.121)
  const lift = new T.Matrix4().makeScale(0.807, 0.807, 1).setPosition(0, 1.604, 0)
  const groups = [shell, detail, lit]
  for (let i = 0; i < groups.length; i++) {
    for (let j = mark[i]; j < groups[i].length; j++) groups[i][j].matrix.premultiply(lift)
  }
  k.solid(0, -8.21, 3.11, 8.14)
}

export function observatory(k) {
  gallery(k)
  dome(k)
  rose(k)
  telescope(k)
}
