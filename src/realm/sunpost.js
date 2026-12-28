import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { canopy, verdigris } from './sunpost-roof.js'
import { garden } from './sunpost-garden.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const ink = 0x25263c,
  timber = 0x703732,
  red = 0x9e3835,
  brick = 0xbe4935
const stone = 0x75829a,
  slate = 0x344159,
  pale = 0xcdb898,
  ivory = 0xffe4b4
const brass = 0xb67535,
  gold = 0xf2b75b,
  jade = 0x217175,
  pine = 0x164651
const honey = 0xffb659,
  peach = 0xff8443

function build(site, low, clock) {
  const shell = [],
    gilt = [],
    glass = [],
    sign = [],
    seal = [],
    copper = []
  const solids = [],
    lintels = []
  const cube = new T.BoxGeometry()
  const drum = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const band = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12, 1, true)
  const crown = new T.ConeGeometry(1, 1, 8)
  const jewel = new T.OctahedronGeometry(1)
  const coin = new T.CylinderGeometry(1, 1, 1, low ? 12 : 24).rotateX(PI / 2)
  const sphere = new T.SphereGeometry(1, low ? 8 : 14, low ? 5 : 8)
  const arch = new T.CylinderGeometry(1, 1, 1, low ? 12 : 22, 1, false, -PI / 2, PI).rotateX(
    -PI / 2,
  )
  const dir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    piece = new T.Object3D()
  function add(list, g, color) {
    piece.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: piece.matrix.clone() })
  }
  function put(list, g, color, x, y, z, w, h = w, d = w, tilt = 0, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.set(0, yaw, tilt, 'YXZ')
    piece.scale.set(w, h, d)
    add(list, g, color)
  }
  function box(list, color, ...dims) {
    put(list, cube, color, ...dims)
  }
  function span(list, color, a, b, w, d = w) {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    piece.position.set(...a).addScaledVector(dir, 0.5)
    piece.scale.set(w, dir.length() + w * 0.32, d)
    piece.quaternion.setFromUnitVectors(up, dir.normalize())
    add(list, cube, color)
  }
  function block(x, z, w, d, bottom, top) {
    lintels.push({ x: x + site.x, z: z + site.z, w, d, bottom: bottom + site.y, top: top + site.y })
  }
  function post(x, z, r, h) {
    solids.push({ x: x + site.x, z: z + site.z, r, top: site.y + h })
  }
  function lantern(x, y, z, k) {
    put(gilt, drum, ink, x, y, z, 0.29 * k, 1.12 * k, 0.29 * k)
    put(glass, sphere, honey, x, y, z, 0.37 * k, 0.53 * k, 0.37 * k)
    for (const s of sides) {
      put(gilt, drum, gold, x, y + s * 0.47 * k, z, 0.275 * k, 0.08 * k, 0.275 * k)
      if (!low)
        for (const h of [0.12, 0.26, 0.37])
          put(
            gilt,
            band,
            brick,
            x,
            y + s * h * k,
            z,
            Math.sqrt(1 - (h / 0.53) ** 2) * 0.376 * k,
            0.022 * k,
            Math.sqrt(1 - (h / 0.53) ** 2) * 0.376 * k,
          )
    }
    put(gilt, jewel, red, x, y - 0.81 * k, z, 0.084 * k, 0.34 * k, 0.084 * k)
  }
  function envelope(list, x, y, z, w, sealColor = red) {
    box(list, ivory, x, y, z, w, 0.6 * w, 0.04 * w)
    for (const s of sides) {
      for (const t of sides)
        span(
          list,
          t > 0 ? brass : pale,
          [x, y - 0.05 * w, z + 0.025 * w],
          [x + s * 0.49 * w, y + t * 0.29 * w, z + 0.025 * w],
          0.022 * w,
        )
    }
    put(list, coin, sealColor, x, y - 0.058 * w, z + 0.035 * w, 0.09 * w, 0.09 * w, 0.032 * w)
  }
  // Four overlapping flight feathers frame the dispatch seal and sign.
  function wings(list, x, y, z, k) {
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        const tip = [x + s * (1.69 - i * 0.214) * k, y + (0.66 - i * 0.308) * k, z]
        const base = [x + s * 0.51 * k, y + (0.2 - i * 0.132) * k, z]
        const elbow = [x + s * (1.24 - i * 0.125) * k, y + (0.31 - i * 0.18) * k, z + 0.032 * k]
        span(list, i % 2 ? brass : gold, base, elbow, k * 0.139, k * 0.084)
        span(list, i % 2 ? gold : ivory, elbow, tip, k * 0.087, k * 0.062)
      }
  }
  // Flush slabs allow the same unobstructed approach on foot and broom.
  box(shell, slate, 0, -0.09, 1.7, 20.3, 0.236, 22)
  box(shell, slate, 0, -0.092, 17.9, 12.2, 0.24, 12.8)
  const tile = new T.PlaneGeometry().rotateX(-PI / 2)
  for (let i = -4; i < 12; i++)
    for (const s of sides) {
      const z = i * 2 + 1,
        w = i < 6 ? 5.92 : 1.92
      put(gilt, tile, i % 2 ? stone : 0x6d7b92, 2.055 * s, 0.058, z, 4.08, 1, 1.98)
      put(gilt, tile, 0x56657d, (4.12 + w / 2) * s, 0.058, z, w, 1, 1.98)
    }
  box(shell, 0x8b3038, 0, 0.069, 5.77, 4.3, 0.017, 14.7)
  for (const s of sides) {
    for (const x of [1.82, 2.04]) box(gilt, gold, s * x, 0.083, 5.77, 0.046, 0.016, 14.7)
    for (let i = 0; i < 14; i++) put(gilt, jewel, pale, s * 1.94, 0.088, i - 0.85, 0.1, 0.008, 0.22)
    for (const z of [10.8, 15.9, 21.8]) {
      const x = s * 5.2
      put(shell, drum, slate, x, 0.2, z, 0.58, 0.5, 0.58)
      put(shell, drum, stone, x, 0.7, z, 0.32, 0.89, 0.32)
      put(shell, drum, ink, x, 1.18, z, 0.57, 0.17, 0.57)
      put(glass, drum, honey, x, 1.6, z, 0.32, 0.73, 0.32)
      put(shell, crown, pine, x, 2.13, z, 0.72, 0.46, 0.72)
      put(gilt, jewel, gold, x, 2.44, z, 0.1, 0.24, 0.1)
      for (const side of sides)
        for (const end of sides)
          box(gilt, timber, x + side * 0.239, 1.6, z + end * 0.239, 0.045, 0.73, 0.045)
      post(x, z, 0.49, 2.49)
    }
  }

  // The centre stays open. The two bays are enclosed sorting rooms behind
  // lit screens, while a traveller can walk underneath the full portico.
  box(shell, timber, 0, 2.61, -6.62, 19.3, 5.27, 4.79)
  block(0, -6.62, 19.3, 4.79, 0, 5.27)
  box(shell, ink, 0, 5.09, -2, 19.48, 0.42, 14.2)
  for (const s of sides) {
    const x = s * 7.14
    box(shell, timber, x, 2.61, -1.01, 5.04, 5.16, 6.67)
    block(x, -1.01, 5.04, 6.67, 0, 5.16)
    box(shell, brick, x, 0.57, 2.36, 5.23, 0.99, 0.16)
    box(shell, red, x, 4.28, 2.36, 5.28, 1.18, 0.18)
    box(glass, honey, x, 2.47, 2.36, 4.97, 2.61, 0.12)
    for (const h of [1.12, 3.82]) box(gilt, ink, x, h, 2.45, 5.33, 0.15, 0.25)
    for (const h of [1.64, 2.93, 3.31]) box(gilt, timber, x, h, 2.447, 5.14, 0.056, 0.056)
    for (let i = -5; i <= 5; i++)
      box(gilt, timber, x + i * 0.445, 2.47, 2.45, i % 3 ? 0.048 : 0.12, 2.62, 0.09)
    for (const a of sides) {
      for (const z of [-6.14, -1]) {
        const wall = a > 0 ? 9.67 : 4.61
        if (z < -2 && a < 0) continue
        box(glass, peach, s * wall, 2.53, z, 0.091, 2.3, 4.34)
        for (let i = -4; i <= 4; i++)
          box(gilt, timber, s * (wall + a * 0.061), 2.53, z + i * 0.47, 0.09, 2.39, 0.061)
        for (const y of [1.38, 2.53, 3.68])
          box(gilt, timber, s * (wall + a * 0.061), y, z, 0.09, 0.067, 4.38)
      }
      const z = a > 0 ? 4.86 : -8.71
      for (const u of [4.94, 9.41]) {
        const X = s * u
        box(shell, red, X, 2.57, z, 0.46, 5.16, 0.46)
        box(shell, stone, X, 0.4, z, 0.75, 0.77, 0.75)
        box(shell, brass, X, 0.81, z, 0.69, 0.12, 0.69)
        box(shell, timber, X, 4.49, z, 1.1, 0.36, 0.76)
        box(gilt, brick, X, 4.77, z, 1.56, 0.23, 0.93)
        for (const face of sides) {
          span(gilt, brick, [X, 3.67, z], [X + face * 0.93, 4.84, z], 0.146)
          box(gilt, gold, X + face * 0.33, 4.47, z + 0.39, 0.12, 0.23, 0.031)
        }
        for (const h of [1, 3.89, 4.25]) box(gilt, gold, X, h, z, 0.49, 0.063, 0.49)
        post(X, z, 0.366, 5.17)
      }
    }
    for (const x of [4.57, 9.41])
      for (const z of [-5.25, -1.79, 2.27]) box(gilt, ink, s * x, 2.55, z, 0.27, 5.04, 0.28)
    for (const x of [3.11, 8.27]) {
      box(gilt, ink, s * x, 4.55, 4.97, 0.05, 0.84, 0.05)
      lantern(s * x, 3.61, 4.97, 0.99)
    }
    // Short wave-cut banners run beneath each side eave.
    for (let i = 0; i < 5; i++) {
      const X = s * (4.97 + i * 0.93)
      const h = 1.04 + 0.23 * cos((i - 2) * 0.88)
      box(shell, pine, X, 4.87 - h / 2, 5.01, 0.91, h, 0.044)
      box(gilt, gold, X, 4.95 - h, 5.038, 0.91, 0.037, 0.016)
      if (i === 2) envelope(gilt, X, 4.25, 5.05, 0.59)
    }
  }
  box(shell, timber, 0, 4.96, 4.99, 20.2, 0.36, 0.63)
  box(gilt, brass, 0, 4.97, 5.33, 19.88, 0.079, 0.06)
  for (let i = -10; i <= 10; i++) box(gilt, red, i * 0.94, 5.03, 5.6, 0.19, 0.19, 1.31)

  // Stepped collision bands follow the roofs, leaving the soffit clear.
  const roof = (y, w, d, h, ridge) => {
    canopy(low, copper, { box, span, shell, gilt }, y, w, d, h, ridge)
    for (let j = 0; j < 6; j++) {
      const v = j / 6
      block(
        0,
        -2,
        2 * (w * (1 - v) + v * ridge),
        2 * d * (1 - v),
        y - 0.25 + h * v * (0.3 + 0.7 * v),
        y + h * (v + 1 / 6) * (0.3 + 0.7 * (v + 1 / 6)),
      )
    }
  }
  roof(5.32, 12.09, 8.32, 4.36, 4.3)
  box(shell, jade, 0, 10.16, -2, 6.46, 6.14, 5.24)
  block(0, -2, 6.46, 5.24, 7.09, 13.32)
  for (const y of [8.18, 8.94]) box(shell, brass, 0, y, -2, 6.58, 0.098, 5.36)
  for (let x = -3; x <= 3; x++) box(gilt, timber, x, 8.76, -2, 0.09, 1.86, 5.33)
  for (const s of sides) {
    for (const x of [1.94, 3.06]) {
      box(shell, red, x * s, 11.22, -2, 0.32, 3.89, 5.84)
      box(glass, honey, x * s, 11.14, 1.005, 0.17, 2.19, 0.071)
    }
    box(glass, honey, s * 3.26, 11.13, -2, 0.09, 2.62, 4.42)
    for (let i = -3; i <= 3; i++) box(gilt, red, s * 3.35, 11.12, -2 + i * 0.61, 0.13, 2.8, 0.12)
    for (const y of [9.83, 11.62, 12.42]) box(gilt, timber, s * 3.35, y, -2, 0.16, 0.13, 5.31)
    box(shell, timber, 0, 11.06, -2 + s * 2.65, 6.48, 3.31, 0.13)
    box(glass, honey, 0, 11.18, -2 + s * 2.73, 5.91, 2.51, 0.069)
    for (let i = -4; i <= 4; i++)
      box(gilt, timber, i * 0.66, 11.18, -2 + s * 2.78, 0.077, 2.59, 0.06)
    box(shell, brass, 0, 12.84, -2 + s * 2.8, 7.18, 0.25, 0.66)
  }
  put(shell, coin, brass, 0, 11.19, 1, 1.51, 1.51, 0.34)
  put(shell, coin, pine, 0, 11.19, 1.19, 1.39, 1.39, 0.1)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    put(gilt, jewel, ivory, 1.21 * sin(a), 11.19 + 1.21 * cos(a), 1.25, 0.042, 0.12, 0.08, -a)
  }
  wings(shell, 0, 11.19, 1.44, 1.64)
  envelope(shell, 0, 11.19, 1.52, 1.51)
  roof(13.17, 5.42, 5.05, 3.36, 1.4)
  put(shell, drum, red, 0, 16.92, -2, 1.86, 2.47, 1.86)
  put(glass, drum, honey, 0, 18.25, -2, 1.71, 2.24, 1.71)
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5
    put(shell, drum, timber, 1.72 * sin(a), 18.16, -2 + 1.72 * cos(a), 0.106, 2.57, 0.106)
  }
  for (const y of [16.77, 17.13, 19.26]) put(shell, drum, brass, 0, y, -2, 2.07, 0.16, 2.07)
  block(0, -2, 3.6, 3.6, 15.72, 19.5)
  roof(19.34, 3.5, 3.39, 2.93, 0)
  put(shell, drum, brass, 0, 23.44, -2, 0.096, 3.72, 0.096)
  for (let i = 0; i < 3; i++)
    put(shell, drum, gold, 0, 22.55 + 0.29 * i, -2, 0.46 - 0.08 * i, 0.1, 0.46 - 0.08 * i)
  put(glass, jewel, honey, 0, 24.35, -2, 0.424, 0.78, 0.424)
  {
    block(0, -2, 0.47, 0.47, 22.11, 25.28)
    for (const s of sides) box(sign, brass, s * 0.76, -0.35, 0, 0.046, 0.76, 0.046)
    put(sign, coin, pine, 0, -0.95, 0, 0.78, 0.78, 0.18)
    wings(sign, 0, -0.95, 0.05, 1.28)
    envelope(sign, 0, -0.95, 0.22, 1.19)
    put(sign, jewel, honey, 0, -1.8, 0, 0.081, 0.22, 0.095)
  }
  // The shelves sit at the back of the open reading room. Parcels have
  // a paper fold and a wax tag. Group the loose letters by district.
  box(shell, ink, 0, 2.36, -4.18, 8.52, 4.72, 0.21)
  for (let i = 0; i <= 5; i++) box(gilt, timber, 0, 0.66 + i * 0.69, -3.9, 8.55, 0.11, 0.58)
  for (let i = -4; i <= 4; i++) box(gilt, red, i * 0.9, 2.39, -3.91, 0.062, 3.57, 0.6)
  for (let i = -4; i < 4; i++)
    for (let row = 1; row <= 4; row++) {
      if ((i + row) % 5 === 0) continue
      const x = (i + 0.5) * 0.9,
        y = 0.73 + row * 0.69
      if ((i + row) % 2 === 0) {
        box(gilt, pale, x, y + 0.203, -3.87, 0.68, 0.397, 0.42)
        box(gilt, red, x, y + 0.207, -3.87, 0.06, 0.423, 0.447)
        box(gilt, red, x, y + 0.21, -3.64, 0.685, 0.042, 0.014)
      } else
        for (let j = 0; j < (low ? 2 : 4); j++) {
          box(
            gilt,
            j % 2 ? pale : ivory,
            x + 0.047 * sin(i + j),
            y + 0.044 + 0.087 * j,
            -3.83,
            0.62,
            0.083,
            0.4,
            0,
            0.11 * cos(j + row),
          )
        }
    }
  for (const s of sides) {
    const X = s * 2.28
    box(shell, timber, X, 0.53, -2.26, 3.24, 1.03, 1.36)
    box(shell, ink, X, 1.092, -2.26, 3.39, 0.134, 1.42)
    for (const i of [-1, 0, 1]) {
      const x = X + i * 0.982
      box(gilt, red, x, 0.562, -1.569, 0.93, 0.826, 0.044)
      box(gilt, timber, x, 0.562, -1.541, 0.81, 0.706, 0.038)
      put(gilt, jewel, gold, x, 0.6, -1.5, 0.057, 0.077, 0.042)
      box(gilt, brass, x, 0.805, -1.513, 0.32, 0.127, 0.043)
      box(gilt, ivory, x, 0.805, -1.481, 0.27, 0.084, 0.011)
    }
    lantern(s * 3.72, 2.54, -2.74, 1.24)
    box(gilt, brass, s * 3.72, 3.99, -2.74, 0.027, 1.63, 0.027)
    for (let j = 0; j < 6; j++)
      box(
        gilt,
        j % 2 ? ivory : pale,
        X,
        1.18 + j * 0.037,
        -2.08,
        0.61,
        0.035,
        0.392,
        0,
        0.31 * sin(j * 4),
      )
    box(gilt, brick, X, 1.27, -2.08, 0.069, 0.251, 0.54)
    put(gilt, drum, ink, X + s * 0.62, 1.276, -1.951, 0.111, 0.235, 0.111)
    put(gilt, jewel, ivory, X + s * 0.714, 1.6, -1.951, 0.084, 0.414, 0.031, -s * 0.38)
  }
  block(0, -2.28, 7.89, 1.45, 0, 1.23)
  // The curved red letter box echoes the roof and the suspended crest.
  // A lit seal uses a small additive halo rather than a moving point light.
  box(shell, brass, 0, 0.2, -2, 1.58, 0.31, 1.29)
  box(shell, red, 0, 1.02, -2, 1.31, 1.43, 1.16)
  box(gilt, brick, 0, 1.01, -1.405, 1.15, 1.28, 0.055)
  for (const side of sides) box(gilt, gold, side * 0.615, 1.02, -1.391, 0.063, 1.44, 0.071)
  for (const y of [0.34, 1.66]) box(gilt, gold, 0, y, -2, 1.44, 0.095, 1.31)
  put(shell, arch, red, 0, 1.698, -2, 0.663, 0.531, 1.176)
  put(gilt, arch, brass, 0, 1.698, -1.375, 0.691, 0.561, 0.052)
  put(gilt, arch, pine, 0, 1.7, -1.335, 0.615, 0.501, 0.051)
  box(gilt, brass, 0, 1.431, -1.36, 1.03, 0.249, 0.061)
  box(gilt, ink, 0, 1.434, -1.31, 0.864, 0.117, 0.05)
  box(gilt, gold, 0, 1.57, -1.282, 1.06, 0.035, 0.26)
  put(gilt, coin, pine, 0, 0.875, -1.36, 0.417, 0.417, 0.052)
  put(gilt, coin, brass, 0, 0.875, -1.308, 0.372, 0.372, 0.041)
  envelope(gilt, 0, 0.883, -1.259, 0.573)
  put(seal, jewel, 0x82fff4, 0, 0.849, -1.201, 0.076, 0.109, 0.04)
  wings(gilt, 0, 1.887, -1.303, 0.366)
  put(seal, jewel, 0x97fff8, 0, 1.918, -1.231, 0.142, 0.272, 0.084)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    put(
      seal,
      jewel,
      0xfbd883,
      0.401 * sin(a),
      0.875 + 0.401 * cos(a),
      -1.303,
      0.02,
      0.041,
      0.019,
      -a,
    )
  }
  block(0, -2, 1.41, 1.45, 0, 2.29)
  const maples = garden(low, clock, { put, gilt, post })
  return { shell, gilt, glass, seal, sign, copper, solids, lintels, maples }
}

