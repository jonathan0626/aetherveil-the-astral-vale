import * as T from 'three'
import { prng } from './valley.js'

const tau = Math.PI * 2
const azure = 0x4e86bf,
  pearl = 0xd5f0f2,
  deep = 0x18395e
const vec = (x, y, z) => new T.Vector3(x, y, z)

// A procession around the high valley. A slight second harmonic in elevation
// keeps the dives out of phase with the faster stroke of the tail.
function path(t, out) {
  const a = t * 0.046
  return out.set(
    -28 + 127 * Math.sin(a),
    89 - 11 * Math.cos(a * 2) + 4 * Math.sin(3 * a),
    29 - 100 * Math.cos(a) + 23 * Math.sin(a),
  )
}

// The lights and skin use precisely the same moving surface. The spine
// bends up and down, the two flippers roll around the shoulder separately.
const swim = `
  uniform float tide;
  float wingMask(vec3 p){
    return smoothstep(3.45,12.,abs(p.z))*smoothstep(-12.,-4.,p.x);
  }
  float wingBeat(vec3 p){
    return 1.52*sin(tide*.91+abs(p.z)*.095)+.52*cos(tide*1.37+p.x*.196)+.38*sin(tide*.43)*sign(p.z);
  }
  vec3 flukeNormal(vec3 p, vec3 n){
    float t=clamp(-p.x/19.,0.,1.);
    float phase=tide*1.37+p.x*.196;
    float slope=.196*cos(phase)*(.16+3.55*smoothstep(0.,1.,t))
                -3.55*sin(phase)*6.*t*(1.-t)/19.;
    float fin=smoothstep(-12.,-4.,p.x);
    float spread=clamp((abs(p.z)-3.45)/8.55,0.,1.);
    float tilt=fin*6.*spread*(1.-spread)*wingBeat(p)/8.55;
    tilt+=wingMask(p)*.1444*cos(tide*.91+abs(p.z)*.095);
    return normalize(vec3(n.x-slope*n.y,n.y,n.z-sign(p.z)*tilt*n.y));
  }
  vec3 stroke(vec3 p){
    float phase=tide*1.37+p.x*.196;
    float power=smoothstep(0.,19.,-p.x);
    float wing=wingMask(p);
    p.y+=sin(phase)*(.16+power*3.55)+wing*wingBeat(p);
    p.z+=.38*power*cos(phase*.72);
    p.x+=.28*power*cos(phase)-.21*wing*sin(phase);
    return p;
  }
`

// Pleats narrow toward both ends of the jaw. Filter the relief as each
// groove falls below pixel size rather than drawing a forest of tubes.
const nacre = `
  float u = mantle.x;
  float a = mantle.y;
  float ridge = 11.*a/(1.+.11*sin((u-.43)*5.2));
  float width = max(.01, fwidth(ridge));
  float rib = smoothstep(.35,.49,u)*(1.-smoothstep(.89,.988,u))
              *(1.-smoothstep(.68,.85,a))*(1.-smoothstep(.24,.76,width));
  float groove = abs(fract(ridge)-.5);
  outgoingLight *= 1.+rib*(.115*sin(6.283*ridge)-.44*(1.-smoothstep(.018,.091+width*.3,groove)));
  float rim = 1.-max(0.,dot(normal,normalize(vViewPosition)));
  outgoingLight += vec3(.052,.132,.21)*rim*rim*(.45+diffuseColor.b);
`

