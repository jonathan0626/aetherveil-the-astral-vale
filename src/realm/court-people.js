import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { addFinishes, keeperMaterial } from './keeper-art.js'
import { clamp, ease } from './valley.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const tau = PI * 2
const ink = 0x201427,
  bronze = 0x995329,
  brass = 0xd79542,
  gold = 0xffdb87
const vellum = 0xffebc7,
  pearl = 0xfff9ed,
  leather = 0x552a27,
  walnut = 0x6f3929
const navy = 0x18254c,
  sapphire = 0x3358a9,
  silver = 0xacc8e8,
  aqua = 0x76eaff
const ivy = 0x154a4b,
  jade = 0x28846b,
  mint = 0x92ffd0,
  coral = 0xff9071
const wine = 0x682036,
  velvet = 0xad3648,
  sienna = 0xb94e2f,
  sable = 0x492636

// Local coordinates, independent of the exterior streaming grid. The same
// marks drive the sculptures, interaction prompts and collision on both presets.
export const courtResidents = [
  { id: 'guide', x: -1.08, z: 4.6, yaw: 0.29, en: 'Lyra', zh: '黎菈', radius: 0.48 },
  { id: 'healer', x: -16, z: 0, yaw: PI / 2, en: 'Iris', zh: '伊芮絲', radius: 0.48 },
  { id: 'archivist', x: 16, z: 0, yaw: -PI / 2, en: 'Alden', zh: '奧登', radius: 0.48 },
  { id: 'orrery', x: 0, z: -13, yaw: 0, en: 'Solar orrery', zh: '日曜星儀', radius: 1.3 },
]

const tables = { healer: 1.36, archivist: -1.36 }
const setback = -0.18
export const courtFixtures = courtResidents.flatMap((mark) => {
  const { x, z, yaw, radius } = mark
  const discs = [{ x, z, radius }]
  if (mark.id in tables)
    for (const d of [-0.48, 0, 0.48]) {
      const u = tables[mark.id] + d
      discs.push({
        x: x + u * cos(yaw) + setback * sin(yaw),
        z: z - u * sin(yaw) + setback * cos(yaw),
        radius: 0.48,
      })
    }
  return discs
})

// Use the village's existing fur, iris, woven cloth and metal shader. Each
// rigid group shares one index buffer regardless of the number of ornaments.
function workshop(low) {
  const slot = new Map()
  for (const [finish, colors] of [
    [1, [aqua, mint, coral]],
    [2, [ink]],
    [4, [silver, pearl, sable, sienna, vellum]],
    [5, [bronze, brass, gold]],
    [6, [navy, sapphire, ivy, jade, wine, velvet]],
    [7, [leather, walnut]],
  ])
    for (const color of colors) slot.set(color, finish)
  const parts = [],
    transform = new T.Object3D(),
    material = keeperMaterial()
  const lit = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.3, 2.2, 2.1) })
  const box = new T.BoxGeometry(),
    gem = new T.OctahedronGeometry(),
    tip = new T.ConeGeometry(1, 1, 8)
  const orb = new T.SphereGeometry(1, low ? 10 : 16, low ? 6 : 10)
  const bead = new T.SphereGeometry(1, low ? 6 : 9, low ? 4 : 6)
  const pin = new T.IcosahedronGeometry(1, 0)
  const loop = new T.TorusGeometry(1, 0.055, low ? 4 : 6, low ? 16 : 24)
  function put(g, color, x, y, z, w, h, d, roll = 0, pitch = 0, yaw = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(pitch, yaw, roll, 'ZXY')
    transform.updateMatrix()
    parts.push({
      g,
      color: new T.Color(color),
      matrix: transform.matrix.clone(),
      finish: slot.get(color) ?? 0,
    })
  }
  function oval(color, x, y, z, w, h, d, ...angles) {
    const r = Math.max(w, h, d)
    put(r < 0.034 ? pin : r < 0.132 ? bead : orb, color, x, y, z, w, h, d, ...angles)
  }
  function turn(color, x, y, z, profile, depth = 1) {
    const shape = new T.LatheGeometry(
      profile.map(([height, r]) => new T.Vector2(r, height)),
      profile.every(([, r]) => r < 0.13) ? (low ? 8 : 12) : low ? 12 : 20,
    )
    put(shape, color, x, y, z, 1, 1, depth)
  }
  function join(parent, name, light = false) {
    const g = assembleStatic(parts, !light)
    if (!light) addFinishes(g, parts)
    const node = new T.Mesh(g, light ? lit : material)
    node.name = name
    parent.add(node)
    parts.length = 0
    return node
  }
  return { low, put, box, gem, tip, loop, oval, turn, join }
}

// Narrow ribbons follow the surface instead of leaving embroidered details
// floating in front of the cloth. They use the same material as the garment.
function ribbon(tools, color, points, project = null) {
  const n = points.length
  const g = new T.PlaneGeometry(1, 1, n - 1, 1)
  for (let i = 0; i < n; i++) {
    const [x, y, z, r] = points[i]
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(n - 1, i + 1)]
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      m = r / Math.hypot(dx, dy)
    g.attributes.position.setXYZ(i, x - dy * m, y + dx * m, z)
    g.attributes.position.setXYZ(i + n, x + dy * m, y - dx * m, z)
  }
  if (project) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, project(p.getX(i), p.getY(i)))
  }
  g.computeVertexNormals()
  tools.put(g, color, 0, 0, 0, 1, 1, 1)
}

