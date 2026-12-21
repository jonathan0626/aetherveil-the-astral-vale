import * as T from 'three'
import { parkTrees, parkBenches, parkGate, gardenBeds, bedOutline } from './layout.js'
import { assembleStatic } from './static-batch.js'

const TAU = Math.PI * 2

// A ring of vertices per change of profile, one per pole. Only opaque
// untextured silhouettes use these forms, so there are no seams or UVs.
function turned(profile, segments, wave = 0) {
  const vertices = [],
    indices = []
  let previousRadius, previous
  for (const [radius, height, sway = 0] of profile) {
    const start = vertices.length / 3
    for (let i = 0; i < (radius ? segments : 1); i++) {
      const a = (TAU * i) / segments,
        lobe = wave * (Math.cos(4 * a) + 0.55 * Math.sin(3 * a))
      const r = radius * (1 + lobe)
      vertices.push(r * Math.sin(a) + sway, height - r * lobe * 0.85, r * Math.cos(a))
    }
    if (previous !== undefined)
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments
        const a = previous + (previousRadius ? i : 0),
          b = start + (radius ? i : 0)
        if (previousRadius) indices.push(a, previous + j, b)
        if (radius) indices.push(previous + (previousRadius ? j : 0), start + j, b)
      }
    previous = start
    previousRadius = radius
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Folded leaves and cupped blossoms share one template per entire rosette.
// The ridge on each petal catches the sun even at the overview scale.
function rosette(count, spread, height, width) {
  const blade = new T.BufferGeometry()
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0,
        0,
        0,
        -width,
        height * 0.62,
        spread * 0.55,
        0,
        height * 0.76,
        spread * 0.55,
        width,
        height * 0.62,
        spread * 0.55,
        0,
        height,
        spread,
        0,
        height * 0.41,
        spread * 0.55,
      ],
      3,
    ),
  )
  blade.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3, 0, 5, 1, 0, 3, 5, 1, 5, 4, 3, 4, 5])
  blade.computeVertexNormals()
  return assembleStatic(
    Array.from({ length: count }, (_, i) => ({
      g: blade,
      matrix: new T.Matrix4().makeRotationY((TAU * i) / count),
    })),
  )
}

