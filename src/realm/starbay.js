import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { starwhale } from './whale.js'

const { PI, sin, cos, abs } = Math
const tau = PI * 2
const both = [-1, 1]
const iron = 0x243048,
  indigo = 0x223a52,
  deep = 0x142940
const oak = 0x503244,
  bronze = 0x9c6040,
  brass = 0xe5ac5c,
  gold = 0xffda83
const shell = 0xe0d3b2,
  foam = 0x9edbd8,
  teal = 0x136578,
  amber = 0xffca7a
const voices = [0xb583ff, 0x44ebff, 0xffb834]
const up = new T.Vector3(0, 1, 0)
const axis = new T.Vector3()
const polar = (r, a, y = 0) => [r * sin(a), y, -r * cos(a)]

function dockyard(site, low) {
  const wood = [],
    trim = [],
    lights = [],
    deck = [],
    linen = [],
    haze = []
  const solids = [],
    lintels = []
  const cube = new T.BoxGeometry()
  const diamond = new T.OctahedronGeometry()
  const vane = new T.PlaneGeometry()
  const rod = new T.CylinderGeometry(1, 1, 1, low ? 5 : 7, 1, true)
  const jig = new T.Object3D()
  function put(
    list,
    g,
    color,
    x = 0,
    y = 0,
    z = 0,
    w = 1,
    h = w,
    d = w,
    yaw = 0,
    roll = 0,
    pitch = 0,
  ) {
    jig.position.set(x, y, z)
    jig.rotation.set(pitch, yaw, roll, 'YXZ')
    jig.scale.set(w, h, d)
    jig.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: jig.matrix.clone() })
  }
  function beam(list, color, a, b, r, g = rod) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    jig.position.set(...a).addScaledVector(axis, 0.5)
    jig.scale.set(r, axis.length(), r)
    jig.quaternion.setFromUnitVectors(up, axis.normalize())
    jig.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: jig.matrix.clone() })
  }
  function turn(profile, n = low ? 8 : 12) {
    return new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      n,
    )
  }
  function solid(x, z, r, h) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + h })
  }
  function beamBox(x, z, w, d, base, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w, d, bottom: site.y + base, top: site.y + top })
  }
  return {
    wood,
    trim,
    lights,
    deck,
    linen,
    haze,
    cube,
    diamond,
    vane,
    rod,
    put,
    beam,
    turn,
    solid,
    solids,
    lintels,
    beamBox,
    low,
  }
}

