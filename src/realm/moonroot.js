import * as T from 'three'
import { geometry } from './forest-shapes.js'
import { barkPlate, blossomPlate, crownPlate } from './forest-paint.js'
import { foliage } from './forest.js'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const pi = Math.PI,
  tau = 2 * pi
const v = (x, y, z) => new T.Vector3(x, y, z)
const gold = 0xeab765,
  bronze = 0x8d543f,
  jade = 0x304e54
const hearth = -9
// Each knot gives a local position and a radius. The two old trunks fuse
// above a hollow, then split again into low, wide limbs and a high crown.
function arbor(group, low, wind) {
  const wood = geometry(),
    heads = []
  const rng = prng(20097)
  function limb(knots, n = low ? 5 : 7) {
    const points = knots.map(([x, y, z]) => v(x, y, z + hearth))
    wood.trunk(
      points,
      knots.map((k) => k[3]),
      n,
    )
    return points
  }
  const rings = low ? 11 : 17
  limb(
    [
      [-0.5, -0.8, -0.6, 2.5],
      [-1.3, 1, -0.3, 1.65],
      [-2.25, 2.9, -0.3, 1.15],
      [-1.66, 4.5, 0.2, 1.27],
      [0.55, 6, 0.2, 1.38],
      [2.35, 7.1, -0.4, 1.08],
      [3.4, 9, -1.6, 0.72],
      [5.2, 11.3, -0.4, 0.44],
      [7.5, 12.8, 0.6, 0.1],
    ],
    rings,
  )
  limb(
    [
      [1, -0.6, 0.45, 1.95],
      [1.85, 1.36, 0.18, 1.32],
      [2.11, 3.2, 0.45, 0.98],
      [1.56, 4.8, 0.93, 1.05],
      [-0.55, 6.45, 1, 1.38],
      [-2.41, 8, 0.02, 1.22],
      [-2.18, 10.2, -1, 1],
      [-0.17, 11.88, -0.66, 0.73],
      [0.9, 13.2, 0.1, 0.57],
      [1.24, 15, 0.36, 0.35],
      [0.73, 16.1, 0.8, 0.13],
    ],
    rings,
  )
  // Secondary strands wrap around the exposed wood at the shoulders.
  limb(
    [
      [-5.39, -0.52, 3, 0.09],
      [-2.7, 0.64, 1, 0.67],
      [-2.75, 2.64, 0.48, 0.55],
      [-1.87, 4.34, 1.28, 0.36],
      [0.4, 5.91, 1.94, 0.45],
      [1.72, 6.8, 0.41, 0.19],
    ],
    low ? 7 : 10,
  )
  limb(
    [
      [5.8, -0.1, 2.25, 0.15],
      [3.26, 0.84, 0.57, 0.63],
      [2.82, 2.35, -0.1, 0.78],
      [2.68, 4.15, -0.79, 0.62],
      [0.7, 5.23, -1.2, 0.57],
      [-2.24, 7.9, -0.55, 0.24],
    ],
    low ? 7 : 10,
  )
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.3) * tau) / 15
    const root = (k, f, y, r) => [Math.cos(a + f) * k, y, Math.sin(a + f) * k, r]
    const reach = Math.sin(a) > 0.4 ? 4.7 : 6 + rng() * 4
    limb([
      root(1.55, 0, 1.48, 0.72),
      root(2.55, 0.12, 0.69, 0.83),
      root(reach * 0.68, -0.04, 0.36, 0.43),
      root(reach * 0.89, -0.21, 0.08, 0.18),
      root(reach, -0.18, -0.18, 0.045),
    ])
  }
  // Flowering shoots follow the boughs, keeping the negative space below
  // the branches open. Front and rear forks also give the crown depth in flight.
  function fan(path, count, spread) {
    const points = limb(path, low ? 7 : 10)
    const arc = new T.CatmullRomCurve3(points)
    for (let i = 0; i < count; i++) {
      const t = 0.28 + (0.71 * i) / (count - 1)
      const p = arc.getPoint(t)
      const a =
        Math.atan2(arc.getTangent(t).z, arc.getTangent(t).x) +
        (i % 2 ? -1 : 1) * (0.96 + rng() * 0.41)
      const span = (0.4 + rng() * 0.68) * spread
      const midway = p
        .clone()
        .add(v(Math.cos(a) * span * 0.59, 0.4 + rng() * 0.75, Math.sin(a) * span * 0.59))
      const tip = midway
        .clone()
        .add(
          v(Math.cos(a + 0.32) * span * 0.5, 1.35 * rng() - 0.28, Math.sin(a + 0.32) * span * 0.5),
        )
      wood.trunk([p, midway, tip], [0.21 - 0.15 * t, 0.1, 0.032], low ? 3 : 5)
      heads.push(
        { p: tip, scale: 0.75 + rng() * 0.49 },
        { p: p.clone().lerp(midway, 0.59), scale: 0.75 + rng() * 0.39 },
      )
    }
  }
  fan(
    [
      [-0.45, 5.7, 0.3, 1.03],
      [-3.9, 6.35, 1.08, 0.79],
      [-6.4, 6.7, 1.7, 0.64],
      [-8.68, 8.2, 2, 0.53],
      [-11.5, 8.9, 0.8, 0.26],
      [-13.8, 8.7, 0, 0.06],
    ],
    11,
    3.65,
  )
  fan(
    [
      [0.39, 6, -0.6, 0.92],
      [3.4, 6.3, -0.32, 0.87],
      [6.84, 8.33, 0.2, 0.59],
      [9.37, 8.22, 1.7, 0.47],
      [11.33, 9.44, 3, 0.31],
      [13.2, 10.7, 3.18, 0.04],
    ],
    11,
    3.52,
  )
  fan(
    [
      [-2, 8.35, 0, 0.89],
      [-3.27, 10.6, -1.21, 0.75],
      [-6.1, 12.42, -1.28, 0.53],
      [-7.77, 13.47, 0.52, 0.34],
      [-10.09, 13.36, 1.36, 0.07],
    ],
    10,
    3.8,
  )
  fan(
    [
      [1, 6.33, -0.75, 0.84],
      [3, 8, -3.26, 0.53],
      [3.1, 9.67, -5.72, 0.44],
      [5.21, 10.33, -7.2, 0.25],
      [7.82, 11.45, -7.2, 0.03],
    ],
    7,
    3.65,
  )
  fan(
    [
      [-2.1, 9.22, -1.3, 0.81],
      [-3.6, 10.23, -3.8, 0.56],
      [-4.69, 10.3, -6.23, 0.33],
      [-8.29, 10.4, -7.99, 0.08],
    ],
    7,
    3.53,
  )
  fan(
    [
      [1.7, 8.56, -0.6, 0.59],
      [3.1, 10, -0.2, 0.51],
      [4.47, 12.2, 1, 0.33],
      [7, 13.2, 1.34, 0.23],
      [8.53, 14.35, 2, 0.07],
    ],
    9,
    3.75,
  )
  fan(
    [
      [-1.28, 11.12, -1.17, 0.69],
      [0.27, 12.58, -1.34, 0.63],
      [1.9, 13.97, -2.33, 0.47],
      [3.17, 15.65, -3, 0.36],
      [6, 16.82, -3.07, 0.08],
    ],
    8,
    3.84,
  )
  fan(
    [
      [0.75, 13.02, 0, 0.45],
      [-0.76, 14.99, 0.41, 0.43],
      [-2.24, 15.41, 0.67, 0.31],
      [-4.9, 16.1, -0.58, 0.06],
    ],
    9,
    3.67,
  )
  fan(
    [
      [-2.29, 8.62, -0.34, 0.55],
      [-2.12, 9.64, 1.49, 0.44],
      [-1.14, 10.22, 3.39, 0.25],
      [-2.67, 11.3, 5.87, 0.04],
    ],
    6,
    3,
  )
  const trunk = wood.finish()
  const { position, color } = trunk.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const distance = x * x + (y - 2.84) ** 2 + (z - hearth - 0.8) ** 2
    const warmth = 3.92 / (1 + 0.58 * distance)
    color.setXYZ(i, 0.82 + warmth, 0.72 + 0.61 * warmth, 1.07 + 0.23 * warmth)
  }
  // Reuse the forest shader so both sets of branches respond to the same wind.
  const paint = (brush, seed) => (typeof document === 'undefined' ? null : brush(prng(seed), low))
  const stem = new T.Mesh(
    trunk,
    new T.MeshLambertMaterial({ map: paint(barkPlate, 70), vertexColors: true }),
  )
  stem.name = 'Twinned trunks'
  group.add(stem)
  function sprayBatch(trailing) {
    const rnd = prng(trailing ? 654 : 238)
    const spray = geometry()
    const count = trailing ? (low ? 2 : 3) : low ? 6 : 10
    for (let i = 0; i < count; i++) {
      const a = i * 2.4
      if (trailing)
        spray.spray(
          v(Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5),
          a,
          0.37,
          -2.74 - rnd() * 1.45,
          1.21 + rnd() * 0.58,
          1,
        )
      else spray.spray(v(0, 0, 0), a, 1.48 + rnd(), 0.41 + 1.52 * rnd(), 3.44, 1.3)
    }
    const colors = trailing
      ? [0xffb4cb, 0xfac3f8, 0xf993c8, 0xc89bff]
      : [0xa273ec, 0xbb6dc8, 0xe69ddb, 0x9f75d3]
    const temp = new T.Object3D()
    const material = foliage(
      paint(trailing ? blossomPlate : crownPlate, 174),
      wind,
      trailing ? 0.68 : 0.42,
    )
    const mesh = new T.InstancedMesh(spray.finish(), material, heads.length)
    mesh.name = trailing ? 'Moonflowers' : 'Orchid canopy'
    let index = 0
    for (const { p, scale } of heads) {
      if (trailing && rnd() < 0.27) continue
      temp.position.copy(p)
      temp.rotation.y = rnd() * tau
      temp.scale.set(scale, scale * (trailing ? 0.42 + rnd() * 0.84 : 1), scale)
      temp.updateMatrix()
      mesh.setMatrixAt(index, temp.matrix)
      const c = colors[Math.floor(rnd() * colors.length)]
      mesh.setColorAt(index++, new T.Color(c).multiplyScalar(0.83 + Math.max(0, p.y - 8) * 0.055))
    }
    mesh.count = index
    mesh.computeBoundingSphere()
    group.add(mesh)
    return mesh
  }
  const canopy = sprayBatch(false),
    bloom = sprayBatch(true)
  return { canopy, bloom }
}