// The bay and the high crossing share immutable buffers. Their poses,
// fitted LOD ranges and materials remain independent.
const models = []
function sculpt(low) {
  const random = prng(1816)
  const main = { xyz: [], colors: [], index: [], details: [] },
    gold = { xyz: [], colors: [], index: [], details: [] }
  // Keep a single draw per finish. Small relief and linework go at the
  // end of each index buffer, leaving the body and large stars intact.
  function detail(batch, first) {
    for (let i = first; i < batch.index.length; i++) batch.details.push(batch.index[i])
    batch.index.length = first
  }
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
  function bead(batch, p, r, color, light = 1, round = false) {
    if (r < 0.17 && !round) {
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
      round ? 12 : 7,
      round ? 8 : 5,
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
  const around = low ? 32 : 56
  const sections = low ? 46 : 84
  loft(main, around, sections, body, (u, a) => {
    const y = Math.sin(a)
    const tip = T.MathUtils.smoothstep(u, 0.6, 0.985)
    const edge = y + 0.043 * Math.sin(u * 34 + Math.abs(Math.cos(a)) * 4) - 0.43 * tip
    const shade = T.MathUtils.smoothstep(edge, -0.44, -0.03)
    gradient.set(pearl).lerp(tint.set(azure), shade)
    gradient.lerp(tint.set(deep), 0.91 * T.MathUtils.smoothstep(edge, -0.09, 0.46))
    gradient.lerp(tint.set(0x60cada), 0.46 * Math.exp(-((edge + 0.1) ** 2) * 67))
    const mottling = 0.7 * Math.sin(u * 42 + 8 * y) * Math.sin(9 * y - 28 * u) + 0.3 * random()
    return [gradient, 0.97 + 0.115 * mottling + 0.098 * Math.sin(u * 9 + y * 3)]
  })
  for (const s of [-1, 1]) {
    const skin = (u, a, r = 0.043) => body(u, s > 0 ? a : Math.PI - a, r)
    const lip = Array.from({ length: 18 }, (_, i) => {
      const u = i / 17
      return skin(0.596 + 0.404 * u, -0.172 - 0.23 * Math.sin(u * Math.PI) + 0.08 * u * u, 0.046)
    })
    wire(main, lip, 0.075, 0x0b1938)
    wire(
      gold,
      lip.slice(2, 17).map((p) => p.clone().add(vec(0, -0.09, 0.027 * s))),
      0.019,
      0xffca7b,
      0.93,
    )
    const face = main.index.length,
      highlights = gold.index.length
    const eye = skin(0.571, -0.102, 0.025)
    // A dark lid, radial amber iris and corneal reflections share the
    // convex lens. Each ring follows the cheek, rather than facing the camera.
    const lens = [
      [0.51, -0.045, deep],
      [0.46, 0.062, 0x233859],
      [0.404, 0.095, 0x040d23],
      [0.34, 0.15, 0x020818],
      [0.264, 0.192, 0x0096ad],
      [0.23, 0.213, 0x028098],
      [0.199, 0.226, 0xeca035],
      [0.168, 0.242, 0xffc65b],
      [0.135, 0.255, 0x040719],
      [0.001, 0.282, 0x010515],
    ]
    const spokes = low ? 16 : 30
    const start = main.xyz.length / 3
    for (const [i, [r, depth, c]] of lens.entries()) {
      for (let k = 0; k < spokes; k++) {
        const a = (tau * k) / spokes
        const x = r * 1.18 * Math.cos(a)
        const y = r * Math.sin(a)
        vertex(
          main,
          eye.clone().add(vec(x, y + x * 0.12, s * (depth - y * 0.13))),
          c,
          i >= 4 && i < 8 ? 1.4 + 0.33 * Math.cos(a * 13) - 0.56 * Math.sin(a) : 1,
        )
        if (!i) continue
        const j = start + (i - 1) * spokes + k,
          m = start + (i - 1) * spokes + ((k + 1) % spokes)
        if (s > 0) main.index.push(j, m, j + spokes, m, m + spokes, j + spokes)
        else main.index.push(j, j + spokes, m, m, j + spokes, m + spokes)
      }
    }
    const brow = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12
      return skin(0.539 + 0.05 * u, -0.089 + 0.107 * Math.sin(u * 2.47), 0.036)
    })
    wire(main, brow, 0.047, 0x102648)
    wire(
      gold,
      brow.slice(3, 11).map((p) => p.clone().add(vec(0, 0.056, s * 0.046))),
      0.022,
      0x98deff,
      1.24,
    )
    const lower = Array.from({ length: 10 }, (_, j) => {
      const a = 3.66 + j * 0.229
      return eye.clone().add(vec(0.208 * Math.cos(a), 0.173 * Math.sin(a), s * 0.276))
    })
    wire(gold, lower, 0.024, 0xffac3c, 1.32)
    bead(gold, eye.clone().add(vec(0.081, 0.067, s * 0.26)), 0.058, 0xe6ffff, 2.72)
    bead(gold, eye.clone().add(vec(-0.115, -0.028, s * 0.269)), 0.026, 0x9de8fe, 1.16)
    // Humpback tubercles break the highlight along the edge of the rostrum.
    for (let j = 0; j < 10; j++) {
      const t = j / 10
      bead(
        main,
        skin(0.714 + t * 0.232, 0.514 + t * 0.11, 0.005),
        0.113 + random() * 0.074,
        0x2d658b,
      )
    }
    // Fine silver ridges cradle a row of warm lights on the snout.
    const crest = Array.from({ length: 18 }, (_, j) => {
      const t = j / 17
      return skin(0.748 + 0.208 * t, 0.5 + 0.63 * Math.sin(1.52 * t), 0.04)
    })
    wire(main, crest, 0.058, 0x15365a)
    wire(
      gold,
      crest.map((p) => p.clone().add(vec(0, 0.046, 0.031 * s))),
      0.021,
      0x8ceefe,
      1.2,
    )
    for (let j = 2; j < 17; j += 4) bead(gold, crest[j], 0.115 - j * 0.003, 0xffda87, 1.7)
    for (let j = 0; j < 6; j++)
      bead(
        gold,
        skin(0.463 + 0.0162 * j, -0.046 - 0.087 * Math.sin(j * 0.57), 0.031),
        0.049 + 0.021 * Math.cos(j * 2),
        0x70edff,
        1.2,
      )
    detail(main, face)
    detail(gold, highlights)
    // Paired tapered fins have a scalloped leading edge and pale undersides.
    const wing = (u, a) => {
      const chord = (1.02 * (1 - u) + 1.43 * Math.sin(Math.PI * u ** 0.63) ** 0.55) * (1 - u * 0.47)
      const edge = Math.cos(a)
      const bumps = 0.116 * Math.sin(17 * Math.PI * u) * Math.sin(Math.PI * u) * Math.max(0, edge)
      return vec(
        5.58 - 6.72 * u ** 1.46 + edge * chord + bumps,
        -1.39 - 3.68 * Math.sin(u * 1.66) + 1.18 * u ** 5 + Math.sin(a) * (0.32 * chord + 0.031),
        s * (2.32 + 9.63 * u),
      )
    }
    loft(
      main,
      16,
      low ? 24 : 40,
      wing,
      (u, a) => [
        Math.cos(a) > 0.76 || u > 0.94
          ? pearl
          : Math.sin(a) < -0.15
            ? 0x9ed9e3
            : u > 0.67
              ? 0x357ba2
              : deep,
      ],
      s > 0,
    )
    const pectorals = gold.index.length
    const glint = Array.from({ length: 11 }, (_, i) =>
      wing(0.18 + i * 0.073, 1.12 + 0.14 * Math.sin(i * 0.7)),
    )
    wire(gold, glint, 0.024, 0xffd187, 1.28)
    for (let i = 1; i < glint.length; i += 3) bead(gold, glint[i], 0.104, 0xffdb8a, 1.76)
    // Sweep up and under the pectoral. The second vein stops before
    // the tip to leave its ivory cap unobstructed.
    for (const a of [4.3, 5.28]) {
      const vein = Array.from({ length: 14 }, (_, i) =>
        wing(0.136 + 0.061 * i, a - (0.55 * i) / 13),
      )
      wire(gold, vein, 0.031, 0x58cddd, 0.82)
      for (let i = 2; i < 13; i += 4) bead(gold, vein[i], 0.081, 0xa9faff, 1.36)
    }
    detail(gold, pectorals)
    // Swept crescent flukes meet in a notch, broadside to the vertical beat.
    const fluke = (u, a) => {
      const chord = (1.78 + 1.02 * Math.sin(u * 3.82)) * Math.sqrt(1 - u ** 1.5)
      return vec(
        -15.01 -
          3.39 * u ** 1.74 +
          chord * Math.cos(a) +
          0.28 * Math.exp(-u * 17) -
          0.064 * Math.sin(8 * Math.PI * u) * Math.max(0, -Math.cos(a)),
        0.32 + 0.76 * u * u + Math.sin(a) * (0.079 + 0.175 * chord),
        s * (u * 7.66),
      )
    }
    loft(
      main,
      16,
      low ? 19 : 32,
      fluke,
      (u, a) => [u > 0.94 || Math.cos(a) < -0.78 ? pearl : Math.sin(a) < 0 ? 0x518eae : deep],
      s > 0,
    )
    const trailMarks = gold.index.length
    for (let j = 0; j < 9; j++) {
      const u = 0.22 + j * 0.085
      for (const angle of [1.3, 5.1]) bead(gold, fluke(u, angle), 0.13 - 0.084 * u, 0x9df4ff, 1.48)
    }

    for (const a of [2.23, 4.13])
      wire(
        gold,
        Array.from({ length: 12 }, (_, i) => fluke(0.059 + 0.078 * i, a)),
        0.038,
        0x77dce9,
        1.2,
      )
    detail(gold, trailMarks)
    // Broken lines of short arcs hug the surface rather than cutting through
    // the body, keeping the constellation visible from oblique angles.
    const knots = [0.28, 0.04, 0.48, 0.31, 0.78, 0.21, 0.39, 0.25, 0.395, 0.76, 0.42, 0.65]
    const stars = knots.map((a, i) => skin(0.16 + i * 0.057, a, 0.072))
    for (const [i, p] of stars.entries()) {
      if (i === 4 || i === 8) {
        const axis = i === 4 ? 0.24 : 0.33
        const start = gold.xyz.length / 3
        vertex(gold, p.clone().add(vec(0, 0.048, 0.085 * s)), 0xfff4cc, 2.68)
        for (let k = 0; k < 8; k++) {
          const r = k % 2 ? axis * 0.29 : axis
          const a = k * Math.PI * 0.25
          vertex(
            gold,
            p
              .clone()
              .add(
                vec(
                  0.84 * r * Math.cos(a),
                  r * Math.sin(a) * Math.cos(knots[i]),
                  -r * Math.sin(a) * Math.sin(knots[i]) * s,
                ),
              ),
            0xffcb6e,
            1.71,
          )
          const j = start + 1 + k,
            m = start + 1 + ((k + 1) % 8)
          if (s > 0) gold.index.push(start, j, m)
          else gold.index.push(start, m, j)
        }
      } else bead(gold, p, i % 3 ? 0.094 : 0.133, 0xffdb82, 2.15)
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
    const flecks = gold.index.length
    // The navigator's compass is flush with the crown. Its two half arcs
    // mirror across the centre seam, sharing the same rolling surface.
    const circle = Array.from({ length: 19 }, (_, j) => {
      const a = Math.PI * (j / 18)
      return skin(0.682 + 0.038 * Math.cos(a), Math.PI / 2 - 0.317 * Math.sin(a), 0.041)
    })
    wire(gold, circle, 0.041, 0x83e8ec, 1.1)
    const arc = Array.from({ length: 11 }, (_, j) => {
      const a = Math.PI * (j / 14 + 0.12)
      return skin(0.682 + 0.047 * Math.cos(a), Math.PI / 2 - 0.397 * Math.sin(a), 0.041)
    })
    wire(gold, arc, 0.021, 0xffd26f, 1.6)
    const north = [
      [0.716, 0],
      [0.689, 0.057],
      [0.682, 0.262],
      [0.676, 0.055],
      [0.65, 0],
    ].map(([u, a]) => skin(u, Math.PI / 2 - a, 0.058))
    wire(gold, north, 0.042, 0xffd473, 1.9)
    for (let i = 0; i < (low ? 38 : 72); i++) {
      const p = skin(0.16 + 0.76 * random(), random() * 1.56, 0.03)
      bead(gold, p, random() * 0.062 + 0.027, 0xa0eaff, 1.56)
    }
    detail(gold, flecks)
  }
  loft(
    main,
    12,
    14,
    (u, a) =>
      vec(
        -4.78 - 2.35 * u ** 2 + Math.cos(a) * 2.22 * (1 - u) ** 1.27,
        1.39 + 2.32 * u,
        Math.sin(a) * (0.4 - 0.36 * u),
      ),
    (u) => [u > 0.93 ? 0x90c4d7 : deep],
  )

  function finish(batch) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(batch.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(batch.colors, 3))
    g.userData.outline = batch.index.length
    g.setIndex(batch.index.concat(batch.details))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    g.boundingSphere.radius += 4
    if (batch === main) {
      // Only the body has mantle coordinates. A zero U leaves the other
      // surface patches (fins, jaw, eyes and inlays) untouched.
      const uv = new T.BufferAttribute(new Float32Array((batch.xyz.length / 3) * 2), 2)
      for (let i = 0; i <= sections; i++)
        for (let j = 0; j < around; j++) {
          const v = Math.abs(((j / around + 0.25) % 1) - 0.5)
          uv.setXY(i * around + j, i / sections, 2 - 4 * v)
        }
      g.setAttribute('mantleUv', uv)
    }
    return g
  }
  return [finish(main), finish(gold)]
}
function oceanSkin(source, material, tide) {
  const geometry = new T.BufferGeometry()
  for (const [key, attr] of Object.entries(source.attributes)) geometry.setAttribute(key, attr)
  geometry.setIndex(source.index)
  geometry.boundingSphere = source.boundingSphere.clone()
  geometry.userData.outline = source.userData.outline
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tide = tide
    shader.vertexShader =
      swim +
      shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = stroke(position);')
    if (!material.isMeshLambertMaterial) return
    const varying = 'varying vec2 mantle;\n'
    shader.vertexShader =
      varying +
      'attribute vec2 mantleUv;\n' +
      shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal = flukeNormal(position,objectNormal);mantle=mantleUv;',
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        nacre + '\n#include <opaque_fragment>',
      )
  }
  return new T.Mesh(geometry, material)
}