// Build a fresh grid for each cloth panel. The same two-parameter surface
// gives the swept border, tension seams and the solid clearance underneath.
function patch(point, uSteps, vSteps) {
  const p = [],
    indices = []
  for (let v = 0; v <= vSteps; v++)
    for (let u = 0; u <= uSteps; u++) {
      p.push(...point(u / uSteps, v / vSteps))
      if (!u || !v) continue
      const d = v * (uSteps + 1) + u,
        c = d - 1,
        b = d - uSteps - 1,
        a = b - 1
      indices.push(a, b, c, b, d, c)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function compass(t) {
  const { put, deck, trim, wood, lights, cube, diamond, low } = t
  const n = low ? 64 : 96
  // Each tiled annulus lies just below its independent brass setting.
  const disc = new T.CylinderGeometry(12.25, 12.4, 0.28, n)
  put(deck, disc, indigo, 0, -0.101, 0)
  const ring = (list, color, r, w, h = 0.06, steps = n, span = tau, angle = 0) => {
    const g = new T.RingGeometry(r - w / 2, r + w / 2, steps, 1, angle, span)
    put(list, g, color, 0, h, 0, 1, 1, 1, 0, 0, -PI / 2)
    return g
  }
  for (const [r, w, hue] of [
    [2.84, 5.66, deep],
    [5.86, 0.36, teal],
    [6.75, 1.1, indigo],
    [7.75, 0.79, teal],
    [10.2, 3.57, deep],
  ])
    ring(deck, hue, r, w, 0.044)
  for (const [r, w] of [
    [0.9, 0.06],
    [1.02, 0.022],
    [4.85, 0.046],
    [5.6, 0.06],
    [6.1, 0.064],
    [7.29, 0.066],
    [8.23, 0.084],
    [8.38, 0.048],
    [12.05, 0.18],
  ])
    ring(wood, brass, r, w, 0.06)
  ring(lights, foam, 5.77, 0.031)
  const tile = new T.RingGeometry(8.44, 11.87, 3, 1, 0.002, tau / 32 - 0.004)
  const nib = new T.RingGeometry(6.25, 7.11, 3, 1, 0.004, tau / 32 - 0.008)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    put(
      deck,
      tile,
      [0x9f998a, 0xb5ada0, 0xa7a395, 0xbab3a4][i % 4],
      0,
      0.052,
      0,
      1,
      1,
      1,
      a,
      0,
      -PI / 2,
    )
    put(deck, nib, i % 2 ? 0x46697c : 0x325976, 0, 0.05, 0, 1, 1, 1, a, 0, -PI / 2)
    put(trim, cube, brass, ...polar(6.66, a, 0.059), 0.033, 0.012, 0.86, -a)
    put(
      trim,
      diamond,
      i % 4 ? gold : foam,
      ...polar(7.73, a, 0.067),
      i % 4 ? 0.11 : 0.2,
      0.018,
      i % 4 ? 0.21 : 0.34,
      -a,
    )
    if (i % 4 === 0) put(lights, diamond, amber, ...polar(5.77, a, 0.071), 0.084, 0.022, 0.2, -a)
  }
  // A folded compass point has a warm port side and a cool starboard side.
  const triangle = (a, b, c, color) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3))
    g.computeVertexNormals()
    put(wood, g, color)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const length = i % 2 ? 3.34 : i % 4 ? 4.5 : 5.48
    const root = polar(0.63, a, 0.065),
      point = polar(length, a, 0.068)
    const left = polar(1.62, a - 0.184, 0.066),
      right = polar(1.62, a + 0.184, 0.066)
    triangle(root, point, left, i % 2 ? teal : shell)
    triangle(root, right, point, i % 2 ? foam : brass)
  }
  ring(wood, teal, 0.33, 0.65, 0.068, 32)
  ring(wood, gold, 0.49, 0.1, 0.073, 32)
  ring(lights, foam, 0.29, 0.035, 0.076, 32)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    put(lights, diamond, foam, ...polar(0.151, a, 0.075), 0.079, 0.022, 0.229, -a)
  }
  // The entry extends beyond the approach spawn. Leave no bright stripe
  // through the medallion where the two inlays meet.
  for (let k = 0; k < 13; k++) {
    const z = 12 + k * 0.87
    put(deck, cube, k % 2 ? 0x25445e : indigo, 0, 0.019, z, 5.68, 0.037, 0.842)
    for (const side of both) {
      put(deck, cube, k % 2 ? 0x94877c : 0xa69783, side * 3.45, 0.016, z, 1.08, 0.05, 0.84)
      put(wood, cube, brass, side * 2.49, 0.047, z, 0.054, 0.013, 0.84)
      if (k % 2 === 0) put(trim, diamond, foam, side * 2.2, 0.051, z, 0.072, 0.015, 0.18)
    }
  }
}