function lyraRobe(tools) {
  const { put, box, oval, loop, gem } = tools
  const cape = (x, y) =>
    0.284 * Math.sqrt(Math.max(0, 1 - (x / 0.39) ** 2 - ((y - 0.985) / 0.137) ** 2)) + 0.007
  // The compass hangs from her belt so both paws are free.
  for (const s of sides) {
    const out = (x, y, z, w) => [s * x, y, z, w]
    ribbon(tools, sapphire, [
      out(0.119, 0.21, 0.269, 0.094),
      out(0.094, 0.39, 0.233, 0.086),
      out(0.074, 0.657, 0.198, 0.065),
    ])
    ribbon(tools, gold, [
      out(0.214, 0.21, 0.273, 0.005),
      out(0.18, 0.393, 0.239, 0.005),
      out(0.14, 0.655, 0.204, 0.005),
    ])
    ribbon(tools, brass, [
      out(0.021, 0.22, 0.277, 0.004),
      out(0.008, 0.436, 0.232, 0.004),
      out(0.004, 0.582, 0.209, 0.004),
    ])
    // Paired sprays of laurel leaves, picking up the collar's scallop.
    ribbon(tools, brass, [
      out(0.04, 0.248, 0.274, 0.004),
      out(0.118, 0.325, 0.254, 0.004),
      out(0.124, 0.428, 0.235, 0.002),
    ])
    for (let k = 0; k < 4; k++) {
      put(
        gem,
        k === 3 ? aqua : gold,
        s * (0.072 + k * 0.017),
        0.282 + k * 0.038,
        0.27 - k * 0.007,
        0.011,
        0.028,
        0.007,
        s * 0.61,
      )
      put(
        gem,
        gold,
        s * (0.122 + k * 0.011),
        0.27 + k * 0.037,
        0.265 - k * 0.007,
        0.009,
        0.024,
        0.006,
        -s * 0.71,
      )
    }
    oval(navy, 0.294 * s, 0.895, 0.002, 0.12, 0.152, 0.121, 0.31 * s)
    oval(sapphire, 0.29 * s, 0.98, 0.004, 0.13, 0.071, 0.137, 0.31 * s)
    ribbon(
      tools,
      gold,
      [
        out(0.013, 0.893, 0, 0.009),
        out(0.082, 0.916, 0, 0.009),
        out(0.147, 0.937, 0, 0.008),
        out(0.221, 0.966, 0, 0.008),
        out(0.291, 0.988, 0, 0.008),
        out(0.334, 1.005, 0, 0.008),
        out(0.375, 1.017, 0, 0.005),
      ],
      cape,
    )
    ribbon(
      tools,
      brass,
      [
        out(0.018, 0.869, 0, 0.005),
        out(0.094, 0.89, 0, 0.005),
        out(0.151, 0.911, 0, 0.006),
        out(0.236, 0.941, 0, 0.005),
        out(0.287, 0.961, 0, 0.005),
        out(0.34, 0.981, 0, 0.004),
        out(0.37, 0.989, 0, 0.005),
      ],
      cape,
    )
    for (let k = 1; k < 5; k++) {
      const f = k / 5
      put(
        gem,
        k % 2 ? aqua : gold,
        0.307 * f * s,
        0.856 + 0.1 * f,
        cape(0.307 * f, 0.87 + 0.1 * f),
        0.009,
        k % 2 ? 0.023 : 0.016,
        0.008,
        -s * 0.35,
      )
    }
  }
  oval(navy, 0, 0.636, 0.248, 0.143, 0.143, 0.043)
  put(loop, gold, 0, 0.636, 0.28, 0.139, 0.139, 0.164)
  put(loop, brass, 0, 0.636, 0.286, 0.111, 0.111, 0.122)
  for (let k = 0; k < 16; k++) {
    const a = (k * PI) / 8
    put(
      box,
      k % 4 ? brass : aqua,
      0.125 * sin(a),
      0.636 + 0.125 * cos(a),
      0.287,
      0.006,
      k % 4 ? 0.011 : 0.024,
      0.008,
      -a,
    )
  }
  for (let k = 0; k < 4; k++)
    put(
      gem,
      k % 2 ? silver : gold,
      0,
      0.636,
      0.3,
      0.018,
      k === 0 ? 0.109 : 0.081,
      0.01,
      PI * k * 0.25 - 0.29,
    )
  put(gem, aqua, 0, 0.636, 0.318, 0.02, 0.032, 0.019)
  // Curl the tail behind the elbow so the pads remain visible on a wave.
  const curl = new T.CatmullRomCurve3(
    [
      [0.08, 0.43, -0.095],
      [0.36, 0.26, -0.29],
      [0.557, 0.41, -0.22],
      [0.542, 0.638, -0.12],
      [0.49, 0.674, -0.097],
    ].map((p) => new T.Vector3(...p)),
  )
  put(
    new T.TubeGeometry(curl, tools.low ? 10 : 16, 0.064, tools.low ? 5 : 8),
    silver,
    0,
    0,
    0,
    1,
    1,
    1,
  )
  oval(pearl, 0.482, 0.666, -0.101, 0.097, 0.071, 0.074, 0.51)
  // Staff elbow and glove, closed around the shaft.
  oval(sapphire, -0.393, 0.808, 0.071, 0.117, 0.108, 0.159, 0.29, -0.44, -0.82)
  oval(brass, -0.446, 0.812, 0.129, 0.104, 0.108, 0.06, 0, -0.18, -0.46)
  oval(silver, -0.469, 0.825, 0.19, 0.091, 0.095, 0.082)
  for (let i = -1; i <= 1; i++) oval(pearl, -0.487, 0.822 + 0.049 * i, 0.243, 0.054, 0.031, 0.045)
  oval(silver, -0.428, 0.865, 0.249, 0.045, 0.033, 0.037, -0.68)
}