// The lanterns, metalwork, paving and plantings share two static batches.
function garden(group, low, tex, solid) {
  const matte = [],
    gilded = [],
    light = [],
    halos = []
  const tmp = new T.Object3D()
  function put(parts, g, c, x, y, z, w = 1, h = w, d = w, yaw = 0, pitch = 0, roll = 0) {
    tmp.position.set(x, y, z)
    tmp.rotation.set(pitch, yaw, roll, 'YXZ')
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    parts.push({ g, color: new T.Color(c), matrix: tmp.matrix.clone() })
  }
  const ball = new T.IcosahedronGeometry(1, 0)
  const gem = new T.OctahedronGeometry()
  const pin = new T.CylinderGeometry(1, 1, 1, low ? 5 : 7, 1, true)
  const stone = new T.CylinderGeometry(0.93, 1, 1, 7)
  const hoop = new T.TorusGeometry(1, 0.032, low ? 3 : 4, low ? 24 : 40)
  const lathe = (profile) =>
    new T.LatheGeometry(
      profile.map((r) => new T.Vector2(...r)),
      low ? 6 : 9,
    )
  const cage = lathe([
    [0.16, -0.37],
    [0.28, -0.31],
    [0.31, 0.08],
    [0.23, 0.32],
    [0.13, 0.41],
  ])
  const cap = lathe([
    [0.29, 0.24],
    [0.37, 0.27],
    [0.35, 0.31],
    [0.14, 0.46],
    [0.09, 0.62],
    [0, 0.7],
  ])
  function lightbox(x, z, top, length, s) {
    const y = top - length
    if (length > 0) put(gilded, pin, bronze, x, y + length * 0.5, z, 0.021, length, 0.021)
    put(light, cage, 0xff9e44, x, y, z, s)
    put(gilded, cap, jade, x, y, z, s)
    put(gilded, pin, gold, x, y - 0.33 * s, z, 0.245 * s, 0.102 * s, 0.245 * s)
    put(gilded, pin, gold, x, y + 0.26 * s, z, 0.381 * s, 0.044 * s, 0.381 * s)
    put(gilded, gem, bronze, x, y - 0.52 * s, z, 0.12 * s, 0.28 * s, 0.12 * s)
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const a = (tau * i) / (low ? 3 : 6)
      put(
        gilded,
        pin,
        bronze,
        x + 0.305 * s * Math.cos(a),
        y - 0.02 * s,
        z + 0.305 * s * Math.sin(a),
        0.022 * s,
        0.56 * s,
        0.022 * s,
      )
    }
    halos.push(x, y, z)
  }
  lightbox(-6.34, -7.28, 6.69, 2.08, 1.15)
  lightbox(-9.7, -7.49, 8.68, 4.93, 1.4)
  lightbox(-12.14, -8.34, 8.9, 3.37, 0.91)
  lightbox(4.98, -9, 7.25, 3.31, 1)
  lightbox(8.6, -7.66, 8.32, 2.91, 1.2)
  lightbox(11.32, -6, 9.45, 5.92, 1.31)
  lightbox(12.66, -5.81, 10.45, 4, 0.79)

  const path = new T.CylinderGeometry(1, 1, 1, 12)
  const rng = prng(5639),
    blossom = prng(7111)
  const stones = [0x697986, 0x877883, 0x97929b, 0x90898a]
  const moss = [0x467352, 0x487d5b, 0x769657, 0x54866e]
  for (let i = 0; i < 15; i++) {
    const x = Math.sin(i * 0.79) * 0.31,
      z = -4.38 + i * 1.58
    put(
      matte,
      path,
      stones[i % 4],
      x,
      -0.055,
      z,
      1.38 + rng() * 0.28,
      0.2,
      0.73 + rng() * 0.085,
      rng() * 0.23 - 0.115,
    )
    if (i % 3 === 0) put(gilded, gem, gold, x, 0.05, z, 0.114, 0.011, 0.272)
  }
  const base = lathe([
    [0.56, -0.08],
    [0.52, 0.18],
    [0.32, 0.24],
    [0.24, 0.65],
    [0.39, 0.86],
    [0.39, 0.93],
    [0, 0.93],
  ])
  for (const side of [-1, 1]) {
    for (const [x, z, s] of [
      [5.05, 2, 1.1],
      [4.2, 9.3, 0.83],
    ]) {
      put(matte, base, 0x585d70, x * side, 0, z, s)
      lightbox(x * side, z, 1.25 * s, 0, s)
      solid(x * side, z, 0.51 * s, 1.86 * s)
    }
    for (let i = 0; i < 14; i++) {
      const angle = i * 0.233
      const x = side * (4.8 + 9 * Math.sin(angle) + rng() * 1.66)
      const z = -6 + 12 * Math.cos(angle) + rng() * 2
      const size = 0.5 + rng() * 1.26
      const height = size * (0.77 + rng() * 0.52)
      put(matte, ball, stones[i % 4], x, 0.08, z, size, height, size * 0.89, angle)
      put(
        matte,
        ball,
        moss[i % 4],
        x - side * 0.18,
        height * 0.46,
        z,
        size * 0.93,
        height * 0.6,
        size * 0.8,
        angle,
      )
      solid(x, z, size * 0.83, height * 0.98)
      for (let k = 0; k < (low ? 6 : 10); k++) {
        const a = k * 2.41
        const cx = x + Math.cos(a) * size,
          cz = z + Math.sin(a) * size
        const h = 0.14 + 0.39 * blossom()
        put(matte, gem, moss[(i + k) % 4], cx, h * 0.66, cz, h * 0.28, h, h * 0.35, a, 0.59)
        if (k % 2 === 1) put(light, ball, k % 3 ? 0xf999e6 : 0xffb152, cx, h * 1.45, cz, 0.066)
      }
    }
  }
  for (let i = 0; i < (low ? 110 : 265); i++) {
    const x = (rng() - 0.5) * 18,
      z = -6 + rng() * 18
    if (Math.abs(x) < 1 && rng() < 0.72) continue
    const size = 0.055 + 0.063 * rng()
    put(matte, gem, i % 2 ? 0xf398cc : 0xe0a0ff, x, 0.058, z, size, 0.029, size * 0.63, rng() * tau)
  }
  // An almond-shaped seed in a pair of open, nested gilded leaves.
  const z = hearth + 2.17
  const y = 2.96
  const seed = lathe([
    [0, -0.93],
    [0.45, -0.57],
    [0.62, -0.13],
    [0.56, 0.17],
    [0.34, 0.59],
    [0, 1.06],
  ])
  put(light, seed, 0xff8418, 0, y, z)
  put(light, gem, 0xffc64a, 0, y - 0.05, z + 0.56, 0.17, 0.63, 0.18)
  const edge = lathe([
    [0.9, 0],
    [0.98, -0.042],
    [1.07, 0],
    [1.07, 0.16],
    [0.98, 0.199],
    [0.9, 0.16],
    [0.9, 0],
  ])
  put(gilded, edge, bronze, 0, y, z - 0.48, 1.22, 1.22, 1.22, 0, pi / 2)
  put(gilded, hoop, gold, 0, y, z - 0.244, 1.13)
  put(light, hoop, 0xffc453, 0, y, z - 0.222, 1.24)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    put(
      gilded,
      gem,
      gold,
      Math.sin(a) * 1.32,
      y + Math.cos(a) * 1.32,
      z - 0.15,
      0.077,
      i % 3 ? 0.18 : 0.33,
      0.09,
      0,
      0,
      -a,
    )
  }
  for (const side of [-1, 1]) {
    const arc = new T.CatmullRomCurve3([
      v(0, y - 0.86, z + 0.28),
      v(0.53 * side, y - 0.5, z + 0.37),
      v(0.72 * side, y + 0.104, z + 0.38),
      v(0.27 * side, y + 0.97, z + 0.31),
      v(0, y + 1.42, z + 0.16),
    ])
    put(gilded, new T.TubeGeometry(arc, low ? 10 : 18, 0.059, 5), gold, 0, 0, 0)
  }
  halos.push(0, y, z + 0.67)
  function batch(name, arr, material) {
    const mesh = new T.Mesh(assembleStatic(arr), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const garden = batch('Moss and slate', matte, new T.MeshLambertMaterial({ vertexColors: true }))
  const metal = batch(
    'Lantern frames',
    gilded,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.33, roughness: 0.4 }),
  )
  const glow = batch('Amber heart', light, new T.MeshBasicMaterial({ vertexColors: true }))
  let halo
  if (tex) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(halos, 3))
    halo = new T.Points(
      g,
      new T.PointsMaterial({
        color: 0xffb151,
        map: tex,
        transparent: true,
        depthWrite: false,
        size: 5.8,
        blending: T.AdditiveBlending,
      }),
    )
    halo.name = 'Honeylight'
    group.add(halo)
  }
  return { garden, metal, glow, halo }
}

