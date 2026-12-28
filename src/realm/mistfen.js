import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { geometry } from './forest-shapes.js'
import { willow, pool, lanternFlies } from './mistfen-grove.js'

const { sin, cos, PI } = Math
const sides = [-1, 1]
const bark = 0x56313a,
  cedar = 0x9c5843,
  cypress = 0x344749
const bronze = 0xb37235,
  gold = 0xf6c375,
  brass = 0xd3954d
const ink = 0x143039,
  enamel = 0x08726a,
  teal = 0x259681,
  opal = 0x9affdf
const honey = 0xffc679

function workshop(site, low) {
  const shell = [],
    carving = [],
    glass = [],
    buds = [],
    lights = []
  const solids = [],
    lintels = []
  const post = (x, z, r, top) => solids.push({ x: x + site.x, z: z + site.z, r, top: top + site.y })
  const block = (x, z, w, d, bottom, top) =>
    lintels.push({ x: x + site.x, z: z + site.z, w, d, bottom: bottom + site.y, top: top + site.y })
  const v = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const piece = new T.Object3D()
  const cube = new T.BoxGeometry()
  const stone = new T.IcosahedronGeometry(1)
  const crystal = new T.OctahedronGeometry()
  const coin = new T.CylinderGeometry(1, 1, 1, low ? 14 : 28).rotateX(PI / 2)
  const hole = new T.CircleGeometry(1, low ? 6 : 9)
  const drum = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const wire = new T.CylinderGeometry(1, 1, 1, low ? 5 : 7, 1, true)
  const torus = new T.TorusGeometry(1, 0.028, 4, low ? 21 : 32)
  const bulb = new T.SphereGeometry(1, low ? 7 : 8, low ? 4 : 5)
  const bell = new T.LatheGeometry(
    [
      [0.49, -0.38],
      [0.5, -0.33],
      [0.38, -0.24],
      [0.27, 0.25],
      [0.18, 0.33],
      [0.03, 0.38],
    ].map((p) => new T.Vector2(...p)),
    low ? 7 : 12,
  )
  function add(list, g, color) {
    piece.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: piece.matrix.clone() })
  }
  function put(list, g, color, x, y, z, w, h = w, d = w, tilt = 0, yaw = 0, pitch = 0) {
    piece.position.set(x, y, z)
    piece.rotation.set(pitch, yaw, tilt, 'YXZ')
    piece.scale.set(w, h, d)
    add(list, g, color)
  }
  function line(list, color, a, b, r, g = wire) {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    piece.position.set(...a).addScaledVector(v, 0.5)
    piece.scale.set(r, v.length() + r * 0.22, r)
    piece.quaternion.setFromUnitVectors(up, v.normalize())
    add(list, g, color)
  }
  function branch(list, color, points, widths, n = low ? 5 : 7) {
    const wood = geometry()
    wood.trunk(
      points.map((p) => new T.Vector3(...p)),
      widths,
      n,
    )
    list.push({ g: wood.finish(), color: new T.Color(color) })
  }
  function lantern(x, y, z, k) {
    put(glass, bulb, honey, x, y, z, 0.335 * k, 0.53 * k, 0.335 * k)
    put(shell, bell, bronze, x, y + 0.57 * k, z, 0.86 * k, 0.58 * k, 0.86 * k)
    put(carving, drum, bark, x, y - 0.5 * k, z, 0.31 * k, 0.101 * k, 0.31 * k)
    put(carving, crystal, brass, x, y - 0.75 * k, z, 0.075 * k, 0.18 * k, 0.075 * k)
    for (let i = 0; i < 4; i++) {
      const a = 0.7854 + (i * PI) / 2
      put(
        carving,
        wire,
        bark,
        x + 0.322 * k * cos(a),
        y - 0.06 * k,
        z + 0.322 * k * sin(a),
        0.029 * k,
        0.93 * k,
        0.029 * k,
      )
    }
    lights.push([x, y, z, k])
  }
  return {
    shell,
    carving,
    glass,
    buds,
    lights,
    solids,
    lintels,
    post,
    block,
    put,
    line,
    branch,
    lantern,
    cube,
    stone,
    crystal,
    coin,
    hole,
    drum,
    torus,
    wire,
    bell,
  }
}

