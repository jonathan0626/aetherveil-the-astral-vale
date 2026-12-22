import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'
import { geometry } from './forest-shapes.js'
import { foliage } from './forest.js'
import { blossomPlate, crownPlate, meadowPlate } from './forest-paint.js'

const tau = 2 * Math.PI
const point = (x, y, z) => new T.Vector3(x, y, z)

// Fine luminous gills below the brim and scattered spots on the cap.
function luminescence(rand) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')
  const wash = g.createLinearGradient(0, 0, 0, 128)
  for (const [k, color] of [
    [0, '#808080'],
    [0.4, '#363636'],
    [0.54, '#ffffff'],
    [1, '#959595'],
  ])
    wash.addColorStop(k, color)
  g.fillStyle = wash
  g.fillRect(0, 0, 256, 128)
  g.fillStyle = '#f8faff'
  for (let i = 0; i < 45; i++) {
    g.beginPath()
    g.ellipse(rand() * 256, rand() * 59 + 4, 1.9 * rand() + 0.8, 2.5 * rand() + 0.55, 0, 0, tau)
    g.fill()
  }
  for (let i = 0; i < 64; i++) g.fillRect(4 * i, 72, 1.27, 56)
  const color = new T.CanvasTexture(c)
  const mat = new T.MeshBasicMaterial({ map: color, vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb *= 1.48; diffuseColor.rgb += .68*pow(sampledDiffuseColor.r,8.);',
    )
  }
  return mat
}