function wavingPaw(tools, body) {
  const { oval, turn, join, gem, put } = tools
  turn(sapphire, 0, 0, 0, [
    [-0.044, 0.074],
    [0.019, 0.103],
    [0.156, 0.119],
    [0.184, 0.102],
  ])
  turn(gold, 0, 0, 0, [
    [0.145, 0.12],
    [0.169, 0.118],
    [0.174, 0.099],
  ])
  oval(silver, 0, 0.238, 0, 0.087, 0.115, 0.076)
  for (let i = -1; i <= 1; i++) {
    oval(pearl, i * 0.056, 0.319 - 0.016 * i * i, 0.016, 0.044, 0.053, 0.051, -i * 0.31)
    oval(0xf79588, i * 0.057, 0.33 - 0.016 * i * i, 0.063, 0.021, 0.023, 0.011, -i * 0.31)
    put(gem, aqua, i * 0.056, 0.122, 0.119 - 0.013 * i * i, 0.01, 0.022, 0.009)
  }
  oval(silver, -0.072, 0.228, 0.036, 0.043, 0.061, 0.045, 0.54)
  oval(0xd97176, 0, 0.242, 0.071, 0.045, 0.034, 0.012)
  const arm = join(body, 'Lyra • greeting')
  arm.position.set(0.327, 0.808, 0.105)
  return arm
}

function catPortrait(tools, body) {
  const { put, oval, tip, loop, gem, join, low } = tools
  const brow = 0x40587f
  // The forehead markings and cheeks stay close to the silver coat.
  const skull = new T.SphereGeometry(1, low ? 16 : 26, low ? 10 : 16)
  put(skull, silver, 0, 0, 0, 0.372, 0.311, 0.32)
  const coat = (x, y) =>
    0.32 * Math.sqrt(Math.max(0, 1 - (x / 0.372) ** 2 - (y / 0.311) ** 2)) + 0.008
  const lens = new T.SphereGeometry(1, low ? 12 : 18, low ? 7 : 10)
  for (const s of sides) {
    const p = (x, y, z, w) => [x * s, y, z, w]
    put(tip, brow, 0.253 * s, 0.242, -0.043, 0.156, 0.392, 0.139, -s * 0.348)
    put(tip, silver, 0.25 * s, 0.236, -0.001, 0.139, 0.342, 0.121, -s * 0.348)
    put(tip, 0xe59598, 0.253 * s, 0.255, 0.058, 0.084, 0.253, 0.07, -s * 0.318)
    put(tip, brow, 0.322 * s, 0.419, -0.042, 0.022, 0.106, 0.022, -s * 0.72)
    for (let j = 0; j < 3; j++)
      put(
        tip,
        j === 0 ? silver : pearl,
        s * (0.294 - 0.015 * j),
        -0.044 * j,
        0.112,
        0.064,
        0.217,
        0.092,
        -s * (1.54 + 0.31 * j),
      )
    for (let j = 0; j < 2; j++) {
      const x = 0.087 + j * 0.077
      const stripe = []
      for (let k = 0; k <= 6; k++) {
        const f = k / 6
        stripe.push(
          p(
            x + 0.038 * f * f,
            0.154 - 0.011 * j + (0.119 - 0.016 * j) * f,
            0,
            0.002 + 0.016 * Math.sin(f * PI * 0.82),
          ),
        )
      }
      ribbon(tools, brow, stripe, coat)
      ribbon(tools, brow, [
        p(0.226, -0.074 - 0.029 * j, 0.247, 0.002),
        p(0.267, -0.058 - 0.029 * j, 0.228, 0.01),
        p(0.322, -0.031 - 0.031 * j, 0.163, 0.003),
      ])
    }
    ribbon(tools, brow, [
      p(0.075, 0.112, 0.298, 0.003),
      p(0.105, 0.12, 0.288, 0.008),
      p(0.134, 0.124, 0.28, 0.012),
      p(0.154, 0.122, 0.273, 0.011),
      p(0.18, 0.114, 0.264, 0.007),
      p(0.208, 0.1, 0.25, 0.001),
    ])
    put(lens, pearl, 0.083 * s, -0.116, 0.289, 0.115, 0.078, 0.063)
    oval(0xe79289, 0.206 * s, -0.105, 0.258, 0.045, 0.014, 0.011, s * 0.21)
    for (let k = 0; k < 3; k++) {
      ribbon(tools, vellum, [
        p(0.129, -0.119 - 0.013 * k, 0.344, 0.0024),
        p(0.271, -0.108 - 0.031 * k, 0.309, 0.0022),
        p(0.406 - 0.025 * k, -0.086 - 0.056 * k, 0.278, 0.0006),
      ])
      oval(
        brow,
        s * (0.094 + k * 0.022),
        -0.105 - 0.022 * (k % 2),
        0.351 - 0.004 * k,
        0.004,
        0.004,
        0.004,
      )
    }
    ribbon(tools, ink, [
      p(0, -0.123, 0.355, 0.004),
      p(0.027, -0.14, 0.357, 0.0055),
      p(0.051, -0.143, 0.356, 0.0045),
      p(0.078, -0.129, 0.354, 0.0018),
    ])
  }
  oval(ink, 0, -0.082, 0.353, 0.036, 0.024, 0.021)
  put(tip, ink, 0, -0.094, 0.355, 0.028, 0.034, 0.016, PI)
  oval(pearl, -0.009, -0.075, 0.373, 0.009, 0.004, 0.003)
  ribbon(tools, ink, [
    [0, -0.094, 0.357, 0.004],
    [0, -0.126, 0.356, 0.003],
  ])
  put(gem, gold, 0, 0.211, 0.244, 0.036, 0.063, 0.023, 0, -0.67)
  put(gem, aqua, 0, 0.221, 0.26, 0.019, 0.037, 0.014, 0, -0.67)
  put(loop, gold, 0.314, 0.139, 0.104, 0.032, 0.038, 0.097)
  put(gem, gold, 0.315, 0.083, 0.112, 0.021, 0.043, 0.019)
  put(gem, aqua, 0.315, 0.081, 0.123, 0.012, 0.025, 0.013)
  const head = join(body, 'guide • portrait')
  head.position.y = 1.337
  for (const s of sides) {
    const x = s * 0.143
    put(lens, ink, x, 0.004, 0.29, 0.083, 0.097, 0.038, -s * 0.06, 0, s * 0.19)
    put(lens, aqua, x, -0.002, 0.309, 0.07, 0.082, 0.032, 0, 0, s * 0.19)
    put(lens, ink, x - s * 0.007, 0.012, 0.328, 0.046, 0.062, 0.02, 0, 0, s * 0.19)
    put(
      low ? new T.SphereGeometry(1, 7, 5) : lens,
      pearl,
      x - 0.021,
      0.041,
      0.35,
      0.016,
      0.017,
      0.005,
    )
    oval(pearl, x + 0.016, -0.018, 0.348, 0.006, 0.006, 0.005)
    oval(0xe5ffff, x + 0.017, -0.054, 0.334, 0.019, 0.007, 0.004, s * 0.19)
  }
  const eyes = join(head, 'guide • gaze')
  return { head, eyes }
}

