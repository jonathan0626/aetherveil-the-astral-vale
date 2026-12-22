import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import {
  dressStone,
  glass,
  limestone,
  paving,
  pennant,
  softLight,
  windRose,
} from './causeway-finishes.js'
import { surface } from './valley.js'
import { erosion, weather } from './causeway-weather.js'

const tau = 2 * Math.PI
const deck = (z) => surface(0, z)
const sides = [-1, 1]
const stone = 0xb1a69a,
  light = 0xdacbb3,
  slate = 0x716d79,
  dark = 0x484253
const metal = 0x473f47,
  brass = 0xc69756,
  gilt = 0xf6d08a
const north = -60,
  span = 19
const station = (i) => north + span * i

// A single batch for each shared finish, including the stone voussoirs,
// railing tracery, gilded metalwork and glass of all eighteen lamps.
function workshop(scene, patina) {
  const unit = new T.BoxGeometry()
  const rod = new T.CylinderGeometry(1, 1, 1, 5, 1, true)
  const up = new T.Vector3(0, 1, 0)
  const masonry = [],
    bronze = [],
    panes = [],
    arches = []
  function put(batch, g, color, x, y, z, w = 1, h = 1, d = 1, q = new T.Quaternion()) {
    batch.push({
      g,
      color: new T.Color(color),
      matrix: new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d)),
    })
  }
  function block(batch, color, x, y, z, w, h, d, slope = false) {
    const q = new T.Quaternion()
    if (slope) q.setFromAxisAngle(new T.Vector3(1, 0, 0), Math.atan(1 / 38))
    put(batch, unit, color, x, y, z, w, h, d, q)
  }
  function join(color, radius, a, b) {
    const axis = b.clone().sub(a)
    const mid = a.clone().lerp(b, 0.5)
    const length = axis.length()
    const rotation = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
    put(bronze, rod, color, mid.x, mid.y, mid.z, radius, length, radius, rotation)
  }
  function finish() {
    const wall = weather(
      new T.MeshLambertMaterial({
        map: limestone(),
        vertexColors: true,
        side: T.DoubleSide,
      }),
      patina,
      'masonry',
    )
    function bake(batch, mat, textured = false) {
      const mesh = new T.Mesh(assembleStatic(batch, textured), mat)
      if (mat === wall) dressStone(mesh.geometry, batch)
      mesh.castShadow = mesh.receiveShadow = batch !== panes
      scene.add(mesh)
    }
    bake(masonry, wall)
    bake(arches, wall)
    bake(
      bronze,
      weather(
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.36,
          metalness: 0.38,
        }),
        patina,
        'brass',
      ),
    )
    bake(panes, glass(), true)
  }
  return { put, block, join, finish, masonry, bronze, arches, panes }
}

function road(scene, low, patina) {
  const g = new T.BufferGeometry()
  const positions = [],
    uv = []
  for (const z of [100, 54, north]) {
    for (const side of sides) {
      positions.push(side * 4.58, deck(z), z)
      uv.push((side + 1) / 2, ((100 - z) * 18) / 160)
    }
  }
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5])
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, weather(paving(low), patina, 'road'))
  mesh.receiveShadow = true
  const inlay = new T.Mesh(new T.CircleGeometry(2.18, 64), weather(windRose(), patina, 'rose'))
  inlay.position.set(0, 5.002, 71)
  inlay.rotation.x = -Math.PI / 2
  inlay.receiveShadow = true
  scene.add(mesh, inlay)
}