function colony(group, texture, low, { add, solid }) {
  const rand = prng(1135)
  const mushrooms = [],
    glows = [],
    tints = []
  const cap = new T.LatheGeometry(
    [
      [0, 0.21],
      [0.42, 0.09],
      [0.83, -0.06],
      [1, -0.083],
      [0.92, 0.098],
      [0.64, 0.46],
      [0.32, 0.6],
      [0, 0.66],
    ].map(([x, y]) => new T.Vector2(x, y)),
    low ? 10 : 17,
  )
  const stem = new T.LatheGeometry(
    [
      [0.245, -0.26],
      [0.19, 0.12],
      [0.115, 0.61],
      [0.083, 0.86],
      [0.21, 1.14],
    ].map(([x, y]) => new T.Vector2(x, y)),
    7,
  )
  const pale = [0x51f6fc, 0xbd82ff, 0xff6fbe, 0x78afff, 0xff9251]
  function mushroom(x, z, h, i) {
    const hue = pale[i % pale.length]
    const w = h * (0.33 + rand() * 0.26)
    add(mushrooms, stem, 0x65899c, x, 0, z, h, h, h)
    add(
      mushrooms,
      cap,
      hue,
      x,
      h,
      z,
      w,
      w,
      w,
      (rand() - 0.5) * 0.32,
      rand() * tau,
      (rand() - 0.5) * 0.42,
    )
    if (h > 1.12) solid(x, z, h * 0.14, h + 0.5 * w)
    if (h > 0.52) {
      glows.push(x, h * 0.93, z)
      const color = new T.Color(hue)
      tints.push(color.r, color.g, color.b)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (3.64 + 0.26 * rand()),
        z = -14.74 + i * 2.2
      mushroom(x, z, 1.05 + rand() * 1.43, i + (s > 0 ? 0 : 2))
      for (let j = 0; j < (low ? 2 : 4); j++) {
        mushroom(x + rand() * 1.64 - 0.82, z + rand() * 1.75 - 0.86, 0.41 + rand() * 0.72, i + j)
      }
    }
    for (let i = 0; i < 7; i++)
      mushroom(s * (3.7 + 9 * rand()), 9 + rand() * 3, 0.32 + rand() * 0.91, i)
  }
  group.add(new T.Mesh(assembleStatic(mushrooms, true), luminescence(rand)))
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(glows, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const glow = new T.Points(
    geo,
    new T.PointsMaterial({
      vertexColors: true,
      map: texture,
      size: 2.74,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  group.add(glow)
}

export function undergrowth(group, texture, low, time, crowns, parts) {
  const random = prng(6284)
  const leaves = geometry(),
    vines = geometry(),
    meadow = geometry()
  const seeds = []
  function tassels(p, angle, h) {
    for (let j = 0; j < 3; j++) {
      const a = angle + j * 0.95
      vines.spray(p, a, 0.26, -h * (0.61 + random() * 0.52), 1.67, 1.09)
    }
    seeds.push(p.x, p.y - h * 0.8, p.z)
  }
  for (const [x, y, z, w] of crowns) {
    const root = point(x, y, z)
    for (let j = 0; j < (low ? 8 : 14); j++) {
      const angle = 2.4 * j
      const d = w * (0.61 + 0.61 * random())
      leaves.spray(root, angle, d, 0.4 + random() * 1.46, 2.91, 0.94 + random() * 0.6)
      leaves.spray(root, angle, d, -1.15, 2.17, 0.93)
    }
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      const b = point(x + Math.cos(a) * w * 0.86, y + 0.12, z + Math.sin(a) * w * 0.86)
      tassels(b, a, Math.min(y, 0.6 + random() * 3.77))
    }
  }
  // Ferns on both banks leave a clear approach to the stepping stones.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = side * (4.28 + 0.18 * i),
        y = 3.1 + random() * 2.2
      const p = point(x, y, -4.35 + random() * 0.25)
      for (let j = 0; j < 6; j++) leaves.spray(p, j * 1.3, 0.89, 0.8 * random(), 1.23, 1.14)
      tassels(p, random() * tau, 1.11 + 2.15 * random())
    }
    for (let i = 0; i < 43; i++) {
      const x = side * (2.26 + random() * 2.38)
      const p = point(x, 0, -6.4 - 10.2 * random())
      for (let j = 0; j < 4; j++) leaves.spray(p, j * 1.48, 0.71, 0.6 * random(), 0.95, 1.14)
      meadow.spray(p, random() * tau, 0.19, 0.36 + random() * 0.37, 0.78, 1.17)
    }
  }
  for (let i = 0; i < 23; i++) {
    const p = point((random() - 0.5) * 8.3, 0, -15.7 - random() * 0.64)
    for (let j = 0; j < 4; j++) leaves.spray(p, j * 1.48, 0.92, 0.29 + random() * 0.92, 1.33, 1.17)
    meadow.spray(p, random() * tau, 0.19, 0.48 + random() * 0.64, 0.98, 1.24)
  }
  for (let i = 0; i < (low ? 370 : 680); i++) {
    const a = random() * tau,
      d = 1.04 + 0.62 * random()
    const x = 13.6 * d * Math.sin(a),
      z = 9.25 * d * Math.cos(a) - 1.4
    if (z < 0 || Math.abs(x) < 2.17) continue
    const base = point(x, -0.082, z)
    for (let j = 0; j < 3; j++)
      meadow.spray(base, a + j * 2.1, 0.23, 0.34 + random() * 0.47, 1.26, 1.03)
    if (i % 2 === 0)
      for (let j = 0; j < 4; j++)
        leaves.spray(base, j * 1.51, 0.81, 0.47 + random() * 0.63, 1.21, 1.3)
  }
  for (let i = 0; i < 27; i++) {
    const x = (random() - 0.5) * 10.4,
      z = -10.1 - random() * 5
    tassels(point(x, 5.53, z), random() * tau, 1.04 + random() * 1.1)
  }
  for (const [shape, plate, tint, glow] of [
    [leaves, crownPlate(random, low), 0x6cb566, 0.135],
    [vines, blossomPlate(random), 0x75ce89, 0.26],
    [meadow, meadowPlate(random, true), 0xcbe6ff, 0.28],
  ]) {
    const m = foliage(plate, time, glow)
    m.color.set(tint)
    const mesh = new T.InstancedMesh(shape.finish(), m, 1)
    mesh.castShadow = shape === leaves
    mesh.receiveShadow = true
    group.add(mesh)
  }
  colony(group, texture, low, parts)
  const bugs = seeds.length / 3
  for (let i = 0; i < (low ? 86 : 196); i++)
    seeds.push((random() - 0.5) * 23, 0.3 + random() * 4.5, random() * 30 - 16)
  const positions = new T.Float32BufferAttribute(seeds, 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', positions)
  const material = new T.PointsMaterial({
    map: texture,
    color: 0xffda71,
    size: 0.32,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  group.add(new T.Points(geo, material))
  return (t) => {
    for (let i = bugs; i < positions.count; i++) {
      positions.setXYZ(
        i,
        seeds[i * 3] + 0.54 * Math.sin(t * 0.51 + i),
        seeds[i * 3 + 1] + 0.37 * Math.cos(t * 1.46 + i),
        seeds[i * 3 + 2] + 0.45 * Math.sin(t * 0.85 - i),
      )
    }
    positions.needsUpdate = true
  }
}
