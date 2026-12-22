import * as T from 'three'
import { groom, finishMaterial } from './fibre.js'

export const ink = '#33344e',
  coat = '#484669',
  milk = '#fff1cc',
  honey = '#ffbc4c'
export const sea = '#11a9a7',
  deep = '#124761',
  leather = '#994439'
const tau = 2 * Math.PI
const point = ([x, y, z]) => new T.Vector3(x, y, z)

export function joint(parent, name, offset = [0, 0, 0]) {
  const group = new T.Group()
  group.name = name
  group.position.set(...offset)
  parent.add(group)
  return group
}

// A byte per vertex selects cloth, brass, inlay, fur or leather without
// splitting each articulated piece into material groups.
export function parts(parent) {
  const batch = { pos: [], norm: [], rgb: [], indices: [] }
  const { pos, norm, rgb, indices } = batch
  const finishes = []
  let mixed = false
  function add(shape, color, finish = 'wool') {
    const fur = finish === 'fur'
    const offset = pos.length / 3
    const { r, g, b } = new T.Color(color)
    const { position, normal } = shape.attributes
    for (let i = 0; i < position.count; ++i) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i))
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      rgb.push(r, g, b)
    }
    for (let i = 0; i < (shape.index?.count ?? position.count); i++) {
      indices.push(offset + (shape.index ? shape.index.getX(i) : i))
    }
    if (fur) groom(shape, batch, color, color === milk ? 0.024 : 0.038)
    const code =
      finish === 'metal' ? 1 : finish === 'light' ? 2 : fur ? 3 : finish === 'leather' ? 4 : 0
    if (code !== 0) mixed = true
    for (let j = offset; j < pos.length / 3; j++) finishes.push(code)
  }
  function finish() {
    if (indices.length) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      geo.setIndex(indices)
      geo.setAttribute('finishId', new T.Uint8BufferAttribute(finishes, 1))
      const unlit = mixed && finishes.every((v) => v === 2)
      const material = unlit
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : finishMaterial()
      const mesh = new T.Mesh(geo, material)
      mesh.name = parent.name + ' / details'
      mesh.castShadow = !unlit
      parent.add(mesh)
    }
  }
  function oval(color, center, size, tilt = [0, 0, 0], kind, steps = 10) {
    const [x, y, z] = tilt
    add(
      new T.SphereGeometry(1, steps, Math.ceil(steps * 0.7))
        .scale(...size)
        .rotateZ(z)
        .rotateX(x)
        .rotateY(y)
        .translate(...center),
      color,
      kind,
    )
  }
  function thread(color, points, radius, kind, sides = 6) {
    const line = new T.CatmullRomCurve3(points.map(point))
    add(new T.TubeGeometry(line, points.length * 2, radius, sides), color, kind)
  }
  // Cross sections sit in the xz plane from bottom to top. The section
  // function can twist or ripple the rim without deforming the tip.
  function shell(color, rings, warp = null, kind, sides = 20) {
    const pos = [],
      indices = []
    for (const [i, [x, y, z, w, d = w]] of rings.entries()) {
      for (let j = 0; j < sides; ++j) {
        const a = (j * tau) / sides
        pos.push(x + w * Math.sin(a), y + (warp?.(i, a) || 0), z + d * Math.cos(a))
        if (!i) continue
        const lo = (i - 1) * sides + j,
          next = (i - 1) * sides + ((j + 1) % sides)
        indices.push(lo, next, lo + sides, next, next + sides, lo + sides)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    add(g, color, kind)
  }
  function glint(center, size, color = '#ffdc66', angle = 0) {
    for (const axis of [0, Math.PI / 2]) {
      add(
        new T.OctahedronGeometry()
          .scale(size * 0.27, size, size * 0.27)
          .rotateZ(angle + axis)
          .translate(...center),
        color,
        'light',
      )
    }
  }
  return { add, finish, oval, thread, shell, glint }
}
