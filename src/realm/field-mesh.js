import * as T from 'three'
import { assembleStatic } from './static-batch.js'

// One interleaved rig per species, with the outline first in its index
// buffer. Drop the second section at distance without reallocating a model.
// Local +Z is forward. Pivots work in the same rest space as the pieces.
export function fieldMeshKit(low) {
  const egg = new T.SphereGeometry(1, low ? 9 : 14, low ? 6 : 10)
  const small = new T.SphereGeometry(1, low ? 6 : 9, low ? 4 : 6)
  const crystal = new T.OctahedronGeometry()
  const pebble = new T.IcosahedronGeometry(1, 0)
  const ring = new T.TorusGeometry(1, 0.068, 4, low ? 14 : 24)
  const needle = new T.CylinderGeometry(0.035, 1, 1, low ? 5 : 9)
  const tube = new T.CylinderGeometry(0.8, 1, 1, low ? 5 : 8)
  const petal = new T.LatheGeometry(
    [[0.025, 0], [0.68, 0.16], [1, 0.41], [0.72, 0.71], [0.32, 0.9], [0.01, 1]]
      .map(([x, y]) => new T.Vector2(x, y)), low ? 5 : 8)
  const up = new T.Vector3(0, 1, 0), direction = new T.Vector3()
  const o = new T.Object3D()
  const base = [], fine = []
  let joint, layer
  function bind(id = 0, x = 0, y = 0, z = 0) { joint = [x, y, z, id] }
  function detail(enabled = true) { layer = enabled ? fine : base }
  function place(g, color, glow) {
    o.updateMatrix()
    layer.push({ g, color: new T.Color(color), matrix: o.matrix.clone(), joint, glow })
  }
  function shape(g, color, x, y, z, w, h, d, roll = 0, pitch = 0, yaw = 0, glow = 0) {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(pitch, yaw, roll, 'ZXY')
    place(g, color, glow)
  }
  function round(color, x, y, z, w, h, d, ...rest) {
    shape(Math.max(w, h, d) > 0.165 ? egg : small, color, x, y, z, w, h, d, ...rest)
  }
  function beam(color, a, b, width, taper = false, glow = 0) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    o.scale.set(width, direction.length(), width)
    o.position.copy(direction).multiplyScalar(0.5)
    o.position.x += a[0]
    o.position.y += a[1]
    o.position.z += a[2]
    o.quaternion.setFromUnitVectors(up, direction.normalize())
    place(taper ? needle : tube, color, glow)
  }
  function build(author) {
    bind()
    detail(false)
    author({ low, bind, detail, round, beam, shape, petal, small, crystal, pebble, ring })
    const pieces = base.concat(fine)
    const g = assembleStatic(pieces)
    const n = g.attributes.position.count
    const rest = new Float32Array(n * 4)
    const gleam = new Float32Array(n)
    let vertex = 0, outline = 0
    for (let i = 0; i < pieces.length; i++) {
      const part = pieces[i]
      if (i < base.length) outline += part.g.index?.count ?? part.g.attributes.position.count
      const end = vertex + part.g.attributes.position.count
      for (; vertex < end; vertex++) {
        rest.set(part.joint, vertex * 4)
        gleam[vertex] = part.glow
      }
    }
    g.setAttribute('hinge', new T.BufferAttribute(rest, 4))
    g.setAttribute('gleam', new T.BufferAttribute(gleam, 1))
    g.userData.outline = outline
    base.length = fine.length = 0
    return g
  }
  return build
}