// Reuse one buffer and one material. Index-derived phases ensure stills at
// the same simulation time match, even after visiting a different region.
function drift(group, low) {
  const count = low ? 42 : 104
  const slip = new T.BufferGeometry()
  slip.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, -0.13, -0.069, 0.025, -0.015, 0, -0.005, 0, 0.069, 0.025, -0.015, 0, 0.045, 0.105],
      3,
    ),
  )
  slip.setIndex([0, 1, 2, 2, 1, 4, 2, 4, 3, 3, 0, 2])
  const petals = new T.InstancedMesh(slip, new T.MeshBasicMaterial({ side: T.DoubleSide }), count)
  petals.name = 'Falling petals'
  const tmp = new T.Object3D()
  petals.boundingSphere = new T.Sphere(v(0, 6, -7), 23)
  for (let i = 0; i < count; i++) petals.setColorAt(i, new T.Color(i % 3 ? 0xfeb3e0 : 0xffdfa2))
  group.add(petals)
  let last = -1
  return (time, close) => {
    petals.visible = close
    if (!close || last === time) return
    last = time
    for (let i = 0; i < count; i++) {
      const a = i * 2.3999 + (0.71 + (i % 4) * 0.16) * time
      const f = (i * 0.6152 + time * (0.064 + (i % 7) * 0.008)) % 1
      const x = Math.sin(i * 2.33) * (6 + 5 * Math.cos(i * 2.9))
      tmp.position.set(
        x + 0.68 * Math.cos(a),
        0.04 + 11 * (1 - f),
        -7 + Math.cos(i * 0.47) * 5 + f * 6 + 1.28 * Math.sin(a),
      )
      tmp.rotation.set(a, 2 * a, 0.85 * Math.cos(a * 0.6))
      tmp.scale.setScalar(Math.min(1, 7 * f, 14 * (1 - f)) * (0.51 + (i % 6) * 0.12))
      tmp.updateMatrix()
      petals.setMatrixAt(i, tmp.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  }
}

export function moonroot(site, low, texture, tex) {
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
  solid(0, hearth, 3.15, 9.7)
  solid(-1.55, hearth, 1.44, 12.5, 8)
  for (const side of [-1, 1]) {
    solid(4.36 * side, hearth + 0.74, 1.44, 1.4)
    solid(6.34 * side, hearth + 1, 2, 8.78, 6)
    solid(10.04 * side, hearth + 2, 2, 10, 7.71)
  }
  const wind = { value: 0 }
  const { canopy, bloom } = arbor(group, low, wind)
  const { garden: grounds, metal, glow, halo } = garden(group, low, tex, solid)
  const petals = drift(group, low)
  function update(time, eye, dusk = 0, lit = false) {
    const d2 = (site.x - eye.x) ** 2 + (site.z - eye.z) ** 2
    group.visible = d2 < (group.visible ? 344 : 325) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 92 : 136) ** 2
    wind.value = time
    bloom.visible = d2 < (low ? 157 : 212) ** 2
    grounds.visible = metal.visible = near
    glow.visible = d2 < 168 ** 2
    petals(time, d2 < (low ? 51 : 74) ** 2)
    const power = lit ? 1 : 0
    const pulse = 1 + 0.089 * Math.sin(time * 2)
    glow.material.color.setScalar((1.9 + power * 2.4) * pulse)
    canopy.material.color.setScalar(1 + 0.24 * dusk + 0.23 * power)
    bloom.material.color.setScalar(1 + 0.43 * dusk + 0.38 * power * pulse)
    if (halo) {
      halo.visible = near
      halo.material.opacity = (0.29 + dusk * 0.27 + power * 0.25) * pulse
      halo.material.size = (5 + power * 3.15) * pulse
    }
  }
  return { group, solids, update }
}
