import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

// Local to the building, so ornament and masonry share a culling boundary.
// The central path and both sides of the threshold are left open.
export function forecourt(site, low) {
  const observatory = site.id === 'skyhouse'
  const rng = prng(observatory ? 31 : 904)
  const group = new T.Group(),
    solids = [],
    facets = [],
    lights = []
  group.name = observatory ? 'The winter meridian' : 'The glazier’s yard'
  group.position.set(site.x, site.y, site.z)
  const obj = new T.Object3D(),
    box = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(1, 1, 1, 8),
    shard = new T.OctahedronGeometry()
  const rock = new T.DodecahedronGeometry(),
    fir = new T.ConeGeometry(1, 1, 8)
  const ring = new T.TorusGeometry(1, 0.046, 4, low ? 16 : 28)
  function put(g, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0, lit = false) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    ;(lit ? lights : facets).push({ g, matrix: obj.matrix.clone(), color: new T.Color(color) })
  }
  function solid(x, z, r, top) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + top })
  }
  const brass = 0xbd8842,
    slate = 0x344361,
    oak = 0x79472d
  if (observatory) {
    for (const s of [-1, 1]) {
      // Brass star dials stand in the snow to either side of the colonnade.
      const x = s * 5.8,
        z = 16.3
      solid(x, z, 0.88, 3.72)
      put(cylinder, slate, x, 0.55, z, 0.81, 1.35, 0.81)
      for (const height of [0.12, 1.13]) put(cylinder, brass, x, height, z, 0.9, 0.13, 0.9)
      put(cylinder, slate, x, 1.4, z, 0.23, 0.62, 0.23)
      put(ring, brass, x, 2.6, z, 1, 1, 1, 0, -s * 0.49)
      put(ring, brass, x, 2.6, z, 0.83, 0.83, 0.83, 1.14, 0.4)
      put(shard, 0x84e3ff, x, 2.6, z, 0.23, 0.62, 0.23, 0, 0, 0, true)
      // A winding snowbank with layered silver firs behind it.
      for (let i = 0; i < 6; i++) {
        const px = s * (10 + rng() * 8),
          pz = 8 + i * 2.6
        const size = 1.2 + rng() * 1.3
        put(rock, 0x62748d, px, 0.1, pz, size, size * 0.56, size * 0.9, 0.12, rng())
        put(rock, 0xc6dbea, px, size * 0.33, pz, size * 0.96, size * 0.36, size * 0.92, 0, 0.38)
        solid(px, pz, size * 0.85, size * 0.7)
        if (i % 2 === 0) {
          const tx = px + 3 * s,
            tz = pz - 2
          const h = 5.2 + rng() * 5.1
          solid(tx, tz, 0.37, h)
          put(cylinder, 0x48323c, tx, h * 0.32, tz, 0.26, h * 0.65, 0.26)
          for (let n = 0; n < 4; n++) {
            const r = h * (0.25 - n * 0.036),
              y = h * (0.28 + 0.165 * n)
            put(fir, 0x255364, tx, y, tz, r, h * 0.44, r)
            put(fir, 0xb9d6e1, tx, y + 0.1 * h, tz, 0.86 * r, 0.35 * h, 0.86 * r)
          }
        }
      }
    }
    // Broken slate with a fine brass transit line in the middle.
    for (let i = 0; i < 10; i++) {
      const z = 13.6 + i * 1.18
      put(box, i % 2 ? 0x525e79 : slate, 0, -0.05, z, 4.1, 0.16, 1.12)
      put(box, brass, 0, 0.037, z, 0.058, 0.01, 1.12)
      for (const k of [-1, 1]) put(box, brass, 1.88 * k, 0.037, z, 0.055, 0.01, 1.12)
    }
  } else {
    // Moulds, copper-banded casks, a rack of split firewood and fluted glass.
    const side = [
      [-6.1, 10.7],
      [5.65, 10.8],
      [7, 11.6],
    ]
    for (const [x, z] of side) {
      put(cylinder, oak, x, 0.63, z, 0.56, 1.3, 0.56)
      for (const y of [0.14, 0.99, 1.23]) put(cylinder, brass, x, y, z, 0.58, 0.079, 0.58)
      solid(x, z, 0.55, 1.31)
      for (let j = 0; j < 3; j++) {
        const px = x + 0.26 * Math.cos(j * 2.09),
          pz = z + 0.26 * Math.sin(j * 2.09)
        const col = [0x80bfbe, 0xc6725b, 0x8295cc][j]
        put(cylinder, col, px, 1.49, pz, 0.14, 0.4, 0.14)
        put(cylinder, col, px, 1.8, pz, 0.059, 0.23, 0.059)
        put(cylinder, brass, px, 1.91, pz, 0.067, 0.06, 0.067)
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = 8.72 + i * 0.59
      solid(x, 8.5, 0.53, 2.28 - i * 0.47)
      for (let j = 0; j < 4 - i; j++) {
        put(cylinder, 0x583021, x, 0.31 + j * 0.51, 8.5, 0.29, 2.46, 0.29, Math.PI / 2)
        put(cylinder, 0xb6824a, x, 0.31 + j * 0.51, 9.74, 0.235, 0.04, 0.235, Math.PI / 2)
      }
    }
    // The warm crystals form low drifts that point back to the kiln.
    for (const sign of [-1, 1]) {
      for (let n = 0; n < 9; n++) {
        const x = sign * (6 + rng() * 5.4),
          z = 12.8 + n * 1.24
        put(rock, 0x654342, x, 0.04, z, 0.77, 0.33, 0.71, 0, rng())
        for (let j = 0; j < (low ? 3 : 6); j++) {
          const angle = j * 2.4
          put(shard, 0x658955, x, 0.26, z, 0.15, 0.63, 0.18, 0.92, angle, 0.12)
        }
        put(
          shard,
          n % 3 === 0 ? 0x82caca : 0xff863a,
          x,
          0.54,
          z,
          0.15,
          0.45,
          0.15,
          0.11,
          0,
          0,
          true,
        )
      }
      for (let j = 0; j < 3; j++) {
        const x = sign * (11 + j * 2.4),
          z = 4 + rng() * 10,
          h = 3 + rng() * 3
        solid(x, z, 0.4, h)
        put(cylinder, 0x5c3929, x, h * 0.44, z, 0.26, h * 0.94, 0.26)
        for (let k = 0; k < 5; k++) {
          const a = k * 2.4
          put(
            rock,
            k === 0 ? 0xd5952f : 0x9d5023,
            x + 1.01 * Math.cos(a),
            h - 0.5 + 0.52 * rng(),
            z + Math.sin(a),
            1.49,
            1.27,
            1.65,
            0,
            a,
          )
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      put(box, 0x875c42, 0, -0.05, 8.9 + i * 0.76, 3.5, 0.16, 0.73)
      for (const k of [-1, 1]) put(box, brass, k * 1.45, 0.037, 8.9 + i * 0.76, 0.1, 0.014, 0.66)
    }
  }
  const ornaments = new T.Mesh(
    assembleStatic(facets),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
  )
  const glow = new T.Mesh(assembleStatic(lights), new T.MeshBasicMaterial({ vertexColors: true }))
  group.add(ornaments, glow)
  return {
    group,
    solids,
    update(time, eye) {
      const d = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
      group.visible = d < (low ? 94 : 128) ** 2
      if (group.visible) glow.material.color.setScalar(1.55 + 0.16 * Math.cos(time * 2.35))
    },
  }
}
