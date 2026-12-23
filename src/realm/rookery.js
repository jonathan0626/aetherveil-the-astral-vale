import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const pi = Math.PI
const slate = 0x343446
const garnet = 0x8b2737
const bronze = 0xb1662b
const gold = 0xffbf51
const ivory = 0xffedbe
const fire = 0xff832b
const center = -13.4

// Sweep a ridge along each curved feather. The ridge catches daylight on
// one vane and leaves the other in shade, even as the wrist rolls over.
function quill(parts, start, bend, tip, width, palette, count) {
  const [root, middle, edge] = palette
  const a = new T.Vector3(...start)
  const b = new T.Vector3(...bend)
  const c = new T.Vector3(...tip)
  const arc = new T.QuadraticBezierCurve3(a, b, c)
  const pos = [],
    idx = [],
    tones = []
  const p = new T.Vector3()
  const tint = new T.Color()
  const axis = new T.Vector3()
  // Folded vanes on the underside keep a definite silhouette from above.
  const section = [
    [0, 0.39],
    [-0.18, 0.25],
    [-1, 0],
    [0, -0.22],
    [1, 0],
    [0.18, 0.25],
  ]
  const n = section.length
  for (let i = 0; i <= count; i++) {
    const t = i / count
    arc.getPoint(t, p)
    arc.getTangent(t, axis)
    const r = width * (0.008 + Math.pow(Math.sin(pi * t), 0.71) * (1.28 - 0.64 * t))
    const ratio = r / Math.max(0.01, Math.hypot(axis.x, axis.y))
    const color = tint
      .copy(root)
      .lerp(middle, Math.min(t * 1.95, 1))
      .lerp(edge, Math.max(0, t * 3.2 - 2.2))
    for (let k = 0; k < n; k++) {
      const [u, v] = section[k]
      pos.push(p.x - axis.y * ratio * u, p.y + axis.x * ratio * u, p.z + r * v)
      const factor = k === 0 ? 1.75 : k === 2 ? 0.58 : k === 3 ? 0.7 : 1
      tones.push(
        Math.min(1, color.r * factor),
        Math.min(1, color.g * factor),
        Math.min(1, color.b * factor),
      )
      if (i === count) continue
      const j = i * n + k,
        l = i * n + ((k + 1) % n)
      idx.push(j, l, j + n, l, l + n, j + n)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  parts.push({ g, color: middle, tones })
}

const palette = (...hex) => hex.map((c) => new T.Color(c))
const amber = palette(0x8f1321, 0xff9226, 0xffed8e)
const sunshine = palette(0xd35014, 0xffc238, 0xfff3c3)
const ruby = palette(0x590e24, 0xca2220, 0xff8d1e)
const coral = palette(0x871324, 0xf74b16, 0xffca38)
const cream = palette(0xdd6c22, 0xffdc85, 0xfff9e5)

// Bake the painted tips into the same compact RGB attribute as the body.
function plumage(parts, silhouette) {
  const geo = assembleStatic(parts)
  // Each mesh starts with a closed silhouette. Truncate only the overlaid
  // plumage on distant views so the same buffers work at both distances.
  geo.userData.outer = parts.slice(0, silhouette).reduce((n, { g }) => n + g.index.count, 0)
  const rgb = geo.attributes.color
  let cursor = 0
  for (const { g, tones } of parts) {
    if (tones)
      for (let j = 0; j < tones.length; j += 3) {
        rgb.setXYZ(cursor + j / 3, tones[j], tones[j + 1], tones[j + 2])
      }
    cursor += g.attributes.position.count
  }
  return geo
}

// Coordinates are in the rest pose. Two mirrored wings reuse both buffers.
// The distal fan pivots at the wrist, with a slight delay behind the shoulder.
function wings(low) {
  const flight = [],
    coverts = []
  const n = low ? 5 : 9
  const joint = [3.15, 1.72, 0]
  const primaries = [
    [7.28, 5.22, -0.84],
    [8.02, 4.43, -1.06],
    [8.43, 3.4, -1.25],
    [8.3, 2.37, -1.48],
    [7.9, 1.45, -1.52],
    [7.27, 0.63, -1.57],
    [6.65, -0.02, -1.62],
    [5.94, -0.55, -1.7],
    [5.24, -0.87, -1.76],
    [4.53, -1.1, -1.7],
    [3.87, -1.22, -1.62],
  ]
  primaries.forEach(([x, y, z], i) => {
    const u = i / (primaries.length - 1)
    quill(
      flight,
      [2.88, 1.67 - 0.66 * u, -0.13],
      [x * 0.68 + 1.1, 1.74 + 0.26 * y - 0.84 * u, z * 0.46],
      [x, y, z],
      0.46 - 0.11 * u,
      [amber, coral, ruby][Math.min(2, Math.floor(i / 3))],
      n,
    )
  })
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * pi * 0.67
    quill(
      flight,
      [2.85, 1.62, 0.06],
      [3.98 + 0.44 * Math.sin(a), 1.73 - 0.9 * Math.sin(a), -0.11],
      [3.87 + 2.27 * Math.cos(a - 0.65), 1.37 - 1.65 * Math.sin(a - 0.65), -0.66],
      0.39,
      i % 2 ? coral : amber,
      n,
    )
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    quill(
      flight,
      [2.82, 1.58, 0.18],
      [3.76, 2.34 - 1.16 * t, 0.25],
      [5.95 - 1.82 * t, 3.63 - 3.07 * t, -0.11],
      0.32,
      sunshine,
      n,
    )
  }
  quill(coverts, [0.03, 0.1, 0], [1.23, 1.12, 0.53], [3.55, 2.23, 0.12], 0.4, cream, n)
  quill(coverts, [0.11, 0.1, 0.16], [1.5, 0.55, 0.43], [3.49, 2.16, 0.18], 0.25, amber, n)
  for (let i = 0; i < 9; i++) {
    const r = i / 8
    quill(
      coverts,
      [0.27 + 2.71 * r, 0.08 + 1.63 * r, -0.18],
      [0.38 + 2.99 * r, 0.06 + 0.84 * r, -0.62],
      [0.93 + r * 2.45, -1.32 - 0.57 * Math.sin(r * pi), -1.26],
      0.37,
      i % 2 ? ruby : coral,
      n,
    )
  }
  for (let i = 0; i < 8; i++) {
    const r = i / 7
    quill(
      coverts,
      [0.18 + 2.46 * r, 0.24 + 1.69 * r, 0.05],
      [0.33 + 3 * r, 0.02 + 0.99 * r, -0.22],
      [1 + r * 2.47, -0.66 - 0.41 * Math.sin(r * pi) + 0.51 * r, -0.54],
      0.37,
      i % 3 === 0 ? coral : amber,
      n,
    )
  }
  for (let i = 0; i < 7; i++) {
    const r = i / 6
    quill(
      coverts,
      [0.29 + 2.35 * r, 0.18 + 1.69 * r, 0.16],
      [0.78 + r * 2.55, 0.21 + 1.38 * r, 0.21],
      [1.13 + r * 2.55, 0.02 + 1.11 * r, -0.12],
      0.28,
      sunshine,
      n,
    )
  }
  for (let i = -2; i <= 2; i++) {
    quill(
      flight,
      [3.13, 1.72, 0.48],
      [3.21 + 0.27 * i, 1.63, 0.46],
      [3.31 + 0.34 * i, 1.21 + 0.06 * Math.abs(i), 0.19],
      0.14,
      cream,
      n,
    )
  }
  return {
    upper: plumage(coverts, 11),
    fan: plumage(flight, primaries.length).translate(-joint[0], -joint[1], 0),
    joint,
  }
}

function phoenix(low, put, orb, gem) {
  const bird = []
  const n = low ? 6 : 10
  const feather = (a, b, c, w, p) => quill(bird, a, b, c, w, p, n)
  // Arch the neck into profile, with the crown and the notched bill
  // breaking the wing silhouette when viewed from the southern path.
  put(bird, orb, fire, 0, 0, 0, 0.82, 1.09, 0.89, 0.42)
  put(bird, orb, gold, -0.17, 0.74, 0.61, 0.55, 0.98, 0.56, 0.31, 0, 0.26)
  put(bird, orb, fire, -0.46, 1.31, 0.92, 0.48, 0.74, 0.48, 0.33, 0, 0.44)
  put(bird, orb, gold, -0.76, 1.69, 1.13, 0.63, 0.54, 0.56)
  put(bird, orb, ivory, -0.86, 1.52, 1.17, 0.46, 0.34, 0.52)
  put(bird, orb, 0xc67e2a, -1.28, 1.65, 1.145, 0.384, 0.176, 0.184)
  feather([-1.04, 1.73, 1.14], [-1.96, 1.96, 1.14], [-1.8, 1.31, 1.14], 0.226, sunshine)
  feather([-1.25, 1.61, 1.15], [-1.81, 1.75, 1.15], [-1.8, 1.31, 1.15], 0.135, ruby)
  for (let i = 0; i < 5; i++) {
    const u = i / 4
    feather(
      [-1.08, 1.93, 1.27 - u * 0.32],
      [-0.34 + u, 2.25 + u * 0.34, 1.12 - u * 0.53],
      [0.04 + 1.82 * u, 3.47 - 1.09 * u, 0.87 - u * 1.1],
      0.141 + 0.064 * u,
      [sunshine, coral, amber, ruby, sunshine][i],
    )
  }
  // The pennants overlap at the root and part into hooked streamers.
  for (const side of [-1, 1]) {
    feather([0, -0.29, -0.44], [side * 0.74, -3.72, -1.33], [side * 0.04, -5.04, 0.1], 0.38, amber)
    feather([0, -0.35, -0.51], [side * 2.12, -3.44, -1.19], [side * 0.68, -4.82, 0.6], 0.34, coral)
    feather([0, -0.26, -0.32], [side * 2.72, -3.69, -1.14], [side * 2.94, -3.93, 1.09], 0.3, amber)
    feather(
      [0, -0.2, -0.27],
      [side * 3.63, -4.31, -0.86],
      [side * 4.66, -3.31, 0.72],
      0.224,
      sunshine,
    )
  }
  const outline = bird.length
  const detail = new T.SphereGeometry(1, low ? 7 : 10, low ? 4 : 6)
  for (const side of [-1, 1]) {
    const z = 1.13 + side * 0.48
    put(bird, detail, 0x66212a, -0.829, 1.71, z, 0.358, 0.146, 0.095, 0, 0, 0.19)
    put(bird, detail, 0x122035, -0.974, 1.714, z + side * 0.06, 0.134, 0.112, 0.074)
    put(bird, detail, 0x64e7fc, -1.005, 1.72, z + side * 0.112, 0.065, 0.06, 0.032)
    put(bird, detail, 0x13273a, -1.019, 1.72, z + side * 0.142, 0.026, 0.042, 0.012)
    put(bird, detail, 0xfffcbe, -1.032, 1.76, z + side * 0.141, 0.018)
    feather(
      [-0.99, 1.97, z],
      [-0.46, 1.97, z + 0.06 * side],
      [0.17, 2.29, z - 0.11 * side],
      0.112,
      cream,
    )
    for (let i = 0; i < 3; i++) {
      feather(
        [-0.88, 1.53, z],
        [-0.51, 1.33 + i * 0.16, z + 0.12 * side],
        [0.34, 1.19 + i * 0.33, z - 0.11 * side],
        0.143,
        i % 2 ? amber : sunshine,
      )
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const t = i * 0.21
      feather(
        [0.39 * side, 0.6 - t, 0.7],
        [0.84 * side, 0.93 - t, 0.72],
        [1.36 * side, 0.58 - 1.29 * t, 0.2],
        0.19,
        i < 2 ? amber : coral,
      )
    }
    for (let i = 0; i < 4; i++) {
      const r = i / 4
      feather(
        [side * 0.15, 0.72, 0.98],
        [side * (0.28 + r * 0.68), 0.13, 1.1 - r * 0.21],
        [side * (0.27 + 0.71 * r), -0.84 + 0.63 * r, 0.6],
        0.195,
        i % 2 ? sunshine : cream,
      )
    }
    // Talons tuck forward below the breast.
    put(bird, detail, bronze, 0.37 * side, -0.95, 0.17, 0.14, 0.37, 0.12, 0.41)
    for (let i = -1; i <= 1; i++)
      feather(
        [0.38 * side, -1.12, 0.25],
        [0.44 * side + i * 0.13, -1.18, 0.53],
        [0.39 * side + i * 0.14, -1.46, 0.45],
        0.058,
        amber,
      )
    for (let i = 0; i < 3; i++) {
      const x = side * (1.33 + i * 0.62)
      feather(
        [0, -0.47, -0.05],
        [x * 0.97, -1.16, -1.12],
        [x, -2.28 - i * 0.29, -0.39],
        0.36 - i * 0.059,
        i % 2 ? amber : ruby,
      )
    }
    for (let i = 0; i < 3; i++) {
      const z = 0.24 + i * 0.24
      feather(
        [-0.56, 1.64, z],
        [-0.08 * side, 1.03, z - 0.22],
        [side * (0.43 + i * 0.055), 0.59 + i * 0.09, z - 0.11],
        0.14,
        amber,
      )
    }
  }
  feather([-0.25, 0.97, 1.04], [0, 0.31, 1.38], [0, -0.87, 0.92], 0.33, cream)
  put(bird, gem, 0xb63432, 0, 0.12, 1.23, 0.192, 0.37, 0.135)
  put(bird, gem, ivory, 0, 0.15, 1.33, 0.092, 0.21, 0.059)
  return plumage(bird, outline)
}
export function rookery(site, low, texture, tex) {
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  const solids = []
  function solid(x, z, r, y) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + y })
  }
  const transform = new T.Object3D()
  function put(parts, g, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    transform.position.set(x, y, z)
    transform.rotation.set(rx, ry, rz, 'YXZ')
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    parts.push({ g, matrix: transform.matrix.clone(), color: new T.Color(color) })
  }
  function mesh(parent, name, g, m) {
    const obj = new T.Mesh(g, m)
    obj.name = name
    parent.add(obj)
    return obj
  }
  const facets = low ? 24 : 42
  const drum = new T.CylinderGeometry(1, 1, 1, facets)
  const flute = new T.CylinderGeometry(0.69, 1, 1, 8)
  const beam = new T.BoxGeometry()
  const orb = new T.SphereGeometry(1, low ? 9 : 14, low ? 6 : 9)
  const gem = new T.OctahedronGeometry()
  const masonry = [],
    relief = [],
    lit = []
  // Inset cloisonné frieze on a stepped sun altar. The gold seams
  // sit flush on the floor and need no separate collision bodies.
  for (const [r, h, c] of [
    [5.9, 0.31, slate],
    [5.48, 0.61, 0xc9b696],
    [5.05, 0.92, slate],
    [4.67, 1.21, 0xdfd0b4],
    [3.24, 1.54, slate],
    [2.98, 2.03, garnet],
    [2.67, 2.26, bronze],
    [2.42, 2.4, slate],
  ]) {
    put(masonry, drum, c, 0, (h - 0.3) * 0.5, center, r, h + 0.3, r)
    put(relief, drum, gold, 0, h - 0.073, center, r + 0.014, 0.068, r + 0.014)
    solid(0, center, r, h)
  }
  put(lit, drum, 0xff9738, 0, 2.42, center, 1.84, 0.042, 1.84)
  for (let i = 0; i < 20; i++) {
    const angle = (i * pi) / 10
    const s = Math.sin(angle),
      c = Math.cos(angle)
    put(relief, gem, gold, s * 2.98, 1.79, center + c * 2.98, 0.228, 0.28, 0.098, 0, angle)
    put(lit, gem, 0xffb035, s * 3.045, 1.79, center + c * 3.045, 0.115, 0.14, 0.062, 0, angle)
    put(relief, beam, bronze, s * 3.95, 1.216, center + c * 3.95, 0.053, 0.017, 1.32, 0, angle)
    put(
      relief,
      gem,
      i % 2 ? garnet : gold,
      s * 3.95,
      1.237,
      center + c * 3.95,
      0.21,
      0.02,
      0.36,
      0,
      angle,
    )
    put(relief, gem, gold, s * 2.19, 2.44, center + c * 2.19, 0.16, 0.21, 0.19, 0, angle)
  }
  // Low framing towers leave open sky behind both wing tips.
  for (const side of [-1, 1]) {
    for (const [d, z, h] of [
      [8.4, -9.2, 2.4],
      [14.7, -15.7, 4.92],
      [10.3, -18.5, 2.21],
    ]) {
      const x = side * d
      put(masonry, flute, slate, x, h * 0.5 - 0.21, z, 1.32, h + 0.42, 1.32)
      put(relief, flute, bronze, x, 0.25, z, 1.54, 0.61, 1.54)
      put(masonry, flute, ivory, x, h - 0.08, z, 1.18, 0.34, 1.18)
      put(relief, flute, gold, x, h + 0.16, z, 0.79, 0.19, 0.79)
      put(masonry, flute, garnet, x, h + 0.37, z, 0.65, 0.32, 0.65)
      for (let i = 0; i < 8; i++) {
        const angle = (i * pi) / 4
        const a = Math.sin(angle),
          b = Math.cos(angle)
        put(
          relief,
          beam,
          bronze,
          x + a * 1.086,
          h * 0.51,
          z + b * 1.086,
          0.075,
          h - 0.45,
          0.057,
          -0.41 / h,
          angle,
        )
        put(relief, gem, gold, x + a * 0.53, h + 0.66, z + b * 0.53, 0.116, 0.46, 0.116, 0, angle)
      }
      put(lit, gem, 0xffb037, x, h + 0.9, z, 0.37, 0.81, 0.37)
      solid(x, z, 1.28, h + 0.99)
    }
  }
  const stone = new T.MeshStandardMaterial({
    vertexColors: true,
    map: texture ?? null,
    roughness: 0.8,
  })
  if (texture)
    stone.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
    #include <uv_vertex>
    vMapUv=(abs(normal.y)>.8?position.xz:vec2(position.x+.67*position.z, position.y))*.12;`,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    diffuseColor.rgb *= .38+.85*texture2D(map,vMapUv).r;`,
      )
    }
  const enamel = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.32,
    roughness: 0.38,
  })
  const flame = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(3.1, 2.6, 2) })
  mesh(group, 'Sun altar', assembleStatic(masonry), stone).receiveShadow = true
  const details = mesh(group, 'Sunburst frieze', assembleStatic(relief), enamel)
  mesh(group, 'Fire opal', assembleStatic(lit), flame)

  const plumageMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0x310e04,
    roughness: 0.5,
    metalness: 0.1,
  })
  const body = mesh(group, 'Dawn phoenix', phoenix(low, put, orb, gem), plumageMaterial)
  const { upper, fan, joint } = wings(low)
  const shoulders = [],
    wrists = []
  for (const side of [-1, 1]) {
    const shoulder = mesh(body, 'Mantle', upper, plumageMaterial)
    shoulder.scale.x = side
    shoulder.position.set(0.45 * side, 0.18, 0.02)
    const wrist = mesh(shoulder, 'Primaries', fan, plumageMaterial)
    wrist.position.set(...joint)
    shoulders.push(shoulder)
    wrists.push(wrist)
  }

  const random = prng(72892)
  const count = low ? 62 : 141
  const seeds = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const a = random() * pi * 2,
      r = 1.7 + random() * 6.9
    seeds.set([r * Math.cos(a), random() * 9, r * Math.sin(a) * 0.55], i * 3)
  }
  const sparks = new T.BufferAttribute(seeds, 3).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', sparks)
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 4.5, 0), 11)
  const embers = new T.Points(
    geo,
    new T.PointsMaterial({
      color: 0xffae42,
      map: tex ?? null,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      size: tex ? 0.36 : 0.074,
      opacity: 0.94,
    }),
  )
  embers.position.set(0, 0.56, center)
  group.add(embers)

  const flightMeshes = [body.geometry, upper, fan]
  let last = -1
  let distant = false
  function update(time, eye) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 334 : 313) ** 2
    if (!group.visible) return
    details.visible = d2 < (low ? 76 : 116) ** 2
    embers.visible = d2 < 75 ** 2
    const far = d2 > (low ? 91 : 148) ** 2
    if (far !== distant) {
      distant = far
      for (const geometry of flightMeshes) {
        geometry.setDrawRange(0, far ? geometry.userData.outer : geometry.index.count)
      }
    }
    if (time === last) return
    // Movement is rigid at each joint. No morph targets, geometry swaps
    // or per-vertex uploads are needed for the twenty-two flight feathers.
    const phase = time * 1.64
    const lift = Math.sin(phase)
    body.position.set(
      0.17 * Math.sin(time * 0.57),
      7.87 + 0.32 * Math.sin(phase - 1.61),
      center + 0.28 * Math.cos(time * 0.63),
    )
    body.rotation.set(
      0.062 * Math.cos(phase - 0.68),
      0.097 * Math.sin(time * 0.43),
      0.034 * Math.sin(time * 0.71),
    )
    const fold = 0.178 * lift
    const flex = 0.211 * Math.sin(phase - 1.07)
    shoulders[0].rotation.z = -fold
    shoulders[1].rotation.z = fold
    for (let i = 0; i < 2; i++) {
      wrists[i].rotation.z = flex
      wrists[i].rotation.y = 0.06 + 0.16 * Math.cos(phase)
    }
    if (embers.visible) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last))
      embers.rotation.y = Math.sin(time * 0.53) * 0.4
      for (let i = 1; i < seeds.length; i += 3)
        seeds[i] = (seeds[i] + dt * (0.74 + (i % 13) * 0.07)) % 9
      sparks.needsUpdate = true
    }
    last = time
  }
  update(0, site)
  return { group, solids, update, subject: body }
}