// A six-bay vault with a sloping crown and carved, projecting arch stones.
// All points are samples of the same ellipse, avoiding seams at the springers.
function viaduct(shop, low) {
  const { block, masonry, bronze, arches } = shop
  const arch = new T.PlaneGeometry()
  function quad(color, a, b, c, d) {
    const g = arch.clone()
    const pos = g.attributes.position
    for (const [i, p] of [a, b, d, c].entries()) pos.setXYZ(i, ...p)
    g.computeVertexNormals()
    arches.push({ g, color: new T.Color(color) })
  }
  block(masonry, slate, 0, 6.18, -3, 9.16, 0.62, 114.03, true)
  for (let i = 0; i < 7; i++) {
    const z = station(i)
    block(masonry, stone, 0, (deck(z) - 2) / 2, z, 8.2, deck(z) + 1, 2.525)
    for (const sign of sides) {
      const x = sign * 4.25
      const h = deck(z)
      block(masonry, slate, x, h * 0.5 - 1, z, 1.75, h + 1.6, 2.18)
      block(masonry, stone, x, h * 0.5 - 0.7, z, 2.1, h - 0.5, 1.34)
      for (const y of [0.35, 1.02, h - 1.63, h - 0.79]) {
        block(masonry, light, x, y, z, 2.25, 0.22, 2.25)
        block(bronze, brass, x, y + 0.15, z, 2.17, 0.06, 2.21)
      }
      block(masonry, light, x, h - 0.42, z, 1.85, 0.65, 1.72)
    }
  }
  const steps = low ? 14 : 22
  for (let i = 0; i < 6; i++) {
    const mid = station(i) + span / 2
    const point = (x, k, edge = 0) => {
      const a = (k * Math.PI) / steps
      const z = mid + Math.cos(a) * (8.24 + edge)
      return [x, 1.25 + (deck(z) - 2.81 + edge) * Math.sin(a), z]
    }
    for (let j = 0; j < steps; j++) {
      quad(dark, point(-4.1, j), point(-4.1, j + 1), point(4.1, j + 1), point(4.1, j))
      for (const s of sides) {
        const x = s * 4.1,
          face = s * 4.35
        const a = point(x, j),
          b = point(x, j + 1)
        quad(slate, a, b, [x, deck(b[2]) - 0.5, b[2]], [x, deck(a[2]) - 0.5, a[2]])
        quad(dark, a, b, point(face, j + 1), point(face, j))
        const c = point(face, j, 0.65),
          d = point(face, j + 1, 0.65)
        quad(j % 2 ? stone : light, point(face, j), point(face, j + 1), d, c)
        quad(light, c, d, point(x, j + 1, 0.65), point(x, j, 0.65))
      }
    }
    for (const s of sides) {
      const x = s * 4.37,
        h = deck(mid)
      const trim = (color, y, w, b) => block(masonry, color, x, h + y, mid, w, b, span, true)
      trim(light, -0.55, 0.71, 0.18)
      trim(stone, 0.07, 0.56, 0.22)
      trim(slate, 0.19, 0.44, 0.15)
      trim(stone, 0.91, 0.39, 0.16)
      trim(light, 1.01, 0.49, 0.1)
      block(bronze, brass, x, h + 0.82, mid, 0.35, 0.052, span, true)
      for (let post = 1; post < 16; post++) {
        const z = station(i) + (span * post) / 16
        block(masonry, stone, x, deck(z) + 0.54, z, 0.245, 0.6, 0.22)
        block(masonry, light, x, deck(z) + 0.75, z, 0.29, 0.18, 0.32)
      }
      // Open diamonds allow sightlines down to the water.
      for (let k = 0; k < 16; k++) {
        const z = station(i) + (span * (k + 0.5)) / 16
        const center = new T.Vector3(x, deck(z) + 0.54, z)
        for (const left of sides)
          for (const top of sides) {
            shop.join(
              brass,
              0.028,
              new T.Vector3(x, center.y + top * 0.28, z),
              new T.Vector3(x, center.y, z + left * 0.46),
            )
          }
      }
    }
  }
}

function lathe(profile, n = 8) {
  return new T.LatheGeometry(
    profile.map(([h, r]) => new T.Vector2(r, h)),
    n,
  )
}

