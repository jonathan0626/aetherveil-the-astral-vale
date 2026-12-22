import * as T from 'three'
import { assembleStatic } from '../garden/static-batch.js'
import { seals, prng } from './valley.js'
import { hangingGardens } from './hanging-gardens.js'

export function gleam() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [stop, a] of [
    [0, 1],
    [0.09, 0.87],
    [0.26, 0.32],
    [0.5, 0.11],
    [1, 0],
  ])
    g.addColorStop(stop, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
export function halo(texture, color, size, opacity = 0.72) {
  const m = new T.SpriteMaterial({
    color,
    map: texture,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity,
  })
  const s = new T.Sprite(m)
  s.scale.set(size, size, 1)
  return s
}
export function gemShape() {
  const geo = new T.LatheGeometry(
    [
      [0, -1.46],
      [0.55, -0.74],
      [0.59, 0.65],
      [0.43, 0.97],
      [0, 1.5],
    ].map((p) => new T.Vector2(...p)),
    6,
  )
  return geo
}

export function sanctuaries(scene, texture, low) {
  const solid = [],
    bright = [],
    solids = []
  // Independent seed at the start of the frost field, so changing the
  // garden's vegetation never rearranges the crystal paths.
  const random = prng(1036281196)
  const stone = 0xb6af9c,
    bronze = 0xb07b3e,
    gold = 0xf0bd60,
    iron = 0x30404c
  const block = new T.BoxGeometry(1, 1, 1)
  const gem = gemShape()
  const shape = new T.Object3D()
  const rings = new T.TorusGeometry(1, 0.018, 6, 64)
  const prism = new T.CylinderGeometry(1, 1, 1, 12)
  const basalt = new T.DodecahedronGeometry(1, 0)
  const cap = new T.ConeGeometry(1, 1, 8)
  const stud = new T.SphereGeometry(1, 6, 4)
  function part(g, c, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, lit = false) {
    shape.position.set(x, y, z)
    shape.rotation.set(rx, ry, rz, 'YXZ')
    shape.scale.set(sx, sy, sz)
    shape.updateMatrix()
    ;(lit ? bright : solid).push({ g, color: new T.Color(c), matrix: shape.matrix.clone() })
  }
  const line = (pts, r, c, lit = false) => {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
    part(new T.TubeGeometry(curve, 12, r, 6, false), c, 0, 0, 0, 1, 1, 1, 0, 0, 0, lit)
  }
  const orbs = []
  // Each glade has a different skyline and a common readable magic device.
  for (const [index, s] of seals.entries()) {
    const { x, y, z, hue } = s
    for (let i = 0; i < 3; i++)
      part(
        prism,
        [iron, bronze, stone][i],
        x,
        y + 0.04 + 0.09 * i,
        z,
        1.88 - 0.22 * i,
        0.11,
        1.88 - 0.22 * i,
      )
    part(rings, hue, x, y + 0.29, z, 1.24, 1.24, 1.24, Math.PI / 2, 0, 0, true)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12
      part(
        block,
        gold,
        x + 1.02 * Math.sin(a),
        y + 0.291,
        z + 1.02 * Math.cos(a),
        0.065,
        0.02,
        i % 3 ? 0.14 : 0.3,
        0,
        a,
      )
    }
    part(prism, iron, x, y + 0.58, z, 0.46, 0.72, 0.46)
    for (let i = 0; i < 4; i++) part(prism, gold, x, y + 0.4 + i * 0.18, z, 0.52, 0.04, 0.52)
    part(new T.CylinderGeometry(0.68, 0.41, 0.29, 12), bronze, x, y + 0.96, z, 1)
    part(prism, hue, x, y + 1.12, z, 0.58, 0.036, 0.58, 0, 0, 0, true)
    solids.push({ x, z, r: 0.53, top: y + 1.2 })
    const group = new T.Group()
    scene.add(group)
    const core = new T.Mesh(
      gem,
      new T.MeshStandardMaterial({
        color: hue,
        emissive: hue,
        emissiveIntensity: 0.95,
        flatShading: true,
        roughness: 0.12,
      }),
    )
    core.scale.set(0.43, 0.32, 0.43)
    const aura = halo(texture, hue, 3.7)
    group.add(core, aura)
    for (let i = 0; i < 2; i++) {
      const rim = new T.Mesh(
        rings,
        new T.MeshStandardMaterial({ color: gold, emissive: hue, emissiveIntensity: 0.45 }),
      )
      rim.rotation.set(0.42 + i * 1.22, 0.4, 0)
      rim.scale.setScalar(0.67 + i * 0.11)
      group.add(rim)
    }
    const column = new T.Mesh(
      new T.CylinderGeometry(0.07, 0.28, 53, 10, 1, true),
      new T.MeshBasicMaterial({
        color: hue,
        blending: T.AdditiveBlending,
        opacity: 0.22,
        transparent: true,
        depthWrite: false,
      }),
    )
    column.position.set(x, y + 28.4, z)
    scene.add(column)
    orbs.push({ s, group, aura, core, column })
    if (!index) continue
    if (s.id === 'grove') solids.push({ x, z: z - 6, r: 2.15, top: y + 12 })
    if (s.id === 'observatory') {
      // The solar meridian is graduated by hand at quarter hours.
      for (let i = 0; i < 4; i++)
        part(
          rings,
          i % 2 ? gold : bronze,
          x,
          y + 8,
          z - 3,
          7 + i * 0.54,
          7 + i * 0.54,
          7 + i * 0.54,
          0.4 * i,
          0.63 * i,
        )
      part(stud, hue, x, y + 8, z - 3, 1.9, 1.9, 1.9, 0, 0, 0, true)
      const sun = halo(texture, hue, 20)
      sun.position.set(x, y + 8, z - 3)
      scene.add(sun)
      for (let j = 0; j < 96; j++) {
        const a = (j * Math.PI) / 48
        part(
          block,
          j % 4 ? bronze : gold,
          x + 7.32 * Math.cos(a),
          y + 8 + 7.32 * Math.sin(a),
          z - 3,
          j % 4 ? 0.47 : 1.24,
          0.095,
          0.18,
          0,
          0,
          a,
        )
      }
      solids.push({ x, z: z - 3, r: 1.93, top: y + 9.9 })
    }
    if (s.id === 'abbey') {
      for (let i = 0; i < 12; i++) {
        if (i === 0 || i === 3 || i === 9) continue
        const a = (i * Math.PI) / 6,
          X = x + 9 * Math.sin(a),
          Z = z + 9 * Math.cos(a)
        const h = i === 2 ? 3 : i === 10 ? 5 : 9
        part(prism, stone, X, y + h / 2, Z, 0.6, h, 0.6)
        for (const dy of [0, 0.3, 0.85, h - 0.6, h])
          part(prism, bronze, X, y + dy, Z, 0.84, 0.2, 0.84)
        part(cap, iron, X, y + h + 1.3, Z, 1.1, 2.5, 1.1)
        part(gem, hue, X, y + h + 2.65, Z, 0.24, 0.42, 0.24, 0, 0, 0, true)
        if (i >= 4 && i < 8) {
          const v = (t) => [
            x + 9 * Math.sin(a + (t * Math.PI) / 6),
            y + 7.2 + 3.7 * Math.sin(Math.PI * t),
            z + 9 * Math.cos(a + (t * Math.PI) / 6),
          ]
          line([v(0), v(0.25), v(0.5), v(0.75), v(1)], 0.51, stone)
        }
        solids.push({ x: X, z: Z, r: 0.7, top: y + h + 2.6 })
      }
    }
    if (s.id === 'rift') {
      for (let j = 0; j < 86; j++) {
        const a = 0.74 + random() * 4.8,
          r = 7 + random() * 6,
          h = 2 + random() ** 3 * 19
        const X = x + r * Math.sin(a),
          Z = z + r * Math.cos(a)
        part(
          gem,
          j % 4 ? 0x6589c1 : 0xb5f1fc,
          X,
          y + h * 0.31,
          Z,
          h * 0.21,
          h * 0.52,
          h * 0.21,
          0.04 + random() * 0.36,
          a,
          0.2,
        )
        part(gem, hue, X, y + h * 0.46, Z, h * 0.073, h * 0.48, h * 0.073, 0.22, a, 0.2, true)
        if (h > 5) solids.push({ x: X, z: Z, r: h * 0.105, top: y + h })
      }
    }
  }
  // Lantern temples float above the valley. The same ridged blue roofs
  // and brass bands as the palace remain legible against the bright sky.
  const islands = [
    [-85, 40, -28, 9],
    [86, 59, -39, 12],
    [-167, 73, 54, 16],
    [148, 58, 141, 11],
    [20, 67, 195, 19],
    [-132, 58, -133, 15],
    [84, 77, -143, 7],
  ]
  const garden = hangingGardens(
    scene,
    texture,
    low,
    seals.find((s) => s.id === 'grove'),
    islands,
  )
  const cornice = new T.CylinderGeometry(0.54, 1, 1, 8)
  const pillar = new T.LatheGeometry(
    [
      [0.066, 0.16],
      [0.066, 0.205],
      [0.047, 0.23],
      [0.039, 0.511],
      [0.059, 0.53],
      [0.059, 0.57],
    ].map((p) => new T.Vector2(...p)),
    low ? 6 : 9,
  )
  const arch = new T.TorusGeometry(0.25, 0.037, low ? 3 : 5, low ? 7 : 10, Math.PI)
  const seam = new T.CylinderGeometry(0.002, 0.008, 0.718, 3, 1, true)
  const tile = 0x285077,
    alabaster = 0xe5d5bf
  for (const [a, b, c, r] of islands) {
    for (let i = 0; i < 22; i++) {
      const theta = i * 2.4,
        d = r * random() * 0.7,
        k = 1 - d / r
      part(
        basalt,
        [0x5e5267, 0x817889, 0x585768, 0x736c86][i % 4],
        a + d * Math.sin(theta),
        b - r * k * 0.73,
        c + d * Math.cos(theta),
        r * 0.36,
        r * k * 0.81,
        r * 0.37,
        0.05,
        theta,
        0.14,
      )
    }
    part(prism, 0x79966d, a, b + 0.48, c, r * 0.93, 1.1, r * 0.93)
    const base = b + 1.03,
      top = base + 0.72 * r
    const tier = (color, h, w, d, geo = prism) =>
      part(geo, color, a, base + r * h, c, r * w, r * d, r * w)
    tier(stone, 0.04, 0.76, 0.08)
    tier(alabaster, 0.094, 0.68, 0.038)
    for (let j = 0; j < 6; j++) {
      const q = ((j + 0.5) * Math.PI) / 3
      const x = a + Math.sin(q) * r * 0.5,
        z = c + Math.cos(q) * r * 0.5
      part(pillar, alabaster, x, base, z, r)
      for (const h of [0.15, 0.538])
        part(block, gold, x, base + h * r, z, r * 0.141, r * 0.061, r * 0.141, 0, q)
      const angle = q + Math.PI / 6
      part(
        arch,
        alabaster,
        a + Math.sin(angle) * r * 0.433,
        base + r * 0.541,
        c + Math.cos(angle) * r * 0.433,
        r,
        r * 0.82,
        r,
        0,
        angle,
      )
      solids.push({ x, z, r: r * 0.052, bottom: base, top })
    }
    tier(alabaster, 0.76, 0.62, 0.085)
    tier(gold, 0.815, 0.69, 0.04)
    tier(tile, 0.933, 0.7, 0.2, cornice)
    tier(gold, 1.047, 0.41, 0.033)
    tier(tile, 1.356, 0.411, 0.59, cap)
    tier(gold, 1.58, 0.066, 0.082, stud)
    tier(gold, 1.695, 0.044, 0.21, cap)
    for (let j = 0; j < 8; j++) {
      const angle = (j * Math.PI) / 4
      part(
        seam,
        gold,
        a + Math.sin(angle) * r * 0.206,
        base + r * 1.356,
        c + Math.cos(angle) * r * 0.206,
        r,
        r,
        r,
        -0.608,
        angle,
      )
    }
    part(gem, 0x78dcff, a, base + r * 0.422, c, r * 0.19, r * 0.19, r * 0.19, 0, 0, 0, true)
    part(
      rings,
      0xffd47f,
      a,
      base + r * 0.43,
      c,
      r * 0.37,
      r * 0.37,
      r * 0.37,
      Math.PI * 0.37,
      0,
      0,
      true,
    )
    const aura = halo(texture, 0x4cdeff, r * 1.29, 0.76)
    aura.position.set(a, base + r * 0.43, c)
    scene.add(aura)
    for (let k = 0; k < 8; k++)
      part(
        basalt,
        0x70607b,
        a + r * (random() - 0.5),
        b - r * (1.5 + random()),
        c + r * (random() - 0.5),
        0.24 + random(),
      )
    solids.push(
      { x: a, z: c, r: r * 0.89, top: base + r * 0.109, bottom: b - 1.5 * r },
      { x: a, z: c, r: r * 0.13, bottom: base, top: base + r * 0.71 },
      { x: a, z: c, r: r * 0.69, bottom: top, top: base + 1.03 * r },
      { x: a, z: c, r: r * 0.37, bottom: base + 1.03 * r, top: base + 1.26 * r },
      { x: a, z: c, r: r * 0.23, bottom: base + 1.26 * r, top: base + 1.49 * r },
      { x: a, z: c, r: r * 0.08, bottom: base + 1.49 * r, top: base + 1.79 * r },
    )
  }
  for (const [batch, material] of [
    [solid, new T.MeshStandardMaterial({ roughness: 0.73, vertexColors: true })],
    [bright, new T.MeshBasicMaterial({ vertexColors: true })],
  ]) {
    const model = new T.Mesh(assembleStatic(batch), material)
    model.castShadow = model.receiveShadow = batch === solid
    scene.add(model)
  }
  // Starlight rising from the seals. One points call for all five sites.
  const count = low ? 160 : 430
  const pos = new Float32Array(count * 3),
    tint = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) new T.Color(seals[i % 5].hue).toArray(tint, 3 * i)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      map: texture,
      size: 0.47,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  points.frustumCulled = false
  scene.add(points)
  return {
    solids,
    update(t, found) {
      garden(t)
      for (const [i, { s, group, aura, core, column }] of orbs.entries()) {
        const lit = found.has(s.id)
        group.position.set(s.x, s.y + 2.05 + 0.17 * Math.sin(t * 1.7 + i), s.z)
        group.rotation.y = t * 0.78 + i
        column.visible = !lit
        core.material.emissiveIntensity = lit ? 1.95 : 0.65
        aura.scale.setScalar((lit ? 6 : 3.9) + 0.4 * Math.sin(t * 2 + i))
      }
      for (let i = 0; i < count; i++) {
        const s = seals[i % 5],
          h = (t * 0.18 + i * 1.257) % 1,
          a = t * (i % 2 ? 0.8 : -0.54) + i * 1.62
        const r = 0.41 + Math.sin(h * Math.PI) * (i % 8) * 0.23
        pos[3 * i] = s.x + Math.cos(a) * r
        pos[3 * i + 1] = s.y + 0.37 + h * 4.2
        pos[3 * i + 2] = s.z + Math.sin(a) * r
      }
      geo.attributes.position.needsUpdate = true
    },
  }
}