function canopies(t) {
  const { wood, trim, lights, deck, linen, low, put, solid, beam, beamBox, rod, diamond, turn } = t
  const socket = turn([
    [0.92, -0.1],
    [0.92, 0.22],
    [0.77, 0.38],
    [0.76, 0.59],
    [0.55, 0.79],
    [0.55, 1.1],
    [0.34, 1.37],
  ])
  const spike = turn([
    [0.36, 0],
    [0.44, 0.32],
    [0.21, 0.66],
    [0.02, 1.59],
  ])
  const pin = new T.CylinderGeometry(0.29, 0.41, 1, low ? 9 : 12, 1, true)
  const radial = low ? 6 : 9
  for (const s of both) {
    const mast = [10.52 * s, 12.48, -1.4]
    const clews = [
      [6.74 * s, 4.12, -8.61],
      [8.62 * s, 3.6, 6.9],
    ]
    for (const [x, h, z] of [mast, ...clews]) {
      put(deck, socket, indigo, x, 0, z)
      put(wood, pin, oak, x, h / 2 + 0.39, z, 1, h - 0.79, 1)
      for (const y of [0.32, 1.04, 1.19, h - 0.17, h + 0.02]) {
        const r = y < 0.5 ? 0.845 : y < 2 ? 0.581 : 0.417
        put(wood, rod, brass, x, y, z, r, 0.098, r)
      }
      put(wood, spike, brass, x, h, z)
      put(lights, diamond, amber, x, h + 1.49, z, 0.132, 0.397, 0.132)
      for (const sign of both) {
        put(trim, diamond, brass, x + 0.27 * sign, 1.49, z + 0.26, 0.074, 0.58, 0.058)
      }
      solid(x, z, 0.5, h + 1.6)
      solid(x, z, 0.86, 0.7)
    }
    for (const [j, clew] of clews.entries()) {
      const arch = (u, v) => {
        const a = sin(u * PI)
        const bulge = sin(v * PI) * a
        // The foot is a laminated rib. A concave head and a convex belly
        // evoke lateen sails under tension, without rectangular billboard quads.
        return [
          mast[0] + (clew[0] - mast[0]) * u - s * (0.97 * a + 1.74 * bulge + v * a * 0.46),
          mast[1] +
            (clew[1] - mast[1]) * u -
            7.04 * (1 - v) * (1 - u) +
            (0.98 - 1.91 * v) * a +
            0.35 * bulge,
          mast[2] + (clew[2] - mast[2]) * u + (j ? 1 : -1) * (0.27 * bulge + 0.19 * a),
        ]
      }
      // Sweep the inner timber with a thin brass outer lip.
      function rib(list, color, v, w) {
        for (let i = 0; i < radial; i++) {
          const a = arch(i / radial, v),
            b = arch((i + 1) / radial, v)
          beam(list, color, a, b, w)
        }
      }
      // Split the fabric at the dyed stripes. Sharing their edges prevents
      // z-fighting on the tight folds and keeps the hems visible from above.
      const flax = j ? 0xffefc6 : 0xffe7b3
      let start = 0
      for (const [end, color, rows = 1] of [
        [0.035, brass],
        [0.102, teal],
        [0.139, flax],
        [0.166, brass],
        [0.91, flax, low ? 5 : 9],
        [0.956, bronze],
        [1, flax],
      ]) {
        put(
          linen,
          patch((u, v) => arch(u, start + (end - start) * v), radial, rows),
          color,
        )
        start = end
      }
      rib(wood, oak, 0, 0.226)
      rib(wood, brass, 0.039, 0.081)
      rib(wood, bronze, 1, 0.084)
      for (const u of low ? [1 / 6, 3 / 6, 4 / 6] : [2 / 9, 4 / 9, 6 / 9]) {
        const p = arch(u, 0)
        put(trim, rod, brass, p[0], p[1] - 0.38, p[2], 0.022, 0.72, 0.022)
        put(trim, diamond, brass, p[0], p[1] - 0.826, p[2], 0.169, 0.34, 0.169)
        put(lights, diamond, foam, p[0], p[1] - 0.848, p[2] + 0.035, 0.113, 0.21, 0.185)
        const n = low ? 5 : 9
        for (let i = 0; i < n; i++) {
          const a = arch(u, 0.166 + (0.744 * i) / n),
            b = arch(u, 0.166 + (0.744 * (i + 1)) / n)
          a[0] -= 0.014 * s
          b[0] -= 0.014 * s
          beam(trim, brass, a, b, 0.027)
        }
      }
      for (let i = 0; i < 7; i++) {
        const u = (i + 0.5) / 7
        const base = arch(u, 0),
          edge = arch(u, 1)
        const w = abs(arch(u, 0.5)[0] - base[0]) + 0.63
        beamBox(
          base[0] - (s * (w - 0.5)) / 2,
          base[2],
          w + 0.64,
          abs(mast[2] - clew[2]) / 7 + 0.13,
          base[1] - 0.25,
          edge[1] + 0.54,
        )
      }
    }
  }
}

