import * as T from 'three'
import { prng } from './valley.js'

const tau = Math.PI * 2
const azure = 0x4e86bf,
  pearl = 0xd5f0f2,
  deep = 0x18395e
const vec = (x, y, z) => new T.Vector3(x, y, z)

// A procession around the high valley. A slight second harmonic in elevation
// keeps the dives out of phase with the faster stroke of the tail.
function path(t) {
  const a = t * 0.046
  return vec(
    -28 + 127 * Math.sin(a),
    89 - 11 * Math.cos(a * 2) + 4 * Math.sin(3 * a),
    29 - 100 * Math.cos(a) + 23 * Math.sin(a),
  )
}

// All the skin, markings and inset jewels share the same travelling wave.
// Horizontal flukes beat dorsoventrally, the long pectorals roll outwards.
const swim = `
  uniform float tide;
  vec3 stroke(vec3 p){
    float phase=tide*1.37+p.x*.196;
    float power=smoothstep(0.,19.,-p.x);
    float wing=smoothstep(3.4,12.,abs(p.z))*smoothstep(-12.,-4.,p.x);
    float height=sin(phase)*(.22+power*3.55);
    float fin=wing*(1.65*sin(tide*.91+p.z*.095)+.65*cos(phase));
    p.y+=height+fin;
    p.z+=.38*power*cos(phase*.72);
    p.x+=.28*power*cos(phase)-.21*wing*sin(phase);
    return p;
  }
`