// Split bentwood ribs meet over the central aisle. The raised ends and
// overlapping strips keep the profile legible from either ridge trail.
function hide(low, kit) {
  const {
    shell,
    carving,
    glass,
    buds,
    post,
    block,
    put,
    line,
    branch,
    lantern,
    cube,
    drum,
    coin,
    torus,
    crystal,
    bell,
  } = kit
  const ridge = (x, z) => {
    const u = Math.abs(x) / 7.5
    return 4.48 + 3.38 * (1 - u) ** 1.52 + 0.41 * u ** 12 + 0.43 * ((z + 1) / 6) ** 4
  }
  for (const s of sides) {
    for (const z of [-5.66, -1, 3.66]) {
      const x = s * 5.68
      post(x, z, 0.32, 5.1)
      put(shell, drum, bark, x, 2.5, z, 0.244, 5.13, 0.244)
      for (const [y, r, h, c] of [
        [0.26, 0.43, 0.59, cypress],
        [0.61, 0.346, 0.17, bronze],
        [0.85, 0.29, 0.27, ink],
        [3.12, 0.281, 0.22, brass],
        [3.45, 0.311, 0.19, bark],
        [4.65, 0.42, 0.32, bronze],
      ]) {
        put(carving, drum, c, x, y, z, r, h, r)
      }
      branch(
        shell,
        cedar,
        [
          [x, 1.6, z],
          [s * 5.31, 3.2, z],
          [s * 4.16, 4.55, z],
          [s * 2.43, 5.79, z],
          [0, 7.73, z],
        ],
        [0.16, 0.28, 0.19, 0.15, 0.11],
      )
      branch(
        carving,
        brass,
        [
          [x, 1.45, z + 0.13],
          [s * 5.07, 3.2, z + 0.13],
          [s * 3.93, 4.53, z + 0.13],
          [s * 2.32, 5.74, z + 0.13],
          [0, 7.51, z + 0.13],
        ],
        [0.016, 0.059, 0.06, 0.04, 0.01],
        4,
      )
      for (const d of sides) line(carving, bark, [x, 3.19, z], [x, 4.79, z + d * 1.27], 0.17, cube)
    }
    // Two bent roof surfaces join at the peak. Face their normals away
    // from each other so the inside of the canopy shades independently.
    const bands = 9
    const steps = low ? 6 : 10
    for (const face of sides) {
      const g = new T.PlaneGeometry(1, 1, bands, steps)
      const p = g.attributes.position
      for (let i = 0; i <= bands; i++)
        for (let j = 0; j <= steps; j++) {
          const x = (7.5 * i) / bands
          const z = -7 + 12 * (s * face > 0 ? j / steps : 1 - j / steps)
          p.setXYZ(j * (bands + 1) + i, s * x, ridge(x, z) + 0.123 * face, z)
        }
      g.computeVertexNormals()
      shell.push({ g, color: new T.Color(face === 1 ? 0x236264 : 0x1e494b) })
    }
    for (let i = 0; i < bands; i++) {
      const left = (7.5 * i) / bands
      const right = (7.5 * (i + 1)) / bands
      for (const z of [-7.02, 5.02]) {
        const y = ridge(left, z),
          y2 = ridge(right, z)
        const span = Math.hypot(right - left, y2 - y)
        const angle = s * Math.atan2(y2 - y, right - left)
        const strip = (list, c, h, w) =>
          put(
            list,
            cube,
            c,
            (s * (left + right)) / 2,
            (y + y2) / 2 + h,
            z,
            span + 0.085,
            w,
            0.33,
            angle,
          )
        strip(shell, bark, -0.02, 0.49)
        strip(carving, brass, -0.29, 0.086)
        strip(carving, gold, 0.244, 0.065)
      }
      const beam = [-7, -5, -3, 1, 3, 5].map((z) => [s * right, ridge(right, z) + 0.106, z])
      branch(
        carving,
        ink,
        beam,
        beam.map(() => 0.067),
        4,
      )
      if (i === bands - 1)
        branch(
          shell,
          bark,
          beam,
          beam.map(() => 0.27),
          5,
        )
    }
    for (const x of [5.68, 3.24, 1.5]) {
      const beam = [-7, -5, -3, 1, 3, 5].map((z) => [s * x, ridge(x, z) - 0.198, z])
      branch(
        carving,
        bark,
        beam,
        beam.map(() => 0.17),
        4,
      )
    }
    for (const z of [-5.68, 3.8]) {
      const x = 4.04 * s
      lantern(x, 2.68, z, 1.22)
      line(carving, bronze, [x, 3.32, z], [x, ridge(x, z), z], 0.036)
    }
    // Bronze chimes on braided cords frame the carved stag over the porch.
    for (const [x, bottom, k] of [
      [2.08, 4.94, 0.56],
      [2.74, 4.31, 0.75],
      [3.41, 4.75, 0.44],
      [7.13, 3.7, 0.74],
    ]) {
      const z = 5.04
      line(carving, brass, [s * x, ridge(x, z), z], [s * x, bottom, z], 0.018)
      put(carving, bell, brass, s * x, bottom, z, k)
      put(buds, crystal, opal, s * x, bottom - 0.54 * k, z, 0.109 * k, 0.28 * k, 0.109 * k)
    }
    for (let i = 0; i < 3; i++) {
      const z = 8.37 + i * 5.8,
        x = 5.24 * s
      put(shell, drum, bark, x, 0.5, z, 0.162, 1.2, 0.162)
      put(carving, drum, bronze, x, 1.11, z, 0.33, 0.12, 0.33)
      post(x, z, 0.24, 2.25)
      lantern(x, 1.58, z, 0.84)
    }
    // A slatted windbreak with a circular aperture frames the flute.
    // Leave two open passages between it and the outer supports.
    for (let i = 1; i <= 7; i++) {
      const x = 0.394 * i
      const top = 3.56 - 0.155 * i
      put(carving, cube, i % 2 ? cypress : ink, s * x, top / 2, -5.84, 0.374, top, 0.17)
      put(carving, cube, brass, s * x, top, -5.84, 0.37, 0.047, 0.199)
      put(carving, cube, brass, s * x, 0.34, -5.714, 0.376, 0.076, 0.093)
      put(carving, crystal, teal, s * x, 0.74 + 0.17 * cos(i), -5.728, 0.12, 0.26, 0.037)
    }
    put(carving, drum, bark, s * 3.13, 1.68, -5.82, 0.152, 3.36, 0.152)
    put(glass, crystal, honey, s * 3.13, 3.45, -5.82, 0.135, 0.24, 0.135)
    // Woven edging along a weathered boardwalk. Leave the marsh open
    // between the low lights so the player can walk across to the pond.
    put(carving, cube, bronze, s * 3.8, 0.046, 8.15, 0.072, 0.026, 27.5)
    put(carving, cube, ink, s * 3.59, 0.045, 8.15, 0.29, 0.022, 27.5)
    for (let i = 0; i < 26; i++) {
      put(carving, crystal, i % 2 ? brass : teal, s * 3.59, 0.061, i * 1.05 - 5, 0.12, 0.01, 0.35)
    }
  }
  put(shell, cube, ink, 0, 1.75, -5.84, 0.39, 3.52, 0.17)
  put(shell, coin, bark, 0, 2.17, -5.758, 1.47, 1.47, 0.148)
  put(carving, torus, brass, 0, 2.17, -5.624, 1.42)
  put(shell, coin, ink, 0, 2.17, -5.651, 1.28, 1.28, 0.105)
  for (const s of sides)
    for (const i of [0, 1, 2]) {
      const x = s * (0.375 + i * 0.264),
        y = 2.62 - 0.44 * i
      branch(
        carving,
        teal,
        [
          [0, 0.89, -5.519],
          [x, 1.62, -5.49],
          [x, y, -5.5],
        ],
        [0.02, 0.048, 0.015],
        4,
      )
      put(carving, crystal, gold, x, y, -5.49, 0.087, 0.221, 0.048)
    }
  block(0, -5.83, 6.32, 0.31, 0, 3.35)
  for (let i = 0; i < 10; i++) {
    const u = i / 10
    const y = ridge(7.5 * u, 0)
    block(0, -1, 15 * (u + 0.1), 12, Math.max(4.08, ridge(7.5 * (u + 0.1), 0) - 0.34), y + 0.24)
  }
  put(shell, cube, bronze, 0, 7.92, -1, 0.28, 0.43, 12.42)
  for (let i = 0; i < 52; i++) {
    const z = -6.2 + 0.54 * i
    put(
      shell,
      cube,
      [0x704439, 0x704037, 0x815342, 0x75473d][i % 4],
      0,
      -0.047,
      z,
      z < 5 ? 12.2 : 8.21,
      0.17,
      0.533,
    )
  }
  // Reinforce the silhouette of the stag with an inlaid
  // disc and four gilded tines on each side.
  put(shell, coin, ink, 0, 5.68, 5.14, 1.24, 1.24, 0.28)
  put(carving, torus, gold, 0, 5.68, 5.32, 1.19)
  put(carving, torus, brass, 0, 5.68, 5.31, 1)
  put(carving, crystal, gold, 0, 5.61, 5.44, 0.425, 0.82, 0.31)
  put(buds, crystal, opal, 0, 5.93, 5.73, 0.11, 0.23, 0.08)
  for (const s of sides) {
    put(carving, crystal, brass, s * 0.42, 5.87, 5.45, 0.142, 0.4, 0.122, -s * 0.99)
    put(carving, crystal, bark, s * 0.216, 5.56, 5.607, 0.056, 0.115, 0.055, -s * 0.4)
    branch(
      carving,
      gold,
      [
        [0.19 * s, 5.93, 5.48],
        [0.43 * s, 6.42, 5.47],
        [1.38 * s, 6.6, 5.41],
        [1.78 * s, 7.05, 5.38],
        [1.86 * s, 7.72, 5.35],
      ],
      [0.08, 0.11, 0.076, 0.054, 0.008],
    )
    for (let j = 0; j < 3; j++) {
      const x = s * (0.55 + j * 0.43)
      branch(
        carving,
        gold,
        [
          [x, 6.43 + j * 0.104, 5.43],
          [x - 0.15 * s, 6.65 + j * 0.22, 5.45],
          [x - 0.052 * s, 7.02 + j * 0.22, 5.38],
        ],
        [0.071, 0.045, 0.005],
        5,
      )
    }
  }
  put(glass, crystal, honey, 0, 7.48, 5.28, 0.21, 0.56, 0.206)
}

