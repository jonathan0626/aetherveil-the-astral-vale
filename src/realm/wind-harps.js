import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { heightAt } from './valley.js'

const ivory = 0xffe9bc
const brass = 0xf3b963
const copper = 0xb45e36
const patina = 0x3f807a
const sunlight = 0xffbf63
const tau = 2 * Math.PI

// A tapered oval swept along an XY spline. Shared control points let the
// inlaid filaments follow the carved soundboard even on the low preset.
function sweep(points, segments, facets, weight, depth, relief = 0) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, r]) => new T.Vector3(x, y, r)))
  const pos = [],
    indices = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const { x, y, z: r } = path.getPoint(t)
    const normal = path.getTangent(t)
    for (let k = 0; k < facets; k++) {
      const angle = (tau * (k + 0.5)) / facets
      const half = Math.max(0.005, r) * weight
      pos.push(
        x - normal.y * half * Math.cos(angle),
        y + normal.x * half * Math.cos(angle),
        Math.sin(angle) * half * depth + r * relief,
      )
      if (i === segments) continue
      const a = i * facets + k,
        b = i * facets + ((k + 1) % facets)
      indices.push(a, b, a + facets, b, b + facets, a + facets)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function windHarps(site, low, texture, tex) {
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  const solids = []
  const world = (x, z) => heightAt(site.x + x, site.z + z) - site.y
  const masonry = [],
    metal = [],
    shine = [],
    ornament = [],
    voices = []
  const unit = new T.Object3D()
  function put(list, g, c, x, y, z, w = 1, h = w, d = w, roll = 0, yaw = 0) {
    unit.position.set(x, y, z)
    unit.rotation.set(0, yaw, roll, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    list.push({ g, matrix: unit.matrix.clone(), color: new T.Color(c) })
  }
  function solid(x, z, r, top, bottom) {
    solids.push({
      x: site.x + x,
      z: site.z + z,
      r,
      top: site.y + top,
      bottom: bottom === undefined ? undefined : site.y + bottom,
    })
  }
  const column = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const flared = new T.CylinderGeometry(0.63, 1, 1, low ? 8 : 12)
  const jewel = new T.OctahedronGeometry()
  const bezel = new T.SphereGeometry(1, low ? 12 : 20, low ? 6 : 10)
  const drum = new T.TorusGeometry(1, 0.047, low ? 4 : 6, low ? 24 : 48)
  const center = -15.5
  const carve = (shape, c, layer = metal, depth = 1) => {
    const facets = low ? 6 : 10
    const steps = (shape.length - 1) * (low ? 3 : 6)
    put(layer, sweep(shape, steps, facets, 1, depth), c, 0, 0, center)
  }
  function plinth(x, z, r, y = 0) {
    put(masonry, column, 0x44404a, x, y + 0.05, z, r, 0.45, r)
    put(metal, column, brass, x, y + 0.3, z, r * 0.96, 0.08, r * 0.96)
    put(metal, flared, patina, x, y + 0.57, z, r * 0.88, 0.48, r * 0.88)
    put(metal, column, copper, x, y + 0.84, z, r * 0.73, 0.13, r * 0.73)
    put(shine, column, sunlight, x, y + 0.91, z, r * 0.66, 0.04, r * 0.66)
  }
  // The lyre is an open gateway. Its soundboard and strings begin above
  // head height, leaving the route through the middle walkable.
  for (const side of [-1, 1]) {
    const x = side * 1.78
    plinth(x, center, 0.94)
    solid(x, center, 0.89, 2.22)
    solid(side * 2.41, center, 0.65, 4.08, 1.97)
    solid(side * 2.82, center, 0.46, 8.4, 3.84)
    const shoulder = [
      [1.78, 0.78, 0.38],
      [1.85, 1.75, 0.46],
      [2.45, 3.15, 0.41],
      [2.86, 4.28, 0.32],
      [2.81, 5.74, 0.26],
      [2.7, 6.88, 0.41],
      [3.33, 8.24, 0.21],
      [4.38, 9.27, 0.009],
    ]
    const mirrored = (shape) => shape.map(([x, y, r]) => [x * side, y, r])
    carve(mirrored(shoulder), ivory, metal, 1.26)
    // Flush gold reveals on both faces. The backs remain visible to the
    // player approaching on foot from the northern trail.
    for (const face of [-1, 1]) {
      const strip = sweep(mirrored(shoulder), low ? 21 : 42, low ? 5 : 7, 0.29, 0.76, 1.14 * face)
      put(metal, strip, brass, 0, 0, center)
    }
    carve(
      mirrored([
        [2.06, 1.28, 0.1],
        [3.51, 3.85, 0.18],
        [3.42, 6.33, 0.083],
        [4.44, 8.04, 0.004],
      ]),
      copper,
    )
    carve(
      mirrored([
        [2.13, 1.11, 0.095],
        [3.95, 3.44, 0.19],
        [4.04, 5.33, 0.12],
        [4.73, 6.49, 0.005],
      ]),
      patina,
    )
    carve(
      mirrored([
        [2.95, 6.85, 0.2],
        [2.34, 7.56, 0.12],
        [2.57, 8.44, 0.005],
      ]),
      brass,
    )
    for (const face of [-1, 1]) {
      const z = center + face * 0.645
      put(metal, bezel, patina, side * 2.73, 6.9, center + face * 0.54, 0.45, 0.45, 0.154)
      put(metal, drum, copper, side * 2.73, 6.9, z, 0.385)
      put(shine, jewel, 0x8ae6d4, side * 2.73, 6.9, z + face * 0.062, 0.136, 0.27, 0.093)
      for (let i = -2; i <= 2; i++) {
        put(
          ornament,
          jewel,
          brass,
          x + side * 0.029 + i * 0.117,
          1.29,
          center + face * (0.55 - 0.024 * i * i),
          0.044,
          0.19 - 0.027 * Math.abs(i),
          0.046,
          i * 0.13,
        )
      }
    }
  }
  const beam = [
    [-2.76, 6.93, 0.28],
    [-1.58, 6.62, 0.13],
    [0, 6.43, 0.17],
    [1.58, 6.62, 0.13],
    [2.76, 6.93, 0.28],
  ]
  const sill = [
    [-2.54, 2.53, 0.29],
    [-1.38, 2.95, 0.22],
    [0, 3.13, 0.3],
    [1.38, 2.95, 0.22],
    [2.54, 2.53, 0.29],
  ]
  carve(beam, copper, metal, 1.35)
  carve(sill, ivory, metal, 1.35)
  carve(
    sill.map(([x, y]) => [x, y + 0.29, 0.057]),
    brass,
  )
  carve(
    beam.map(([x, y]) => [x, y + 0.175, 0.045]),
    brass,
  )
  for (const x of [-1.3, 0, 1.3]) solid(x, center, 0.76, 6.64, 2.65)
  for (const side of [-1, 1]) {
    carve(
      [
        [0, 7.69, 0.035],
        [1.04 * side, 7.05, 0.107],
        [2.72 * side, 6.92, 0.19],
      ],
      brass,
    )
    put(metal, drum, patina, side * 0.54, 7.04, center, 0.302)
  }
  put(shine, jewel, sunlight, 0, 7.52, center, 0.125, 0.56, 0.13)
  // Each wire vibrates at its own phase, fixed at both bridges. The six
  // bronze bells hang from single pivots and sway with the same gust.
  const wire = new T.CylinderGeometry(1, 1, 1, low ? 4 : 5, low ? 6 : 10, true)
  const ranges = []
  let cursor = 0
  function motion(pivot, x, y0, length, pendulum) {
    const first = cursor
    for (let i = pivot; i < voices.length; i++) cursor += voices[i].g.attributes.position.count
    ranges.push({ first, end: cursor, x, y0, length, pendulum })
  }
  for (let i = -8; i <= 8; i++) {
    const x = i * 0.264
    const foot = 3.44 - 0.092 * x * x
    const top = 6.34 + 0.069 * x * x
    const at = voices.length
    const r = low ? 0.021 : 0.017
    put(
      voices,
      wire,
      i % 4 === 0 ? 0xffca63 : 0xffefbf,
      x,
      (top + foot) * 0.5,
      center,
      r,
      top - foot,
      r,
    )
    put(ornament, flared, brass, x, foot + 0.08, center, 0.064, 0.26, 0.064)
    put(ornament, column, copper, x, top - 0.04, center, 0.049, 0.2, 0.049)
    motion(at, x, foot, top - foot, false)
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = side * (3.14 + i * 0.25)
      const top = 7.99 + i * 0.29
      const h = 1.85 + 0.05 * i
      const end = top - h
      const at = voices.length
      put(voices, column, brass, x, end + h * 0.5, center + 0.09, 0.014, h, 0.014)
      put(voices, flared, copper, x, end, center + 0.09, 0.072, 0.54, 0.072)
      put(voices, column, brass, x, end - 0.27, center + 0.09, 0.09, 0.043, 0.09)
      put(voices, jewel, sunlight, x, end - 0.42, center + 0.09, 0.055, 0.165, 0.055)
      motion(at, x, top, h, true)
    }
  // Fractured basalt columns rise from the shoulders of the headland.
  // Their staggered tops preserve the sky behind the silhouette of the lyre.
  const crag = new T.CylinderGeometry(0.65, 1, 1, 7)
  const scree = new T.DodecahedronGeometry(0.97)
  for (const [x, z, r, h] of [
    [-24, -29, 4.9, 17],
    [-29, -31, 4.3, 22],
    [-22, -34, 2.45, 9],
    [-18, -21, 2.1, 6.6],
    [-31, -14, 5.4, 13],
    [-19, 9, 3.6, 7],
    [-20, 15, 3, 4],
    [19, -23, 3.8, 12],
    [23, -29, 4.7, 20],
    [28, -22, 3.75, 15],
    [17, -33, 2.46, 8],
    [31, -8, 4.35, 7],
    [20, 10, 3.35, 5],
    [24, 5, 4, 10],
  ]) {
    const y = world(x, z)
    put(masonry, crag, 0x504956, x, y + (h - 2) / 2, z, r, h + 2, r, 0, x)
    put(masonry, crag, 0x94786c, x, y + h - 0.39, z, r * 0.69, 0.77, r * 0.69, 0, x)
    put(masonry, column, 0x687967, x, y + h, z, r * 0.59, 0.32, r * 0.59, 0, x)
    for (let i = 0; i < 4; i++) {
      const a = x + i * 2.36
      const dx = x + Math.sin(a) * r * 0.72,
        dz = z + Math.cos(a) * r * 0.72
      const rise = h * (0.34 + i * 0.13)
      put(
        masonry,
        crag,
        i % 2 ? 0x615765 : 0x826d66,
        dx,
        y + (rise - 1) * 0.5,
        dz,
        r * 0.43,
        rise + 1,
        r * 0.46,
        0,
        a,
      )
      put(ornament, scree, 0x635469, dx, y, dz, r * 0.61, r * 0.43, r * 0.75, 0.38, a)
    }
    solid(x, z, r, h + y)
  }

  // Curved weather vanes frame the view from the meadow. The two banks
  // respond to the same wind without adding any separate scene objects.
  for (const side of [-1, 1]) {
    const x = side === 1 ? 12 : -19
    const z = side === 1 ? -11 : -14
    const foot = world(x, z)
    plinth(x, z, 1.24, foot)
    solid(x, z, 1.13, foot + 5.8)
    const sail = [
      [0, 0.8, 0.52],
      [0.21, 2.5, 0.43],
      [0.9, 4.6, 0.3],
      [1.96, 5.76, 0.08],
      [2.5, 5.96, 0.01],
    ]
    for (const shift of [1, -1]) {
      const curve = sail.map(([u, y, r]) => [shift * u, shift === side ? y : y * 0.79, r])
      put(
        metal,
        sweep(curve, low ? 15 : 26, low ? 5 : 8, 1, 1),
        shift === side ? ivory : patina,
        x,
        foot,
        z,
      )
    }
    put(metal, drum, copper, x, foot + 4.14, z, 0.76)
    put(shine, jewel, sunlight, x, foot + 4.15, z, 0.15, 0.53, 0.15)
  }
  // Highlight the approach with a line of low stone lights. Only the
  // waist-high pieces and larger structures need obstacle volumes.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (8.8 + i * 1.77),
        z = 1.8 + i * 3.54,
        y = world(x, z)
      put(masonry, flared, 0x675858, x, y + 0.32, z, 0.54, 1.1, 0.54)
      put(metal, column, brass, x, y + 0.88, z, 0.38, 0.095, 0.38)
      put(shine, jewel, sunlight, x, y + 1.15, z, 0.17, 0.35, 0.17)
      solid(x, z, 0.46, y + 1.12)
    }
  }

  function batch(name, parts, mat) {
    const mesh = new T.Mesh(assembleStatic(parts), mat)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const stone = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    flatShading: true,
    map: texture ?? null,
  })
  if (texture)
    stone.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv=vec2(position.x+.46*position.z,position.y+.18*position.z)*vec2(.085,.17);`,
      )
    }
  const enamel = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.31,
    roughness: 0.36,
  })
  batch('Basalt', masonry, stone)
  batch('Soundboard', metal, enamel)
  batch(
    'Fire opal',
    shine,
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2, 2, 2) }),
  )
  const close = batch('Tuning pins', ornament, enamel)
  const sound = batch(
    'Strings and chimes',
    voices,
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.6, 1.6, 1.6) }),
  )
  const buffer = sound.geometry.attributes.position
  const initial = buffer.array.slice()
  // The vibrating string's standing wave is time invariant. Bake its
  // profile once to keep the animation to one sine per string per tick.
  const profile = new Float32Array(buffer.count)
  for (const { first, end, y0, length, pendulum } of ranges) {
    if (pendulum) continue
    for (let i = first; i < end; i++) {
      const u = (initial[3 * i + 1] - y0) / length
      profile[i] = u < 0.0001 || u > 0.9999 ? 0 : Math.sin(Math.PI * u)
    }
  }
  buffer.setUsage(T.DynamicDrawUsage)
  sound.geometry.boundingSphere.radius += 0.25
  if (tex) {
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        color: site.hue,
        opacity: 0.62,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    halo.position.set(0, 7.48, center + 0.24)
    halo.scale.setScalar(5.2)
    sound.add(halo)
  }

  let last = -1
  function update(time, eye) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 334 : 313) ** 2
    if (!group.visible) return
    close.visible = d2 < (low ? 74 : 110) ** 2
    sound.visible = d2 < 138 ** 2
    if (!sound.visible || time === last) return
    last = time
    const gust = 0.55 + 0.34 * Math.sin(time * 1.3) + 0.11 * Math.sin(time * 2.7)
    for (const { x, y0, length, first, end, pendulum } of ranges) {
      if (pendulum) {
        const drift = gust * 0.055 + 0.055 * Math.sin(time * Math.sqrt(9.81 / length) + x * 0.66)
        const s = Math.sin(drift),
          c = Math.cos(drift)
        for (let i = first; i < end; i++) {
          const u = initial[i * 3] - x,
            v = initial[i * 3 + 1] - y0
          buffer.setXY(i, x + u * c - v * s, y0 + v * c + u * s)
        }
      } else {
        const amplitude = 0.048 * gust * Math.sin(time * (10.4 + x * 0.64) + x * 3.7)
        for (let i = first; i < end; i++) buffer.setX(i, initial[3 * i] + amplitude * profile[i])
      }
    }
    buffer.needsUpdate = true
  }
  return { group, solids, update }
}