export function skyWhale(scene, texture, low) {
  const root = new T.Group()
  root.name = 'The star carrier'
  scene.add(root)
  const random = prng(1816)
  const tide = { value: 0 }
  const main = { xyz: [], colors: [], index: [] },
    gold = { xyz: [], colors: [], index: [] }
  const tint = new T.Color()
  function vertex(batch, p, color, light = 1) {
    batch.xyz.push(p.x, p.y, p.z)
    tint.set(color).multiplyScalar(light)
    batch.colors.push(tint.r, tint.g, tint.b)
  }
  // Closed elliptical sections, sampled along splines through anatomical
  // control points. Each cross-section can have a different aspect ratio.
  function loft(batch, n, rows, at, paint, reverse = false) {
    const start = batch.xyz.length / 3
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < n; j++) {
        const u = i / rows,
          a = (tau * j) / n
        vertex(batch, at(u, a), ...paint(u, a))
        if (i === rows) continue
        const k = start + i * n + j,
          b = start + i * n + ((j + 1) % n)
        if (reverse) batch.index.push(k, b, b + n, k, b + n, k + n)
        else batch.index.push(k, k + n, b + n, k, b + n, b)
      }
  }
  function bead(batch, p, r, color, light = 1) {
    if (r < 0.17) {
      const k = batch.xyz.length / 3
      for (const [x, y, z] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0, -1, 0],
        [0, 0, -1],
      ])
        vertex(batch, vec(p.x + x * r, p.y + y * r, p.z + z * r), color, light)
      for (let i = 0; i < 4; i++) {
        const u = k + 2 + i,
          v = k + 2 + ((i + 1) % 4)
        batch.index.push(k, u, v, k + 1, v, u)
      }
      return
    }
    loft(
      batch,
      7,
      5,
      (u, a) => {
        const b = Math.PI * (u - 0.5),
          h = r * Math.cos(b)
        return vec(p.x + Math.sin(b) * r, p.y + h * Math.sin(a), p.z + h * Math.cos(a))
      },
      () => [color, light],
    )
  }
  function wire(batch, points, r, color, light = 1) {
    const curve = new T.CatmullRomCurve3(points)
    const geo = new T.TubeGeometry(curve, points.length * (low ? 1 : 2), r, r < 0.05 ? 3 : 5, false)
    const off = batch.xyz.length / 3
    const attr = geo.attributes.position
    for (let i = 0; i < attr.count; i++)
      vertex(batch, new T.Vector3().fromBufferAttribute(attr, i), color, light)
    for (const i of geo.index.array) batch.index.push(off + i)
    geo.dispose()
  }
  // x, vertical centre, height and beam at the tailstock, shoulder, jaw and nose.
  const stations = [
    [-14, 0.26, 0.34, 0.77],
    [-12, 0.06, 0.92, 0.78],
    [-9, -0.26, 1.37, 1.13],
    [-6, 0.12, 1.96, 1.82],
    [-3, 0.13, 2.84, 2.38],
    [0, 0.05, 3.67, 3.14],
    [3, 0, 4.05, 3.57],
    [6, -0.08, 4.16, 3.73],
    [9, -0.21, 3.98, 3.59],
    [11.8, -0.32, 3.49, 3.23],
    [14.1, -0.21, 2.71, 2.63],
    [15.43, 0.02, 1.73, 1.78],
    [16.36, 0.39, 0.82, 0.97],
    [16.65, 0.55, 0.001, 0.001],
  ]
  const curve = new T.CatmullRomCurve3(
    stations.map(([x, y, r]) => vec(x, y, r)),
    false,
    'catmullrom',
  )
  const breadth = new T.CatmullRomCurve3(
    stations.map((s, i) => vec(i, s[3], 0)),
    false,
    'catmullrom',
  )
  function body(u, a, extra = 0) {
    const p = curve.getPoint(u)
    return vec(
      p.x,
      p.y + (p.z + extra) * Math.sin(a),
      (breadth.getPoint(u).y + extra) * Math.cos(a),
    )
  }
  const gradient = new T.Color()
  loft(main, low ? 32 : 56, low ? 46 : 84, body, (u, a) => {
    const y = Math.sin(a)
    const shade = T.MathUtils.smoothstep(y + 0.047 * Math.sin(u * 34 + a * 4), -0.43, 0.14)
    gradient.set(pearl).lerp(tint.set(azure), shade)
    gradient.lerp(tint.set(deep), 0.63 * Math.max(0, y))
    return [gradient, 0.94 + 0.058 * random() + 0.13 * Math.sin(u * 9 + y * 3)]
  })
  for (const s of [-1, 1]) {
    const skin = (u, a, r = 0.043) => body(u, s > 0 ? a : Math.PI - a, r)
    // Pleats follow the belly into the tip of the mandible.
    const rows = low ? 7 : 12
    for (let j = 0; j < rows; j++) {
      const points = Array.from({ length: 13 }, (_, i) => {
        const v = i / 12
        return skin(0.385 + v * 0.556, -0.47 - (j / rows) * 1.09 + 0.18 * v * v)
      })
      wire(main, points, 0.033, 0x669ab6)
    }
    const lip = Array.from({ length: 14 }, (_, i) =>
      skin(0.609 + 0.0297 * i, -0.196 + 0.48 * (i / 13) ** 2),
    )
    wire(main, lip, 0.103, 0x13253d)
    wire(
      gold,
      lip.map((p) => p.clone().add(vec(0, -0.13, 0.045 * s))),
      0.029,
      0xffca7b,
    )
    const eye = skin(0.573, -0.06, 0.045)
    bead(main, eye, 0.342, deep)
    bead(gold, eye.clone().add(vec(0.062, 0.012, s * 0.176)), 0.205, 0xffd16d, 1.7)
    bead(main, eye.clone().add(vec(0.09, 0.034, s * 0.289)), 0.117, 0x152839)
    for (let j = 0; j < 13; j++) {
      const t = j / 13
      bead(main, skin(0.718 + t * 0.21, 0.55 + t * 0.36), 0.108 + random() * 0.09, azure)
    }

    // Paired tapered fins have a scalloped leading edge and pale undersides.
    const wing = (u, a) => {
      const chord = (0.19 * (1 - u) + 1.41 * Math.sin(Math.PI * u ** 0.63) ** 0.55) * (1 - u * 0.47)
      const edge = Math.cos(a)
      const bumps = 0.113 * Math.sin(15 * Math.PI * u) * Math.max(0, edge)
      return vec(
        5.58 - 6.72 * u ** 1.46 + edge * chord + bumps,
        -1.45 - 4.32 * Math.sin(u * 1.5) + 0.92 * u ** 5 + Math.sin(a) * (0.32 * chord + 0.031),
        s * (2.32 + 9.63 * u),
      )
    }
    loft(
      main,
      16,
      low ? 24 : 40,
      wing,
      (u, a) => [Math.sin(a) < -0.05 || Math.cos(a) > 0.64 || u > 0.86 ? pearl : azure],
      s > 0,
    )
    const glint = Array.from({ length: 11 }, (_, i) =>
      wing(0.18 + i * 0.073, 1.12 + 0.14 * Math.sin(i * 0.7)),
    )
    wire(gold, glint, 0.024, 0xffd187, 1.28)
    for (let i = 1; i < glint.length; i += 3) bead(gold, glint[i], 0.104, 0xffdb8a, 1.76)
    // Swept crescent flukes meet in a notch, broadside to the vertical beat.
    const fluke = (u, a) => {
      const chord = (2.02 + 0.75 * Math.sin(u * 4.1)) * Math.sqrt(1 - u ** 1.5)
      return vec(
        -15.01 - 3.04 * u ** 1.55 + chord * Math.cos(a) + 0.24 * Math.exp(-u * 17),
        0.32 + 0.76 * u * u + Math.sin(a) * (0.079 + 0.175 * chord),
        s * (u * 7.66),
      )
    }
    loft(
      main,
      16,
      low ? 19 : 32,
      fluke,
      (u, a) => [u > 0.91 || Math.cos(a) < -0.83 ? pearl : azure],
      s > 0,
    )
    for (let j = 0; j < 9; j++) {
      const u = 0.22 + j * 0.085
      for (const angle of [1.3, 5.1]) bead(gold, fluke(u, angle), 0.13 - 0.084 * u, 0x9df4ff, 1.48)
    }

    // Broken lines of short arcs hug the surface rather than cutting through
    // the body, keeping the constellation visible from oblique angles.
    const knots = [0.28, 0.046, 0.54, 0.36, 0.83, 0.29, 0.46, 0.061, 0.43, 0.86, 0.53, 0.66]
    const stars = knots.map((a, i) => skin(0.16 + i * 0.057, a, 0.072))
    for (const [i, p] of stars.entries()) {
      bead(gold, p, i % 3 ? 0.094 : 0.169, 0xffdb82, 2.15)
      if (i === 0 || i === 7) continue
      const arc = Array.from({ length: 7 }, (_, j) =>
        skin(
          0.16 + (i - 1 + j / 6) * 0.057,
          T.MathUtils.lerp(knots[i - 1], knots[i], j / 6),
          0.061,
        ),
      )
      wire(gold, arc, 0.038, 0xffc679, 1.53)
    }
    for (let i = 0; i < (low ? 38 : 72); i++) {
      const p = skin(0.16 + 0.76 * random(), random() * 1.56, 0.03)
      bead(gold, p, random() * 0.062 + 0.027, 0xa0eaff, 1.56)
    }
  }
  loft(
    main,
    12,
    14,
    (u, a) =>
      vec(
        -4.79 - u * 2.13 + Math.cos(a) * 2.26 * (1 - u),
        1.58 + 2.12 * u,
        Math.sin(a) * (0.4 - 0.36 * u),
      ),
    () => [azure],
  )

  function finish(batch, material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(batch.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(batch.colors, 3))
    g.setIndex(batch.index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    g.boundingSphere.radius += 4
    material.onBeforeCompile = (shader) => {
      shader.uniforms.tide = tide
      shader.vertexShader =
        swim +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          'vec3 transformed = stroke(position);',
        )
    }
    root.add(new T.Mesh(g, material))
  }
  finish(
    main,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x192c48 }),
  )
  finish(gold, new T.MeshBasicMaterial({ vertexColors: true }))

  const count = low ? 130 : 312,
    trail = new T.BufferGeometry()
  const pos = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
  const colors = []
  for (let i = 0; i < count; i++) {
    tint.set(i % 4 ? 0x95dfff : 0xffd87c).multiplyScalar((1 - i / count) ** 1.23)
    colors.push(tint.r, tint.g, tint.b)
  }
  trail.setAttribute('position', pos)
  trail.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  trail.boundingSphere = new T.Sphere(vec(-32, 0, 0), 44)
  const sparks = new T.Points(
    trail,
    new T.PointsMaterial({
      map: texture,
      size: 1.31,
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  root.add(sparks)
  function update(t) {
    tide.value = t
    const center = path(t),
      v = path(t + 0.13)
        .sub(center)
        .normalize()
    root.position.copy(center)
    root.rotation.set(0.16 * Math.cos(t * 0.19), -Math.atan2(v.z, v.x), Math.asin(v.y), 'YZX')
    for (let i = 0; i < count; i++) {
      const u = i / count,
        s = i % 2 ? 1 : -1,
        q = t - u * 5.64
      pos.setXYZ(
        i,
        -15.18 - 36 * u + 2 * Math.sin(i * 11.86),
        0.77 + 3.25 * Math.sin(q * 1.37 - 3.12) + (0.51 + 6 * u) * Math.cos(i * 22 + q),
        s * (3.73 + 3.29 * Math.cos(i * 34 + q * 0.39)) + u * 9 * Math.sin(i * 11.32 + q * 0.43),
      )
    }
    pos.needsUpdate = true
  }
  update(0)
  return update
}