function pipes(kit) {
  const { shell, carving, glass, buds, post, put, line, cube, crystal, drum, torus, wire, hole } =
    kit
  const z = -1.4
  post(0, z, 0.66, 1.68)
  // Each bamboo tube has two brass knots, an open bore and its own pitch.
  for (const [y, r, h, c] of [
    [0.12, 0.74, 0.23, cypress],
    [0.26, 0.65, 0.08, bronze],
    [0.49, 0.48, 0.47, bark],
    [0.71, 0.59, 0.08, brass],
    [0.8, 0.67, 0.13, enamel],
    [0.89, 0.69, 0.048, gold],
  ]) {
    put(shell, drum, c, 0, y, z, r, h, r)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    put(carving, crystal, brass, 0.46 * sin(a), 0.49, z + 0.46 * cos(a), 0.082, 0.23, 0.082)
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.112,
      h = 0.72 - i * 0.046
    const where = (y, r, l, c, g = wire) => put(carving, g, c, x, 0.917 + y, z - 0.21 * x, r, l, r)
    where(h / 2, 0.054, h, i % 3 ? 0xd48b35 : 0xe9ae57, drum)
    for (const y of [0.12, 0.24, h - 0.032]) where(y, 0.057, 0.025, 0x633a24)
    where(h + 0.002, 0.04, 0.008, ink, drum)
    if (i < 8) put(carving, hole, ink, x, 0.917 + h - 0.093, z - 0.21 * x + 0.055, 0.023, 0.023, 1)
  }
  for (const y of [1.061, 1.165])
    line(carving, enamel, [-0.52, y, z + 0.176], [0.52, y, z - 0.044], 0.035)
  put(buds, crystal, opal, 0, 1.118, z + 0.108, 0.09, 0.18, 0.063)
  put(glass, crystal, honey, 0, 1.94, z, 0.09, 0.19, 0.071)
  put(carving, torus, gold, 0, 1.94, z, 0.24)
  for (const s of sides) {
    put(carving, cube, bronze, 0.535 * s, 1.007, z - 0.112 * s, 0.08, 0.236, 0.27)
  }
}

