import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { sin, cos, PI } = Math
const tau = PI * 2
const oak = 0x623222,
  char = 0x392328,
  iron = 0x262033,
  zinc = 0x315165,
  copper = 0xcb773e,
  bronze = 0x926034,
  gold = 0xf5bd64,
  brick = 0xa95036,
  stone = 0x706477,
  plaster = 0xe9b989,
  honey = 0xffb852,
  jade = 0x55ded3

function lathe(points, segments) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  )
}

// The kiln shines through the glass. A Fresnel rim and one long reflection
// suggest a thin hollow wall without a scene copy or sorted transparent meshes.
function blownGlass() {
  const glass = new T.MeshPhongMaterial({ vertexColors: true, shininess: 52, specular: 0xeed9ba })
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float edge=1.-max(dot(normal,normalize(vViewPosition)),0.);
      vec3 stripe=reflect(-normalize(vViewPosition),normal);
      float gleam=1.-smoothstep(.02,.16,abs(stripe.x+.57));
      outgoingLight=outgoingLight*.56+diffuseColor.rgb*(.5+1.64*edge)
        +vec3(.78,.87,.95)*(edge*edge+gleam*smoothstep(-.5,.8,stripe.y));
      #include <opaque_fragment>
    `,
    )
  }
  return glass
}

// Bake furnace bounce into the same buffers as the joinery. The trusses,
// chimney and fittings don't introduce a light or shadow pass for the world.
function workshopMaterial(texture) {
  const material = new T.MeshStandardMaterial({
    map: texture ?? null,
    vertexColors: true,
    roughness: 0.73,
    metalness: 0.065,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 radiance;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      #ifdef USE_MAP
        vMapUv=(abs(normal.y)>.72 ? position.xz : vec2(position.x+.77*position.z,position.y))*.24;
      #endif
      vec3 lamp=position-vec3(0.,1.35,-3.1);
      float pool=1./(1.+dot(lamp,lamp)*.15);
      float indoors=1.-smoothstep(6.,7.4,abs(position.x));
      indoors*=1.-smoothstep(7.,8.4,abs(position.z));
      indoors*=1.-smoothstep(5.5,10.,position.y);
      radiance=(color.rgb+.025)*(vec3(2.85,.87,.17)*pool+vec3(.07,.08,.15))*indoors;
    `,
      )
    shader.fragmentShader =
      'varying vec3 radiance;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #ifdef USE_MAP
        vec3 plaster=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=.57+.81*plaster.r+.12*plaster.g;
      #endif`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=radiance;',
        )
  }
  return material
}