export function buildMoonGrove({ add, box, cyl, tube, place, material, m, glass, low }) {
  const lights = []
  let seed = 3294
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const violet = material('#7152c6', 0.87, { emissive: '#7950dd', emissiveIntensity: 0.04 })
  const lilac = material('#d098ea', 0.88, { emissive: '#ac81fc', emissiveIntensity: 0.07 })
  m.leaf.color.set('#10534e')
  m.leaf.emissive.set('#246c73')
  m.leaf2.color.set('#269477')
  m.leaf2.emissive.set('#339a94')
  m.leaf3.color.set('#82d599')
  m.leaf3.emissive.set('#76c2a2')
  for (const ma of [m.leaf, m.leaf2, m.leaf3]) ma.emissiveIntensity = 0
  const pearl = material('#d7eddc', 0.53, { emissive: '#89e5e1', emissiveIntensity: 0.14 })
  const cube = new T.BoxGeometry(),
    bud = turned(
      [
        [0, -1],
        [0.9, -0.35],
        [0.9, 0.4],
        [0, 1],
      ],
      6,
    )
  const foliage = rosette(low ? 4 : 7, 0.23, 0.26, 0.066),
    flower = rosette(low ? 4 : 6, 0.148, 0.105, 0.056)
  const stalk = new T.CylinderGeometry(0.009, 0.015, 1, 5, 1, true)
  const cap = turned(
    [
      [0, -0.14],
      [1, 0],
      [0.82, 0.6],
      [0.45, 0.94],
      [0, 1.02],
    ],
    10,
  )
  const stripe = (p, s, ma, rot) => add(cube, ma, p, rot, s)
  function sprig(x, y, z, s, ma) {
    add(foliage, ma, [x, y, z], [0, random() * TAU, 0], [s, s * (0.74 + random() * 0.62), s])
  }
  function lily(x, y, z, s, ma) {
    add(stalk, m.leaf, [x, y / 2, z], null, [1, y, 1])
    add(
      flower,
      ma,
      [x, y, z],
      [(random() - 0.5) * 0.6, random() * TAU, (random() - 0.5) * 0.6],
      [s, s, s],
    )
    add(bud, glass, [x, y + 0.048 * s, z], null, [0.054 * s, 0.059 * s, 0.054 * s])
  }
  function mushroom(x, y, z, r, ma) {
    const h = r * 1.42
    add(stalk, m.cream, [x, y + h / 2, z], null, [r * 19, h, r * 19])
    add(cap, ma, [x, y + h, z], null, [r, r, r])
    for (let j = 0; j < 4; j++) {
      const a = (j * TAU) / 4
      add(
        bud,
        pearl,
        [x + 0.53 * r * Math.sin(a), y + h + r * 0.86, z + 0.53 * r * Math.cos(a)],
        null,
        [0.16 * r, 0.09 * r, 0.16 * r],
      )
    }
  }
  // One colour family per curved bed; introduce small drifts of lighter
  // petals towards the edge. Keep the heights inside the existing envelope.
  const bush = turned(
    [
      [0, -0.3],
      [0.83, -0.14],
      [1, 0.16],
      [0.77, 0.72],
      [0, 1],
    ],
    8,
    0.08,
  )
  const drifts = [
    [lilac, violet],
    [m.pink, m.cream],
    [lilac, pearl],
    [m.flower, m.pink],
  ]
  for (const [index, bed] of gardenBeds.entries()) {
    const [main, accent] = drifts[index % drifts.length]
    const outline = bedOutline(bed)
    const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
    const g = new T.ExtrudeGeometry(shape, { depth: 0.065, bevelEnabled: false, steps: 1 })
    add(g.rotateX(-Math.PI / 2), m.grass)
    tube(
      [...outline, outline[0]].map(([x, z]) => [x, 0.077, z]),
      0.041,
      m.paper,
      57,
    )
    for (let j = 0; j < 12; j++) {
      const a =
        bed.start +
        0.042 +
        ((bed.end - bed.start - 0.084) * (j + 0.16 * Math.sin(j * 1.6 + index))) / 11
      const r = 6.43 + 0.16 * Math.sin(j * 0.63 + index)
      const s = Math.sin(a),
        c = Math.cos(a),
        h = 0.19 + 0.09 * Math.sin(j * 0.86 + index * 2.4)
      add(
        bush,
        j % 3 === 0 ? m.leaf2 : m.leaf,
        [r * s, 0.11, r * c],
        [0, a, 0],
        [0.26 + random() * 0.053, h + 0.08, 0.32],
      )
      for (const side of [-1, 1]) {
        const v = 6.43 + 0.34 * side
        sprig(v * s, 0.064, v * c, 0.84 + random() * 0.24, j % 3 === 0 ? m.leaf3 : m.leaf2)
      }
      if ((j + index) % 7 === 3) {
        mushroom(s * r, 0.2, c * r, 0.164, violet)
        mushroom(s * (r + 0.16) + c * 0.12, 0.16, c * (r + 0.16) - s * 0.12, 0.113, lilac)
      } else {
        const ma = Math.cos(0.62 * j + index) > 0.35 ? accent : main
        lily(s * r, 0.17 + h, c * r, 0.94 + random() * 0.45, ma)
        const v = r + 0.22 * (j % 2 ? 1 : -1)
        if (!low && j % 4 !== 1)
          lily(
            s * v + 0.09 * c,
            0.12 + h * 0.91,
            c * v - 0.09 * s,
            0.7 + random() * 0.3,
            j % 3 ? ma : accent,
          )
      }
    }
  }
  // Wisteria and moon laurel. An asymmetrical bole forks into three arms,
  // supporting the canopy, hanging racemes and two tiny votives per tree.
  // Keep the south crowns short so the fountain is visible from the gate.
  const trunk = turned(
    [
      [0.23, 0],
      [0.155, 0.055],
      [0.11, 0.28, 0.056],
      [0.094, 0.51, -0.018],
      [0.08, 0.73, -0.026],
      [0.04, 1, 0.046],
    ],
    9,
  )
  const branch = turned(
    [
      [0.073, 0],
      [0.055, 0.15, 0.14],
      [0.044, 0.26, 0.44],
      [0.03, 0.45, 0.62],
      [0.02, 0.56, 0.74],
    ],
    6,
  )
  const crown = turned(
    [
      [0, -0.57],
      [0.76, -0.49],
      [1, -0.13],
      [0.87, 0.39],
      [0.53, 0.84],
      [0, 1],
    ],
    12,
    0.13,
  )
  const tassel = turned(
    [
      [0, -1, 0.14],
      [0.68, -0.69, 0.16],
      [0.46, -0.65, 0.22],
      [0.88, -0.4, 0.26],
      [0.65, -0.34, 0.18],
      [1, -0.09],
      [0, 0.28],
    ],
    6,
    0.04,
  )
  const tips = turned(
    [
      [0, -1, 0.41],
      [0.62, -0.81, 0.04],
      [0.42, -0.73, 0.17],
      [0.77, -0.57, 0.17],
      [0, -0.48, 0.2],
    ],
    5,
  )
  // Small v-shaped sprays with an overlapping fold. Branchlets turn at
  // different angles on the leeward and sunlit faces of each bough.
  const spray = rosette(low ? 3 : 5, 0.248, 0.126, 0.073)
  const tear = turned(
    [
      [0, -1],
      [0.9, -0.47],
      [1, -0.08],
      [0.8, 0.42],
      [0, 1],
    ],
    8,
  )
  const cord = new T.CylinderGeometry(0.008, 0.008, 1, 4, 1, true)
  function tree([x, z], i) {
    const near = z > 9 || (x > 9 && z > 0)
    const h = near ? 2.42 + 0.12 * (i % 3) : 2.96 + 0.19 * (i % 4)
    const width = near ? 0.83 : 1.1
    const blooming = i % 3 === 1
    const shadow = blooming ? violet : m.leaf,
      mid = blooming ? lilac : m.leaf2,
      pale = blooming ? pearl : m.leaf3
    add(trunk, m.bark, [x, 0, z], [0, i * 2.4, 0], [1, h, 1])
    for (let j = 0; j < 3; j++) {
      const a = (TAU * j) / 3 + i
      add(branch, m.bark, [x, h * 0.53, z], [0, a, 0], [width, h * 0.82, width])
    }
    // The broadest lower boughs taper towards the outermost sprigs.
    add(crown, shadow, [x, h + 0.044, z], [0, i, 0], [width * 0.91, 0.73 * width, width * 0.88])
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8 + i * 0.82,
        dx = Math.sin(a) * width,
        dz = Math.cos(a) * width
      const r = 0.51 + 0.2 * random(),
        y = h + 0.12 * width + 0.21 * Math.sin(a * 3) + 0.15 * random()
      const tint = y > h + 0.16 || dz > 0.68 ? mid : shadow
      const spread = width * (0.84 + 0.16 * random())
      add(
        crown,
        tint,
        [x + dx * r, y, z + dz * r],
        [0.21, a, 0.14],
        [0.56 * spread, 0.44 * width, 0.61 * spread],
      )
      add(
        spray,
        mid,
        [x + dx * (r + 0.4), y + 0.16 * width, z + dz * (r + 0.4)],
        [0.72, a, 0.3],
        [width, width, width],
      )
      if (!low && j % 2 === 0) {
        const top = h + (0.47 + 0.16 * random()) * width
        add(
          crown,
          mid,
          [x + dx * 0.38, top, z + dz * 0.38],
          [0.25, a, -0.25],
          [0.42 * width, 0.31 * width, 0.48 * width],
        )
        add(
          spray,
          pale,
          [x + dx * 0.56, top + 0.2 * width, z + dz * 0.56],
          [0.28, a, 0.12],
          [width * 0.83, width, width * 0.83],
        )
      }
      // Wisteria has long paired racemes. Moon laurels keep the broad
      // silhouette of the leaf clusters with only an occasional short spray.
      for (let k = 0; k < (blooming ? 2 : j % 2); k++) {
        const radius = r + 0.34 + 0.086 * k,
          side = (k - 0.5) * 0.35
        const origin = [x + dx * radius + dz * side, y - 0.04, z + dz * radius - dx * side]
        const len = Math.max(
          0.29,
          Math.min(y - 1.87, (blooming ? 0.62 + random() * 0.7 : 0.34 + random() * 0.28) * width),
        )
        const rot = [-0.11, a, 0.04 * Math.sin(a)],
          w = (0.102 + 0.089 * random()) * width
        add(tassel, k ? mid : tint, origin, rot, [w, len * 0.83, w])
        add(tips, k && j % 3 === 0 ? pearl : pale, origin, rot, [w * 0.88, len, w * 0.88])
      }
    }
    for (const side of [-1, 1]) {
      const a = 0.63 + side * 1.03,
        xx = x + Math.sin(a) * width * 0.84,
        zz = z + Math.cos(a) * width * 0.84
      const y = Math.max(1.96, h - (side === 1 ? 0.88 : 1.1))
      add(cord, m.brass, [xx, (h + y) / 2, zz], null, [1, h - y, 1])
      add(tear, glass, [xx, y, zz], null, [0.097, 0.169, 0.097])
      add(bud, m.brass, [xx, y + 0.125, zz], null, [0.079, 0.052, 0.079])
      lights.push([xx, y, zz])
    }
    // The trunks share the existing circular tree islands. Clear the route
    // above the roots, when approaching the perimeter.
    cyl(0.59, 0.031, [x, 0, z], m.grass)
    for (let j = 0; j < 7; j++) {
      const a = (TAU * j) / 7,
        r = 0.39 + random() * 0.06,
        xx = x + Math.sin(a) * r,
        zz = z + Math.cos(a) * r
      sprig(xx, 0.03, zz, 1.04, j % 2 ? m.leaf : m.leaf2)
      if (j === 0 || j === 3) mushroom(xx, 0.02, zz, j ? 0.091 : 0.118, j ? violet : lilac)
      else if (j % 2) lily(xx, 0.2, zz, 0.71, pearl)
    }
  }
  parkTrees.forEach(tree)

  // Cast-iron sides, curved armrests and brass inlays.
  const armrest = new T.TubeGeometry(
    new T.CatmullRomCurve3([
      new T.Vector3(0, 0.44, 0.163),
      new T.Vector3(0, 0.647, 0.15),
      new T.Vector3(0, 0.681, -0.08),
      new T.Vector3(0, 0.681, -0.23),
    ]),
    8,
    0.026,
    6,
    false,
  )
  for (const seat of parkBenches) {
    place(seat)
    for (let i = 0; i < 4; i++) box(1.5, 0.05, 0.095, [0, 0.46, -0.15 + i * 0.1], m.oakLight, 0.015)
    for (const y of [0.62, 0.75]) box(1.5, 0.1, 0.055, [0, y, -0.26], m.oak, 0.018)
    stripe([0, 0.82, -0.26], [1.53, 0.035, 0.05], m.brass)
    for (const side of [-1, 1]) {
      const x = side * 0.67
      for (const z of [-0.21, 0.2]) {
        stripe([x, 0.235, z], [0.068, 0.44, 0.063], m.dark, [z * 0.62, 0, 0])
        cyl(0.062, 0.043, [x, 0.021, z * 1.11], m.brass)
      }
      stripe([x, 0.427, 0], [0.067, 0.06, 0.47], m.dark)
      stripe([x, 0.65, -0.23], [0.058, 0.44, 0.06], m.dark)
      add(armrest, m.dark, [x, 0, 0])
      box(0.068, 0.046, 0.285, [x, 0.7, -0.029], m.oakLight, 0.012)
      add(bud, m.brass, [x, 0.879, -0.23], null, [0.052, 0.091, 0.052])
    }
    place(null)
  }

  // Repeat one scalloped rail between the limestone corners. The entire
  // fence lies outside the playable square. End the lattice at the gate piers.
  const swag = new T.TubeGeometry(
    new T.CatmullRomCurve3([
      new T.Vector3(-0.5, 0.76, 0),
      new T.Vector3(-0.23, 0.625, 0),
      new T.Vector3(0, 0.59, 0),
      new T.Vector3(0.23, 0.625, 0),
      new T.Vector3(0.5, 0.76, 0),
    ]),
    low ? 4 : 8,
    0.022,
    low ? 3 : 4,
    false,
  )
  const perimeter = 12.75
  for (const [x, z, w, face] of [
    [0, -perimeter, 25.5, 0],
    [-perimeter, 0, 25.5, Math.PI / 2],
    [perimeter, 0, 25.5, Math.PI / 2],
    [-7.285, perimeter, 10.93, 0],
    [7.285, perimeter, 10.93, 0],
  ]) {
    place({ x, z, face })
    stripe([0, 0.093, 0], [w, 0.209, 0.215], m.edge)
    stripe([0, 0.219, 0], [w, 0.06, 0.257], m.paper)
    stripe([0, 0.392, 0], [w, 0.05, 0.046], m.dark)
    stripe([0, 0.768, 0], [w, 0.05, 0.046], m.dark)
    const bays = Math.round(w / 1.43),
      length = w / bays
    for (let i = 0; i < bays; i++) {
      const u = -w / 2 + i * length
      if (i !== 0) {
        stripe([u, 0.552, 0], [0.059, 0.625, 0.059], m.dark)
        add(bud, m.brass, [u, 0.91, 0], null, [0.066, 0.107, 0.066])
      }
      add(swag, m.brass, [u + length / 2, 0, 0], null, [length, 1, 1])
      for (const t of [0.25, 0.5, 0.75])
        stripe([u + length * t, 0.49, 0], [0.026, 0.49, 0.026], m.dark)
      add(bud, m.brass, [u + length / 2, 0.663, 0], null, [0.048, 0.114, 0.048])
    }
    place(null)
  }
  for (const x of [-perimeter, perimeter])
    for (const z of [-perimeter, perimeter]) {
      box(0.295, 0.91, 0.295, [x, 0.451, z], m.edge, 0.036)
      box(0.37, 0.087, 0.37, [x, 0.922, z], m.paper, 0.028)
      cyl(0.14, 0.092, [x, 1.01, z], m.brass, 0.089)
      add(tear, glass, [x, 1.155, z], null, [0.091, 0.14, 0.091])
    }
  // Two armillary lanterns flank the entrance without an overhead arch
  // across the player's head in the opening shot.
  const hoop = new T.TorusGeometry(0.293, 0.025, 6, 24)
  for (const side of [-1, 1]) {
    const x = parkGate.x + side * 1.61,
      z = parkGate.z + 0.41
    box(0.4, 1.31, 0.4, [x, 0.67, z], m.paper, 0.035)
    for (const y of [0.1, 1.325]) box(0.53, 0.178, 0.52, [x, y, z], m.dark, 0.04)
    for (const y of [0.201, 1.221, 1.427]) stripe([x, y, z], [0.49, 0.046, 0.49], m.brass)
    for (const dz of [-0.2, 0.2]) {
      stripe([x, 0.714, z + dz], [0.23, 0.838, 0.018], m.dark)
      add(bud, m.brass, [x, 0.714, z + dz * 1.06], null, [0.079, 0.214, 0.036])
    }
    cyl(0.203, 0.113, [x, 1.501, z], m.brass, 0.109)
    for (const yaw of [0.5, 2.07]) add(hoop, m.brass, [x, 1.834, z], [0, yaw, 0.43 * side])
    add(tear, glass, [x, 1.834, z], null, [0.162, 0.203, 0.162])
    add(bud, m.brass, [x, 2.174, z], null, [0.048, 0.117, 0.048])
    lights.push([x, 1.834, z])
  }
  return {
    lights,
    setNight(n) {
      violet.emissiveIntensity = 0.04 + 0.085 * n
      lilac.emissiveIntensity = 0.07 + 0.116 * n
      m.leaf.emissiveIntensity = 0.08 * n
      m.leaf2.emissiveIntensity = 0.14 * n
      m.leaf3.emissiveIntensity = 0.18 * n
      pearl.emissiveIntensity = 0.14 + 0.6 * n
    },
  }
}