function dress(tools, root, id) {
  const { put, box, gem, loop, oval, turn, join } = tools
  const guide = id === 'guide',
    healer = id === 'healer'
  const base = guide ? navy : healer ? ivy : wine,
    cloth = guide ? sapphire : healer ? jade : velvet
  const accent = guide ? aqua : healer ? mint : coral
  const fur = guide ? silver : healer ? pearl : sable
  for (const s of sides) {
    oval(leather, s * 0.132, 0.143, 0.018, 0.103, 0.14, 0.112)
    oval(ink, s * 0.132, 0.062, 0.054, 0.112, 0.056, 0.171)
    oval(leather, s * 0.132, 0.091, 0.081, 0.11, 0.075, 0.143)
    put(box, brass, s * 0.132, 0.125, 0.203, 0.084, 0.032, 0.011)
  }
  turn(
    base,
    0,
    0,
    0,
    [
      [0.16, 0.35],
      [0.207, 0.349],
      [0.52, 0.276],
      [0.737, 0.225],
      [0.91, 0.286],
      [1.012, 0.226],
      [1.06, 0.143],
    ],
    0.75,
  )
  turn(
    gold,
    0,
    0,
    0,
    [
      [0.175, 0.355],
      [0.192, 0.354],
      [0.225, 0.349],
      [0.231, 0.349],
    ],
    0.75,
  )
  turn(
    leather,
    0,
    0,
    0,
    [
      [0.655, 0.26],
      [0.735, 0.239],
    ],
    0.79,
  )
  for (const s of sides) {
    if (guide) continue
    // Embroidered split panels and the shaped sleeve above a turned cuff.
    put(box, cloth, s * 0.092, 0.436, 0.219, 0.179, 0.422, 0.016, 0, -0.189)
    put(box, brass, s * 0.176, 0.436, 0.23, 0.009, 0.422, 0.016, 0, -0.189)
    put(gem, gold, s * 0.09, 0.324, 0.252, 0.034, 0.062, 0.012)
    oval(base, s * 0.306, 0.875, -0.011, 0.114, 0.192, 0.121, s * 0.29)
    oval(cloth, s * 0.31, 0.787, 0.117, 0.095, 0.177, 0.105, -s * 0.46, -0.82)
    oval(gold, s * 0.256, 0.702, 0.226, 0.094, 0.07, 0.101, -s * 0.27, -0.75)
    oval(fur, s * 0.228, 0.676, 0.292, 0.081, 0.082, 0.104)
    oval(fur, s * 0.169, 0.707, 0.329, 0.044, 0.046, 0.061)
  }
  if (guide) lyraRobe(tools)
  put(gem, brass, 0, 0.69, 0.208, 0.084, 0.073, 0.023)
  put(gem, accent, 0, 0.695, 0.228, 0.041, 0.042, 0.018)
  oval(guide ? navy : healer ? pearl : wine, 0, 0.985, -0.008, 0.39, 0.137, 0.284)
  oval(guide ? sapphire : healer ? vellum : velvet, 0, 1.017, -0.008, 0.383, 0.102, 0.286)
  if (!guide)
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.25
      put(
        gem,
        gold,
        0.38 * sin(a),
        0.917 + 0.068 * Math.abs(a),
        0.256 * cos(a),
        0.016,
        0.023,
        0.015,
      )
    }
  put(gem, brass, 0, 0.918, 0.279, 0.075, 0.087, 0.023)
  put(gem, accent, 0, 0.928, 0.298, 0.044, 0.05, 0.019)
  if (guide) starstaff(tools)
  else if (healer) {
    put(box, vellum, 0, 0.437, 0.246, 0.3, 0.349, 0.017, 0, -0.19)
    for (const s of sides) oval(jade, 0.043 * s, 0.473, 0.258, 0.041, 0.089, 0.011, -s * 0.61)
    flask(tools, 0, 0.572, 0.387, 0.84, mint)
  } else {
    for (const s of sides) {
      put(box, navy, 0.126 * s, 0.715, 0.402, 0.262, 0.28, 0.044, -s * 0.08, -0.18, -s * 0.33)
      put(box, vellum, 0.126 * s, 0.722, 0.379, 0.25, 0.257, 0.05, -s * 0.08, -0.18, -s * 0.33)
      put(gem, brass, 0.123 * s, 0.727, 0.434, 0.045, 0.078, 0.018)
    }
    put(box, gold, 0, 0.709, 0.463, 0.03, 0.283, 0.021, 0, -0.18)
  }
  return join(root, id + ' • embroidered robe')
}