function lampWorks(shop, low) {
  const { put, masonry, bronze, panes, join } = shop
  const base = lathe(
    [
      [-0.38, 0.68],
      [0.14, 0.68],
      [0.22, 0.57],
      [0.31, 0.57],
      [0.4, 0.48],
      [1, 0.44],
      [1.09, 0.56],
      [1.17, 0.56],
      [1.25, 0.37],
      [1.25, 0],
    ],
    12,
  )
  const post = lathe(
    [
      [1.15, 0.32],
      [1.38, 0.32],
      [1.48, 0.21],
      [1.92, 0.13],
      [2.09, 0.22],
      [2.36, 0.49],
      [2.42, 0.49],
      [2.5, 0.36],
    ],
    12,
  )
  const roof = lathe(
    [
      [3.37, 0.48],
      [3.46, 0.62],
      [3.52, 0.63],
      [3.59, 0.49],
      [3.96, 0.15],
      [4.12, 0.12],
      [4.58, 0.001],
    ],
    6,
  )
  const lens = new T.CylinderGeometry(0.48, 0.36, 0.91, 6, 1, true)
  const band = new T.CylinderGeometry(1, 1, 1, 12)
  const cap = new T.CylinderGeometry(1, 1, 1, 6)
  const gem = new T.OctahedronGeometry(1)
  return function lamp(x, z, s) {
    const y = deck(z)
    const center = (g, batch, color) => put(batch, g, color, x, y, z, s, s, s)
    center(base, masonry, stone)
    center(post, bronze, metal)
    center(roof, bronze, metal)
    put(panes, lens, 0xffffff, x, y + 2.94 * s, z, s, s, s)
    for (const [h, r, d] of [
      [0.28, 0.59, 0.06],
      [1.04, 0.54, 0.045],
      [1.21, 0.49, 0.05],
      [1.48, 0.245, 0.068],
      [1.99, 0.209, 0.049],
      [2.36, 0.51, 0.076],
      [2.48, 0.42, 0.065],
      [3.48, 0.65, 0.072],
      [4, 0.17, 0.09],
    ]) {
      put(bronze, h >= 3 ? cap : band, brass, x, y + h * s, z, r * s, d * s, r * s)
    }
    put(bronze, gem, gilt, x, y + 4.16 * s, z, 0.12 * s, 0.19 * s, 0.12 * s)
    for (let i = 0; i < 6; i++) {
      const u = Math.sin((i * tau) / 6) * s,
        v = Math.cos((i * tau) / 6) * s
      const p = (h, r) => new T.Vector3(x + u * r, y + h * s, z + v * r)
      join(metal, 0.042 * s, p(2.47, 0.36), p(3.45, 0.48))
      join(brass, 0.023 * s, p(3.52, 0.615), p(3.99, 0.15))
      if (s < 1 && low) continue
      join(brass, 0.016 * s, p(0.34, 0.55), p(1, 0.46))
      const jewel = p(0.71, 0.47)
      put(bronze, gem, gilt, jewel.x, jewel.y, jewel.z, 0.07 * s, 0.14 * s, 0.07 * s)
      join(brass, 0.035 * s, p(1.55, 0.18), p(2.1, 0.55))
      join(brass, 0.032 * s, p(2.1, 0.55), p(2.37, 0.49))
      const tip = p(2.26, 0.54)
      put(bronze, gem, gilt, tip.x, tip.y, tip.z, 0.055 * s, 0.22 * s, 0.055 * s)
    }
    return { x, y: y + 2.94 * s, z, scale: s }
  }
}

