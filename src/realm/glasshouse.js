import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const pi = Math.PI
const tau = 2 * pi
const center = -13
const verdigris = 0x338b7e
const bronze = 0x975735
const gilt = 0xe2af61
const slate = 0x30454e
const ivory = 0xf3deb5
const mint = 0x74fbbb

// Each row of scales follows the curved edge of one lobe. The dark veins
// converge at the thorax. A single two-sided mesh contains both lobes.
function swallowtail(low) {
  const points = [],
    tint = [],
    index = []
  const ink = 0x101a38
  function vertex(x, y, z, c) {
    points.push(x, y, z)
    const { r, g, b } = new T.Color(c)
    tint.push(r, g, b)
  }
  function fan(arc, fore) {
    const curve = new T.CatmullRomCurve3(arc.map(([x, y]) => new T.Vector3(x, y, 0)))
    const ribs = arc.length - 1
    const bands = fore
      ? [0x101635, 0x264b9c, 0x1ab0c6, 0x73fbce, 0x2865af, ink, 0xc4eefa, ink, 0xd29534]
      : [0x36215b, 0x431d9a, 0x9860ed, 0x86eecb, 0x5243a1, ink, 0xffba3a, ink, 0xd86725]
    const stripe = [0, 0.21, 0.47, 0.65, 0.73, 0.78, 0.856, 0.926, 0.977, 1]
    const n = low ? 2 : 4
    for (let j = 0; j < ribs; j++) {
      for (let k = 0; k <= n + 2; k++) {
        const u = k === 0 ? 0 : k === n + 2 ? 1 : 0.102 + (0.796 * (k - 1)) / n
        const a = curve.getPoint((j + u) / ribs)
        const edge = k === 0 || k === n + 2
        for (let i = 0; i < stripe.length; i++) {
          let f = stripe[i]
          // The cream submarginal spots are tapered into the navy border.
          if (i === 6 || i === 7) f = 0.89 + (f - 0.89) * Math.sin(u * pi) * 1.31
          const stem = fore ? 0.006 : -0.008
          const z =
            (fore ? 0.08 : -0.025) +
            0.25 * Math.sin(pi * f) -
            0.085 * f * f +
            0.032 * Math.sin(pi * u)
          const next = points.length / 3
          vertex(
            0.056 + a.x * f,
            stem + a.y * f,
            z,
            (edge || (i === 6 && k === 1)) && i !== 9 ? ink : bands[i],
          )
          if (k > 0 && i > 0) {
            const before = next - stripe.length
            index.push(before - 1, before, next - 1, before, next, next - 1)
          }
        }
      }
    }
  }
  fan(
    [
      [0.28, 0.57],
      [0.86, 1.04],
      [1.74, 1.51],
      [2.45, 1.74],
      [2.68, 1.62],
      [2.56, 1.15],
      [2.34, 0.7],
      [2.09, 0.31],
      [1.8, 0.025],
      [1.49, -0.13],
      [1.03, -0.29],
    ],
    true,
  )
  fan(
    [
      [1.54, 0.17],
      [1.74, -0.33],
      [1.65, -0.71],
      [1.46, -0.95],
      [1.24, -1.1],
      [1.24, -1.48],
      [1.3, -1.96],
      [1.06, -1.73],
      [0.88, -1.31],
      [0.58, -1.21],
      [0.28, -0.95],
      [0.11, -0.52],
    ],
    false,
  )
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

// A leaf is a folded ribbon. Its central ridge catches the light from the
// open lantern while the sides turn down and the tip dips toward the floor.
function blade(n, petal) {
  const pos = [],
    idx = []
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      v = Math.sin(u * pi)
    const width = 0.015 + v * (petal ? 0.26 : 0.17)
    for (const side of [-1, 0, 1]) {
      const rise = petal ? u * u * 0.68 : 0.45 * v + 0.32 * u
      pos.push(side * width, rise + (side === 0 ? 0.083 * v : 0), u)
    }
    const a = i * 3
    if (i < n)
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function glasshouse(site, low, texture, tex) {
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  const solids = []
  function solid(x, z, r, top, bottom) {
    solids.push({
      x: site.x + x,
      z: site.z + z,
      r,
      top: site.y + top,
      bottom: bottom === undefined ? undefined : site.y + bottom,
    })
  }
  const frame = [],
    stone = [],
    glass = [],
    sparks = [],
    plants = [],
    body = []
  const unit = new T.Object3D()
  function put(list, g, c, x, y, z, w = 1, h = w, d = w, yaw = 0, tilt = 0) {
    unit.position.set(x, y, z)
    unit.rotation.set(tilt, yaw, 0, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    list.push({ g, color: new T.Color(c), matrix: unit.matrix.clone() })
  }
  const v = (x, y, z) => new T.Vector3(x, y, z)
  const sweep = (path, n, r) => new T.TubeGeometry(new T.CatmullRomCurve3(path), n, r, low ? 4 : 6)
  const lathe = (profile, n = low ? 8 : 12) =>
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      n,
    )
  const orb = new T.SphereGeometry(1, low ? 7 : 10, low ? 4 : 6)
  const drop = new T.OctahedronGeometry()
  const ring = new T.TorusGeometry(1, 0.016, low ? 4 : 6, low ? 32 : 48)
  const pin = new T.CylinderGeometry(1, 1, 1, low ? 6 : 8, 1, true)
  const column = lathe([
    [0.72, -0.15],
    [0.72, 0.26],
    [0.59, 0.35],
    [0.52, 0.69],
    [0.4, 0.78],
    [0.27, 1.19],
    [0.2, 4.61],
    [0.35, 4.93],
    [0.52, 5.09],
  ])
  const joint = lathe([
    [0.48, -0.13],
    [0.57, -0.05],
    [0.57, 0.05],
    [0.48, 0.13],
  ])
  const ceiling = 5.08
  const radius = 8.42
  const profile = [
    [radius, ceiling],
    [8.28, 6.24],
    [7.76, 7.53],
    [6.73, 8.72],
    [5.34, 9.62],
    [3.52, 10.28],
    [1.62, 10.78],
  ]
  const dome = (k, arc) =>
    new T.LatheGeometry(
      profile.slice(k, k + 2).map(([r, h]) => new T.Vector2(r, h)),
      low ? 1 : 2,
      0,
      arc,
    )
  const divisions = 16
  const arc = tau / divisions
  const prism = profile.slice(1).map((_, i) => dome(i, arc))
  const rib = sweep(
    profile.map(([r, h]) => v(0, h, r)),
    low ? 8 : 14,
    0.11,
  )
  const fans = [-1, 1].map((dir) =>
    sweep(
      [
        v(0, 2.04, radius),
        v(dir * 0.21, 3.36, radius),
        v(dir * 0.94, 4.44, 8.32),
        v(dir * 2.64, 5.08, 8),
      ],
      low ? 6 : 10,
      0.085,
    ),
  )
  const glassColors = [0x299d91, 0x54cec2, 0xa2f8e9, 0x548ba9, 0x84ddcb]
  const cornice = lathe(
    [
      [8.06, 4.93],
      [8.36, 4.94],
      [8.59, 5.06],
      [8.59, 5.23],
      [8.36, 5.33],
      [8.23, 5.32],
    ],
    low ? 32 : 48,
  )
  put(frame, cornice, verdigris, 0, 0, center)
  for (let k = 0; k < divisions; k++) {
    const a = k * arc
    for (let i = 0; i < prism.length; i++) {
      const c = glassColors[((k % 4) + i * 2) % glassColors.length]
      put(glass, prism[i], c, 0, 0, center, 1, 1, 1, a)
    }
    put(frame, rib, k % 2 ? bronze : gilt, 0, 0, center, 1, 1, 1, a)
    put(
      sparks,
      drop,
      mint,
      8.59 * Math.sin(a),
      5.11,
      center + 8.59 * Math.cos(a),
      0.122,
      0.31,
      0.122,
      a,
    )
    if (k % 2 !== 0 || k % 8 === 0) continue
    const x = radius * Math.sin(a),
      z = center + radius * Math.cos(a)
    put(stone, column, slate, x, 0, z)
    put(frame, joint, gilt, x, 0.77, z)
    put(frame, joint, gilt, x, 4.86, z)
    for (const arch of fans) put(frame, arch, verdigris, 0, 0, center, 1, 1, 1, a)
    put(frame, pin, gilt, x, 2.34, z, 0.38, 0.18, 0.38)
    put(sparks, drop, 0xffcf75, x, 3.5, z, 0.33, 0.76, 0.33)
    solid(x, z, 0.59, 5.22)
  }
  for (const [r, y] of [
    [8.58, 5.24],
    [7.78, 7.53],
    [5.36, 9.62],
    [1.66, 10.77],
  ]) {
    put(frame, ring, gilt, 0, y, center, r, r, r, 0, pi / 2)
  }
  const crown = lathe([
    [0, 10.64],
    [1.76, 10.64],
    [1.76, 10.91],
    [1.28, 11.08],
    [1.18, 11.98],
    [1.43, 12.21],
    [0.69, 12.62],
    [0.28, 13],
    [0, 14.48],
  ])
  put(frame, crown, verdigris, 0, 0, center)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    put(
      sparks,
      drop,
      0xffdd82,
      1.26 * Math.sin(a),
      11.54,
      center + 1.26 * Math.cos(a),
      0.27,
      0.42,
      0.11,
      a,
    )
  }
  put(frame, joint, gilt, 0, 12.19, center, 2.58, 0.8, 2.58)
  put(sparks, orb, mint, 0, 13.8, center, 0.25)
  // Separate overhead bands let a walker or a rider travel below the roof.
  // A single solid cylinder would also close the passage at ground level.
  for (let j = 0; j < 3; j++) {
    const n = [17, 12, 6][j]
    const r = [7.68, 5.5, 2.93][j]
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n
      solid(
        r * Math.sin(a),
        center + r * Math.cos(a),
        [1.39, 1.39, 1.44][j],
        [8.5, 9.96, 10.78][j],
        [4.94, 8, 9.46][j],
      )
    }
  }
  solid(0, center, 1.78, 13.98, 10.25)

  const leaf = blade(low ? 3 : 5, false)
  const petal = blade(low ? 2 : 4, true)
  const bowl = lathe([
    [0.68, -0.12],
    [0.68, 0.22],
    [0.53, 0.37],
    [0.98, 0.78],
    [1, 0.93],
    [0.88, 0.98],
    [0, 0.91],
  ])
  const random = prng(906)
  const greens = [0x248e6c, 0x236765, 0x89c278, 0x387558, 0x5d9b6c]
  function planter(x, z, size, c) {
    put(stone, bowl, 0x47706b, x, 0, z, size)
    put(frame, joint, gilt, x, 0.81 * size, z, 1.79 * size, 0.48 * size, 1.79 * size)
    solid(x, z, size * 0.92, size * 1.06)
    for (let i = 0; i < (low ? 12 : 21); i++) {
      const yaw = i * 2.399
      const scale = size * (1.08 + 0.56 * random())
      put(
        plants,
        leaf,
        greens[i % 5],
        x + 0.31 * size * Math.sin(yaw),
        0.94 * size,
        z,
        scale,
        scale * 1.13,
        scale,
        yaw,
        0.42 - random() * 1.1,
      )
    }
    const height = 2.53 * size
    put(plants, pin, 0x6d974c, x, 1.68 * size, z, 0.046, 1.71 * size, 0.046)
    for (let i = 0; i < (low ? 10 : 16); i++) {
      const k = i % 2
      const scale = size * (k ? 0.74 : 0.88)
      put(
        plants,
        petal,
        k ? ivory : c,
        x,
        height,
        z,
        scale,
        scale,
        scale,
        i * 2.399,
        k ? -0.18 : 0.48,
      )
    }
    put(sparks, orb, 0xffcc72, x, height + 0.42 * size, z, 0.32 * size, 0.46 * size, 0.32 * size)
  }
  for (const d of [-1, 1]) {
    planter(5.42 * d, -7.99, 1.05, 0xe98986)
    planter(8.34 * d, -3.87, 0.67, 0xd8779f)
    planter(6.95 * d, -16, 1.34, 0xe994b3)
    planter(5.7 * d, -20.54, 0.81, 0xffae5d)
  }
  // A thin tiled walkway keeps the floor height within a walking step.
  const tile = new T.BoxGeometry(1, 1, 1)
  for (let j = 0; j < 14; j++) {
    const z = 1 - j * 1.52
    for (const side of [-1, 1]) {
      put(
        stone,
        tile,
        (j + (side > 0)) % 2 ? 0x758987 : 0x8fa29a,
        side * 1.14,
        -0.03,
        z,
        2.23,
        0.145,
        1.46,
      )
      put(frame, tile, gilt, side * 2.09, 0.052, z, 0.058, 0.018, 1.46)
    }
  }
  for (const r of [1.4, 1.74, 2.11]) {
    put(frame, ring, gilt, 0, 0.071, center, r, r, r, 0, pi / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    put(
      sparks,
      drop,
      mint,
      1.56 * Math.sin(a),
      0.09,
      center + 1.56 * Math.cos(a),
      0.055,
      0.04,
      i % 2 ? 0.08 : 0.29,
      a,
    )
  }

  function batch(parent, name, parts, material) {
    const mesh = new T.Mesh(assembleStatic(parts), material)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.36 })
  const porcelain = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    map: texture ?? null,
  })
  if (texture)
    porcelain.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv=(position.xz+position.y*vec2(.5,1.0))*.22;`,
      )
    }
  const panes = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    metalness: 0.15,
    roughness: 0.22,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  })
  panes.forceSinglePass = true
  batch(group, 'Rotunda', stone, porcelain)
  batch(group, 'Ribs', frame, metal)
  batch(group, 'Opaline vault', glass, panes)
  const foliage = batch(
    group,
    'Orchids',
    plants,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.67 }),
  )
  const beacons = batch(
    group,
    'Firefly pearls',
    sparks,
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.1, 2.1, 2.1) }),
  )
  const butterfly = new T.Group()
  butterfly.name = 'Glasswing'
  group.add(butterfly)
  const shell = 0x253351
  const antenna = sweep(
    [v(0.038, 0.44, 0), v(0.13, 0.72, 0.1), v(0.36, 0.9, 0.08), v(0.47, 1.02, 0)],
    low ? 6 : 10,
    0.016,
  )
  put(body, orb, shell, 0, 0, 0, 0.14, 0.38, 0.19)
  put(body, orb, shell, 0, 0.4, 0, 0.164, 0.18, 0.16)
  put(body, orb, 0x177979, 0, -0.45, 0, 0.112, 0.55, 0.117)
  for (let i = 0; i < 5; i++) put(body, pin, ivory, 0, -0.29 - i * 0.12, 0, 0.116, 0.032, 0.124)
  for (const side of [-1, 1]) {
    put(body, antenna, gilt, 0, 0, 0, 1, 1, 1, side < 0 ? pi : 0)
    put(body, orb, gilt, side * 0.47, 1.02, 0, 0.038)
    put(body, orb, mint, side * 0.11, 0.43, 0.085, 0.084, 0.112, 0.096)
  }
  batch(butterfly, 'Thorax', body, new T.MeshBasicMaterial({ vertexColors: true }))
  const wing = swallowtail(low)
  const scales = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    color: new T.Color(1.09, 1.09, 1.09),
  })
  const right = new T.Mesh(wing, scales),
    left = new T.Mesh(wing, scales)
  right.name = 'Right wing'
  left.name = 'Left wing'
  left.scale.x = -1
  butterfly.add(right, left)
  if (tex) {
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        color: site.hue,
        opacity: 0.37,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    )
    halo.position.z = -0.58
    halo.scale.setScalar(7.4)
    butterfly.add(halo)
  }
  let last = -1
  function update(time, eye) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 334 : 313) ** 2
    if (!group.visible) return
    foliage.visible = d2 < (low ? 84 : 128) ** 2
    beacons.visible = d2 < 168 ** 2
    butterfly.visible = d2 < 124 ** 2
    if (!butterfly.visible || time === last) return
    last = time
    const drift = Math.sin(time * 0.77)
    const beat = time * 7.8 + 1.9 * Math.sin(time * 0.91)
    const flap = 0.28 + 0.61 * Math.sin(beat) - 0.09 * Math.sin(2 * beat)
    butterfly.position.set(
      0.87 * drift,
      4.09 + 0.21 * Math.sin(time * 1.8) - 0.065 * Math.cos(beat),
      center + 1.18 + 0.55 * Math.cos(time * 0.62),
    )
    butterfly.rotation.set(
      -0.23 + 0.053 * Math.cos(beat),
      -0.22 * Math.cos(time * 0.77),
      -0.126 * drift,
      'YXZ',
    )
    left.rotation.y = flap
    right.rotation.y = -flap
  }
  return { group, solids, update, subject: butterfly }
}