function face(tools, body, id) {
  if (id === 'guide') return catPortrait(tools, body)
  const { put, gem, loop, oval, join } = tools
  const healer = id === 'healer'
  const fur = healer ? pearl : sienna
  const iris = healer ? mint : coral
  const trim = healer ? ivy : sable
  oval(fur, 0, 0, 0, 0.37, 0.316, 0.319)
  for (const s of sides) {
    if (healer) {
      oval(pearl, 0.181 * s, 0.344, -0.038, 0.106, s > 0 ? 0.293 : 0.261, 0.074, -s * 0.29, -0.17)
      oval(0xf79987, 0.181 * s, 0.348, 0.009, 0.06, s > 0 ? 0.247 : 0.213, 0.042, -s * 0.29, -0.17)
    } else {
      oval(vellum, s * 0.277, 0.212, -0.04, 0.125, 0.147, 0.071, -s * 0.57)
      oval(sable, s * 0.277, 0.212, 0.004, 0.082, 0.106, 0.051, -s * 0.57)
      oval(sable, s * 0.172, -0.022, 0.261, 0.131, 0.154, 0.044, s * 0.28)
      oval(vellum, s * 0.262, -0.074, 0.214, 0.093, 0.155, 0.06, s * 0.32)
    }
    oval(healer ? vellum : pearl, 0.073 * s, -0.11, 0.299, 0.109, 0.081, 0.058)
    oval(healer ? 0xf49981 : trim, s * 0.234, -0.083, 0.253, 0.047, 0.014, 0.013, -s * 0.26)
    oval(trim, s * 0.145, 0.103, 0.302, 0.075, 0.016, 0.019, s * 0.114)
    if (!healer) {
      put(loop, brass, s * 0.142, 0.004, 0.382, 0.126, 0.126, 0.127)
      oval(brass, s * 0.281, 0.018, 0.22, 0.011, 0.014, 0.167)
    }
  }
  oval(healer ? 0xa65251 : ink, 0, -0.078, 0.358, 0.043, 0.032, 0.028)
  oval(pearl, -0.008, -0.063, 0.378, 0.009, 0.005, 0.006)
  for (const s of sides) oval(sable, 0.029 * s, -0.14, 0.355, 0.037, 0.007, 0.008, s * 0.34)
  if (!healer) {
    oval(gold, 0, 0.017, 0.386, 0.026, 0.009, 0.009)
    oval(wine, 0, 0.27, -0.006, 0.295, 0.069, 0.247, 0, -0.056)
    oval(velvet, 0, 0.313, -0.05, 0.259, 0.09, 0.209, 0.12)
    put(gem, gold, 0, 0.275, 0.245, 0.039, 0.051, 0.011)
  } else {
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      oval(
        0xf9b285,
        -0.189 + 0.054 * sin(a),
        0.222 + 0.054 * cos(a),
        0.222,
        0.032,
        0.052,
        0.021,
        -a,
      )
    }
    oval(gold, -0.189, 0.222, 0.242, 0.029, 0.029, 0.016)
  }
  const head = join(body, id + ' • portrait')
  head.position.y = 1.337
  for (const s of sides) {
    const x = s * 0.139
    oval(ink, x, 0, 0.301, 0.078, 0.099, 0.034)
    oval(iris, x, -0.005, 0.321, 0.065, 0.085, 0.027)
    oval(ink, x - s * 0.005, 0.009, 0.342, 0.047, 0.064, 0.015)
    oval(pearl, x - 0.018, 0.041, 0.357, 0.015, 0.016, 0.006)
    oval(pearl, x + 0.023, -0.023, 0.354, 0.007, 0.007, 0.005)
  }
  const eyes = join(head, id + ' • gaze')
  return { head, eyes }
}

function flask(tools, x, y, z, s, color) {
  const { oval, turn } = tools
  const band = (shade, base, radius, h) =>
    turn(shade, x, y, z, [
      [base * s, radius * s],
      [(base + h) * s, radius * s],
    ])
  oval(color, x, y + 0.13 * s, z, 0.116 * s, 0.13 * s, 0.116 * s)
  band(color, 0.21, 0.049, 0.105)
  band(brass, 0.277, 0.061, 0.036)
  band(leather, 0.312, 0.041, 0.038)
  band(gold, 0.09, 0.114, 0.019)
  oval(pearl, x - 0.052 * s, y + 0.19 * s, z + 0.085 * s, 0.011 * s, 0.024 * s, 0.009 * s)
}

