import * as T from 'three'
import { meadowSites } from './court.js'
import { turned, rosette } from './grove.js'
import { gardenSites, parkTrees } from './layout.js'

const tau = Math.PI * 2

// Interlocking basalt supports the floating court. The profile
// is cut on a square rather than a circle so the corners never hang in air.
function foundations({ add, material, m, glass, lights }) {
  const basalt = [material('#245675'), material('#376987'), material('#2c4760')]
  const box = new T.BoxGeometry()
  const column = new T.CylinderGeometry(0.89, 0.16, 1, 6).rotateY(Math.PI / 6)
  const slit = new T.OctahedronGeometry()
  const bead = new T.CylinderGeometry(0.042, 0.042, 1, 5)
  const turquoise = material('#61dcdd', 0.26, { emissive: '#1c96a2', emissiveIntensity: 0.76 })
  const emit = (geometry, ma, x, y, z, w, h, d, yaw = 0) =>
    add(geometry, ma, [x, y, z], [0, yaw, 0], [w, h, d])

  // A continuous dark core below the gold rim prevents gaps from an oblique camera.
  emit(box, basalt[0], 0, -1.2, 0, 25.66, 1.54, 25.66)
  emit(box, m.brass, 0, -0.71, 0, 26, 0.11, 26)
  for (let side = 0; side < 4; side++) {
    const a = (side * tau) / 4,
      c = Math.cos(a),
      s = Math.sin(a)
    function rim(g, ma, u, y, r, w, h, d, yaw = 0) {
      emit(g, ma, u * c + r * s, y, r * c - u * s, w, h, d, a + yaw)
    }
    for (let j = -6; j <= 6; j++) {
      const phase = 13 * side + j + 6
      const depth = 0.27 + 0.29 * Math.sin(phase * 1.91) ** 2
      const height = 1.74 + 0.84 * Math.cos(phase * 3.8) ** 2
      rim(box, basalt[phase % 3], j * 1.947, -1.03, 12.71, 1.9, 0.89, depth)
      rim(column, basalt[(phase + 2) % 3], j * 1.947, -1.1 - height / 2, 12.13, 1.46, height, 1.06)
      if (j % 3 === 0) {
        const thread = 1.31 + 0.85 * Math.sin(phase * 0.81) ** 2
        rim(bead, m.brass, j * 1.947, -1.07 - thread / 2, 13.06, 1, thread, 1)
        rim(slit, m.brass, j * 1.947, -1.09, 13.06, 0.25, 0.25, 0.19)
        rim(slit, glass, j * 1.947, -1.09, 13.2, 0.11, 0.13, 0.09)
        rim(slit, turquoise, j * 1.947, -1.2 - thread, 13.06, 0.24, 0.64, 0.24)
        rim(slit, m.brass, j * 1.947, -1.8 - thread, 13.06, 0.082, 0.13, 0.082)
        lights.push([j * 1.947 * c + 13.21 * s, -1.09, 13.21 * c - j * 1.947 * s])
      }
    }
  }
  // Support the western and northern wings where they extend beyond the garden.
  for (const [x, z, width, depth] of [
    [-14.62, 1.36, 3.14, 19.74],
    [5.84, -14.47, 11.26, 2.72],
  ]) {
    emit(box, basalt[2], x, -0.83, z, width, 1.01, depth)
    emit(box, m.brass, x, -0.68, z, width + 0.03, 0.065, depth + 0.03)
    const vertical = depth > width
    const count = vertical ? 9 : 5
    if (vertical) {
      // Step the southern ledge down into the main brass course.
      emit(box, m.edge, x, -0.18, z + 10, width, 0.46, 0.41)
      emit(box, m.brass, x, 0.06, z + 10, width + 0.05, 0.058, 0.45)
      emit(box, m.brass, x, -0.75, z + 9.93, width + 0.05, 0.076, 0.22)
      for (const dx of [-0.92, 0, 0.92]) {
        emit(column, basalt[1], x + dx, -1.62, z + 9.61, 0.58, 1.83, 0.73)
        emit(slit, glass, x + dx, -0.49, z + 10.08, 0.089, 0.165, 0.089)
      }
    } else {
      // Continuous paving and edge inlays tie the two northern towers together.
      emit(box, m.edge, x, -0.21, z, width, 0.28, depth)
      emit(box, m.paper, x, -0.067, z, width + 0.04, 0.043, depth + 0.06)
      for (const side of [-1, 1])
        emit(box, m.brass, x, -0.035, z + side * 0.86, width, 0.026, 0.076)
      for (let j = -3; j <= 3; j++) {
        emit(box, m.edge, x + 1.12 * j, -0.034, z, 0.03, 0.023, 1.72)
        emit(box, m.dark, x + 1.12 * j, -0.018, z, 0.3, 0.031, 0.3, Math.PI / 4)
        emit(box, m.brass, x + 1.12 * j, 0.005, z, 0.12, 0.009, 0.12, Math.PI / 4)
      }
    }
    for (let i = 0; i < count; i++) {
      const delta = (i - (count - 1) * 0.5) * 2.07
      emit(
        column,
        basalt[i % 3],
        x + (vertical ? 0 : delta),
        -1.91,
        z + (vertical ? delta : 0),
        1.52,
        1.76 + 0.35 * Math.sin(i),
        1.5,
        i * 0.55,
      )
    }
  }
}

