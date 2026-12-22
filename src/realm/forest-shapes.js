import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

const tau = 2 * Math.PI
const vec = (x, y, z) => new Vector3(x, y, z)
const polar = (a, y, r) => vec(Math.cos(a) * r, y, Math.sin(a) * r)
const offset = (p, a, y, r) => polar(a, y, r).add(p)

export function geometry() {
  const points = [],
    normals = [],
    colors = [],
    uv = [],
    indices = []
  function vertex(p, n, u, v, value) {
    points.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    uv.push(u, v)
    colors.push(value, value, value)
  }
  function strip(i, j) {
    indices.push(i, i + 1, j, i + 1, j + 1, j)
  }
  // Parallel-transport a ring along a crooked stem. Overlap the limb with
  // its parent rather than paying for hidden end caps.
  function trunk(path, radii, sides) {
    // Pair rings on either side of bends in the main limbs. Rounded forks
    // are worth the extra geometry close to the viewer, not in the far LOD.
    if (sides >= 6) {
      const smooth = [path[0]],
        widths = [radii[0]]
      for (let k = 1; k < path.length - 1; k++) {
        for (const side of [-1, 1]) {
          smooth.push(path[k].clone().lerp(path[k + side], 0.17))
          widths.push(radii[k] * 0.83 + radii[k + side] * 0.17)
        }
      }
      smooth.push(path[path.length - 1])
      widths.push(radii[radii.length - 1])
      path = smooth
      radii = widths
    }
    const axis = vec(0, 0, 0),
      u = vec(1, 0, 0),
      v = vec(0, 0, 0)
    let distance = 0
    for (let k = 0; k < path.length; k++) {
      const first = points.length / 3
      axis.subVectors(path[Math.min(path.length - 1, k + 1)], path[Math.max(0, k - 1)]).normalize()
      if (Math.abs(u.dot(axis)) > 0.99) u.set(0, 0, 1)
      v.crossVectors(axis, u).normalize()
      u.crossVectors(v, axis)
      if (k) distance += path[k].distanceTo(path[k - 1])
      for (let j = 0; j <= sides; j++) {
        const a = (tau * j) / sides
        const normal = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
        const p = path[k]
          .clone()
          .addScaledVector(normal, radii[k] * (1 + Math.sin(a * 3 + 0.9) * 0.093))
        vertex(p, normal, j / sides, distance * 0.44, 0.56 + 0.42 * Math.min(1, Math.max(0, p.y)))
        if (k && j < sides) strip(first - sides - 1 + j, first + j)
      }
    }
  }
  // Branch plates use normals from a rounded canopy, not the underlying quad.
  function spray(root, heading, length, rise, width, light) {
    const start = points.length / 3
    const end = offset(root, heading, rise, length)
    for (const p of [root, end]) {
      for (const side of [-1, 1]) {
        const a = heading + (side * Math.PI) / 2
        const point = offset(p, a, 0, width * 0.5)
        const tip = p === end
        const normal = polar(heading + side * 0.52, 1, tip ? 0.71 : 0.32).normalize()
        vertex(point, normal, side > 0 ? 1 : 0, tip ? 1 : 0, light * (tip ? 1.18 : 0.58))
      }
    }
    strip(start, start + 2)
  }
  function finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    g.setAttribute('normal', new Float32BufferAttribute(normals, 3))
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeBoundingSphere()
    return g
  }
  return { trunk, spray, finish }
}