function furniture(tools, root, id) {
  const { put, turn, box, gem, oval, join, loop } = tools
  const healer = id === 'healer'
  const accent = healer ? ivy : wine
  const x = tables[id],
    z = setback
  for (const s of sides) {
    for (const n of sides)
      turn(walnut, x + 0.676 * s, 0, z + 0.272 * n, [
        [0.018, 0.085],
        [0.12, 0.085],
        [0.142, 0.049],
        [0.26, 0.064],
        [0.55, 0.051],
        [0.67, 0.087],
        [0.74, 0.084],
      ])
    put(box, walnut, x + 0.677 * s, 0.23, z, 0.067, 0.077, 0.58)
    put(box, bronze, x + 0.65 * s, 0.76, z, 0.048, 0.223, 0.72)
  }
  put(box, leather, x, 0.235, z, 1.34, 0.051, 0.195)
  put(box, leather, x, 0.748, z, 1.45, 0.206, 0.69)
  put(box, brass, x, 0.848, z, 1.56, 0.038, 0.793)
  put(box, walnut, x, 0.9, z, 1.6, 0.076, 0.815)
  put(box, accent, x, 0.944, z, 1.28, 0.015, 0.692)
  for (const s of sides) {
    put(box, walnut, x + s * 0.313, 0.748, z + 0.348, 0.59, 0.16, 0.02)
    put(gem, gold, x + s * 0.313, 0.752, z + 0.384, 0.055, 0.055, 0.034)
    // The same engraved front edge continues around both counters.
    for (const h of [0.873, 0.927]) put(box, gold, x + s * 0.792, h, z, 0.019, 0.009, 0.818)
    put(box, brass, x + s * 0.75, 0.899, z + 0.414, 0.072, 0.073, 0.009)
    put(gem, healer ? mint : coral, x + s * 0.75, 0.899, z + 0.426, 0.023, 0.024, 0.008)
    for (const k of sides)
      put(box, brass, x + s * 0.313 + k * 0.133, 0.744, z + 0.363, 0.131, 0.013, 0.01)
    put(box, gold, x, 0.9 + s * 0.026, z + 0.409, 1.49, 0.008, 0.005)
  }
  if (healer) {
    // The copper still feeds a collecting flask. The rest of the bottles
    // have distinct corks and belts but share a single call with the table.
    turn(bronze, x - 0.43, 0.949, z, [
      [0, 0.13],
      [0.051, 0.158],
      [0.123, 0.16],
      [0.209, 0.104],
      [0.276, 0.036],
      [0.41, 0.036],
    ])
    turn(gold, x - 0.43, 1.064, z, [
      [0, 0.169],
      [0.017, 0.168],
    ])
    put(loop, brass, x - 0.43, 1.328, z, 0.097, 0.102, 0.17)
    put(box, brass, x - 0.272, 1.372, z, 0.352, 0.033, 0.033)
    for (const d of [-0.431, -0.108]) put(gem, gold, x + d, 1.371, z, 0.049, 0.047, 0.048)
    put(box, brass, x - 0.108, 1.292, z, 0.034, 0.152, 0.034)
    flask(tools, x - 0.108, 0.953, z, 0.76, aqua)
    flask(tools, x + 0.168, 0.953, z + 0.09, 0.95, mint)
    flask(tools, x + 0.394, 0.953, z + 0.172, 0.68, coral)
    turn(ivy, x + 0.5, 0.953, z - 0.129, [
      [0, 0.071],
      [0.173, 0.111],
      [0.186, 0.125],
    ])
    turn(brass, x + 0.5, 1.128, z - 0.129, [
      [0, 0.128],
      [0.017, 0.126],
    ])
    for (let j = -2; j <= 2; j++) {
      oval(
        j % 2 ? jade : 0x77ba71,
        x + 0.5 + 0.061 * j,
        1.231 + 0.03 * (j % 2),
        z - 0.122 + 0.025 * j,
        0.041,
        0.148,
        0.036,
        -j * 0.51,
      )
    }
  } else {
    for (const s of sides) {
      put(box, wine, x + 0.188 * s, 1.034, z, 0.4, 0.036, 0.418, s * 0.32)
      put(box, vellum, x + 0.188 * s, 1.071, z, 0.389, 0.06, 0.389, s * 0.32)
      for (let i = 0; i < 5; i++)
        put(box, leather, x + 0.18 * s, 1.112, z + 0.066 * i - 0.122, 0.244, 0.006, 0.011, s * 0.32)
    }
    for (let j = 0; j < 3; j++) {
      put(
        box,
        [ivy, wine, navy][j],
        x - 0.529,
        1.011 + 0.114 * j,
        z - 0.076,
        0.326,
        0.106,
        0.409,
        0,
        0,
        j * 0.106,
      )
      put(
        box,
        gold,
        x - 0.529 + 0.209 * sin(j * 0.106),
        1.009 + 0.114 * j,
        z - 0.076 + 0.209 * cos(j * 0.106),
        0.202,
        0.012,
        0.008,
        0,
        0,
        j * 0.106,
      )
    }
    for (let j = 0; j < 3; j++) {
      const angle = j * 0.106
      put(
        box,
        gold,
        x - 0.529 + 0.209 * sin(angle),
        1.022 + 0.114 * j,
        z - 0.076 + 0.209 * cos(angle),
        0.147,
        0.009,
        0.007,
        0,
        0,
        angle,
      )
    }
    turn(brass, x + 0.52, 0.952, z - 0.137, [
      [0, 0.103],
      [0.033, 0.099],
      [0.06, 0.028],
      [0.24, 0.03],
      [0.264, 0.076],
    ])
    turn(vellum, x + 0.52, 1.214, z - 0.137, [
      [0, 0.048],
      [0.195, 0.048],
      [0.204, 0],
    ])
    turn(navy, x + 0.53, 0.95, z + 0.183, [
      [0, 0.078],
      [0.089, 0.076],
      [0.115, 0.046],
      [0.152, 0.046],
    ])
    oval(brass, x + 0.583, 1.209, z + 0.184, 0.009, 0.176, 0.011, -0.33)
    oval(pearl, x + 0.636, 1.361, z + 0.184, 0.039, 0.164, 0.024, -0.33)
  }
  join(root, id + ' • workshop')
  if (healer) {
    // Tiny rising bubbles, combined under one pivot.
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5,
        r = 0.009 + (i % 3) * 0.004
      oval(mint, 0.059 * cos(a), i * 0.053, 0.051 * sin(a), r, r, r)
    }
  } else {
    put(gem, gold, 0, 0.066, 0, 0.035, 0.088, 0.034)
    oval(pearl, 0, 0.037, 0.024, 0.014, 0.045, 0.013)
  }
  const spark = join(root, healer ? 'Distillate' : 'Reading flame', true)
  spark.position.set(
    x + (healer ? 0.168 : 0.52),
    healer ? 1.28 : 1.426,
    z + (healer ? 0.09 : -0.137),
  )
  return spark
}

