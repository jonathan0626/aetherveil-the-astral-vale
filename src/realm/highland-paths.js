import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { heightAt, pathDistance, sanctuaries, sanctuaryTrails } from './valley.js'

const gold = 0xe6b465
const night = 0x182436
const pi = Math.PI

// Survey both shoulders near each station. Prefer flatter soil and leave
// clearance for the crossing path at a fork, even if it bends near the sign.
function survey(trail) {
  let distance = 0
  const sections = trail.slice(1).map(([x, z], i) => {
    const [a, b] = trail[i]
    const n = Math.hypot(x - a, z - b)
    const from = distance
    distance += n
    return { a, b, from, end: distance, dx: (x - a) / n, dz: (z - b) / n }
  })
  const count = Math.round(distance / 42)
  const markers = []
  for (let i = 0; i < count; i++) {
    const station = 6 + ((distance - 6) * i) / count
    let best = Infinity,
      choice
    for (const offset of i === 0 ? [0, 1.5] : [0, -3, 3, -6, 6]) {
      const at = station + offset
      const { a, b, from, dx, dz } = sections.find((s) => s.end >= at)
      for (const side of [1, -1]) {
        const x = a + (at - from) * dx - side * 3.38 * dz
        const z = b + (at - from) * dz + side * 3.38 * dx
        if (pathDistance(x, z) < 3.12) continue
        const grade = Math.hypot(
          heightAt(x + 0.5, z) - heightAt(x - 0.5, z),
          heightAt(x, z + 0.5) - heightAt(x, z - 0.5),
        )
        const score = grade + 0.035 * Math.abs(offset) + (i % 2 === 0 ? 0 : 0.06) * side
        if (score >= best) continue
        best = score
        choice = { x, z, y: heightAt(x, z), yaw: Math.atan2(-dz, dx) }
      }
    }
    if (choice) markers.push(choice)
  }
  return markers
}

function badge(points, depth = 0) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  return depth
    ? new T.ExtrudeGeometry(shape, {
        depth,
        bevelSegments: 1,
        bevelThickness: 0.017,
        bevelSize: 0.014,
      }).translate(0, 0, -depth / 2)
    : new T.ShapeGeometry(shape)
}