// Wild asters stay below the saddle. Place them in the soil and outside
// the lantern paths. The taller border shrubs grow outside the flight area.
function border({ add, m, glass, low }) {
  // Indexed silhouettes keep the foliage light. One apex and skirt replace
  // the dozens of disconnected vertices of each tiny polyhedron.
  const bush = turned(
    [
      [0, -0.78],
      [0.96, -0.33],
      [0.82, 0.5],
      [0, 1],
    ],
    low ? 4 : 5,
    0.08,
  )
  const ivy = turned(
    [
      [0, -1],
      [1, 0.26],
      [0, 1],
    ],
    5,
  )
  const spray = rosette(low ? 3 : 4, 0.25, 0.19, 0.081)
  const tip = new T.OctahedronGeometry(1)
  const mint = [m.leaf, m.leaf2, m.leaf3]
  const blossom = [m.pink, m.flower, m.cream, glass]
  for (let side = 0; side < 4; side++) {
    const yaw = (side * tau) / 4,
      sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    for (let j = -13; j <= 13; j++) {
      const seed = 27 * side + j + 13
      if (side === 0 && Math.abs(j) <= 2) continue
      const u = j * 0.934
      const x = u * cos + 12.89 * sin,
        z = 12.89 * cos - u * sin
      const height = 0.49 + 0.32 * Math.cos(seed * 0.48) ** 2
      const shade = Math.sin(seed * 0.76) > 0.42 ? m.leaf2 : m.leaf
      add(bush, shade, [x, height * 0.36, z], [0, yaw, 0], [0.91, height, 0.55])
      add(
        ivy,
        mint[1 + (seed % 2)],
        [x - 0.15 * cos, height * 0.89, z + 0.15 * sin],
        [0.14, yaw, 0.61],
        [0.48, height * 0.42, 0.3],
      )
      // Ivy trails over the stone edge. Its arrangement is deterministic on replay.
      if (j % 3 !== 0 && side !== 2 && !(side === 3 && j > -9 && j < 11)) {
        for (let k = 0; k < 2 + (seed % 4); k++) {
          const r = 13.22 + 0.24 * Math.sin(k * 0.94)
          const t = u + 0.12 * Math.sin(seed + 1.7 * k)
          add(
            ivy,
            mint[(seed + k) % 3],
            [t * cos + r * sin, -0.25 * k + 0.08, r * cos - t * sin],
            [0, yaw, k * 0.63],
            [0.396 - k * 0.046, 0.32, 0.23],
          )
        }
      }
      if (seed % 2 === 0) {
        add(
          spray,
          seed % 4 ? m.leaf3 : m.leaf2,
          [x - 0.3 * sin, height * 0.68, z - 0.3 * cos],
          [0.11, yaw + seed, 0.26],
          [1.27, 1.65, 1.31],
        )
      }
      for (let k = 0; k < 3; k++) {
        const t = u + 0.31 * Math.sin(seed + 2.57 * k)
        const r = 12.78 + 0.21 * Math.cos(seed + 2.5 * k)
        add(
          tip,
          blossom[Math.floor(seed / 5) % 4],
          [t * cos + r * sin, height * 1.05 + 0.05 * k, r * cos - t * sin],
          [0, yaw, 0.43],
          [0.081, 0.123, 0.092],
        )
      }
    }
  }
  // Sparse meadow patches on undeveloped corners of the lawn.
  for (const [i, [x, z]] of meadowSites.entries()) {
    if (gardenSites.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 1.35)) continue
    if (parkTrees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 1.25)) continue
    for (let j = 0; j < (low ? 7 : 12); j++) {
      const a = j * 2.39996 + i,
        r = Math.sqrt(j) * 0.3
      const xx = x + r * Math.cos(a),
        zz = z + r * 0.62 * Math.sin(a)
      const h = 0.115 + 0.095 * Math.cos(a * 3) ** 2
      add(
        j % 3 === 1 ? spray : ivy,
        mint[j % 3],
        [xx, 0.02, zz],
        [0.15, a, 0.16],
        j % 3 === 1 ? [1.2, 1.03, 1.2] : [0.29, h, 0.22],
      )
      if (j % 3 === 1) continue
      add(
        tip,
        blossom[(i + (j % 2)) % 4],
        [xx, h + 0.018, zz],
        [0.4, -a, 0.025],
        [0.082, 0.091, 0.069],
      )
    }
  }
}

export function buildEdges(context) {
  foundations(context)
  border(context)
}
