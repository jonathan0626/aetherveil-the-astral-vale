import { academyFinishes } from './finishes.js'
import { buildStarLake } from './star-lake.js'
import { buildLibraryGate } from './library-gate.js'
import * as T from 'three'
import { gardenSites, localParkPoint } from './layout.js'
import { assembleStatic } from './static-batch.js'

const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math
const ease = (t) => T.MathUtils.smootherstep(t, 0, 1)
export function buildGardenMagic({ root, add, place, material, canvas, m, glass, low, lights }) {
  const { ink, brass: gold, paper, edge: stone, dark, leaf, leaf2, leaf3 } = m
  const finish = academyFinishes({ material, canvas })
  const copper = material('#a45946'),
    slate = material('#354e77', 0.68, { emissive: '#244975', emissiveIntensity: 0.16 }),
    brick = material('#906c59')
  const optic = material('#429fa8', 0.28, { emissive: '#0f797d', emissiveIntensity: 0.38 })
  const pearl = new T.MeshBasicMaterial({ color: '#fff2ad', toneMapped: false })
  const cube = new T.BoxGeometry(),
    gem = new T.OctahedronGeometry(),
    oval = new T.SphereGeometry(1, low ? 5 : 6, low ? 3 : 4)
  const cone = new T.CylinderGeometry(0.022, 1, 1, 10),
    column = new T.CylinderGeometry(1, 1, 1, low ? 6 : 9)
  // Flashing shares the cone's exact facets even when posts use fewer sides.
  const spar = new T.CylinderGeometry(1, 1, 1, low ? 4 : 5, 1, true)
  const flashing = new T.CylinderGeometry(1, 1, 1, 10)
  const ring = new T.TorusGeometry(1, 0.034, low ? 3 : 4, low ? 18 : 26)
  const block = (p, s, ma, r) => add(cube, ma, p, r, s)
  const drum = (x, y, z, r, h, ma) => add(column, ma, [x, y, z], null, [r, h, r])
  const spike = (x, y, z, r, h, ma) => add(cone, ma, [x, y, z], null, [r, h, r])
  const limb = (a, b, r, ma) => {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a)),
      len = v.length()
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()),
    )
    add(
      spar,
      ma,
      a.map((n, i) => (n + b[i]) / 2),
      rot.toArray(),
      [r, len, r],
    )
  }
  const lancet = new T.ExtrudeGeometry(
    new T.Shape(
      [
        [-0.5, 0],
        [0.5, 0],
        [0.5, 0.66],
        [0.39, 0.81],
        [0, 1],
        [-0.39, 0.81],
        [-0.5, 0.66],
      ].map((p) => new T.Vector2(...p)),
    ),
    { depth: 0.055, bevelEnabled: false },
  )
  const pane = lancet.clone()
  const uv = pane.attributes.uv,
    pos = pane.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) + 0.5, pos.getY(i))
  function windowAt(x, y, z, w, h, yaw = 0) {
    const at = (d) => [x + d * sin(yaw), y, z + d * cos(yaw)],
      rot = [0, yaw, 0]
    add(lancet, ink, at(0), rot, [w, h, 1])
    add(pane, finish.lattice, at(0.032), rot, [w * 0.78, h * 0.93, 1])
    const v = at(0.093)
    block([v[0], y + h * 0.43, v[2]], [0.042, h * 0.87, 0.033], dark, rot)
    block([v[0], y + h * 0.56, v[2]], [w * 0.84, 0.055, 0.035], dark, rot)
    block(v, [w * 1.27, 0.095, 0.16], paper, rot)
    add(gem, gold, [v[0], y + h * 0.954, v[2]], rot, [w * 0.11, w * 0.17, 0.062])
  }
  function roof(x, z, y, r, h) {
    add(flashing, ink, [x, y, z], null, [r, 0.19, r])
    add(flashing, gold, [x, y + 0.089, z], null, [r + 0.03, 0.056, r + 0.03])
    spike(x, y + h * 0.5 + 0.087, z, r, h, slate)
    for (const f of [0.16, 0.39, 0.62]) {
      const radius = r * (1 - f) + 0.036
      add(flashing, ink, [x, y + 0.08 + f * h, z], null, [radius, 0.056, radius])
    }
    for (let k = 0; k < 10; k++) {
      const a = (k * tau) / 10
      limb(
        [x + sin(a) * r, y + 0.102, z + cos(a) * r],
        [x + sin(a) * 0.023, y + 0.08 + h, z + cos(a) * 0.023],
        0.017,
        k % 2 ? dark : gold,
      )
    }
    drum(x, y + h + 0.21, z, 0.039, 0.6, gold)
    add(gem, gold, [x, y + h + 0.54, z], null, [0.084, 0.162, 0.084])
  }
  // Asymmetric skyline: a high astral keep, stepped roofs and rose windows.
  // Everything above broom height is outside the flight boundary.
  place({ x: -14.74, z: 1.36, face: pi / 2 })
  block([0, -0.33, 0], [19.9, 0.59, 3.1], dark)
  block([0, -0.09, 0], [19.83, 0.09, 3.02], gold)
  block([0, 1.65, 0], [18.35, 3.4, 1.86], brick)
  block([0, 1.88, 0.56], [18.4, 3.12, 0.92], finish.masonry)
  for (const y of [0.21, 3.31]) block([0, y, 1.01], [18.45, 0.23, 0.25], paper)
  // The ridge terminates inside the turrets. Never pierce the exposed
  // front of the short southern tower with the long gallery roof.
  for (const side of [-1, 1]) {
    const pitch = [side * 0.92, 0, 0]
    block([0, 4.15, side * 0.61], [15.64, 0.155, 2.1], slate, pitch)
    block([0, 3.34, side * 1.265], [15.64, 0.12, 0.12], gold)
    for (let j = -8; j <= 8; j++) {
      const x = j * 0.869
      if (x > 1.2 && x < 6.4) continue
      block([x, 4.213, side * 0.696], [0.05, 0.052, 2.08], j % 3 ? ink : gold, pitch)
    }
  }
  block([0, 5.025, 0], [15.64, 0.104, 0.175], gold)
  for (let j = 0; j < 10; j++) {
    const x = -8.17 + j * 1.82
    windowAt(x, 0.69, 1.03, 0.84, 2.31)
    block([x + 0.9, 1.62, 1.03], [0.18, 3.24, 0.35], brick)
    if (j === 1 || j === 5) {
      block([x, 4.78, -0.5], [0.32, 1.62, 0.36], finish.masonry)
      block([x, 5.59, -0.5], [0.43, 0.105, 0.46], paper)
      block([x, 5.66, -0.5], [0.34, 0.05, 0.38], ink)
    }
  }
  function keep(x, z, r, h, cap) {
    drum(x, h * 0.5, z, r, h, finish.masonry)
    for (const y of [0.23, h * 0.49, h - 0.12]) drum(x, y, z, r + 0.092, 0.222, paper)
    for (const y of [h * 0.49 + 0.14, h - 0.33]) drum(x, y, z, r + 0.074, 0.066, gold)
    for (let i = -2; i <= 1; i++) {
      const a = ((i - 0.5) * tau) / (low ? 6 : 9)
      for (const f of [0.1, 0.59])
        windowAt(
          x + sin(a) * Math.cos(pi / (low ? 6 : 9)) * r,
          h * f,
          z + cos(a) * Math.cos(pi / (low ? 6 : 9)) * r,
          r * 0.344,
          h * 0.259,
          a,
        )
    }
    roof(x, z, h, r * 1.185, cap)
  }
  keep(-8.64, 0, 1.15, 4.1, 2.2)
  keep(-2.8, -0.25, 1.38, 7.8, 3.54)
  keep(-0.81, 0.36, 0.76, 6.12, 2.25)
  keep(7.63, -0.14, 1.08, 5.26, 2.31)
  block([3.8, 2.56, 0.14], [4.54, 5.17, 2.28], finish.masonry)
  const gable = new T.ExtrudeGeometry(
    new T.Shape([new T.Vector2(-2.27, 0), new T.Vector2(2.27, 0), new T.Vector2(0, 2.4)]),
    { depth: 2.28, bevelEnabled: false },
  )
  add(gable, stone, [3.8, 5.1, -1])
  for (const s of [-1, 1]) {
    block([3.8 + s * 1.18, 6.34, 0.13], [3.62, 0.19, 2.86], slate, [0, 0, -s * 0.819])
    // A small amber roof light sits above the cloister entrance.
    if (s === -1) {
      const pitch = [0, 0, -s * 0.819]
      block([3.8 + s * 1.05, 6.74, 0.13], [0.89, 0.11, 1.29], ink, pitch)
      block([3.8 + s * 1.05, 6.84, 0.13], [0.69, 0.047, 1.14], glass, pitch)
      block([3.8 + s * 1.05, 6.9, 0.13], [0.045, 0.044, 1.23], gold, pitch)
      block([3.8 + s * 1.05, 6.9, 0.13], [0.81, 0.045, 0.055], gold, pitch)
    }
    // The western roof reads edge-on during flight. Tie the standing seams
    // into the gilded ridge and eaves to keep the nave visible from above.
    for (let j = -3; j <= 3; j++) {
      block([3.8 + s * 1.25, 6.42, 0.13 + j * 0.46], [3.61, 0.046, 0.037], j % 3 ? ink : gold, [
        0,
        0,
        -s * 0.819,
      ])
    }
    block([3.8 + s * 2.45, 5.12, 0.13], [0.112, 0.104, 2.94], gold)
    block([3.8 + s * 1.18, 6.34, 1.58], [3.62, 0.08, 0.105], gold, [0, 0, -s * 0.819])
    // Thin brass courses follow the pitch of the vaulted roof.
    for (const d of [0.66, 1.32, 1.98]) {
      block([3.8 + s * d, 7.77 - d * Math.tan(0.819), 0.13], [0.046, 0.048, 2.8], gold)
    }
    windowAt(3.8 + s * 0.937, 0.58, 1.285, 0.89, 2.21)
    block([3.8 + s * 1.98, 2.78, 1.33], [0.19, 5.48, 0.26], paper)
    block([3.8 + s * 1.98, 2.94, 1.35], [0.27, 0.17, 0.28], gold)
  }
  block([3.8, 7.75, 0.13], [0.14, 0.14, 2.96], gold)
  for (const [r, ma, z] of [
    [1.18, ink, 1.31],
    [1.07, gold, 1.35],
    [1.01, optic, 1.39],
  ]) {
    add(column, ma, [3.8, 4.46, z], [pi / 2, 0, 0], [r, 0.054, r])
  }
  for (let i = 0; i < 12; i++)
    block(
      [3.8 + 0.617 * sin((i * pi) / 6), 4.46 + 0.617 * cos((i * pi) / 6), 1.446],
      [0.06, 0.806, 0.078],
      gold,
      [0, 0, (-i * pi) / 6],
    )
  add(ring, glass, [3.8, 4.46, 1.45], null, [0.74, 0.74, 0.74])
  add(gem, glass, [3.8, 4.46, 1.49], null, [0.38, 0.41, 0.19])
  block([3.8, 2.94, 1.359], [4.58, 0.117, 0.21], paper)
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8
    add(
      oval,
      j % 2 ? glass : gold,
      [3.8 + 0.6 * sin(a), 4.46 + 0.6 * cos(a), 1.48],
      [0, 0, -a],
      [0.116, 0.29, 0.076],
    )
  }
  for (let i = 0; i < 5; i++)
    block([3.8, 6.01 + i * 0.226, 1.29], [1.48 - i * 0.28, 0.079, 0.08], gold)
  place(null)
  const movers = new Map()
  function marker(site, y, dy = 0) {
    const [x, z] = localParkPoint(site, 0, dy)
    lights.push([x, y, z])
  }
  // Only independently animated pieces get a local transform. All masonry,
  // foliage, static ribs and ornamentation use the existing material batches.
  function motion(site, parts, p, ma, rot = 0) {
    const mesh = new T.Mesh(
      assembleStatic(
        parts.map(([g, x, y, z, w, h, d, a = 0]) => ({
          g,
          matrix: new T.Matrix4()
            .makeRotationZ(a)
            .scale(new T.Vector3(w, h, d))
            .setPosition(x, y, z),
        })),
      ),
      ma,
    )
    const [x, z] = localParkPoint(site, p[0], p[2])
    mesh.position.set(x, p[1], z)
    mesh.rotation.set(0, site.face + rot, 0, 'YXZ')
    root.add(mesh)
    return mesh
  }
  const badge = canvas(512, 512, (c, w) => {
    c.translate(w / 2, w / 2)
    c.fillStyle = '#ffebb5'
    c.fillRect(-256, -256, 512, 512)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 44px Georgia'
    c.fillStyle = '#302034'
    for (const word of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
      c.fillText(word, 0, -186)
      c.rotate(pi / 6)
    }
    for (let i = 0; i < 60; i++) {
      c.fillRect(-2, -238, 4, i % 5 === 0 ? 23 : 11)
      c.rotate(pi / 30)
    }
  })
  const dial = material('#fffbed', 0.62, {
    map: badge,
    emissive: '#ffe3a7',
    emissiveMap: badge,
    emissiveIntensity: 0.36,
  })
  function chimes(p) {
    for (const [y, w, h, ma] of [
      [0.14, 2.76, 0.28, stone],
      [0.39, 2.48, 0.24, paper],
      [1.89, 2.16, 2.9, finish.masonry],
      [3.12, 2.49, 0.18, paper],
      [3.24, 2.42, 0.095, gold],
      [3.82, 2.18, 1.14, ink],
      [4.48, 2.38, 0.21, stone],
    ])
      block([0, y, 0], [w, h, w], ma)
    for (const side of [-1, 1]) {
      for (const f of [-1, 1]) block([side * 1.021, 1.85, f * 1.021], [0.21, 2.63, 0.21], stone)
      windowAt(0.47 * side, 0.67, 1.09, 0.58, 1.45)
      windowAt(1.09, 0.67, side * 0.47, 0.58, 1.45, pi / 2)
    }
    for (const a of [0, pi / 2, -pi / 2, pi]) {
      const q = 1.105
      block([q * sin(a), 2.22, q * cos(a)], [1.72, 1.78, 0.17], dark, [0, a, 0])
      add(new T.CircleGeometry(0.766, 48), dial, [1.21 * sin(a), 2.22, 1.21 * cos(a)], [0, a, 0])
      add(ring, gold, [1.23 * sin(a), 2.22, 1.23 * cos(a)], [0, a, 0], [0.81, 0.81, 0.81])
      for (const [t, len] of [
        [1.14, 0.36],
        [-0.98, 0.565],
      ]) {
        const off = len * 0.47 * sin(t)
        block(
          [1.24 * sin(a) + off * cos(a), 2.22 + len * 0.47 * cos(t), 1.24 * cos(a) - off * sin(a)],
          [0.062, len, 0.042],
          ink,
          [0, a, -t, 'YXZ'],
        )
      }
      add(gem, gold, [1.25 * sin(a), 2.22, 1.25 * cos(a)], null, [0.12, 0.12, 0.12])
      const b = a + pi / 4
      drum(1.27 * sin(b), 3.86, 1.27 * cos(b), 0.14, 1.14, paper)
    }
    // Open belfry with a swinging cast bell.
    block([0, 3.83, 0], [2.25, 1.09, 2.25], dark)
    const bell = motion(
      p,
      [
        [cone, 0, -0.38, 0, 0.37, 0.76, 0.37],
        [column, 0, -0.77, 0, 0.428, 0.1, 0.428],
        [oval, 0, -0.88, 0, 0.11, 0.13, 0.11],
      ],
      [0, 4.39, 1.25],
      gold,
    )
    for (const a of [0, pi / 2, -pi / 2, pi]) {
      const at = (y, r) => [r * sin(a), y, r * cos(a)]
      add(ring, gold, at(2.22, 1.223), [0, a, 0], [0.873, 0.873, 0.85])
      const b = a + pi / 4
      for (const [y, w, h, ma] of [
        [0.65, 0.193, 0.239, paper],
        [1.17, 0.166, 0.088, gold],
        [2.98, 0.166, 0.09, gold],
        [4.57, 0.21, 0.278, paper],
      ]) {
        drum(1.5 * sin(b), y, 1.5 * cos(b), w, h, ma)
      }
      spike(1.5 * sin(b), 5.06, 1.5 * cos(b), 0.215, 0.79, slate)
      add(gem, gold, [1.5 * sin(b), 5.5, 1.5 * cos(b)], null, [0.066, 0.135, 0.066])
    }
    roof(0, 0, 4.56, 1.65, 1.69)
    marker(p, 2.24, 1.28)
    movers.set(p.id, (t, u) => {
      bell.rotation.z = 0.52 * sin(9 * t) * u
    })
  }
  function hothouse(p) {
    for (const [r, y, h, ma] of [
      [2.12, 0.112, 0.234, stone],
      [2.02, 0.278, 0.15, paper],
      [1.86, 0.41, 0.122, gold],
      [1.84, 2.05, 0.11, dark],
      [1.87, 2.16, 0.07, gold],
    ])
      drum(0, y, 0, r, h, ma)
    // Segmented verdigris dome, open doors and glass panes between the ribs.
    add(
      new T.SphereGeometry(1, 24, 8, 0, tau, 0, pi * 0.5),
      optic,
      [0, 2.16, 0],
      null,
      [1.82, 1.48, 1.82],
    )
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12
      drum(1.77 * sin(a), 1.22, 1.77 * cos(a), 0.068, 1.66, dark)
      if (j > 0 && j < 11)
        block([1.72 * sin(a), 1.2, 1.72 * cos(a)], [0.88, 1.6, 0.062], finish.frost, [0, a, 0])
      for (let i = 0; i < 6; i++) {
        const at = (n) => [
          1.84 * cos((n * pi) / 12) * sin(a),
          2.16 + 1.51 * sin((n * pi) / 12),
          1.84 * cos((n * pi) / 12) * cos(a),
        ]
        limb(at(i), at(i + 1), 0.038, gold)
      }
    }
    for (const a of [0.18, 0.48, 0.86, 1.258]) {
      const r = 1.824 * cos(a)
      add(ring, gold, [0, 2.16 + 1.488 * sin(a), 0], [pi / 2, 0, 0], [r, r, 0.69])
    }
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * pi) / 6
      add(gem, glass, [1.844 * sin(a), 2.04, 1.844 * cos(a)], [0, a, 0], [0.081, 0.141, 0.056])
    }
    drum(0, 3.67, 0, 0.298, 0.159, gold)
    add(gem, glass, [0, 3.97, 0], null, [0.235, 0.41, 0.235])
    marker(p, 3.97)
    for (const s of [-1, 1]) {
      block([s * 0.87, 1.21, 1.57], [0.15, 1.79, 0.17], gold)
      limb([s * 0.9, 2.08, 1.58], [0, 2.71, 1.75], 0.07, gold)
      for (let j = 0; j < 4; j++) {
        const a = s * (j * 0.31 + 0.68)
        const height = 0.32 + 0.058 * cos(j * 2)
        add(
          oval,
          j % 2 ? leaf2 : leaf,
          [1.84 * sin(a), 0.528, 1.84 * cos(a)],
          [0, a, 0],
          [0.378, height, 0.267],
        )
        for (let k = 0; k < (low ? 3 : 6); k++) {
          const b = a + 0.137 * sin(k * 2.4)
          add(
            oval,
            k % 2 ? leaf2 : leaf3,
            [2.01 * sin(b), 0.68 + 0.132 * sin(7 * k), 2.01 * cos(b)],
            [0.62, b, 0.7 * sin(k), 'YXZ'],
            [0.066, 0.207, 0.057],
          )
          if (k % 2)
            add(
              gem,
              k === 3 ? m.pink : glass,
              [2.038 * sin(b), 0.8 + 0.132 * sin(7 * k), 2.038 * cos(b)],
              [0.42, b, 0],
              [0.071, 0.098, 0.071],
            )
        }
      }
    }
    drum(0, 0.68, 1.57, 0.072, 0.88, leaf2)
    for (const s of [-1, 1])
      add(oval, leaf3, [s * 0.225, 0.787, 1.721], [0, 0, -s * 0.75], [0.14, 0.38, 0.08])
    const petals = Array.from({ length: 16 }, (_, i) => {
      const a = i * 2.4,
        r = i < 9 ? 0.42 : 0.249
      return [
        oval,
        r * sin(a),
        r * cos(a),
        i < 9 ? 0 : 0.125,
        i < 9 ? 0.144 : 0.11,
        i < 9 ? 0.392 : 0.297,
        0.107,
        -a,
      ]
    })
    const bloom = motion(
      p,
      petals,
      [0, 1.35, 1.744],
      material('#ff9fb3', 0.65, { emissive: '#c63675', emissiveIntensity: 0.4 }),
    )
    add(oval, gold, [0, 1.35, 2.02], null, [0.196, 0.196, 0.125])
    add(gem, pearl, [0, 1.35, 2.125], null, [0.095, 0.139, 0.05])
    movers.set(p.id, (t, u) => {
      bloom.scale.setScalar(0.79 + 0.46 * u)
      bloom.rotation.z = 0.047 * sin(t) + u * 0.48
    })
  }
  let lake
  function pool(site) {
    lake = buildStarLake({ root, add, m, material, site, low })
    movers.set(site.id, lake.update)
  }
  function aerial(p) {
    for (const s of [-1, 0, 1]) {
      const h = s ? 1.95 : 2.94,
        x = s * 1.08
      drum(x, h / 2, 0, 0.066, h, gold)
      drum(x, 0.21, 0, 0.221, 0.42, stone)
      for (const a of [h * 0.37, h * 0.5, h * 0.63]) drum(x, a, 0, 0.107, 0.124, s ? dark : copper)
      add(ring, gold, [x, h, 0], null, [s ? 0.46 : 0.815, s ? 0.46 : 0.815, 1.5])
      add(ring, s ? dark : glass, [x, h, 0], null, [s ? 0.381 : 0.724, s ? 0.381 : 0.724, 0.72])
    }
    add(gem, glass, [0, 3.853, 0], null, [0.097, 0.17, 0.097])
    marker(p, 3.58)
    const ball = motion(
      p,
      [
        [oval, 0, 0, 0, 0.19, 0.19, 0.19],
        [oval, 0.27, 0.07, 0, 0.259, 0.062, 0.069, 0.43],
        [oval, -0.27, 0.07, 0, 0.259, 0.062, 0.069, -0.43],
      ],
      [0, 2.95, 0],
      gold,
    )
    movers.set(p.id, (t, u) => {
      ball.position.y = 2.95 + 0.173 * sin(t * 2.5)
      ball.rotation.y = p.face + 0.5 * sin(t * 2)
    })
  }
  let portal
  function gate(site) {
    portal = buildLibraryGate({ root, site, add, block, drum, m, gem, pearl, optic, canvas })
    marker(site, 4.25, 0.11)
    movers.set(site.id, portal.update)
  }
  for (const p of gardenSites) {
    place(p)
    ;({ chimes, hothouse, pool, aerial, gate })[p.id](p)
    place(null)
  }
  let clock = 0,
    spell = null,
    age = 0
  const motes = new T.InstancedMesh(gem, pearl, 36),
    helper = new T.Object3D()
  motes.visible = false
  motes.frustumCulled = false
  root.add(motes)
  return {
    cast(site) {
      spell = site
      age = 0
    },
    setNight(n) {
      finish.night(n)
      lake.setNight(n)
      portal.setNight(n)
      optic.emissiveIntensity = 0.34 + 0.5 * n
      dial.emissiveIntensity = 0.26 + 0.64 * n
    },
    update(dt, reduced) {
      const step = reduced ? 0 : dt
      clock += step
      if (spell) age += dt
      const pulse = spell ? ease(age / 0.7) * (1 - ease((age - 4.4) / 1.35)) : 0
      if (spell && age >= 5.75) spell = null
      for (const [id, move] of movers) move(clock, spell?.id === id ? pulse : 0, step, age)
      motes.visible = !!spell && !reduced
      if (!motes.visible) return
      for (let i = 0; i < motes.count; i++) {
        const a = i * 2.4 + clock * (0.96 + (i % 3) * 0.23),
          k = (i / 36 + clock * 0.45) % 1,
          r =
            spell.id === 'pool' ? 1.63 + 0.25 * sin(k * pi) : spell.r * (0.52 + 0.54 * sin(k * pi))
        helper.position.set(
          spell.x + r * sin(a),
          0.22 + k * (spell.id === 'pool' ? 2.37 : spell.top),
          spell.z + r * cos(a),
        )
        helper.rotation.set(0, a, 0)
        helper.scale.setScalar(pulse * (spell.id === 'pool' ? 0.037 : 0.069) * sin(pi * k))
        helper.scale.y *= 1.8
        helper.updateMatrix()
        motes.setMatrixAt(i, helper.matrix)
      }
      motes.instanceMatrix.needsUpdate = true
    },
  }
}
