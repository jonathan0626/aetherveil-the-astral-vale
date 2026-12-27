import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { PI, sin, cos } = Math
const tau = PI * 2
const sides = [-1, 1]
const alabaster = 0xcdd9e5,
  blue = 0x4b6182,
  slate = 0x263453,
  pearl = 0xe1e7e7,
  bronze = 0xb57639,
  gold = 0xf3c36b,
  honey = 0xffdfa0,
  ice = 0x8beef6

// Each half of the moth has two overlapping fan surfaces. The contours
// are shared by both tiers, with more cuts along the tails on desktop.
function flightFeathers(low) {
  const top = new T.Path()
  top.moveTo(0.08, 0.35)
  top.bezierCurveTo(1.58, 2.78, 3.89, 2.56, 6.05, 3.53)
  top.bezierCurveTo(5.98, 2.65, 5.7, 1.94, 5.58, 1.6)
  top.quadraticCurveTo(5.21, 1.37, 5.22, 0.88)
  top.quadraticCurveTo(4.77, 0.75, 4.74, 0.25)
  top.quadraticCurveTo(4.16, 0.16, 4.1, -0.24)
  top.quadraticCurveTo(3.51, -0.29, 3.18, -0.6)
  top.bezierCurveTo(2, -0.34, 1.23, -0.61, 0.08, 0.03)
  const tail = new T.Path()
  tail.moveTo(0.12, 0.14)
  tail.bezierCurveTo(1.89, 0.6, 3.92, 0.56, 4.8, -1.15)
  tail.quadraticCurveTo(4.32, -1.09, 4.04, -1.68)
  tail.quadraticCurveTo(3.45, -1.54, 3.18, -2.14)
  tail.bezierCurveTo(2.51, -2.27, 2.94, -3.18, 3.54, -3.98)
  tail.bezierCurveTo(2.56, -3.62, 2.11, -2.91, 1.55, -2.24)
  tail.bezierCurveTo(0.75, -2.08, 0.21, -0.96, 0.12, -0.15)
  const position = [],
    uv = [],
    index = []
  for (const sign of sides) {
    for (const upper of [false, true]) {
      const rim = (upper ? top : tail).getPoints(low ? 6 : 12)
      const n = low ? 6 : 11
      for (let i = 0; i < rim.length; i++) {
        for (let j = 0; j <= n; j++) {
          const k = position.length / 3
          const t = j / n
          const u = i / (rim.length - 1)
          // A broad root and convex camber keep the wing readable edge-on.
          const root = upper ? 0.22 : -0.16
          const x = 0.105 + (rim[i].x - 0.105) * t
          const y = root + (rim[i].y - root) * t
          position.push(sign * x, y, 0.31 * sin(PI * t) + (upper ? 0.21 : -0.12))
          uv.push(t, upper ? 1.1 + u : 0.9 * u)
          // The first strip collapses to a single vertex at the hinge.
          if (i && j > 1) index.push(k - 1, k, k - n - 2)
          if (i && j) index.push(k, k - n - 1, k - n - 2)
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 8)
  return geometry
}

function enamel(clock, wake) {
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, wake })
    const vary = 'uniform float clock,wake; varying vec2 panel,wing;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      panel=uv;
      wing=vec2(abs(position.x),position.y);
      float fore=step(1.,uv.y);
      float tip=smoothstep(1.8,3.9,-position.y);
      float a=(1.-wake)*.81+.19 + (.055+.084*wake)*cos(clock*1.82-fore*.38-uv.x*.52);
      float s=sin(a),c=cos(a);
      vec3 transformed=vec3(position.x*c+sign(position.x)*s*position.z,
        position.y+.09*wing.x*sin(clock*1.37)*wake,
        position.z*c-s*wing.x+.46*tip*sin(clock*2.87+position.y));`,
      )
    // The leading edge, branching veins and eyespots follow each wing as
    // it folds. Derivative filtering tapers the fine cloisonné at distance.
    shader.fragmentShader =
      vary +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      float t=panel.x;
      float fore=step(1.,panel.y);
      float fan=atan(wing.y,wing.x);
      vec3 violet=vec3(.24,.065,.66), turquoise=vec3(.022,.89,.92);
      vec3 night=vec3(.009,.014,.065), gold=vec3(1.,.67,.23);
      float c=.5+.5*sin(5.*fan+2.*t+fore+clock*.39);
      vec3 cell=mix(violet,turquoise,c);
      float ray=(fan+.072*sin(t*5.+fan*4.))*(3.45+fore*1.7);
      float web=abs(fract(ray+.5)-.5);
      float vein=(1.-smoothstep(.012,.028+.6*fwidth(ray),web))*(1.-smoothstep(.12,.34,fwidth(ray)));
      float lace=t+.034*cos(6.283*ray);
      float speck=length(vec2((lace-.84)*14.,(fract(ray)-.5)*3.5));
      float d=length((wing-mix(vec2(2.46,-1.2),vec2(3.94,1.45),fore))*vec2(.82,1.));
      float spot=mix(.49,.69,fore);
      vec3 tint=mix(night,cell,.33+.55*sin(PI*t));
      tint=mix(tint,night,smoothstep(.69,.83,lace)*.86);
      tint=mix(tint,cell*1.25,1.-smoothstep(.33,.68,speck));
      tint=mix(tint,gold,vein*.79);
      tint=mix(tint,night,1.-smoothstep(spot,spot+.05,d));
      tint=mix(tint,gold,1.-smoothstep(.023,.063,abs(d-spot)));
      tint=mix(tint,mix(turquoise,violet,fore*.38),1.-smoothstep(.045,.17,abs(d-spot*.61)));
      tint+=vec3(1.,.88,.46)*(1.-smoothstep(0.,.13,d));
      tint=mix(tint,gold,1.-smoothstep(.01,.029,abs(t-.972)));
      tint*=.73+.82*wake;
      tint+=vec3(.49,.94,1.)*wake*pow(max(0.,sin(clock*1.7-3.*t+fan)),16.)*.26;
      diffuseColor.rgb=tint;`,
      )
  }
  return material
}