// One shaded finish across the timber, stone and copper details. Use local
// coordinates for grain and lamplight so traversal never needs shadow maps.
function joinery(texture, dusk, wake) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain: { value: texture }, dusk, wake })
    shader.vertexShader =
      'varying vec3 localPost;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPost=position;',
      )
    shader.fragmentShader =
      'varying vec3 localPost; uniform sampler2D grain; uniform float dusk,wake;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 p = localPost;
        vec2 uv = p.xz + p.y*vec2(.36,-.79);
        vec2 fleck = texture2D(grain, uv*.29).rg;
        float t = .68+.38*fleck.x+.29*fleck.y;
        vec3 q = vec3(abs(p.x),p.yz);
        float inside = (1.-smoothstep(4.,5.,p.y)) * (1. - smoothstep(3.7,5.6,p.z));
        vec3 lamp=q-vec3(3.11,3.61,4.97);
        vec3 approach=q-vec3(5.2,1.6,15.9);
        approach.z-=clamp(floor(approach.z/5.5+.5),-1.,1.)*5.5;
        vec3 reader=q-vec3(3.72,2.54,-2.74);
        vec3 desk=q-vec3(.0,1.5,-1.23);
        vec3 light=vec3(1.,.535,.193)*(1.95/(.92+dot(lamp,lamp))+3.42/(.92+dot(reader,reader)));
        light+=vec3(.24,.78,.81)*wake/(.4+dot(desk,desk));
        light+=vec3(4.3,2.1,.62)*dusk/(1.+dot(approach,approach));
        float pool = dusk*(1.-smoothstep(.08,.21,p.y))*exp(-.74*dot(approach.xz,approach.xz));
        light+=vec3(5.7,2.52,.58)*pool;
        // Baked contact marks keep the porch posts grounded beyond the
        // range of ordinary shadow maps.
        vec2 foot=vec2(min(abs(q.x-4.94),abs(q.x-9.41)),q.z-4.86);
        float occlusion=.63*exp(-1.88*dot(foot,foot))+.63*exp(-2.17*dot(approach.xz,approach.xz));
        t*=1.-occlusion*(1.-smoothstep(.12,.58,p.y));
        outgoingLight=t*((1.-.36*inside)*outgoingLight+diffuseColor.rgb*(.14+light*(.68+.62*dusk)));
        #include <opaque_fragment>
      `,
      )
  }
  return material
}

// One brief dispatch when a visitor stamps the letter. The birds split
// around the reader and stay below the sign until they clear the porch.
function dispatch(group) {
  const vertices = [],
    colors = []
  const fold = (color, ...points) => {
    const c = new T.Color(color)
    for (const point of points) {
      vertices.push(...point)
      colors.push(c.r, c.g, c.b)
    }
  }
  const nose = [0, 0, 0.47],
    keel = [0, -0.13, -0.19],
    tail = [0, 0.09, -0.58]
  for (const side of sides) {
    const hinge = [0.13 * side, 0.07, -0.14],
      tip = [0.64 * side, 0.29, -0.42]
    fold(0x79e6d1, nose, keel, hinge)
    fold(0xffd487, keel, tail, hinge)
    fold(0xfffcdf, nose, tip, hinge)
    fold(0x92fbff, tip, [0.32 * side, 0.13, -0.48], hinge)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mail = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  mail.color.setScalar(1.55)
  const birds = new T.InstancedMesh(g, mail, 4)
  birds.name = 'Dawnwing · letters'
  birds.boundingSphere = new T.Sphere(new T.Vector3(0, 14, 9), 24)
  birds.visible = false
  group.add(birds)
  const pose = new T.Object3D()
  return function fly(age) {
    birds.visible = age >= 0 && age < 6.5
    if (!birds.visible) return
    for (let i = 0; i < 4; i++) {
      const t = Math.max(0, age - i * 0.33)
      const side = i % 2 ? 1 : -1
      const ascent = Math.max(0, t - 2.2)
      const turn = 1 - Math.exp(-4 * t)
      pose.position.set(
        side * (1.78 * turn + 0.82 * ascent ** 2),
        1.92 + 0.33 * turn + 0.11 * sin(t * 8) + 2.12 * ascent ** 2,
        -1.16 + 3.64 * t,
      )
      pose.rotation.set(
        -Math.atan(ascent),
        side * (0.14 + 0.25 * ascent),
        side * sin(t * 8) * 0.28,
        'YXZ',
      )
      pose.scale.setScalar(
        T.MathUtils.smoothstep(t, 0, 0.61) * (1 - T.MathUtils.smoothstep(t, 4.72, 5.5)),
      )
      pose.updateMatrix()
      birds.setMatrixAt(i, pose.matrix)
    }
    birds.instanceMatrix.needsUpdate = true
  }
}

export function sunpost(site, low, texture, glow) {
  const group = new T.Group()
  group.name = 'Dawnwing Post'
  group.position.set(site.x, site.y, site.z)
  const clock = { value: 0 }
  const model = build(site, low, clock)
  const dusk = { value: 0 },
    wake = { value: 0 }
  function mesh(name, parts, material, uv = false) {
    const m = new T.Mesh(assembleStatic(parts, uv), material)
    m.name = 'Dawnwing · ' + name
    group.add(m)
    return m
  }
  const wood = joinery(texture, dusk, wake)
  const light = new T.MeshBasicMaterial({ vertexColors: true })
  mesh('station', model.shell, wood)
  mesh('roofs', model.copper, verdigris(texture), true)
  // The postage seal and lanterns share a pass. Mark the final vertices
  // once, so only the seal responds to the delivery.
  const intensity = { value: 0.41 }
  const panes = mesh('lanterns', [...model.glass, ...model.seal], light).geometry
  const stamps = new Uint8Array(panes.attributes.position.count)
  stamps.fill(
    1,
    model.glass.reduce((n, p) => n + p.g.attributes.position.count, 0),
  )
  panes.setAttribute('stamp', new T.BufferAttribute(stamps, 1))
  light.onBeforeCompile = (shader) => {
    shader.uniforms.intensity = intensity
    shader.vertexShader =
      'attribute float stamp; uniform float intensity;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvColor.rgb*=mix(1.,intensity,stamp);',
      )
  }
  group.add(model.maples)
  const detail = mesh('joinery', model.gilt, wood)
  const sign = mesh('sign', model.sign, new T.MeshBasicMaterial({ vertexColors: true }))
  sign.position.set(0, 4.85, 5.17)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      color: 0x73f8ff,
      map: glow ?? null,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  halo.position.set(0, 1.91, -1.09)
  halo.name = 'Dawnwing · halo'
  group.add(halo)
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const fly = dispatch(group)
  let stamped, launched
  function update(time, eye, twilight = 0, lit) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    if (lit && stamped === false && motion && d2 < 64 ** 2) launched = time
    if (!lit || d2 > 80 ** 2) launched = undefined
    stamped = lit
    group.visible = d2 < (group.visible ? 493 : 479) ** 2
    if (!group.visible) return
    fly(launched === undefined ? -1 : time - launched)
    detail.visible = sign.visible = d2 < (low ? 112 : 156) ** 2
    model.maples.visible = detail.visible
    halo.visible = !!lit && d2 < 64 ** 2
    dusk.value = twilight
    light.color.setScalar(0.96 + twilight * 0.79)
    if (!detail.visible) return
    const t = (clock.value = motion ? time : 0)
    wake.value = lit ? 1 : 0
    sign.rotation.x = 0.093 * sin(t * 1.61) + 0.031 * sin(t * 2.81)
    intensity.value = (lit ? 1.74 + 0.22 * sin(t * 2.62) : 0.41) / light.color.r
    if (halo.visible) {
      halo.scale.setScalar(1.33 + 0.15 * sin(t * 2.62))
      halo.material.opacity = 0.48 + 0.09 * sin(t * 2.62)
    }
  }
  update(0, site)
  return { group, solids: model.solids, lintels: model.lintels, update }
}