const pole = -0.495
function starstaff(tools) {
  const { put, loop, gem, turn } = tools
  const x = pole
  turn(ink, x, 0.013, 0.19, [
    [0, 0.036],
    [0.15, 0.028],
    [1.499, 0.028],
    [1.53, 0.051],
  ])
  for (const y of [0.03, 0.8, 1.376, 1.466])
    turn(gold, x, y, 0.19, [
      [0, 0.036],
      [0.043, 0.036],
    ])
  put(loop, brass, x, 1.694, 0.19, 0.145, 0.184, 0.18)
  put(loop, gold, x, 1.694, 0.19, 0.151, 0.087, 0.16, 0.56)
  put(gem, gold, x, 1.903, 0.19, 0.032, 0.067, 0.036)
  for (const s of sides) {
    ribbon(tools, gold, [
      [pole + 0.019 * s, 1.425, 0.19, 0.007],
      [pole + 0.053 * s, 1.501, 0.19, 0.015],
      [pole + 0.11 * s, 1.57, 0.19, 0.002],
    ])
    put(gem, sapphire, pole + 0.087 * s, 1.547, 0.198, 0.018, 0.038, 0.016, -s * 0.59)
  }
}
function northStar(tools, body) {
  const { put, gem, join } = tools
  put(gem, aqua, 0, 0, 0, 0.057, 0.127, 0.057)
  put(gem, pearl, 0, 0, 0, 0.11, 0.029, 0.026)
  const light = join(body, 'Lyra • north star', true)
  light.position.set(pole, 1.694, 0.19)
  return light
}

function resident(tools, root, mark, index) {
  const { id, x, z, yaw } = mark
  const body = dress(tools, root, id)
  const { head, eyes } = face(tools, body, id)
  const guide = id === 'guide'
  const signal = guide ? northStar(tools, body) : furniture(tools, root, id)
  const arm = guide ? wavingPaw(tools, body) : null
  return (time, p) => {
    const dx = p.x - x,
      dz = p.z - z
    const d = Math.hypot(dx, dz)
    const t = time + index * 1.91
    const angle = Math.atan2(dx, dz) - yaw
    const turn = Math.atan2(sin(angle), cos(angle))
    const notice = (1 - ease(3.4, 7, d)) * (1 - ease(1.45, 2.38, Math.abs(turn)))
    const blink = Math.abs((t % 4.13) - 2)
    eyes.scale.y = 0.055 + 0.945 * ease(0, 0.094, blink)
    body.scale.y = 1 + 0.006 * sin(t * 2.45)
    head.rotation.set(
      0.014 * sin(t * 2.1) - notice * Math.atan2(0.282, Math.max(d, 0.87)),
      notice * clamp(turn, -0.89, 0.89) + (1 - notice) * 0.112 * sin(t * 0.93),
      0.032 * cos(2.07 * t) + 0.037 * notice,
      'YXZ',
    )
    // A reply has one gesture, followed by a held expression. Nods stop
    // while reading. The original idle motion resumes after the exchange.
    const speaking = p.speaker === id
    const age = speaking ? p.replyAge : 0
    const listen = speaking && p.reply === 'quiet'
    const relief = speaking && p.reply === 'joy'
    if (speaking) {
      const nod = Math.sin(Math.min(1, age / 0.64) * Math.PI)
      head.rotation.x += nod * (relief ? 0.045 : 0.108) + (listen ? 0.073 : relief ? -0.036 : 0)
      head.rotation.z += (listen ? -0.105 : relief ? 0.084 : 0) * ease(0, 0.39, age)
      head.rotation.y += 0.045 * nod
    }
    if (id === 'guide') {
      const wave = speaking ? (relief ? 0.9 : 0.075) : notice * (0.5 + 0.5 * cos(t * 1.25)) ** 3
      arm.rotation.set(
        0.31 + notice * 0.25,
        -0.17,
        -1.91 + notice * 0.87 + wave * (0.63 + 0.34 * sin(t * 8.5)),
        'YZX',
      )
      eyes.position.x = 0.009 * notice * Math.sin(turn)
      head.rotation.z += 0.057 * wave
      signal.rotation.y = t
      signal.position.y = 1.694 + 0.019 * sin(t * 2.7)
    } else if (id === 'healer') {
      signal.rotation.y = -t * 1.8
      signal.position.y = 1.28 + 0.062 * sin(t * 1.91)
      signal.scale.setScalar(0.75 + 0.24 * cos(t * 3.4))
    } else {
      signal.scale.y = 1 + 0.113 * sin(t * 11.21) + 0.084 * sin(t * 19.13)
      signal.rotation.z = 0.087 * sin(t * 7.32)
    }
  }
}