// Fine silver mineral veins are projected from local coordinates, so
// changing a column height never stretches its stone grain.
function carvedStone(texture) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: texture }
    shader.vertexShader =
      'varying vec3 block;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nblock=position;',
      )
    shader.fragmentShader =
      'varying vec3 block;uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=block.xz+block.y*vec2(.66,-.37);
      vec2 grit=texture2D(grain,p*.23).rg;
      float wave=texture2D(grain,p*.013).r;
      float vein=smoothstep(.92,.99,sin(p.y*7.+wave*24.+grit.x));
      diffuseColor.rgb*=.7+grit.y*.34+wave*.31-.17*vein;
      diffuseColor.rgb*=.74+.26*smoothstep(.0,.58,block.y);`,
      )
  }
  return material
}

// Static surfaces share materials across all four bays. Keep the cut stone
// separate from its finer mouldings for a legible silhouette up the trail.
function carve(site, low) {
  const stone = [],
    trim = [],
    glass = [],
    moth = [],
    solids = [],
    lintels = []
  const box = new T.BoxGeometry()
  const facet = new T.OctahedronGeometry()
  const jewel = new T.SphereGeometry(1, low ? 8 : 14, low ? 5 : 9)
  const spire = new T.ConeGeometry(1, 1, 8)
  const drum = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const shaft = new T.CylinderGeometry(0.81, 1, 1, low ? 8 : 12)
  const ring = new T.TorusGeometry(1, 0.024, 4, low ? 28 : 56)
  const locket = new T.TorusGeometry(1, 0.033, 3, low ? 16 : 28)
  const rose = new T.CylinderGeometry(1, 1, 1, low ? 24 : 42).rotateZ(PI / 2)
  const frame = new T.Object3D()
  const axis = new T.Vector3(0, 1, 0)
  const dir = new T.Vector3()
  function add(list, g, color) {
    frame.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: frame.matrix.clone() })
  }
  function put(list, g, color, x, y, z, a, b = a, c = a, tilt = 0, yaw = 0) {
    frame.position.set(x, y, z)
    frame.scale.set(a, b, c)
    frame.rotation.set(0, yaw, tilt, 'YXZ')
    add(list, g, color)
  }
  function span(list, color, a, b, width, depth = width) {
    dir.subVectors(b, a)
    frame.position.copy(a).lerp(b, 0.5)
    frame.scale.set(width, dir.length() + width * 0.16, depth)
    frame.quaternion.setFromUnitVectors(axis, dir.normalize())
    add(list, box, color)
  }
  function block(x, z, w, d, bottom, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w, d, bottom: site.y + bottom, top: site.y + top })
  }

  // Walkable flagstones, flush with the three player-operated seals.
  put(stone, box, slate, 0, -0.12, 0.5, 16.7, 0.29, 41)
  for (let i = -10; i <= 9; i++) {
    for (const side of sides) {
      const z = 2 * i + 1
      put(stone, box, i % 2 ? 0x414e6a : 0x445370, 2 * side, 0.04, z, 3.982, 0.036, 1.984)
      put(stone, box, i % 2 ? blue : 0x647798, 6.09 * side, 0.04, z, 4.1, 0.036, 1.984)
      put(trim, facet, gold, 3.62 * side, 0.062, z, 0.18, 0.015, 0.32)
    }
  }
  for (const side of sides)
    for (const offset of [3.31, 3.94])
      put(trim, box, bronze, offset * side, 0.059, 0, 0.05, 0.01, 40)

  // Paired circular segments form each pointed arch. Sample the same
  // profile for the narrow overhead collision bands that a broom can hit.
  function vault(x, z, transverse) {
    const spanX = transverse ? 8 : 4.5
    const base = 6.12,
      rise = transverse ? 9.18 : 5.92
    const r = (spanX ** 2 + rise ** 2) / (2 * spanX)
    const angle = Math.atan2(rise, r - spanX)
    const n = low ? 9 : 16
    for (const s of sides) {
      const point = (a, delta, face = 0) => {
        const t = (a * angle) / n
        const u = s * (spanX - r + (r + delta) * cos(t))
        const y = base + (r + delta) * sin(t)
        return new T.Vector3(x + (transverse ? u : face), y, z + (transverse ? face : u))
      }
      for (let j = 0; j < n; j++) {
        const a = point(j, 0),
          b = point(j + 1, 0)
        span(stone, j % 3 ? alabaster : pearl, a, b, 0.69)
        if (transverse)
          block((a.x + b.x) / 2, z, Math.abs(b.x - a.x) + 0.52, 0.77, a.y - 0.25, b.y + 0.28)
        else block(x, (a.z + b.z) / 2, 0.77, Math.abs(b.z - a.z) + 0.52, a.y - 0.25, b.y + 0.28)
        const face = transverse ? 0.36 : -Math.sign(x) * 0.37
        span(trim, gold, point(j, 0, face), point(j + 1, 0, face), 0.09)
        span(trim, blue, point(j, -0.48), point(j + 1, -0.48), 0.33)
        if (!low) span(trim, gold, point(j, -0.68), point(j + 1, -0.68), 0.067)
      }
    }
    put(stone, facet, bronze, x, base + rise, z, 0.61, 1.18, 0.61)
    put(glass, facet, ice, x, base + rise, z + (transverse ? 0.4 : 0), 0.35, 0.72, 0.35)
  }
  // A pair of slender lancets and a pierced rosette repeat on either side.
  const petal = new T.Shape()
  petal.moveTo(0, 0)
  petal.bezierCurveTo(-0.47, 0.42, -0.42, 1.01, 0, 1.62)
  petal.bezierCurveTo(0.42, 1.01, 0.47, 0.42, 0, 0)
  const leaf = new T.ShapeGeometry(petal, low ? 4 : 8)
  const colonnade = [11, 2, -7, -16]
  for (const side of sides) {
    const x = side * 8
    for (const z of colonnade) {
      put(stone, drum, blue, x, 0.37, z, 1.14, 0.94, 1.14)
      put(stone, shaft, alabaster, x, 3.41, z, 0.71, 5.71, 0.71)
      put(stone, drum, pearl, x, 5.97, z, 1.06, 0.47, 1.06)
      put(stone, spire, slate, x, 8.57, z, 0.99, 4.93, 0.99)
      solids.push({ x: x + site.x, z: z + site.z, r: 0.91, top: site.y + 10.74 })
      for (const [r, y, h, color] of [
        [1.17, 0.27, 0.12, bronze],
        [1.03, 0.82, 0.17, gold],
        [0.8, 1.12, 0.15, blue],
        [0.74, 5.31, 0.17, bronze],
        [0.9, 5.61, 0.24, blue],
        [1.1, 6.24, 0.17, gold],
      ])
        put(trim, drum, color, x, y, z, r, h, r)
      put(trim, facet, gold, x, 10.79, z, 0.24, 1, 0.24)
      for (let i = 0; i < (low ? 4 : 8); i++) {
        const a = (i * tau) / (low ? 4 : 8)
        put(trim, shaft, pearl, x + 0.598 * sin(a), 3.23, z + 0.598 * cos(a), 0.122, 4.2, 0.122)
      }
      const lampX = x - side * 0.98
      put(trim, box, bronze, x - side * 0.76, 2.23, z, 0.82, 0.136, 0.136)
      put(trim, box, bronze, x - side * 0.76, 3.69, z, 0.82, 0.136, 0.136)
      put(trim, drum, bronze, lampX, 2.33, z, 0.32, 0.16, 0.32)
      put(glass, jewel, honey, lampX, 2.98, z, 0.243, 0.66, 0.243)
      put(trim, spire, bronze, lampX, 3.86, z, 0.36, 0.81, 0.36)
    }
    for (const z of [6.5, -2.5, -11.5]) {
      vault(x, z, false)
      const yaw = (-side * PI) / 2
      const face = x - side * 0.29
      put(stone, box, blue, x, 0.53, z, 0.65, 1.08, 8.95)
      put(stone, box, alabaster, x, 1.06, z, 0.84, 0.19, 8.37)
      put(stone, box, blue, x, 6.21, z, 0.72, 0.32, 8.8)
      put(glass, box, 0x182d53, x + side * 0.09, 3.59, z, 0.14, 5.03, 7.57)
      put(stone, rose, blue, x, 8.06, z, 0.46, 2.14, 2.14)
      put(glass, rose, 0x1c315a, x, 8.06, z, 0.51, 1.94, 1.94)
      put(trim, box, gold, face, 10.47, z, 0.18, 1.06, 0.165)
      block(x, z, 0.67, 8.9, 0, 6.21)
      block(x, z, 0.67, 4.04, 6, 10)
      put(trim, ring, gold, face, 8.06, z, 1.88, 1.88, 1.88, 0, yaw)
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10
        put(
          glass,
          leaf,
          i % 2 ? 0x5cbfd7 : 0xa28ded,
          face,
          8.06 + 0.3 * cos(a),
          z - side * 0.3 * sin(a),
          0.78,
          0.96,
          1,
          a,
          yaw,
        )
        put(trim, box, bronze, face, 8.06 + cos(a), z - side * sin(a), 0.045, 1.78, 0.056, a, yaw)
      }
      put(glass, facet, honey, face - side * 0.03, 8.06, z, 0.24)
      put(trim, drum, alabaster, x, 3.58, z, 0.236, 5.48, 0.236)
      for (const s of sides) {
        const v = z + s * 1.7
        put(glass, leaf, 0x395389, x - side * 0.035, 0.51, v, 4.21, 3.61, 1, 0, yaw)
        put(glass, leaf, 0x49acbf, face, 0.89, v, 2.7, 2.92, 1, 0, yaw)
        put(trim, locket, gold, face - side * 0.04, 3.22, v, 0.66, 1.95, 0.97, 0, yaw)
        put(trim, drum, alabaster, x, 3.6, v + s * 1.54, 0.208, 5.19, 0.208)
        span(
          trim,
          gold,
          new T.Vector3(face, 8.28, z + s * 1.89),
          new T.Vector3(face, 8.28, z + s * 3.77),
          0.105,
        )
        span(
          trim,
          bronze,
          new T.Vector3(face, 5.08, v),
          new T.Vector3(face, 6.7, z + s * 1.29),
          0.083,
        )
        span(
          trim,
          bronze,
          new T.Vector3(face, 6.18, v),
          new T.Vector3(face, 6.18, v + s * 2.32),
          0.09,
        )
        span(
          trim,
          bronze,
          new T.Vector3(face, 6.18, v + s * 1.54),
          new T.Vector3(face, 1.05, v + s * 1.54),
          0.084,
        )
        for (const dir of sides)
          span(
            trim,
            bronze,
            new T.Vector3(face, 1.05, v + dir * 0.69),
            new T.Vector3(face, 3.22, v),
            0.063,
          )
        put(trim, facet, gold, face, 3.22, v, 0.12, 2.21, 0.055)
        put(glass, facet, honey, face - side * 0.102, 3.22, v, 0.17, 0.42, 0.21)
      }
    }
    // Two lower approach beacons mark the open end of the cloister.
    for (const z of [15.6, 20]) {
      put(stone, shaft, blue, side * 4.6, 0.69, z, 0.48, 1.55, 0.48)
      put(trim, drum, gold, side * 4.6, 1.44, z, 0.51, 0.12, 0.51)
      put(glass, facet, honey, side * 4.6, 1.87, z, 0.27, 0.54, 0.27)
      solids.push({ x: side * 4.6 + site.x, z: z + site.z, r: 0.44, top: site.y + 2.29 })
    }
  }
  vault(0, 11, true)
  vault(0, -16, true)
  const arc = new T.TorusGeometry(5.98, 0.084, 5, low ? 48 : 96, PI * 1.37)
  put(trim, arc, gold, 0, 6.63, -16, 1, 1, 1, -0.185 * PI)
  put(trim, arc, bronze, 0, 6.63, -16, 1.073, 1.073, 1, -0.185 * PI)
  for (let i = -16; i <= 16; i++) {
    const a = (i * PI) / 24
    const x = 6.21 * sin(a),
      y = 6.63 + 6.21 * cos(a)
    block(x, -16, 0.97, 0.27, y - 0.48, y + 0.48)
    put(trim, facet, gold, x, y, -16, 0.112, i % 4 ? 0.31 : 0.76, 0.112, -a)
    if (!(i % 4)) put(glass, facet, ice, x, y, -15.86, 0.113, 0.31, 0.113, -a)
  }
  for (const s of sides) {
    put(stone, drum, blue, s * 5.2, 1.56, -16, 0.39, 3.18, 0.39)
    put(trim, spire, gold, s * 5.2, 3.28, -16, 0.54, 1.25, 0.54)
    solids.push({ x: s * 5.2 + site.x, z: site.z - 16, r: 0.44, top: site.y + 3.83 })
  }
  // The thorax, scale collar and paired comb antennae move as one mesh.
  const fur = 0x17345d
  for (let i = 0; i < 7; i++) {
    const r = 0.29 - i * 0.031,
      y = -0.27 - i * 0.231
    put(moth, jewel, fur, 0, y, 0.21, r, 0.28, r)
    put(moth, drum, i % 2 ? bronze : gold, 0, y - 0.09, 0.22, r * 1.03, 0.052, r * 1.03)
  }
  put(moth, jewel, fur, 0, 0.15, 0.32, 0.43, 0.66, 0.41)
  put(moth, jewel, slate, 0, 0.76, 0.37, 0.39, 0.33, 0.35)
  put(moth, facet, gold, 0, 0.11, 0.71, 0.19, 0.43, 0.16)
  put(moth, facet, ice, 0, 0.11, 0.83, 0.114, 0.28, 0.101)
  for (const s of sides) {
    put(moth, jewel, ice, s * 0.271, 0.774, 0.562, 0.182, 0.214, 0.163)
    put(moth, jewel, fur, s * 0.276, 0.767, 0.651, 0.128, 0.148, 0.103)
    put(moth, jewel, pearl, s * 0.263, 0.829, 0.762, 0.051)
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      put(
        moth,
        facet,
        i % 2 ? honey : gold,
        s * (0.073 + 0.387 * t),
        0.365 + 0.2 * t,
        0.669 - 0.219 * t,
        0.106,
        0.26,
        0.097,
        -s * (0.62 + 0.48 * t),
      )
    }
    const a = new T.CubicBezierCurve3(
      new T.Vector3(s * 0.16, 0.931, 0.44),
      new T.Vector3(s * 0.2, 1.56, 0.55),
      new T.Vector3(s * 0.64, 2.1, 0.58),
      new T.Vector3(s * 1.41, 2.23, 0.37),
    )
    moth.push({ g: new T.TubeGeometry(a, low ? 9 : 18, 0.035, 5), color: new T.Color(gold) })
    const n = low ? 8 : 15
    for (let i = 1; i < n; i++) {
      const t = i / n,
        v = a.getPoint(t)
      const scale = 0.13 + sin(t * PI) * 0.24
      span(moth, honey, v, v.clone().add(new T.Vector3(-s * scale * (1 - t), scale, 0)), 0.031)
    }
    for (const i of [-1, 0, 1]) {
      const v = new T.Vector3(s * 0.26, i * 0.203, 0.54)
      const joint = new T.Vector3(s * (0.56 + i * 0.068), i * 0.335, 0.81)
      const tip = new T.Vector3(s * (0.41 + i * 0.077), i * 0.387 - 0.32, 1.09)
      span(moth, bronze, v, joint, 0.052)
      span(moth, gold, joint, tip, 0.043)
    }
  }
  return { stone, trim, glass, moth, solids, lintels }
}

function pollen(low, glow, clock, wake) {
  const geometry = new T.BufferGeometry()
  const random = prng(4061),
    pos = []
  for (let i = 0; i < (low ? 100 : 240); i++)
    pos.push(12 * random() - 6, random() * 10, -15 + random() * 17)
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 5, -6), 18)
  const m = new T.PointsMaterial({
    color: 0xb5fdff,
    size: 0.23,
    map: glow ?? null,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, wake })
    shader.vertexShader =
      'uniform float clock,wake;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      float phase=fract(position.y*.1+clock*.077+.31*wake);
      vec3 transformed=position;
      transformed.y=phase*10.+.18;
      transformed.x+=.56*cos(position.z+clock*.93);
      transformed.z+=.61*sin(position.y+clock*.69);`,
        )
        .replace('gl_PointSize = size;', 'gl_PointSize = size*sin(3.14159*phase);')
  }
  return new T.Points(geometry, m)
}