export function glassworks(site, low, texture, gleam) {
  const group = new T.Group()
  group.name = site.en ?? 'Glassworks'
  group.position.set(site.x, site.y, site.z)
  const random = prng(4042)
  const solids = [],
    lintels = []
  function barrier(x, z, w, d, top, bottom = -0.14) {
    lintels.push({ x: site.x + x, z: site.z + z, w, d, top: site.y + top, bottom: site.y + bottom })
  }
  function post(x, z, r, h) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + h })
  }
  const shell = [],
    trim = [],
    interior = [],
    windows = [],
    bottles = [],
    embers = [],
    halos = [],
    reward = []
  const cube = new T.BoxGeometry()
  const oct = new T.OctahedronGeometry()
  const rod = new T.CylinderGeometry(1, 1, 1, low ? 6 : 9)
  const plane = new T.PlaneGeometry()
  const item = new T.Object3D()
  function put(parts, g, tint, x, y, z, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    item.position.set(x, y, z)
    item.rotation.set(rx, ry, rz, 'YXZ')
    item.scale.set(w, h, d)
    item.updateMatrix()
    parts.push({ g, matrix: item.matrix.clone(), color: new T.Color(tint) })
  }
  function box(parts, c, x, y, z, w, h, d, rz = 0) {
    put(parts, cube, c, x, y, z, w, h, d, 0, 0, rz)
  }
  function link(parts, c, a, b, w, depth = w) {
    const start = new T.Vector3(...a)
    const delta = new T.Vector3(...b).sub(start)
    const center = start.addScaledVector(delta, 0.5)
    const scale = new T.Vector3(w, delta.length(), depth)
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      delta.normalize(),
    )
    parts.push({
      g: cube,
      matrix: new T.Matrix4().compose(center, rotation, scale),
      color: new T.Color(c),
    })
  }
  function pool(x, y, z, w, d, c) {
    put(halos, plane, c, x, y, z, w, d, 1, -PI / 2)
  }

  // Brick plinth, mortised uprights and the double-pitched, copper-capped roof.
  // Keep the sill flush with the plateau. The open aisle leads to the kiln.
  box(shell, iron, 0, -0.11, 0, 14.5, 0.24, 17.1)
  box(shell, plaster, 0, 3, -8, 13.6, 6, 0.36)
  barrier(0, -8, 13.6, 0.42, 6)
  box(shell, zinc, 0, 11.59, 0, 0.55, 0.48, 18.55)
  box(shell, gold, 0, 11.87, 0, 0.23, 0.14, 18.7)
  const pitch = Math.atan(0.8)
  const gable = new T.Shape()
  gable.moveTo(-6.8, 0)
  gable.lineTo(0, 5.44)
  gable.lineTo(6.8, 0)
  gable.closePath()
  const triangle = new T.ExtrudeGeometry(gable, { depth: 0.24, bevelEnabled: false })
  for (const sign of [-1, 1]) {
    const z = sign * 8
    put(shell, triangle, plaster, 0, 6, z - 0.12)
    box(shell, oak, 0, 6.07, z, 13.9, 0.31, 0.51)
    box(shell, plaster, sign * 6.8, 3, 0, 0.35, 6, 16)
    barrier(sign * 6.8, 0, 0.48, 16, 6)
    box(shell, plaster, sign * 4.85, 3, 8, 3.9, 6, 0.35)
    barrier(sign * 4.85, 8, 3.9, 0.52, 6)
    box(shell, stone, sign * 6.8, 0.4, 0, 0.63, 0.87, 16.3)
    box(shell, stone, sign * 4.9, 0.42, 8, 3.95, 0.92, 0.57)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        const shade = [0x908489, 0x95847a, 0x827483][(row + col * 2) % 3]
        box(trim, shade, sign * (3.25 + 0.788 * col), 0.145 + row * 0.29, 8.31, 0.766, 0.277, 0.08)
      }
    }
    box(trim, bronze, sign * 4.84, 0.94, 8.22, 3.83, 0.124, 0.56)
    box(shell, oak, sign * 6.8, 5.98, 0, 0.49, 0.49, 17.7)
    box(shell, zinc, sign * 3.8, 8.4, 0, 15.2 / cos(pitch) / 2, 0.4, 18, -sign * pitch)
    for (let row = 0; row < 10; row++) {
      const x = 0.44 + row * 0.76
      box(
        trim,
        row % 2 ? 0x246173 : 0x34647b,
        sign * x,
        11.65 - x * 0.8,
        0,
        1.06,
        0.158,
        18.17,
        -sign * pitch,
      )
    }
    for (const end of [-1, 1]) {
      box(shell, copper, sign * 3.81, 8.4, end * 9.09, 9.87, 0.38, 0.27, -sign * pitch)
      box(trim, gold, sign * 3.81, 8.49, end * 9.24, 9.94, 0.099, 0.07, -sign * pitch)
      const face = end * 8.29
      for (let j = 1; j < 5; j++) {
        const h = 5.24 - j * 1.04
        box(trim, oak, sign * j * 1.3, 6.2 + h / 2, face, 0.13, h, 0.15)
      }
      link(trim, char, [sign * 0.1, 6.1, face], [sign * 3.52, 8.58, face], 0.23)
    }
    for (let j = 0; j < 8; j++) {
      const x = 0.475 + j * 0.95
      barrier(sign * x, 0, 0.95, 18, 11.85 - 0.8 * (x - 0.475), 11.15 - 0.8 * (x + 0.475))
    }
    for (let z = -8; z <= 8; z += 4) {
      const x = 6.77 * sign
      box(shell, oak, x, 3, z, 0.58, 6.4, 0.63)
      box(trim, stone, x, 0.59, z, 0.84, 1.4, 0.86)
      box(trim, bronze, x, 1.33, z, 0.88, 0.14, 0.91)
      box(trim, gold, x, 5.58, z, 0.72, 0.1, 0.78)
      post(x, z, 0.37, 6.26)
      link(trim, char, [x, 5.68, z], [0, 11.1, z], 0.29, 0.31)
      link(trim, oak, [sign * 6.5, 3.77, z], [sign * 3.45, 8.4, z], 0.3)
      link(trim, bronze, [sign * 6.35, 3.63, z], [sign * 3.39, 8.29, z], 0.061)
    }
    box(trim, copper, sign * 7.58, 5.45, 0, 0.24, 0.35, 18.67)
    box(trim, oak, sign * 6.55, 1.92, 0, 0.38, 0.21, 16.12)
    box(trim, char, sign * 6.55, 4.99, 0, 0.38, 0.24, 16.12)
  }
  for (const z of [-8, 8]) {
    box(shell, oak, 0, 8.75, z, 0.25, 5.5, 0.93)
    for (let i = 0; i < 7; i++) {
      const x = i * 0.95
      const h = 11.5 - 0.8 * x
      if (!i) barrier(0, z, 0.95, 0.5, h, 5.94)
      else for (const s of [-1, 1]) barrier(s * x, z, 0.95, 0.5, h, 5.94)
    }
  }
  // The entry arch is open between the jambs. A copper guild insignia
  // repeats the outline of the hanging prize above its pointed crown.
  for (const sign of [-1, 1]) {
    const x = sign * 2.85
    box(shell, char, x, 2.66, 8, 0.51, 5.34, 0.72)
    post(x, 8, 0.32, 5.51)
    for (const y of [0.26, 3.37]) box(trim, bronze, x, y, 8, 0.79, 0.38, 1.02)
    for (const y of [0.45, 3.55]) box(trim, gold, x, y, 8, 0.84, 0.064, 1.06)
    const path = [
      [2.85, 3.42],
      [2.64, 4.28],
      [1.98, 5.03],
      [0, 6.38],
    ]
    for (let j = 1; j < path.length; j++) {
      const [x0, y0] = path[j - 1],
        [x1, y1] = path[j]
      link(shell, oak, [x0 * sign, y0, 8], [x1 * sign, y1, 8], 0.45, 0.77)
      link(trim, gold, [x0 * sign, y0, 8.42], [x1 * sign, y1, 8.42], 0.093)
      barrier((sign * (x0 + x1)) / 2, 8, x0 - x1, 0.76, 6, y0 - 0.19)
    }
    box(trim, char, sign * 4.83, 5.33, 8.22, 3.86, 0.21, 0.21)
    box(trim, char, sign * 4.83, 1.36, 8.22, 3.86, 0.21, 0.21)
    for (const angle of [-0.91, 0.91])
      box(trim, oak, 4.83 * sign, 3.39, 8.24, 4.98, 0.14, 0.18, angle)
    for (const x of [3.32, 6.34]) {
      box(trim, oak, x * sign, 3.37, 8.258, 0.17, 5.2, 0.24)
      for (const y of [1.36, 3.39, 5.33])
        put(trim, oct, copper, x * sign, y, 8.38, 0.16, 0.19, 0.076)
    }
    for (const y of [2.12, 4.64]) put(trim, oct, bronze, 4.83 * sign, y, 8.26, 0.19, 0.34, 0.044)
  }
  const round = new T.TorusGeometry(1, 0.066, 5, low ? 16 : 26)
  put(shell, rod, iron, 0, 8.16, 8.41, 1.53, 0.32, 1.53, PI / 2)
  put(trim, round, copper, 0, 8.16, 8.6, 1.52)
  put(trim, round, gold, 0, 8.16, 8.6, 1.13)
  const drop = lathe(
    [
      [0, -1],
      [0.44, -0.86],
      [0.66, -0.5],
      [0.6, -0.1],
      [0.33, 0.35],
      [0, 1],
    ],
    low ? 7 : 12,
  )
  put(windows, drop, jade, 0, 8.22, 8.63, 0.88, 0.95, 0.3)
  put(halos, plane, jade, 0, 8.12, 8.87, 4, 4, 1)
  // Lanterns spill light onto the threshold; stained panes warm the aisle.
  const panes = [0x4694ca, 0x57bcbe, 0xd36a4e, 0xb96576]
  for (const s of [-1, 1]) {
    const x = s * 4.83
    box(trim, iron, x, 4.18, 8.71, 0.13, 0.12, 1.15)
    box(trim, copper, x, 3.79, 9.2, 0.09, 0.9, 0.09)
    put(trim, rod, bronze, x, 3.36, 9.2, 0.39, 0.15, 0.39)
    put(trim, rod, bronze, x, 2.48, 9.2, 0.35, 0.15, 0.35)
    put(windows, rod, honey, x, 2.92, 9.2, 0.31, 0.8, 0.31)
    put(halos, plane, honey, x, 2.92, 9.55, 3.4, 3.4, 1)
    pool(x, 0.046, 9.83, 5, 5, honey)
    for (let j = 0; j < 4; j++) {
      const z = j * 4 - 6
      const tone = panes[j]
      box(shell, char, s * 6.8, 3.56, z, 0.5, 2.92, 2.4)
      box(windows, tone, s * 6.8, 3.55, z, 0.55, 2.66, 2.09)
      box(trim, iron, s * 6.8, 3.55, z, 0.63, 2.68, 0.1)
      box(trim, iron, s * 6.8, 3.7, z, 0.63, 0.1, 2.16)
      for (const side of [-1, 1]) {
        put(trim, cube, iron, s * 6.8, 4.3, z + side * 0.53, 0.65, 0.09, 1.63, side * 0.84)
        put(trim, cube, bronze, s * 6.8, 2.9, z + side * 0.53, 0.65, 0.064, 1.74, -side * 0.96)
      }
      pool(s * 4.65, 0.062, z + 1, 5, 4, tone)
    }
  }

  // Split the tall chimney into flared brick, beaten copper and a pierced cap.
  box(shell, brick, 0, 8.35, -5.72, 2.55, 9.17, 2.4)
  for (let n = 0; n < 20; n++) {
    const count = n % 2 ? 4 : 3
    for (let i = 0; i < count; i++)
      box(
        trim,
        [0x9e4b35, 0xae593a, 0x934230][(n + i) % 3],
        ((i + 0.5 - count / 2) * 2.55) / count,
        6.34 + n * 0.319,
        -4.51,
        2.55 / count - 0.018,
        0.3,
        0.079,
      )
  }
  box(shell, stone, 0, 13, -5.72, 3.12, 0.52, 3.13)
  barrier(0, -5.72, 2.65, 2.55, 13.26, 4)
  const flue = lathe(
    [
      [1.44, 0],
      [1.16, 0.67],
      [0.75, 0.96],
      [0.64, 2.54],
      [0.87, 2.78],
      [0.88, 3.15],
    ],
    low ? 10 : 16,
  )
  put(shell, flue, copper, 0, 13.22, -5.72)
  for (const y of [14.22, 15.51, 16.39])
    put(trim, rod, gold, 0, y, -5.72, y === 16.39 ? 1 : 0.815, 0.14, y === 16.39 ? 1 : 0.815)
  put(windows, rod, 0xff7642, 0, 16.72, -5.72, 0.64, 0.63, 0.64)
  put(shell, new T.ConeGeometry(1.25, 1.45, 10), zinc, 0, 17.68, -5.72)
  put(trim, oct, gold, 0, 18.46, -5.72, 0.21, 0.65, 0.21)
  barrier(0, -5.72, 1.65, 1.65, 18.6, 13.15)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    box(trim, iron, 0.78 * sin(a), 16.71, -5.72 + 0.78 * cos(a), 0.15, 0.75, 0.15)
  }

  // Matching courses of slate and irregular warm stone in a brass surround.
  // The illuminated tile ground remains completely level with the entryway.
  const slate = [0x5a4b50, 0x624f51, 0x493f4d, 0x544652, 0x4d414b]
  for (let i = -7; i < 7; i++) {
    for (let j = -8; j < 9; j++) {
      put(
        interior,
        plane,
        slate[Math.floor(random() * slate.length)],
        i + 0.5,
        0.028,
        j + 0.5,
        0.98,
        0.98,
        1,
        -PI / 2,
      )
    }
  }
  for (const s of [-1, 1]) {
    box(interior, bronze, 2.31 * s, 0.036, 2.9, 0.069, 0.014, 11.4)
    box(interior, copper, 2.46 * s, 0.036, 2.9, 0.023, 0.014, 11.4)
    for (let i = 0; i < 7; i++)
      put(interior, oct, gold, s * 2.38, 0.044, 8.28 - i * 1.58, 0.165, 0.009, 0.285)
  }
  for (const r of [2.08, 1.82, 0.81]) {
    const rim = new T.RingGeometry(r - 0.048, r, low ? 36 : 64)
    put(interior, rim, copper, 0, 0.046, 0, 1, 1, 1, -PI / 2)
  }
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    put(
      interior,
      oct,
      j % 2 ? bronze : gold,
      1.33 * sin(a),
      0.043,
      1.33 * cos(a),
      0.16,
      0.008,
      j % 2 ? 0.25 : 0.415,
      0,
      a,
    )
  }
  // The kiln is set back behind its stone voussoirs, with three brass heat
  // bands, an iron grate, staggered coals and a lit refractory backplate.
  box(interior, brick, 0, 2, -5.76, 4.28, 4.1, 3.63)
  box(interior, iron, 0, 0.43, -5.3, 4.65, 0.97, 3.99)
  for (const x of [-1.62, 0, 1.62]) {
    const w = x === 0 ? 1.67 : 1.31
    box(interior, bronze, x, 0.477, -3.287, w, 0.72, 0.058)
    box(interior, char, x, 0.477, -3.251, w - 0.101, 0.622, 0.039)
    for (const s of [-1, 1]) {
      put(interior, oct, gold, x + s * 0.53, 0.49, -3.23, 0.063)
      put(interior, oct, gold, x + s * 0.43, 0.49, -3.23, 0.032)
    }
    if (x === 0) {
      for (let j = 0; j < 4; j++)
        box(embers, 0xf86817, 0, 0.293 + j * 0.121, -3.228, 0.67, 0.038, 0.017)
    } else put(interior, oct, copper, x, 0.47, -3.23, 0.19, 0.26, 0.048)
  }
  barrier(0, -5.29, 4.68, 4.04, 1)
  barrier(0, -5.65, 4.42, 4, 4.12)
  for (const sign of [-1, 1]) {
    box(interior, stone, sign * 1.87, 1.5, -3.78, 0.57, 3.1, 0.43)
    for (const y of [0.53, 1.76, 2.64, 3.17]) {
      box(interior, copper, sign * 1.86, y, -3.78, 0.68, 0.12, 0.54)
      put(interior, oct, gold, sign * 1.86, y, -3.47, 0.085)
    }
    box(interior, char, sign * 1.33, 1.26, -3.72, 0.42, 1.16, 0.4)
  }
  box(interior, iron, 0, 4.07, -5.72, 4.62, 0.31, 4.07)
  box(interior, gold, 0, 4.24, -5.72, 4.57, 0.09, 4.01)
  const hood = lathe(
    [
      [2.25, 0],
      [1.81, 0.39],
      [1.41, 1.52],
      [1.42, 1.9],
    ],
    low ? 12 : 20,
  )
  put(interior, hood, copper, 0, 4.28, -5.72, 1, 1, 0.91)
  for (const [y, r] of [
    [4.65, 1.89],
    [5.81, 1.54],
    [6.18, 1.58],
  ]) {
    put(interior, rod, bronze, 0, y, -5.72, r, 0.12, r * 0.93)
  }
  barrier(0, -5.72, 3.6, 3.5, 5.77, 4.12)
  const archY = 1.83
  const mouth = new T.Shape()
  mouth.moveTo(-1.16, -0.92)
  mouth.lineTo(-1.16, 0)
  mouth.absarc(0, 0, 1.16, PI, 0, true)
  mouth.lineTo(1.16, -0.92)
  mouth.closePath()
  put(interior, new T.ShapeGeometry(mouth), 0x4a1214, 0, archY, -3.89)
  put(embers, new T.ShapeGeometry(mouth), 0xf35019, 0, 1.68, -3.88, 0.83, 0.79, 1)
  const ashlar = [0x947775, 0x836466, 0x705661]
  for (let i = -7; i <= 7; i++) {
    const a = (i * PI) / 15
    box(
      interior,
      i ? ashlar[(i + 9) % 3] : gold,
      1.42 * sin(a),
      archY + 1.42 * cos(a),
      -3.75,
      0.293,
      i ? 0.48 : 0.68,
      0.47,
      -a,
    )
    put(interior, oct, copper, 1.42 * sin(a), archY + 1.42 * cos(a), -3.51, 0.061)
  }
  box(interior, iron, 0, 0.95, -3.47, 4.8, 0.185, 0.65)
  box(interior, gold, 0, 1.04, -3.47, 4.77, 0.049, 0.65)
  for (let j = 0; j < 19; j++) {
    put(
      embers,
      oct,
      j % 3 ? honey : 0xff5427,
      (j - 9) * 0.128,
      1.15 + random() * 0.083,
      -3.59 + random() * 0.14,
      0.149,
      0.177,
      0.13,
    )
  }
  for (let j = -4; j <= 4; j++) {
    const scale = 0.49 + 0.58 * cos(j * 0.78) ** 2
    put(
      embers,
      drop,
      j % 2 ? 0xff8918 : 0xffce5b,
      j * 0.221,
      1.24 + scale * 0.45,
      -3.69,
      0.27,
      scale * 0.79,
      0.18,
      0,
      0,
      0.15 * sin(j),
    )
    box(interior, iron, j * 0.25, 1.22, -3.34, 0.048, 0.5, 0.064)
  }
  box(interior, char, 0, 1.32, -3.34, 2.09, 0.066, 0.081)
  put(halos, plane, 0xff7935, 0, 1.87, -3.25, 5, 4, 1)
  pool(0, 0.065, -2.58, 8, 8, 0xff6c30)
  // Suspended sign and the guilloché pattern that the player recreates.
  put(interior, rod, iron, 0, 5.52, -4.16, 0.88, 0.2, 0.88, PI / 2)
  put(interior, round, gold, 0, 5.52, -4.04, 0.85)
  put(bottles, drop, honey, 0, 5.52, -4.01, 0.52, 0.61, 0.14)

  // Brass shelving stands against the rear wall, leaving working space
  // behind the benches. Blown bottles use two silhouettes and four tints.
  const flask = lathe(
    [
      [0.11, 0],
      [0.19, 0.045],
      [0.21, 0.25],
      [0.1, 0.4],
      [0.074, 0.53],
      [0.1, 0.61],
      [0, 0.62],
    ],
    low ? 7 : 12,
  )
  const vial = lathe(
    [
      [0.1, 0],
      [0.13, 0.08],
      [0.13, 0.41],
      [0.065, 0.45],
      [0.065, 0.63],
      [0.089, 0.66],
      [0, 0.67],
    ],
    low ? 6 : 10,
  )
  const pigments = [jade, 0xf69433, 0x9782ec, 0x69a5fa, 0xf86958]
  for (const s of [-1, 1]) {
    const x = 4.33 * s
    box(interior, char, x, 2.29, -7.27, 3.51, 4.72, 0.32)
    barrier(x, -6.93, 3.55, 1.12, 4.76)
    for (const off of [-1, 1]) box(interior, oak, x + 1.71 * off, 2.3, -6.89, 0.15, 4.66, 0.83)
    box(interior, gold, x, 4.64, -6.86, 3.66, 0.14, 1.13)
    for (let row = 0; row < 4; row++) {
      const y = 0.54 + row * 1.03
      box(interior, oak, x, y, -6.88, 3.52, 0.112, 1.03)
      box(interior, bronze, x, y, -6.35, 3.52, 0.065, 0.067)
      for (let j = 0; j < 5; j++) {
        if (low && j === 2) continue
        const pos = x + (j - 2) * 0.624
        const slim = (j + row) % 3 === 1
        const h = 0.7 + random() * 0.55
        put(
          bottles,
          slim ? vial : flask,
          pigments[(j + 2 * row + s + 1) % 5],
          pos,
          y + 0.062,
          -6.76,
          1.1,
          h,
          1.1,
        )
        box(interior, bronze, pos, y + 0.062 + (slim ? 0.67 : 0.62) * h, -6.76, 0.128, 0.091, 0.126)
        if (!low) {
          put(
            bottles,
            oct,
            0xffeed9,
            pos - 0.052,
            y + 0.062 + 0.25 * h,
            -6.76 + (slim ? 0.135 : 0.21),
            0.022,
            0.082,
            0.018,
          )
        }
      }
    }
    // Lamplit counters, a ribbed bellows and an array of copper blowpipes.
    box(interior, oak, s * 4.75, 1.01, 0.41, 3, 0.21, 3.6)
    barrier(s * 4.75, 0.41, 3, 3.6, 1.13)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1])
        box(interior, char, s * 4.75 + a * 1.28, 0.51, 0.41 + b * 1.62, 0.23, 0.98, 0.23)
      box(interior, bronze, s * 4.75, 0.94, 0.41 + a * 1.81, 3, 0.09, 0.06)
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (4.09 + j * 0.21)
      link(interior, j % 2 ? bronze : copper, [x, 1.16, 0.12], [x + 0.21, 1.16, 1.98], 0.058)
      put(interior, rod, iron, x, 1.168, 0.11, 0.096, 0.2, 0.096, PI / 2)
    }
    put(interior, rod, copper, s * 5.62, 1.32, -0.49, 0.34, 0.41, 0.34)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      link(
        interior,
        j % 2 ? char : bronze,
        [s * 5.62, 1.21, -0.49],
        [s * 5.62 + sin(a) * 0.41, 1.92 + random() * 0.33, -0.49 + cos(a) * 0.41],
        0.058,
      )
    }
    barrier(s * 5.59, -0.49, 0.84, 0.84, 2.15, 1.09)
    put(interior, rod, iron, s * 4.18, 1.18, -0.77, 0.49, 0.13, 0.49)
    if (s === 1) {
      box(interior, iron, 4.18, 1.44, -0.77, 0.31, 0.42, 0.34)
      box(interior, stone, 4.18, 1.67, -0.77, 0.81, 0.25, 0.46)
      put(
        interior,
        new T.ConeGeometry(0.15, 0.44, 9),
        stone,
        3.57,
        1.63,
        -0.77,
        1,
        1,
        1,
        0,
        0,
        PI / 2,
      )
    } else {
      for (let j = 0; j < 6; j++)
        box(
          interior,
          j % 2 ? copper : char,
          -4.18,
          1.25 + j * 0.062,
          -0.77,
          0.81,
          0.07,
          0.62,
          j * 0.055,
        )
      put(interior, rod, copper, -3.66, 1.32, -0.77, 0.084, 0.52, 0.084, 0, 0, PI / 2)
    }
    barrier(s * 4.18, -0.77, 1.28, 0.88, 1.8, 1.09)
  }

  // The lantern's strands bow around the glass like ribbons. Its own local
  // pivot keeps the emissive body and gilded cage in one animated draw.
  put(reward, drop, 0x4ff5ed, 0, 0, 0, 0.65, 0.74, 0.65)
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    const curve = [
      [0, -0.83],
      [0.32, -0.62],
      [0.46, -0.32],
      [0.43, -0.065],
      [0.26, 0.26],
      [0, 0.73],
    ]
    const point = ([r, y]) => [r * cos(a + y * 0.56), y, r * sin(a + y * 0.56)]
    for (let j = 1; j < curve.length; j++)
      link(reward, bronze, point(curve[j - 1]), point(curve[j]), 0.037)
  }
  put(reward, round, gold, 0, 0.86, 0, 0.19)
  put(reward, rod, gold, 0, 0.645, 0, 0.13, 0.13, 0.13)
  put(reward, oct, honey, 0, -0.834, 0, 0.099, 0.232, 0.099)
  function mesh(name, parts, mat, uv = false) {
    const obj = new T.Mesh(assembleStatic(parts, uv), mat)
    obj.name = name
    group.add(obj)
    return obj
  }
  const matte = workshopMaterial(texture)
  mesh('Copper chimney', shell, matte, !!texture)
  const beams = mesh('Rafters', trim, matte, !!texture)
  const room = mesh('Glassblower’s bench', interior, matte, !!texture)
  const light = new T.MeshBasicMaterial({ vertexColors: true })
  mesh('Leaded windows', windows, light)
  const finish = blownGlass()
  const glass = mesh('Elixirs', bottles, finish)
  const heat = mesh('Kiln', embers, new T.MeshBasicMaterial({ vertexColors: true }))
  const reflection = mesh(
    'Cast light',
    halos,
    new T.MeshBasicMaterial({
      map: gleam ?? null,
      vertexColors: true,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
    true,
  )
  const lantern = mesh('Firefly lantern', reward, finish)
  const sparks = new T.BufferGeometry()
  const count = low ? 22 : 51
  const positions = new T.Float32BufferAttribute(new Float32Array(3 * count), 3).setUsage(
    T.DynamicDrawUsage,
  )
  sparks.setAttribute('position', positions)
  sparks.boundingSphere = new T.Sphere(new T.Vector3(0, 2.52, -3.03), 2.86)
  const flecks = new T.Points(
    sparks,
    new T.PointsMaterial({
      color: new T.Color(3.3, 1.39, 0.31),
      map: gleam ?? null,
      size: gleam ? 0.127 : 0.029,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  flecks.name = 'Rising embers'
  group.add(flecks)
  let lastTime
  function update(time, eye, progress = 0, dusk = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 330 : 313) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 93 : 139) ** 2
    beams.visible = near
    light.color.setScalar(1.29 + dusk * 0.47)
    const inside = d2 < (low ? 46 : 66) ** 2
    room.visible = glass.visible = heat.visible = inside
    reflection.visible = inside && !!gleam
    lantern.visible = inside && progress >= 2
    flecks.visible = inside && progress >= 1
    if (!inside) return
    const flame = 0.059 * sin(5.3 * time) + 0.078 * sin(11.74 * time)
    const hot = progress >= 1
    heat.material.color.setScalar((hot ? 2.38 : 0.73) * (1 + flame))
    reflection.material.opacity = (hot ? 0.83 : 0.51) + 0.17 * dusk + flame * 0.33
    if (lantern.visible) {
      lantern.position.set(0.15 * cos(time), 2.39 + 0.15 * sin(1.88 * time), -2.61)
      lantern.rotation.set(0.05 * sin(time), time * 0.73, 0.1 * cos(time * 1.29))
    }
    if (!flecks.visible || lastTime === time) return
    lastTime = time
    for (let i = 0; i < count; i++) {
      const t = (i / count + time * (0.43 + 0.07 * (i % 4))) % 1
      positions.setXYZ(
        i,
        0.93 * sin(i * 43.5) + sin(i + t * 7) * 0.28 * t,
        1.08 + 2.59 * t,
        -3.16 + 0.46 * t + 0.21 * sin(i * 23 + 5 * t),
      )
    }
    positions.needsUpdate = true
  }
  update(0, site)
  return { group, solids, lintels, update }
}
