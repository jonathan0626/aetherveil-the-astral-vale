import * as T from 'three'
import { parts, joint } from './shapes.js'

const silver = '#bfdfff',
  blue = '#335478',
  teal = '#117486',
  ice = '#83fbff',
  gilt = '#f6c56e'

// Shared by both views. Local origin is the projectile socket. The opening
// in the crescent keeps the moving crystal legible over bright scenery.
export function moonCrown(parent, handle = false) {
  const crown = joint(parent, 'Moonshard')
  const { thread, add, shell, glint, finish } = parts(crown)
  const arc = (a, r, h) => [Math.sin(a) * r, -Math.cos(a) * r, h]
  const points = [],
    vertices = [],
    faces = []
  for (let i = 0; i <= 32; i++) {
    const s = i / 32
    const a = (s - 0.5) * 4.35 - 0.33
    const width = 0.017 * Math.sin(Math.PI * s)
    const ring = arc(a, 0.074 - width * 0.22, 0)
    points.push(ring)
    for (let j = 0; j < 6; j++) {
      const t = (j * Math.PI) / 3
      vertices.push(...arc(a, 0.074 + width * (Math.cos(t) - 0.22), Math.sin(t) * width))
      if (i) {
        const k = (i - 1) * 6 + j,
          l = (i - 1) * 6 + ((j + 1) % 6)
        faces.push(k, k + 6, l, l, k + 6, l + 6)
      }
    }
  }
  const crescent = new T.BufferGeometry()
  crescent.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  crescent.setIndex(faces)
  const facets = crescent.toNonIndexed()
  facets.computeVertexNormals()
  add(facets, silver, 'metal')
  for (const side of [-1, 1]) {
    thread(
      blue,
      points.map(([x, y], i) => [x, y, side * 0.015 * Math.sin((Math.PI * i) / 32)]),
      0.0035,
      'metal',
      4,
    )
    thread(
      ice,
      points.map(([x, y], i) => [x, y, side * 0.018 * Math.sin((Math.PI * i) / 32)]),
      0.002,
      'light',
      4,
    )
    const path = [
      [0, -0.158, 0],
      [0.021 * side, -0.101, 0],
      [0.076 * side, -0.056, -0.01],
      [0.092 * side, 0, -0.02],
      [0.088 * side, 0.022, -0.021],
    ]
    thread(gilt, path, 0.0026, 'metal')
    glint(path[4], 0.012, '#fff5ad', 0.2 * side)
  }
  shell(
    blue,
    [
      [0, -0.16, 0, 0.019],
      [0, -0.14, 0, 0.028],
      [0, -0.1, 0, 0.017],
      [0, -0.076, 0, 0.032],
      [0, -0.067, 0, 0.001],
    ],
    null,
    'metal',
    10,
  )
  for (const y of [-0.146, -0.133, -0.085])
    add(
      new T.TorusGeometry(0.026, 0.003, 5, 20).rotateX(Math.PI / 2).translate(0, y, 0),
      silver,
      'metal',
    )
  for (const a of [-0.46, 0, 0.46]) {
    add(
      new T.OctahedronGeometry().scale(0.01, 0.035, 0.009).rotateZ(a).translate(0, -0.104, 0.021),
      silver,
      'metal',
    )
  }
  add(new T.OctahedronGeometry().scale(0.007, 0.02, 0.005).translate(0, -0.106, 0.03), ice, 'light')
  glint(points[0], 0.014, ice)
  glint(points[32], 0.009, ice)
  if (handle) {
    shell(
      '#102948',
      [
        [0, -0.8, 0, 0.04],
        [0, -0.36, 0, 0.033],
        [0, -0.161, 0, 0.02],
        [0, -0.132, 0, 0.025],
      ],
      null,
      'metal',
    )
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2
      const path = Array.from({ length: 9 }, (_, k) => {
        const r = 0.034 - k * 0.0015
        return [Math.sin(t + k * 0.3) * r, -0.36 + k * 0.025, Math.cos(t + k * 0.3) * r]
      })
      thread(silver, path, 0.0019, 'metal')
    }
    for (const y of [-0.35, -0.335, -0.32, -0.168])
      add(
        new T.TorusGeometry(y < -0.2 ? 0.034 : 0.023, 0.0028, 5, 18)
          .rotateX(Math.PI / 2)
          .translate(0, y, 0),
        silver,
        'metal',
      )
  }
  finish()

  // Facets get individual tints so the shard catches light as it rotates.
  const shard = joint(crown, 'Prism')
  const cut = parts(shard)
  const shades = ['#06a5ca', '#4aedff', '#375bd1', '#c4ffff', '#08c5d5', '#148fe7']
  for (let i = 0; i < 6; i++) {
    const rim = (k) => [
      Math.sin((k * Math.PI) / 3) * 0.03,
      0.007,
      Math.cos((k * Math.PI) / 3) * 0.03,
    ]
    const a = rim(i),
      b = rim(i + 1)
    for (const up of [true, false]) {
      const g = new T.BufferGeometry()
      const verts = up ? [...a, ...b, 0, 0.066, 0] : [...b, ...a, 0, -0.048, 0]
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      g.computeVertexNormals()
      cut.add(g, shades[(i + (up ? 0 : 2)) % 6], 'light')
    }
    cut.thread('#baffff', [[0, -0.048, 0], a], 0.0009, 'light', 3)
  }
  cut.finish()
  crown.visible = false
  return {
    crown,
    update(gear, time) {
      crown.visible = gear?.wand === 'moon'
      if (crown.visible) {
        shard.rotation.y = time * 1.12
        shard.position.y = 0.004 * Math.sin(time * 3.2)
      }
      return crown.visible
    },
  }
}

// Curved shoulder plates and a faceted star clasp sit clear of the
// moving cloak and do not follow its flutter animation.
export function armor(parent) {
  const body = joint(parent, 'Aegis')
  const { shell, add, glint, thread, finish } = parts(body)
  for (const side of [-1, 1]) {
    const ring = (y, w, d) => [side * (0.322 - (y - 0.3) * 0.5), y, 0.007, w, d]
    function plate(color, rows) {
      shell(color, rows, (_, a) => -0.048 * side * Math.sin(a), 'metal', 14)
    }
    plate(silver, [ring(0.256, 0.122, 0.147), ring(0.277, 0.123, 0.149), ring(0.364, 0.124, 0.131)])
    plate(teal, [
      ring(0.303, 0.15, 0.17),
      ring(0.355, 0.148, 0.162),
      ring(0.41, 0.104, 0.119),
      ring(0.436, 0.001, 0.001),
    ])
    plate(gilt, [ring(0.295, 0.151, 0.172), ring(0.312, 0.153, 0.174)])
    plate(silver, [ring(0.348, 0.151, 0.168), ring(0.359, 0.148, 0.164)])
    thread(
      silver,
      [
        [side * 0.34, 0.356, -0.087],
        [side * 0.23, 0.348, -0.237],
        [side * 0.13, 0.345, -0.333],
        [0, 0.312, -0.408],
      ],
      0.016,
      'metal',
    )
  }
  for (const [r, d, z, tint] of [
    [0.135, 0.05, -0.405, silver],
    [0.112, 0.036, -0.43, teal],
    [0.086, 0.023, -0.45, blue],
  ]) {
    add(
      new T.OctahedronGeometry()
        .scale(r, r * 1.27, d)
        .rotateX(0.63)
        .translate(0, 0.295, z),
      tint,
      'metal',
    )
  }
  glint([0, 0.293, -0.495], 0.061, ice)
  finish()
  body.visible = false
  return body
}