function rails(t) {
  const { wood, trim, lights, haze, cube, vane, diamond, low, put, solid, beam, turn } = t
  const pedestal = turn([
    [0.43, -0.06],
    [0.43, 0.21],
    [0.32, 0.32],
    [0.22, 0.53],
    [0.2, 0.83],
    [0.28, 0.91],
  ])
  const glass = turn(
    [
      [0.17, 0.93],
      [0.32, 1.19],
      [0.26, 1.53],
      [0.14, 1.61],
    ],
    6,
  )
  const roof = turn(
    [
      [0.34, 1.52],
      [0.37, 1.59],
      [0.18, 1.72],
      [0.019, 2.1],
    ],
    6,
  )
  const post = turn(
    [
      [0.247, 0],
      [0.2, 0.33],
      [0.118, 0.55],
      [0.136, 0.92],
      [0.23, 1.1],
      [0.23, 1.23],
      [0, 1.23],
    ],
    6,
  )
  const seat = turn(
    [
      [0.29, 0.76],
      [0.39, 0.92],
      [0.39, 0.979],
      [0, 0.979],
    ],
    6,
  )
  function lamp(x, z) {
    solid(x, z, 0.38, 2.1)
    put(wood, pedestal, iron, x, 0, z)
    put(wood, seat, brass, x, 0, z)
    put(lights, glass, amber, x, 0, z)
    put(wood, roof, bronze, x, 0, z)
    put(wood, diamond, gold, x, 2, z, 0.094, 0.265, 0.094)
    for (let i = 0; i < 6; i += low ? 2 : 1) {
      const a = (tau * i) / 6
      beam(
        trim,
        brass,
        [x + 0.318 * sin(a), 0.94, z + 0.318 * cos(a)],
        [x + 0.277 * sin(a), 1.59, z + 0.277 * cos(a)],
        0.027,
      )
    }
    put(haze, vane, 0xffad59, x, 1.29, z + 0.23, 2.8, 2.8, 1)
    put(haze, vane, 0xffb153, x, 0.091, z, 3.1, 3.1, 1, 0, 0, -PI * 0.5)
  }
  for (const s of both) {
    for (const z of [7.77, 12.78, 17.05, 21.55]) lamp(s * (z < 9 ? 5.8 : 3.31), z)
    // Pair of swept balconies with a landing opening aligned with north.
    for (let i = 0; i <= 7; i++) {
      const angle = s * (0.214 + 0.169 * i)
      const at = (k, y) => polar(11.66, angle + s * 0.169 * k, y)
      const [x, , z] = at(0, 0)
      if (i % 3 === 0 || i === 7) lamp(x, z)
      else {
        put(wood, post, bronze, x, 0, z)
        put(lights, diamond, shell, x, 1.291, z, 0.106, 0.23, 0.106)
      }
      if (i === 7) break
      const [u, , v] = at(0.5, 0)
      put(wood, cube, indigo, u, 0.16, v, 2, 0.31, 0.4, -angle - 0.0845 * s)
      beam(wood, oak, at(0, 1.035), at(1, 1.035), 0.094)
      beam(wood, brass, at(0, 1.117), at(1, 1.117), 0.047)
      for (const j of [0, 1]) {
        beam(trim, brass, at(j, 0.99), at(0.5, 0.34), 0.045)
        const [a, , b] = at(0.25 + 0.5 * j, 0)
        solid(a, b, 0.487, 1.13)
      }
      put(trim, diamond, foam, u, 0.745, v, 0.13, 0.27, 0.13, -angle)
    }
  }
}

