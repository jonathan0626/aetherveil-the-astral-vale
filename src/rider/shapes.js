import * as T from 'three'

export const ink = '#24233c',
  coat = '#353152',
  milk = '#fff1cc',
  honey = '#ffbc4c'
export const sea = '#11c7bd',
  deep = '#08667a',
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

// An articulated assembly has one indexed mesh per finish, regardless
// of how many individual stitches, whiskers or ornaments it contains.
export function parts(parent) {
  const buckets = new Map()
  function add(shape, color, finish = 'wool') {
    if (!buckets.has(finish)) buckets.set(finish, { pos: [], norm: [], rgb: [], indices: [] })
    const { pos, norm, rgb, indices } = buckets.get(finish)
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
  }
  function finish() {
    for (const [kind, { pos, norm, rgb, indices }] of buckets) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      geo.setIndex(indices)
      const material =
        kind === 'light'
          ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
          : new T.MeshStandardMaterial({
              vertexColors: true,
              metalness: kind === 'metal' ? 0.31 : 0,
              roughness: kind === 'metal' ? 0.31 : 0.83,
              emissive: kind === 'metal' ? '#301407' : '#070718',
            })
      const mesh = new T.Mesh(geo, material)
      mesh.name = parent.name + ' / ' + kind
      mesh.castShadow = kind !== 'light'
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