// Two independent axes carry the planets. Only the central enamel and
// gilded star change with the sky, leaving readable silhouettes at night.
function solarClock(tools, root) {
  const { low, put, box, gem, turn, oval, join } = tools
  const hoop = new T.TorusGeometry(1, 0.018, low ? 4 : 6, low ? 36 : 60)
  const origin = 2.02
  turn(navy, 0, 0, 0, [
    [0.018, 1.22],
    [0.115, 1.22],
    [0.184, 1.07],
    [0.225, 1.07],
    [0.252, 1.005],
    [0.252, 0.64],
    [0.31, 0.59],
    [0.35, 0.51],
    [0.494, 0.39],
    [0.68, 0.38],
    [0.72, 0.296],
    [0.755, 0.277],
    [0.755, 0],
  ])
  for (const [y, r] of [
    [0.081, 1.237],
    [0.215, 1.08],
    [0.354, 0.522],
    [0.584, 0.397],
    [0.676, 0.412],
  ])
    turn(brass, 0, y, 0, [
      [0, r],
      [0.041, r],
      [0.047, r - 0.027],
    ])
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    const major = i % 4 === 0
    put(
      box,
      major ? gold : brass,
      0.886 * sin(a),
      0.261,
      0.886 * cos(a),
      major ? 0.055 : 0.022,
      0.019,
      major ? 0.239 : 0.09,
      0,
      0,
      a,
    )
    if (major) put(gem, aqua, 0.456 * sin(a), 0.468, 0.456 * cos(a), 0.038, 0.087, 0.031, 0, 0, a)
  }
  for (const s of sides) {
    const x = s * 1.078
    turn(bronze, x, 0, 0, [
      [0.13, 0.138],
      [0.229, 0.135],
      [0.42, 0.068],
      [1.83, 0.051],
      [1.885, 0.098],
      [2.077, 0.068],
    ])
    for (const y of [0.33, 1.824]) put(gem, gold, x, y, 0, 0.114, 0.142, 0.118)
    oval(gold, x, origin, 0, 0.116, 0.113, 0.116)
  }
  put(hoop, brass, 0, origin, 0, 1.06, 1.06, 1.1)
  put(hoop, gold, 0, origin, 0, 1.105, 1.105, 1.1)
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24
    put(
      gem,
      j % 3 ? gold : aqua,
      1.082 * sin(a),
      origin + 1.082 * cos(a),
      0,
      0.033,
      j % 3 ? 0.037 : 0.083,
      0.037,
      -a,
    )
  }
  join(root, 'Meridian • calibrated plinth')
  put(hoop, gold, 0, 0, 0, 0.934, 0.934, 0.934, 0, PI * 0.5)
  put(hoop, brass, 0, 0, 0, 0.904, 0.904, 0.904, 0, PI * 0.5)
  oval(sapphire, 0.934, 0, 0, 0.128, 0.128, 0.128)
  put(hoop, aqua, 0.934, 0, 0, 0.184, 0.184, 0.184, 0.28, 1.15)
  oval(velvet, -0.934, 0, 0, 0.102, 0.102, 0.102)
  const ecliptic = join(root, 'Meridian • ecliptic')
  ecliptic.position.y = origin
  put(hoop, gold, 0, 0, 0, 0.668, 0.668, 0.668)
  put(hoop, brass, 0, 0, 0, 0.638, 0.638, 0.638)
  oval(jade, 0, 0.653, 0, 0.093, 0.093, 0.093)
  oval(coral, 0, -0.653, 0, 0.071, 0.071, 0.071)
  const inner = join(root, 'Meridian • polar axis')
  inner.position.y = origin
  oval(vellum, 0, 0, 0, 0.293, 0.293, 0.293)
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16
    put(gem, gold, 0.347 * sin(a), 0.347 * cos(a), 0, 0.034, j % 2 ? 0.07 : 0.151, 0.036, -a)
  }
  const sun = join(root, 'Meridian • sun', true)
  sun.position.y = origin
  const day = new T.Color(2.7, 1.54, 0.68),
    moon = new T.Color(0.69, 1.74, 3.1)
  sun.material = sun.material.clone()
  return (t, p, night) => {
    ecliptic.rotation.set(0.34, t * 0.48, 0.12, 'ZXY')
    inner.rotation.set(0.29, t * -0.61, t * 0.46, 'XYZ')
    sun.rotation.z = t * 0.23
    sun.material.color.lerpColors(day, moon, Number(night))
  }
}

export function courtPeople(tex, low = false) {
  const group = new T.Group()
  group.name = 'Court • residents and orrery'
  const tools = workshop(low)
  const shadow = new T.MeshBasicMaterial({
    map: tex,
    color: 0x160f28,
    transparent: true,
    depthWrite: false,
    opacity: 0.83,
  })
  const footprint = new T.PlaneGeometry(1, 1)
  const shadows = []
  function shade(parent, x, z, w, d) {
    const m = new T.Matrix4().makeRotationX(-PI / 2)
    m.scale(new T.Vector3(w, d, 1)).setPosition(x, 0.039, z)
    parent.updateMatrix()
    shadows.push({ g: footprint, matrix: m.premultiply(parent.matrix) })
  }
  const motions = courtResidents.map((mark, index) => {
    const { id, x, z, yaw } = mark
    const root = new T.Group()
    root.name = id
    root.position.set(x, 0, z)
    root.rotation.y = yaw
    group.add(root)
    if (id === 'orrery') {
      shade(root, 0, 0, 3.9, 3.9)
      return solarClock(tools, root)
    }
    shade(root, 0, 0, 1.5, 1.19)
    for (const s of sides) shade(root, s * 0.132, 0.06, 0.426, 0.556)
    if (id === 'guide') shade(root, pole, 0.19, 0.235, 0.235)
    if (id in tables) {
      shade(root, tables[id], setback, 2.59, 1.39)
      for (const s of sides)
        for (const n of sides) shade(root, tables[id] + s * 0.676, setback + n * 0.272, 0.396, 0.41)
    }
    return resident(tools, root, mark, index)
  })
  const contact = new T.Mesh(assembleStatic(shadows, true), shadow)
  contact.name = 'Court • contact shading'
  group.add(contact)
  function update(time, player, night = false) {
    for (const animate of motions) animate(time, player, night)
  }
  return { group, update }
}