function leviathan(low, bay = false) {
  const root = new T.Group()
  root.name = bay ? 'The bay singer' : 'The star carrier'
  const [hide, stars] = (models[low ? 1 : 0] ??= sculpt(low))
  const tide = { value: 0 }
  const skin = oceanSkin(
    hide,
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      emissive: 0x122339,
      color: bay ? 0xbff4ff : 0xffffff,
    }),
    tide,
  )
  const line = oceanSkin(stars, new T.MeshBasicMaterial({ vertexColors: true }), tide)
  skin.name = 'Mantle and flukes'
  line.name = 'Celestial inlays'
  root.add(skin, line)
  let close = true
  function swimAt(t, d2) {
    tide.value = t
    const near = d2 < ((low ? 98 : 138) + (close ? 14 : 0)) ** 2
    if (close !== near) {
      close = near
      for (const mesh of root.children) {
        const g = mesh.geometry
        if (g.index) g.setDrawRange(0, near ? g.index.count : g.userData.outline)
      }
    }
    return near
  }
  return { root, skin, line, swimAt }
}

// The bay singer banks over the mooring, then lowers its head into view
// when called. Returning to a saved encounter starts in the settled pose.
export function starwhale(low) {
  const { root: group, skin, line, swimAt } = leviathan(low, true)
  const quiet = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  group.scale.setScalar(0.72)
  let called,
    start = -20
  function update(time, dusk = 0, active = false, distance2 = 0) {
    if (active && called === false) start = time
    called = active
    const t = quiet ? 0 : time
    const arrival = active ? (quiet ? 1 : T.MathUtils.smoothstep(time - start, 0, 6.2)) : 0
    const salute = Math.sin(arrival * Math.PI)
    swimAt(t, distance2)
    group.position.set(
      -6.75 + 1.08 * Math.sin(t * 0.34) + 4.98 * arrival,
      15.4 + 0.62 * Math.sin(0.76 * t) - 4.19 * arrival + salute * 1.05,
      -45 + 23.5 * arrival + Math.sin(0.42 * t),
    )
    group.rotation.set(
      0.163 + 0.087 * Math.cos(t * 0.74) + 0.14 * arrival - 0.165 * salute,
      -0.31 - 0.295 * arrival - 0.074 * Math.sin(t * 0.51),
      -0.065 + 0.077 * Math.sin(t * 0.62) - 0.071 * arrival - 0.117 * salute,
      'YZX',
    )
    line.material.color
      .setRGB(0.89 + arrival * 0.43, 0.96 + arrival * 0.3, 1 + arrival * 0.15)
      .multiplyScalar(0.91 + dusk * 0.18 + salute * 0.9)
    skin.material.emissive
      .setRGB(0.012, 0.024, 0.064)
      .multiplyScalar(0.65 + 0.68 * dusk + salute * 0.72)
  }
  return { group, update }
}