export function mistfen(site, low, texture, glow) {
  const kit = workshop(site, low)
  const group = new T.Group()
  group.name = 'Mistbell Fen'
  group.position.set(site.x, site.y, site.z)
  const clock = { value: 0 },
    dusk = { value: 0 },
    song = { value: 0 }
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  hide(low, kit)
  pipes(kit)
  const leaves = willow(low, kit, clock, dusk, song)
  const water = pool(low, kit, clock, dusk, song, texture)
  const motes = lanternFlies(low, kit, clock, dusk, song, glow)
  group.add(leaves, water, motes)
  function layer(name, list, m) {
    const part = new T.Mesh(assembleStatic(list), m)
    part.name = 'Mistbell · ' + name
    group.add(part)
    return part
  }
  const wood = finish(texture, dusk, song)
  layer('shelter', kit.shell, wood)
  const detail = layer('woodwork', kit.carving, wood)
  const lanterns = new T.MeshBasicMaterial({ vertexColors: true })
  const flowers = lanterns.clone()
  layer('light', kit.glass, lanterns)
  const bells = layer('chimes', kit.buds, flowers)
  function update(time, eye, twilight = 0, resonance = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 480 : 466) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 124 : 168) ** 2
    detail.visible = bells.visible = water.visible = near
    motes.visible = d2 < (low ? 63 : 84) ** 2
    clock.value = near && motion ? time : 0
    dusk.value = twilight
    song.value = near ? resonance : 0
    lanterns.color.setScalar(1.18 + twilight * 0.96)
    flowers.color.setScalar(0.82 + twilight * 0.46 + song.value * 3.2)
  }
  update(0, site)
  return { group, solids: kit.solids, lintels: kit.lintels, update }
}