export function highlandPaths(site, low, texture, tex) {
  const trail = sanctuaryTrails[sanctuaries.findIndex((s) => s.id === site.id)]
  const markers = survey(trail)
  const group = new T.Group()
  group.name = site.en + ' trail'
  const amber = site.id === 'rookery'
  const enamel = amber ? 0x873831 : 0x246967
  const rock = amber ? 0x4b3944 : 0x304549
  const flame = amber ? 0xff9035 : 0x67ffcb
  const seeds = 0xce8959
  const solids = []
  const frame = [],
    polish = [],
    glow = [],
    points = []
  const shaft = new T.CylinderGeometry(0.8, 1, 1, low ? 6 : 8)
  const facet = new T.OctahedronGeometry(1)
  const chip = new T.DodecahedronGeometry(1)
  const unit = new T.Object3D()
  function put(batch, g, c, x, y, z, w = 1, h = w, d = w, yaw = 0, tilt = 0) {
    unit.position.set(x, y, z)
    unit.rotation.set(tilt, yaw, 0, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    batch.push({ g, color: new T.Color(c), matrix: unit.matrix.clone() })
  }
  const post = markers[0]
  const { x, y, z, yaw } = post
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  // The local X axis follows the trail's outgoing tangent. Keep the arrow
  // pointing along that axis when the player comes around to the back.
  function sign(batch, geo, color, u, v, w, width = 1, height = width, depth = width, pitch = 0) {
    put(
      batch,
      geo,
      color,
      x + u * c + w * s,
      y + v,
      z - u * s + w * c,
      width,
      height,
      depth,
      yaw,
      pitch,
    )
  }
  const disk = new T.CylinderGeometry(1, 1, 1, low ? 16 : 28)
  const rim = new T.TorusGeometry(0.632, 0.024, 4, low ? 20 : 36)
  sign(frame, shaft, rock, 0, 0.035, 0, 0.57, 1.35, 0.57)
  sign(frame, shaft, enamel, 0, 1.18, 0, 0.217, 1.15, 0.217)
  sign(frame, shaft, gold, 0, 2.27, 0, 0.135, 0.23, 0.135)
  sign(frame, shaft, gold, 0, 0.69, 0, 0.46, 0.145, 0.46)
  sign(frame, shaft, gold, 0, 1.72, 0, 0.24, 0.122, 0.24)
  sign(frame, disk, gold, 0, 3, 0, 0.736, 0.254, 0.736, pi / 2)
  sign(frame, disk, night, 0, 3, 0, 0.69, 0.288, 0.69, pi / 2)
  sign(frame, facet, gold, 0, 3.73, 0, 0.09, 0.21, 0.09)
  const outline = [
    [-1.01, 0.228],
    [0.79, 0.228],
    [0.79, 0.366],
    [1.46, 0],
    [0.79, -0.366],
    [0.79, -0.228],
    [-1.01, -0.228],
    [-0.86, 0],
  ]
  const pointer = badge(outline)
  const chevron = badge([
    [-0.16, 0.11],
    [0.07, 0.11],
    [0.2, 0],
    [0.07, -0.11],
    [-0.16, -0.11],
    [0, 0],
  ])
  sign(frame, badge(outline, 0.144), gold, 0, 2, 0)
  const motifs = amber
    ? [
        [
          [0.032, 0.145],
          [0.55, 0.373],
          [0.452, 0.188],
          [0.07, 0.008],
        ],
        [
          [0.087, -0.03],
          [0.425, 0.115],
          [0.32, -0.014],
          [0.12, -0.107],
        ],
        [
          [0.07, -0.109],
          [0.279, -0.093],
          [0.033, -0.429],
        ],
      ]
    : [
        [
          [0.045, 0.12],
          [0.472, 0.374],
          [0.388, 0.092],
          [0.233, -0.033],
          [0.052, -0.027],
        ],
        [
          [0.063, -0.088],
          [0.311, -0.089],
          [0.34, -0.162],
          [0.2, -0.263],
          [0.173, -0.402],
          [0.083, -0.246],
        ],
      ]
  for (const side of [-1, 1]) {
    sign(polish, rim, gold, 0, 3, 0.151 * side)
    sign(frame, pointer, night, 0.014, 2, 0.093 * side, 0.94, 0.77, 1)
    for (const u of [0.23, 0.58, 1.01]) sign(glow, chevron, site.hue, u, 2, 0.099 * side)
    for (const [i, shape] of motifs.entries()) {
      const wing = badge(shape.map(([u, v]) => [side * u, v]))
      for (const face of [-1, 1]) sign(glow, wing, i === 1 ? gold : flame, 0, 3, 0.16 * face)
    }
    sign(glow, facet, site.hue, 0, 3.003, side * 0.171, 0.049, 0.226, 0.04)
    sign(polish, facet, gold, -0.62, 2, 0.097 * side, 0.113, 0.127, 0.05)
  }
  solids.push({ x, z, r: 0.54, top: y + 3.89 })
  for (let i = 1; i < markers.length; i++) {
    const { x, y, z } = markers[i]
    const height = 0.62 + 0.08 * (i % 3)
    // Deep, tapered footings bridge small differences in terrain LOD.
    put(frame, shaft, rock, x, y - 0.19, z, 0.43, 1.15, 0.43)
    put(frame, shaft, gold, x, y + 0.345, z, 0.39, 0.072, 0.39)
    put(frame, shaft, enamel, x, y + 0.41, z, 0.355, 0.105, 0.355)
    put(glow, facet, flame, x, y + height, z, 0.219, height - 0.32, 0.219)
    put(polish, shaft, gold, x, y + 2 * height - 0.36, z, 0.183, 0.107, 0.183)
    points.push(x, y + height, z)
    solids.push({ x, z, r: 0.39, top: y + 2 * height - 0.31 })
    // Slender russet heather leads to the phoenix. Broader green fronds
    // echo the foliage at the conservatory.
    for (let k = 0; k < (low ? 5 : 8); k++) {
      const a = i + k * 2.4
      const px = x + 0.49 * Math.sin(a),
        pz = z + 0.49 * Math.cos(a)
      const py = heightAt(px, pz)
      const blade = 0.24 + 0.07 * (k % 4)
      if (k < 3) put(polish, chip, rock, px, py - 0.06, pz, 0.29, 0.24, 0.265, a)
      put(
        polish,
        facet,
        amber ? 0xbc6035 : 0x368760,
        px,
        py + blade * 0.56,
        pz,
        amber ? 0.054 : 0.133,
        blade,
        0.04,
        a,
        amber ? 0.28 : 0.79,
      )
      if (amber && k % 2 === 0)
        put(
          polish,
          facet,
          seeds,
          px + 0.075 * Math.sin(a),
          py + blade * 1.46,
          pz + 0.075 * Math.cos(a),
          0.048,
          0.134,
          0.048,
        )
    }
  }
  function batch(parts, material) {
    const mesh = new T.Mesh(assembleStatic(parts), material)
    group.add(mesh)
    return mesh
  }
  const bronze = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    metalness: 0.21,
    roughness: 0.51,
  })
  batch(frame, bronze)
  const leaves = batch(polish, bronze)
  const beacons = batch(
    glow,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      color: new T.Color(2.05, 2.05, 2.05),
    }),
  )
  const halos = tex
    ? new T.Points(
        new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)),
        new T.PointsMaterial({
          map: tex,
          size: 1.74,
          color: flame,
          opacity: 0.67,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      )
    : null
  if (halos) group.add(halos)
  function update(time, eye) {
    let nearest = Infinity
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i]
      nearest = Math.min(nearest, (m.x - eye.x) ** 2 + (m.z - eye.z) ** 2)
    }
    group.visible = nearest < (group.visible ? 144 : 135) ** 2
    if (!group.visible) return
    leaves.visible = nearest < (low ? 45 : 72) ** 2
    if (halos) halos.visible = nearest < 85 ** 2
    beacons.material.color.setScalar(2.04 + 0.17 * Math.sin(1.84 * time))
  }
  return { group, solids, update }
}