export function broadleaf(random, detail) {
  const wood = geometry(),
    leaves = geometry()
  const flowers = detail ? geometry() : null
  const spine = [
    vec(0, -2.4, 0),
    vec(0, 0.38, 0),
    vec(-0.28, 2.4, 0.11),
    vec(0.43, 4.4, -0.12),
    vec(0.09, 6.4, -0.15),
    vec(-0.4, 7.7, -0.65),
    vec(0.11, 9.4, -0.6),
  ]
  wood.trunk(spine, [1.1, 0.67, 0.48, 0.42, 0.26, 0.17, 0.06], detail ? 10 : 5)
  if (detail) {
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      wood.trunk(
        [
          vec(-0.1, 1.45, 0),
          polar(a, 0.32, 0.66),
          polar(a + 0.27, 0.12, 1.22),
          polar(a, -1.2, 2.2),
        ],
        [0.3, 0.37, 0.17, 0.05],
        5,
      )
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.395
    const from = spine[2 + Math.floor(i / 3)]
    const length = 4.1 - 0.23 * i + 0.75 * random()
    const middle = offset(from, a + 0.27, 1.6, length * 0.54)
    const elbow = offset(middle, a - 0.39, -0.18 + random(), length * 0.3)
    const top = offset(elbow, a + random() * 0.64, 1.38, length * 0.23)
    if (detail) {
      wood.trunk([from, middle, elbow, top], [0.28, 0.18, 0.12, 0.03], 6)
    } else {
      wood.trunk([from, middle, top], [0.28, 0.17, 0.04], 3)
    }
    for (let j = 0; j < 3; j++) {
      const angle = a + (j - 1) * 1.14
      const base = j === 1 ? top : elbow
      const tip = offset(base, angle + 0.3, 0.8 + random() * 0.6, j === 1 ? 0.32 : 1.1)
      if (detail) {
        const b = j === 1 ? middle : elbow
        wood.trunk([b, offset(b, angle - 0.2, 0.71, 0.76), tip], [0.1, 0.065, 0.01], 4)
      }
      const light = 0.7 + (0.53 * i) / 10 + random() * 0.19
      // Preserve the same mass at both distances. Extra shoots fill the
      // gaps between primary branches only at ground-view distances.
      for (let k = 0; k < 8; k++) {
        const dir = angle + k * 2.4
        const run = 1.33 + random() * 0.87
        const rise = 0.49 + random() * 1.27
        if (detail || k < 3) leaves.spray(tip, dir, run, rise, 3.21, light)
      }
      leaves.spray(tip, angle, 1.21, -1.13, 2.95, light * 0.84)
      if (flowers && i < 7) {
        const bough = offset(tip, angle, 0.04, 0.4)
        const drop = 2.43 + 0.83 * Math.sin(2.17 * i + j)
        flowers.spray(bough, angle, 0.37, -drop, 2.4, light)
        flowers.spray(bough, angle + 1.42, 0.25, -drop * 0.8, 1.85, light * 0.91)
      }
    }
  }
  return { wood: wood.finish(), leaves: leaves.finish(), flowers: flowers?.finish() }
}

export function conifer(random, detail) {
  const wood = geometry(),
    leaves = geometry()
  wood.trunk(
    [vec(0, -2.4, 0), vec(0, 0.5, 0), vec(-0.16, 7.3, 0), vec(0, 16.8, 0)],
    [0.58, 0.36, 0.22, 0.017],
    detail ? 8 : 5,
  )
  // Stagger and droop the lower fronds. A second layer crosses the first
  // at an angle to avoid an edge-on view of the crown from the path.
  for (let i = 0; i < 11; i++) {
    for (let j = 0; j < 6; j++) {
      const a = i * 1.41 + ((j + random() * 0.25) * tau) / 6
      const p = vec(-0.14 + i * 0.014, 3.4 + i * 1.25 + 0.97 * random(), 0)
      const length = (4.25 - i * 0.354) * (0.81 + 0.26 * random())
      const rise = (i - 5) * 0.19 + 0.25 - 1.24 * random()
      const light = 0.68 + (0.49 * i) / 11 + random() * 0.18
      leaves.spray(p, a, length, rise, length * 0.91, light)
      const tip = offset(p, a, rise * 0.56, length * 0.55)
      if (detail || j % 2) {
        leaves.spray(tip, a, length * 0.49, -length * 0.45, length * 0.78, light * 0.82)
      }
      if (detail) {
        wood.trunk([p, tip], [0.085, 0.033], 3)
        leaves.spray(p, a + 0.33, length * 0.63, rise + 0.78, length * 0.77, light * 0.94)
      }
    }
  }
  return { wood: wood.finish(), leaves: leaves.finish() }
}

export function tussock() {
  const grass = geometry()
  for (let i = 0; i < 3; i++) {
    const angle = (tau * i) / 3
    grass.spray(polar(angle, -0.095, 0.085), angle, 0.23, 0.58 + i * 0.08, 0.88, 1)
  }
  return grass.finish()
}