export function skyWhale(scene, texture, low) {
  const { root, swimAt } = leviathan(low)
  scene.add(root)
  const tint = new T.Color()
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
  const v = new T.Vector3()
  let lastTime = -1,
    lastCount = 0
  function update(t, eye) {
    path(t, root.position)
    path(t + 0.13, v)
      .sub(root.position)
      .normalize()
    root.rotation.set(0.16 * Math.cos(t * 0.19), -Math.atan2(v.z, v.x), Math.asin(v.y), 'YZX')
    const d2 = eye ? root.position.distanceToSquared(eye) : 0
    const near = swimAt(t, d2)
    // At bridge distance preserve the length and both sides of the wake.
    // Every third particle alternates port and starboard like the full set.
    sparks.visible = d2 < (sparks.visible ? 364 : 343) ** 2
    if (!sparks.visible) return
    const stride = near ? 1 : 3
    const active = Math.ceil(count / stride)
    if (lastTime === t && lastCount === active) return
    if (lastCount !== active) {
      trail.setDrawRange(0, active)
      const attr = trail.attributes.color
      for (let j = 0; j < active; j++) {
        const k = j * stride * 3
        attr.setXYZ(j, colors[k], colors[k + 1], colors[k + 2])
      }
      attr.needsUpdate = true
      lastCount = active
    }
    lastTime = t
    for (let j = 0; j < active; j++) {
      const i = j * stride
      const u = i / count,
        s = i % 2 ? 1 : -1,
        q = t - u * 5.64
      pos.setXYZ(
        j,
        -15.18 - 36 * u + 2 * Math.sin(i * 11.86),
        0.77 + 3.25 * Math.sin(q * 1.37 - 3.12) + (0.51 + 6 * u) * Math.cos(i * 22 + q),
        s * (3.73 + 3.29 * Math.cos(i * 34 + q * 0.39)) + u * 9 * Math.sin(i * 11.32 + q * 0.43),
      )
    }
    pos.clearUpdateRanges()
    pos.addUpdateRange(0, active * 3)
    pos.needsUpdate = true
  }
  update(0)
  return update
}