function chimes(t) {
  const { wood, trim, lights, haze, diamond, low, put, solid, turn, vane } = t
  const column = turn([
    [0.71, -0.04],
    [0.71, 0.26],
    [0.59, 0.34],
    [0.44, 0.54],
    [0.56, 0.72],
    [0.61, 0.79],
    [0, 0.79],
  ])
  const band = turn([
    [0.71, 0.22],
    [0.728, 0.264],
    [0.61, 0.37],
  ])
  const crown = turn([
    [0.58, 0.69],
    [0.644, 0.76],
    [0.644, 0.839],
    [0.426, 0.913],
  ])
  const arc = new T.TorusGeometry(0.939, 0.051, low ? 5 : 7, low ? 24 : 36)
  const lens = turn(
    [
      [0, -0.754],
      [0.277, -0.108],
      [0.322, 0.046],
      [0.282, 0.174],
      [0.123, 0.49],
      [0, 0.715],
    ],
    7,
  ).toNonIndexed()
  lens.computeVertexNormals()
  // Keep the cut of the glass readable even in shadow. Adjacent facets
  // alternate between a dark core and pale tips as the prism turns.
  const points = lens.attributes.position
  const gleam = []
  for (let i = 0; i < points.count; i++) {
    const j = Math.floor(i / 3)
    const scale = [0.27, 1.55, 0.62, 2.7, 0.55, 1.15, 0.42][j % 7] + abs(points.getY(i)) * 0.6
    gleam.push(scale, scale, scale)
  }
  lens.setAttribute('color', new T.Float32BufferAttribute(gleam, 3))
  const emitters = []
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.37,
      z = i === 1 ? -6.47 : -5.82
    const y = i === 1 ? 2.12 : 1.98
    const color = voices[i]
    solid(x, z, 0.748, y + 1)
    put(wood, column, iron, x, 0, z)
    put(wood, band, brass, x, 0, z)
    put(wood, crown, brass, x, 0, z)
    put(lights, diamond, color, x, 0.898, z, 0.43, 0.132, 0.43)
    const yaw = 0.26 * (i - 1)
    put(wood, arc, brass, x, y, z, 1, 1, 1, yaw)
    put(trim, arc, bronze, x, y, z, 0.853, 0.853, 0.72, -0.35 * (i - 1))
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      const px = x + sin(a) * 0.944 * cos(yaw),
        py = y + cos(a) * 0.944,
        pz = z - sin(a) * 0.944 * sin(yaw)
      const tall = j % 3 === 0
      put(
        trim,
        diamond,
        gold,
        px,
        py,
        pz,
        tall ? 0.161 : 0.063,
        tall ? 0.283 : 0.117,
        0.083,
        yaw,
        -a,
      )
      if (tall) put(lights, diamond, color, px, py, pz + 0.066, 0.076, 0.166, 0.067, yaw, -a)
    }
    put(haze, vane, color, x, y, z - 0.16, 3.4, 3.4, 1)
    put(haze, vane, color, x, 0.095, z + 0.25, 3.2, 3.8, 1, 0, 0, -PI / 2)
    const material = new T.MeshStandardMaterial({
      color,
      vertexColors: true,
      emissive: color,
      emissiveIntensity: 0.14,
      roughness: 0.12,
      metalness: 0.13,
    })
    const crystal = new T.Mesh(lens, material)
    crystal.name = ['Violet chime', 'Aqua chime', 'Amber chime'][i]
    crystal.position.set(x, y, z)
    emitters.push({ crystal, y, rung: -100 })
  }
  return emitters
}

