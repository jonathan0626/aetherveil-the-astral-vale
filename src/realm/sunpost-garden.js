import * as T from 'three'
import { geometry } from './forest-shapes.js'
import { foliage } from './forest.js'
import { crownPlate } from './forest-paint.js'
import { prng } from './valley.js'

// One branch plate across all four crowns, the low planting beds, and the
// sprays of fern. Vary their scale, aspect and colour per instance.
export function garden(low, clock, { put, gilt, post }) {
  const rand = prng(12237)
  const amber = [0xf77224, 0xff9f32, 0xffc253, 0xffab32]
  const maple = [0xc43730, 0xf6532b, 0xff8e2f, 0xe14224]
  const wood = geometry(),
    sprigs = geometry()
  const v = (x, y, z) => new T.Vector3(x, y, z)
  const { cos, sin } = Math
  const sprays = []
  const rock = new T.IcosahedronGeometry()
  const chip = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  const add = (root, angle, w, h, tint) => sprays.push({ root, angle, w, h, tint })

  function tree(x, z, k, lean, hues) {
    // Forks bend towards the pass but stay well outside the central walk.
    const pt = (a, y, b) => v(x + lean * a * k, y * k, z + b * k)
    const stem = [
      pt(0, -0.24, 0),
      pt(-0.23, 1.73, 0.16),
      pt(0.24, 3.15, -0.11),
      pt(0.35, 4.62, 0.08),
      pt(1.31, 6.05, -0.38),
    ]
    wood.trunk(
      stem,
      [0.42, 0.271, 0.208, 0.139, 0.043].map((r) => r * k),
      low ? 4 : 5,
    )
    post(x, z, 0.35 * k, 4.62 * k)
    for (let i = 0; i < 6; i++) {
      const a = i * 2.38 + 0.28
      const u = cos(a),
        b = sin(a)
      const r = k * (2.56 - i * 0.146)
      const base = stem[2 + Math.floor(i / 3)]
      const mid = base.clone().add(v(0.51 * r * u, 0.85 * k, 0.56 * r * b))
      const tip = base.clone().add(v(r * u, 1.12 * k + r * 0.25, r * b))
      wood.trunk([base, mid, tip], [0.149 * k, 0.091 * k, 0.014 * k], 3)
      add(mid, a + 0.07, 1.29 * k, 0.84 * k, hues[i % 4])
      add(tip, a - 0.12, 1.31 * k, 0.89 * k, hues[(i + 1) % 4])
      if (!low) add(tip, a + 2.2, 1.2 * k, 0.98 * k, hues[(i + 2) % 4])
    }
    add(stem.at(-1), lean * 0.59, 1.62 * k, k, hues[2])
    for (let i = 0; i < 4; i++) {
      const a = i * 2.42
      const px = x + 1.16 * cos(a),
        pz = z + 1.32 * sin(a)
      const size = 0.42 + rand() * 0.37
      put(
        gilt,
        rock,
        i % 2 ? 0x485669 : 0x687676,
        px,
        0.077,
        pz,
        1.36 * size,
        size,
        1.13 * size,
        0.14 * i,
        a,
      )
      if (size > 0.55) post(px, pz, size * 0.8, size + 0.035)
      for (let n = 0; n < 2; n++)
        add(
          v(px + 0.62 * n, 0.02, pz + 0.7),
          a + n,
          0.55,
          0.58 + rand() * 0.27,
          n ? 0x8f9847 : 0x40906c,
        )
    }
  }
  tree(-12.57, 8.37, 1.29, 1, maple)
  tree(10.93, 10.66, 1.09, -1, amber)
  tree(-8.81, 16.16, 0.71, -1, amber)
  tree(14.63, 2.08, 0.88, 1, maple)
  gilt.push({ g: wood.finish(), color: new T.Color(0x583735) })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      add(
        v(side * (10.9 + rand() * 1.8), 0.04, 5 - i * 1.91),
        i * 2.4,
        1.28,
        0.9 + rand() * 0.65,
        i % 2 ? 0x62833e : 0x467766,
      )
    // Small drifts collect in the lee of the lamps. The centre line stays
    // clear, including the landing medallion.
    for (const z of [10.8, 15.9, 21.8]) {
      for (let j = 0; j < 3; j++)
        add(
          v(side * (6.18 + rand() * 0.51), 0.012, z + j * 0.62 - 0.4),
          j * 1.88,
          0.48,
          0.62,
          0xb69547,
        )
      for (let j = 0; j < (low ? 8 : 16); j++) {
        const s = 0.066 + 0.102 * rand()
        const x = 4.55 + rand() * 1.32
        put(
          gilt,
          chip,
          j % 2 ? 0xf37331 : 0xffc755,
          x * side,
          0.066 + rand() * 0.006,
          z + (rand() - 0.5) * 3,
          s,
          1,
          s * 1.69,
          0,
          rand() * 6.28,
        )
      }
    }
  }
  for (let i = 0; i < (low ? 3 : 5); i++) {
    const a = 2.41 * i
    sprigs.spray(v(0, 0, 0), a, 1.21, i % 2 ? -0.71 : 1.17, 2.21, 1.12 + i * 0.085)
  }
  const map = typeof document === 'undefined' ? null : crownPlate(prng(387), low)
  const mesh = new T.InstancedMesh(sprigs.finish(), foliage(map, clock, 0.65), sprays.length)
  const pose = new T.Object3D(),
    color = new T.Color()
  for (const [i, { root, angle, w, h, tint }] of sprays.entries()) {
    pose.position.copy(root)
    pose.scale.set(w, h, w)
    pose.rotation.y = -angle
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
    mesh.setColorAt(i, color.setHex(tint).multiplyScalar(1.14))
  }
  mesh.name = 'Dawnwing · maples'
  mesh.computeBoundingSphere()
  return mesh
}
