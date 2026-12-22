import * as T from 'three'
import { prng, heightAt } from './valley.js'
import { geometry } from './forest-shapes.js'
import { foliage } from './forest.js'
import { barkPlate, blossomPlate, crownPlate, meadowPlate } from './forest-paint.js'

const tau = 2 * Math.PI
const vec = (x, y, z) => new T.Vector3(x, y, z)
const offset = (p, a, r, h) => vec(p.x + Math.cos(a) * r, p.y + h, p.z + Math.sin(a) * r)

// The old wisteria and the drifting islands share the forest's cutout plates
// and wind. Each spray gets its own tint without a separate draw call.
function sprays() {
  const sheet = geometry()
  const colors = []
  return {
    add(tint, ...args) {
      sheet.spray(...args)
      colors.push(tint)
    },
    finish() {
      const mesh = sheet.finish()
      const c = new T.Color()
      const rgb = mesh.attributes.color
      for (let i = 0; i < rgb.count; i++) {
        c.set(colors[i >> 2]).multiplyScalar(rgb.getX(i))
        rgb.setXYZ(i, c.r, c.g, c.b)
      }
      return mesh
    },
  }
}

export function hangingGardens(scene, texture, low, grove, islands) {
  const random = prng(6113)
  const time = { value: 0 }
  const trunk = geometry(),
    leaves = sprays(),
    flowers = sprays(),
    meadow = sprays()
  const color = [0xb99aff, 0xffbedb, 0xd697fb, 0xab89f6, 0xefa7e5, 0xf2d2ff]
  const origin = vec(grove.x, grove.y, grove.z - 6)
  const knot = (x, y, z) => origin.clone().add(vec(x, y, z))
  const spine = [
    knot(0, -1.7, 0),
    knot(0, 0.65, 0),
    knot(-0.5, 2.5, -0.1),
    knot(0.21, 5, -0.34),
    knot(0.64, 6.2, -0.24),
    knot(-0.71, 8.5, 0.05),
    knot(-0.43, 10.7, 0.54),
    knot(1.04, 13.3, -0.35),
    knot(0.31, 16.6, -0.81),
    knot(-0.1, 18, -1.5),
  ]
  trunk.trunk(spine, [2.7, 1.94, 1.39, 1.1, 1.07, 0.97, 0.64, 0.53, 0.28, 0.045], 16)
  // Raised roots continue up the twisted bole, tapering into its bark.
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    const run = 4.2 + random() * 3.6
    const path = [
      offset(origin, a, run, -0.48),
      offset(origin, a + 0.11, run * 0.77, 0.04),
      offset(origin, a - 0.1, 2.5, 0.27),
      offset(origin, a, 1.66, 0.91),
      offset(spine[2], a + 0.41, 1.2, 0),
      offset(spine[3], a + 0.91, 0.88, 0),
      offset(spine[4], a + 1.23, 0.77, 0),
      offset(spine[5], a + 1.65, 0.67, 0),
    ]
    trunk.trunk(path, [0.06, 0.24, 0.46, 0.63, 0.5, 0.36, 0.24, 0.1], low ? 6 : 9)
  }

  // The broad lower limbs carry long curtains of lilac flowers. Upper limbs
  // stand upright and brighten towards the skyline.
  for (let i = 0; i < 18; i++) {
    const a = 2.399 * i
    const start = spine[2 + Math.floor(i / 3)]
    const run = 9.5 - i * 0.28 + random() * 2
    const base = offset(start, a + 0.38, run * 0.21, 2 + random())
    const elbow = offset(base, a - 0.17, run * 0.31, 0.7 + random() * 1.1)
    const fork = offset(elbow, a + 0.15, run * 0.25, 0.54 + random() * 0.79)
    const tip = offset(fork, a - 0.26, run * 0.28, 1.38 + random() * 0.93)
    const k = 1 - i * 0.028
    trunk.trunk(
      [start, base, elbow, fork, tip],
      [0.86 * k, 0.58 * k, 0.42 * k, 0.23 * k, 0.06],
      low ? 6 : 9,
    )
    for (let j = -2; j <= 2; j++) {
      const root = Math.abs(j) === 2 ? elbow : fork
      const dir = a + j * 0.83
      const mid = offset(root, dir + 0.36, 1.74, random() * 0.94)
      const twig = j === 0 ? tip : offset(mid, dir - 0.12, 1.66, 0.51 + random() * 1.36)
      if (j) trunk.trunk([root, mid, twig], [0.22 * k, 0.13 * k, 0.025], 5)
      const tint = color[Math.floor(random() * color.length)]
      const light = 1.04 + i * 0.038
      // Keep the same branching pattern on both quality tiers.
      for (let b = 0; b < 7; b++) {
        const d = dir + 2.39 * b
        const length = 1.9 + random(),
          rise = 0.51 + random() * 2
        if (!low || b < 4) leaves.add(tint, twig, d, length, rise, 4.2, light)
      }
      leaves.add(tint, twig, dir, 1.96, -0.89, 3.2, 0.8)
      const l = Math.min(2.42 + random() * 4.2, twig.y - grove.y - 2.34)
      for (let b = 0; b < (low ? 2 : 4); b++) {
        const d = dir + 1.43 * b
        const stem = offset(twig, d, b * 0.28, 0)
        flowers.add(
          b === 1 ? 0xffb0e1 : tint,
          stem,
          d,
          0.36,
          -l * (1 - b * 0.09),
          2.58 + 0.32 * Math.sin(i + b),
          light * (1.02 + 0.28 * Math.cos(j + i)),
        )
      }
    }
  }

  // Clumps of bluebells fringe the raised roots and frame the approach.
  for (let i = 0; i < (low ? 210 : 380); i++) {
    const p = offset(origin, random() * tau, 1.65 + 9 * random(), -0.055)
    if (Math.abs(p.x - grove.x) < 2.6 && p.z > origin.z + 2) continue
    p.y = heightAt(p.x, p.z) - 0.058
    const h = 0.27 + 0.41 * random()
    for (let j = 0; j < 3; j++) meadow.add(0xffe1fb, p, i + j * 2.1, 0.26, h, 1.13, 1.19)
  }

  for (const [x, y, z, r] of islands) {
    const center = vec(x, y + 0.95, z)
    for (let i = 0; i < (low ? 21 : 40); i++) {
      const a = 2.399 * i
      const p = offset(center, a, r * 0.87, 0.17)
      const height = r * (0.29 + 1.07 * random() ** 2)
      const tint = i % 5 === 0 ? 0xbbe9c8 : 0x628b56
      leaves.add(tint, p, a, r * 0.23, 0.74 + 1.66 * random() ** 2, r * 0.31, 1.22)
      leaves.add(0x688f59, p, a + 0.68, 1.37, -1.26, r * 0.37, 1)
      for (let k = 0; k < 3; k++) {
        flowers.add(
          k === 0 ? tint : 0x619c7f,
          p,
          a + k * 0.65 - 0.65,
          1.69,
          -height * (1 - k * 0.24),
          r * (0.073 + 0.059 * random()),
          0.86,
        )
      }
    }
  }

  const bark = new T.Mesh(
    trunk.finish(),
    new T.MeshLambertMaterial({
      map: barkPlate(random),
      vertexColors: true,
      color: 0xe3c0d3,
    }),
  )
  bark.castShadow = bark.receiveShadow = true
  scene.add(bark)
  for (const [sprays, map, light] of [
    [leaves, crownPlate(random, low), 0.22],
    [flowers, blossomPlate(random), 0.52],
    [meadow, meadowPlate(random, true), 0.32],
  ]) {
    const mesh = new T.InstancedMesh(sprays.finish(), foliage(map, time, light), 1)
    mesh.castShadow = sprays === leaves
    mesh.receiveShadow = true
    scene.add(mesh)
  }

  // Warm motes are visible against the shaded bark even at twilight.
  const count = low ? 92 : 196
  const positions = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', positions)
  geo.boundingSphere = new T.Sphere(knot(0, 7, 0), 17)
  const sparks = new T.Points(
    geo,
    new T.PointsMaterial({
      map: texture,
      blending: T.AdditiveBlending,
      size: 0.55,
      color: 0xffbd67,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(sparks)
  return (t) => {
    time.value = t
    for (let i = 0; i < count; i++) {
      const a = i * 2.399 + 0.056 * t
      const r = 2.6 + 7.6 * ((i * 0.1873) % 1)
      const h = 0.77 + 10.5 * ((i * 0.7487) % 1) + 0.66 * Math.sin(t * 0.8 + i)
      positions.setXYZ(i, origin.x + r * Math.cos(a), origin.y + h, origin.z + r * Math.sin(a))
    }
    positions.needsUpdate = true
  }
}