function deckMaterial(texture) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.12,
    map: texture,
  })
  if (texture)
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        'vMapUv=position.xz*.18;',
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 grain=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=.51+.57*grain.r+.42*grain.b;
    `,
      )
    }
  return mat
}

// A scalloped bank of lit mist. It runs below the whale, feathering
// into the sky and fading to transparent as a flyer enters the bank.
function mist(low) {
  const g = patch(
    (u, v) => {
      const a = (u - 0.5) * PI * 1.25
      return [sin(a) * 38, -1 + v * (5.3 + 1.2 * sin(a * 9) + 0.91 * cos(a * 15)), 6 - cos(a) * 39]
    },
    low ? 60 : 96,
    1,
  )
  const mat = new T.ShaderMaterial({
    uniforms: { dusk: { value: 0 }, time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 coord;
      uniform float time;
      void main(){
        vec3 p=position;
        float a=atan(p.x,6.-p.z);
        p.y+=.28*sin(time*.3+a*6.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        coord=vec3(a,position.y,length(eye.xyz));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 coord;
      uniform float time;
      uniform float dusk;
      void main(){
        float a=coord.x+time*.011;
        float v=coord.y;
        float drift=sin(a*13.-v*.6)*.24+cos(a*27.-v)*.15;
        float bright=smoothstep(0.,3.8,v+drift);
        vec3 shade=mix(vec3(.47,.69,.92),vec3(.075,.16,.39),dusk);
        vec3 high=mix(vec3(1.,.99,.94),vec3(.17,.47,.62),dusk);
        float alpha=(1.-bright)*(1.-smoothstep(.91,1.89,abs(coord.x)));
        gl_FragColor=vec4(mix(shade,high,bright),alpha*.86*smoothstep(5.,18.,coord.z));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(g, mat)
  mesh.name = 'Sea of clouds'
  return mesh
}

export function starbay(site, low, texture = null, tex = null) {
  const group = new T.Group()
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  group.position.set(site.x, site.y, site.z)
  group.name = site.en
  function batch(name, parts, material) {
    const mesh = new T.Mesh(assembleStatic(parts, !!material.map), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const t = dockyard(site, low)
  compass(t)
  canopies(t)
  rails(t)
  const notes = chimes(t)
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.41, metalness: 0.31 })
  batch('Wind rose', t.deck, deckMaterial(texture))
  batch('Ribs and balconies', t.wood, metal)
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.93,
    emissive: 0x6d4128,
    emissiveIntensity: 0.34,
  })
  batch('Sunlit lateens', t.linen, cloth)
  const trim = batch('Bell cages and embroidery', t.trim, metal)
  const lamps = batch('Wind lamps', t.lights, new T.MeshBasicMaterial({ vertexColors: true }))
  const haze =
    tex &&
    batch(
      'Lantern bloom',
      t.haze,
      new T.MeshBasicMaterial({
        map: tex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    )
  if (haze) haze.material.forceSinglePass = true
  const cloud = mist(low)
  const whale = starwhale(low)
  for (const n of notes) group.add(n.crystal)
  group.add(cloud, whale.group)
  let active,
    last = 0,
    called = -100
  function update(time, eye, dusk = 0, lit = false, tone = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 345 : 322) ** 2
    if (!group.visible) return
    trim.visible = d2 < (low ? 84 : 126) ** 2
    if (lit && active === false) called = time
    active = lit
    if (tone !== last && notes[tone - 1]) notes[tone - 1].rung = time
    last = tone
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i],
        c = note.crystal
      const age = time - note.rung
      const wave = time - called - 0.17 * i
      // Strike quickly, then settle before the next note of the melody.
      const attack =
        age < 0.12 ? sin((age * PI) / 0.24) : 1 - T.MathUtils.smoothstep(age, 0.12, 0.57)
      const reply = wave > 0 && wave < 1.85 ? sin((wave * PI) / 1.85) : 0
      const level = Math.max(attack, reply)
      if (motion) {
        c.rotation.y = time * 0.64 + i * 2 + level * 0.85
        c.position.y = note.y + 0.076 * sin(time * 2.05 + i) + 0.23 * level
        c.scale.setScalar(0.96 + 0.132 * level)
      }
      c.material.emissiveIntensity = 0.14 + dusk * 0.13 + (lit ? 0.08 : 0) + 1.9 * level
      c.visible = d2 < 205 ** 2
    }
    lamps.material.color.setScalar(1.43 + 0.77 * dusk + (lit ? 0.35 : 0))
    cloth.emissiveIntensity = 0.21 + 0.45 * dusk
    if (haze) {
      haze.visible = trim.visible
      haze.material.opacity = 0.32 + dusk * 0.26
    }
    cloud.visible = d2 < 168 ** 2
    cloud.material.uniforms.time.value = motion ? time : 0
    cloud.material.uniforms.dusk.value = dusk
    whale.group.visible = d2 < 287 ** 2
    if (whale.group.visible) whale.update(time, dusk, lit, d2)
  }
  return { group, solids: t.solids, lintels: t.lintels, update }
}