export function frostveil(site, low, texture, glow) {
  const group = new T.Group()
  group.name = 'Frostveil Cloister'
  group.position.set(site.x, site.y, site.z)
  const model = carve(site, low)
  const clock = { value: 0 },
    wake = { value: 0 }
  function add(key, geometry, material) {
    const mesh = new T.Mesh(geometry, material)
    mesh.name = 'Frostveil · ' + key
    group.add(mesh)
    return mesh
  }
  add('vaults', assembleStatic(model.stone), carvedStone(texture))
  const gild = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.25 })
  const trim = add('tracery', assembleStatic(model.trim), gild)
  const jewels = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  jewels.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: texture }
    shader.vertexShader =
      'varying vec3 pane;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npane=position;',
      )
    shader.fragmentShader =
      'varying vec3 pane; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p = pane.zy;
      vec2 q = vec2(p.x+p.y,p.y-p.x);
      float wave = texture2D(grain, p*.073).r;
      float mark = texture2D(grain, p*.42).g;
      vec2 border = abs(fract(q*1.11)-.5);
      vec2 line = 1.-smoothstep(vec2(.012),vec2(.02)+fwidth(q),border);
      float lead = max(line.x,line.y)*(1.-smoothstep(.05,.25,fwidth(q.x)));
      float flake = .68*wave+.85*mark;
      float light = .14+.86*flake+.47*pow(cos(p.x*5.+wave*6.)*.5+.5,2.);
      diffuseColor.rgb *= mix(light*(1.-.69*lead),1.28,smoothstep(.35,.59,vColor.r));`,
      )
  }
  add('glass', assembleStatic(model.glass), jewels)
  const body = add(
    'moth',
    assembleStatic(model.moth),
    new T.MeshBasicMaterial({ vertexColors: true }),
  )
  const wings = add('wings', flightFeathers(low), enamel(clock, wake))
  const dust = pollen(low, glow, clock, wake)
  dust.name = 'Frostveil · dust'
  group.add(dust)
  const motion = !(
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  let start, prior
  function update(time, eye, night, lit) {
    if (lit && prior === false) start = time
    if (!lit) start = undefined
    prior = lit
    const d = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d < (group.visible ? 513 : 492) ** 2
    if (!group.visible) return
    trim.visible = d < (low ? 122 : 174) ** 2
    body.visible = wings.visible = d < 240 ** 2
    dust.visible = !!lit && d < 110 ** 2
    jewels.color.setScalar(0.89 + 0.32 * night)
    if (!body.visible) return
    wake.value = !lit
      ? 0
      : start === undefined || !motion
        ? 1
        : T.MathUtils.smoothstep(time - start, 0, 2.46)
    clock.value = motion ? time : 0
    body.position.set(0, 5.88 + 0.23 * wake.value + sin(clock.value * 1.65) * 0.123, -12.5)
    wings.position.copy(body.position)
    dust.material.opacity = wake.value * (0.66 + night * 0.28)
  }
  update(0, site, 0, undefined)
  return { group, update, solids: model.solids, lintels: model.lintels }
}