function halos(scene, lamps) {
  const glow = softLight()
  const planes = [],
    puddles = []
  const color = new T.Color(0xffac4d)
  for (const { x, y, z, scale } of lamps) {
    const g = new T.PlaneGeometry()
    const attr = g.attributes.position
    for (let i = 0; i < 4; i++) attr.setXYZ(i, x, y, z)
    planes.push({ g })
    // The optical material lights the paving. Extend the warm falloff over
    // the grass outside the two lanterns at either end of the approach.
    if (z <= 54) continue
    const w = scale * 3.9
    const ground = new T.PlaneGeometry(w, w * 2)
    const p = ground.attributes.position
    const uv = ground.attributes.uv
    for (let i = 0; i < 4; i++) {
      const a = z + p.getY(i)
      const side = Math.sign(x)
      p.setXYZ(i, side * (4.58 + w / 2) + p.getX(i), 4.978, a)
      uv.setX(i, side > 0 ? 0.5 + uv.getX(i) / 2 : uv.getX(i) / 2)
    }
    puddles.push({ g: ground })
  }
  function haze(parts, strength) {
    const mesh = new T.Mesh(
      assembleStatic(parts, true),
      new T.MeshBasicMaterial({
        color,
        map: glow,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: strength,
        side: T.DoubleSide,
      }),
    )
    mesh.material.forceSinglePass = true
    scene.add(mesh)
    return mesh.material
  }
  haze(puddles, 0.164)
  const aura = haze(planes, 0.64)
  aura.onBeforeCompile = (shader) => {
    // Expand each halo in camera space, all in one draw call.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = modelViewMatrix * vec4(transformed,1.0);
      mvPosition.xy += (uv-.5)*4.15;
      mvPosition.z += .56;
      gl_Position = projectionMatrix*mvPosition;`,
    )
  }
  return (t) => {
    aura.opacity = 0.37 + 0.026 * Math.sin(t * 3) + 0.018 * Math.cos(t * 6.1)
  }
}

function standards(shop, scene, solids) {
  const cloth = pennant()
  const flags = []
  for (const s of sides) {
    const x = 5.2 * s,
      z = 63
    const point = (dx, y) => new T.Vector3(x + s * dx, 5 + y, z)
    const foot = lathe([
      [-0.33, 0.43],
      [0.1, 0.43],
      [0.18, 0.35],
      [0.89, 0.24],
      [0.98, 0.34],
      [1.09, 0.34],
      [1.09, 0],
    ])
    shop.put(shop.masonry, foot, stone, x, 5, z)
    shop.join(metal, 0.083, point(0, 1), point(0, 7.45))
    shop.join(brass, 0.045, point(-0.17, 6.92), point(2.41, 6.92))
    shop.join(gilt, 0.03, point(0, 7.42), point(2.32, 6.92))
    for (const [dx, h] of [
      [0, 7.61],
      [2.34, 6.92],
    ]) {
      shop.put(
        shop.bronze,
        new T.OctahedronGeometry(1),
        gilt,
        x + s * dx,
        5 + h,
        z,
        0.14,
        0.37,
        0.14,
      )
    }
    solids.push({ x, z, r: 0.38, top: 12.9 })
    const g = new T.PlaneGeometry(2, 4.2, 12, 20)
    const mesh = new T.Mesh(g, cloth)
    mesh.position.set(x + s * 1.25, 9.82, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    flags.push(g)
  }
  return (t) => {
    for (const g of flags) {
      const { position, uv } = g.attributes
      for (let i = 0; i < position.count; i++) {
        const x = uv.getX(i),
          v = 1 - uv.getY(i)
        const wave = Math.sin(x * 9 - v * 4 + t * 1.9)
        position.setXYZ(
          i,
          2 * x - 1 + 0.22 * v * v,
          2.1 - 4.2 * v + v ** 6 * (Math.abs(x - 0.5) * 1.42 + 0.066 * wave),
          v * (0.23 * wave + 0.065 * Math.cos(18 * x + t * 3) + v * 0.42),
        )
      }
      position.needsUpdate = true
      g.computeVertexNormals()
    }
  }
}

export function createCauseway(scene, { low = false } = {}) {
  const patina = erosion()
  const shop = workshop(scene, patina)
  const solids = []
  road(scene, low, patina)
  viaduct(shop, low)
  const lamp = lampWorks(shop, low)
  const lights = []
  for (const s of sides) {
    const row = [...Array.from({ length: 7 }, (_, i) => station(i)), 71, 95]
    for (const z of row) {
      const x = 4.34 * s
      const scale = z === 71 ? 1.1 : z <= 54 && z > -60 ? 0.78 : 0.92
      lights.push(lamp(x, z, scale))
      solids.push({ x, z, r: 0.62 * scale, top: deck(z) + 4.58 * scale })
    }
  }
  const wave = standards(shop, scene, solids)
  const flicker = halos(scene, lights)
  shop.finish()
  return {
    solids,
    update(t) {
      wave(t)
      flicker(t)
    },
  }
}