function finish(texture, dusk, song) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain: { value: texture }, dusk, song })
    shader.vertexShader =
      'varying vec3 timbers;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntimbers=position;',
      )
    shader.fragmentShader =
      'varying vec3 timbers; uniform sampler2D grain; uniform float dusk,song;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=timbers;
      vec3 q=vec3(abs(p.x),p.y,p.z);
      vec2 uv = p.xz*vec2(.13,1.19)+p.y*vec2(.74,.12);
      vec2 grit=texture2D(grain,uv).rg;
      vec3 foot=q-vec3(5.24,1.58,8.37);
      foot.z-=clamp(floor(foot.z/5.8+.5),0.,2.)*5.8;
      vec3 lamp=q-vec3(4.04,2.68,3.8);
      lamp.z+=step(p.z,-.94)*9.48;
      vec3 altar=p-vec3(0.,1.8,-1.4);
      float light=1.32/(.64+dot(lamp,lamp))+1.49/(.7+dot(foot,foot));
      vec3 tint=vec3(1.,.48,.12)*light*(1.+2.4*dusk);
      tint+=vec3(.23,1.,.86)*(.31+song*.59)/(.72+dot(altar,altar));
      float interior=(1.-smoothstep(4.,6.,abs(q.z+1.)))*(1.-smoothstep(4.,5.,q.y))*(1.-smoothstep(5.,7.,q.x));
      float ao=.5*exp(-2.*dot(altar.xz,altar.xz))+.66*exp(-2.5*dot(foot.xz,foot.xz));
      float shadow=(1.-ao*(1.-smoothstep(.04,.4,p.y)));
      float boards=1.-smoothstep(.06,.12,p.y);
      float pool=dusk*exp(-.19*dot(foot.xz,foot.xz));
      tint+=vec3(5.,3.2,1.7)*pool*boards;
      float fibres=sin(147.*p.z+6.*grit.x+.7*p.x);
      outgoingLight=((1.-.34*interior)*outgoingLight+diffuseColor.rgb*(.18+tint))*(.55+.57*grit.r+.37*grit.g+.088*fibres*boards)*shadow;
      #include <opaque_fragment>
    `,
      )
  }
  return material
}
