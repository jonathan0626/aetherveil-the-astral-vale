import * as T from 'three'

import { gildedOrbit } from './beast-orbit.js'

// Model in the XY plane, facing +Z. Emit the indexed surface directly, so
// even the smallest gem belongs to the same animated batch as its host.
export function sculpt(low) {
  const position = [],
    index = [],
    colors = [],
    panel = []
  const color = new T.Color()
  const { sin, cos, PI, hypot } = Math
  let sign = 1
  // Keep the grain coordinates in the unused half of a four-byte panel
  // attribute, in local space so the barbs stay attached during a wing beat.
  const count = () => panel.length / 4
  function vertex(x, y, z, tint, motion = 0, light = 0, shade = 1, u = 0, v = 0) {
    position.push(x * sign, y, z)
    color.setHex(tint)
    colors.push(
      Math.round(255 * shade * color.r),
      Math.round(255 * shade * color.g),
      Math.round(255 * shade * color.b),
    )
    panel.push(
      motion,
      light === true ? 4 : light,
      Math.round(255 * Math.min(1, Math.max(0, u))),
      Math.round(255 * Math.min(1, Math.max(0, v))),
    )
    return count() - 1
  }
  function tri(a, b, c) {
    if (sign === 1) index.push(a, b, c)
    else index.push(a, c, b)
  }
  function seam(start, j, n) {
    const a = start + j,
      b = start + ((j + 1) % n)
    tri(a - n, b - n, b)
    tri(a - n, b, a)
  }
  function pair(make) {
    for (const side of [-1, 1]) {
      sign = side
      make()
    }
    sign = 1
  }
  // Loft an elliptical section from the rear of a skull to its muzzle.
  // Each row is depth, height above origin, half width and half height.
  function loft(tint, rows, facets = low ? 10 : 16, motion = 0) {
    const [z0, y0] = rows[0]
    const [z1, y1] = rows.at(-1)
    const rear = vertex(0, y0, z0, tint, motion, 7, 0.63, 0.5, 0)
    const front = vertex(0, y1, z1, tint, motion, 7, 0.96, 0.5, 1)
    for (let i = 1; i < rows.length - 1; i++) {
      const [z, y, w, h] = rows[i]
      const base = count()
      for (let j = 0; j < facets; j++) {
        const a = (2 * PI * j) / facets
        const x = w * cos(a)
        const u = base + j,
          v = base + ((j + 1) % facets)
        vertex(
          x,
          y + h * sin(a),
          z,
          tint,
          motion,
          7,
          0.73 + 0.27 * sin(a),
          0.5 + 0.49 * x,
          i / (rows.length - 1),
        )
        if (i === 1) tri(rear, v, u)
        else seam(base, j, facets)
        if (i === rows.length - 2) tri(front, u, v)
      }
    }
  }
  // A pointed oval with two bevels, for eyelids, iris glass and inset scales.
  function lens(tint, x, y, z, w, h, depth, angle = 0, finish = 0, motion = 0) {
    const n = low ? 8 : finish === 10 ? 16 : 10
    const top = vertex(x, y, z + depth, tint, motion, finish, 1, 0.5, 0.5)
    for (let k = low ? 1 : 0; k < 2; k++) {
      const base = count()
      for (let j = 0; j < n; j++) {
        const t = (2 * PI * j) / n
        const u = w * cos(t) * (k ? 1 : 0.72)
        const v = h * sin(t) * (k ? 1 : 0.72) * (1 - 0.3 * cos(t) ** 2)
        vertex(
          x + u * cos(angle) - v * sin(angle),
          y + u * sin(angle) + v * cos(angle),
          z + (k ? 0 : 0.73) * depth,
          tint,
          motion,
          finish,
          k ? 0.63 : 0.95,
          0.5 + u / (2 * w),
          0.5 + v / (2 * h),
        )
        const a = base + j,
          b = base + ((j + 1) % n)
        if (k && !low) {
          tri(a - n, a, b)
          tri(a - n, b, b - n)
        } else tri(top, a, b)
      }
    }
  }
  function jewel(tint, x, y, z, w, h, d, angle = 0, lit = false, motion = 0) {
    if (!low && h > 0.28 && w > 0.118 && !lit) {
      const front = vertex(x, y, z + d, tint, motion, 8)
      const back = vertex(x, y, z - d, tint, motion, 8, 0.67)
      const base = count()
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4
        const u = cos(a),
          v = sin(a)
        const dx = w * u * (1 - 0.5 * Math.abs(v)),
          dy = h * v
        vertex(
          x + dx * cos(angle) - dy * sin(angle),
          y + dx * sin(angle) + dy * cos(angle),
          z - 0.16 * d * Math.abs(v),
          tint,
          motion,
          8,
          j % 2 ? 0.85 : 0.56,
          0.5 + 0.5 * u,
          0.5 + 0.5 * v,
        )
        const i = base + j,
          k = base + ((j + 1) % 8)
        tri(front, i, k)
        tri(back, k, i)
      }
      return
    }
    const top = vertex(x, y, z + d, tint, motion, lit)
    const back = vertex(x, y, z - d, tint, motion, lit)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      vertex(
        x + w * cos(a) * cos(angle) - h * sin(a) * sin(angle),
        y + w * cos(a) * sin(angle) + h * sin(a) * cos(angle),
        z,
        tint,
        motion,
        lit,
        i === 3 ? 0.52 : 0.9,
      )
      const b = top + 2 + i,
        c = top + 2 + ((i + 1) % 4)
      tri(top, b, c)
      tri(back, c, b)
    }
  }
  // Parallel sections with a shifting centreline. These are vertical
  // anatomical volumes from shoulder to paw, or throat to hooked beak.
  function limb(tint, rows, motion = 0, finish = 11, sides = low ? 6 : 9) {
    const [x, y, z] = rows[0]
    const [ex, ey, ez] = rows.at(-1)
    const first = vertex(x, y, z, tint, motion, finish, 0.66, 0.5, 0)
    const last = vertex(ex, ey, ez, tint, motion, finish, 0.46, 0.5, 1)
    for (let i = 1; i < rows.length - 1; i++) {
      const [cx, cy, cz, w, d] = rows[i]
      const base = count()
      for (let j = 0; j < sides; j++) {
        const a = (2 * PI * j) / sides
        const n = vertex(
          cx + w * cos(a),
          cy,
          cz + d * sin(a),
          tint,
          motion,
          finish,
          0.63 + 0.26 * sin(a) + 0.1 * (1 - i / rows.length),
          0.5 + 0.5 * cos(a),
          i / (rows.length - 1),
        )
        const m = base + ((j + 1) % sides)
        if (i === 1) tri(first, m, n)
        else seam(base, j, sides)
        if (i === rows.length - 2) tri(last, n, m)
      }
    }
  }
  // Transport a cross-section along the spine. Each station holds the
  // centre, two radii and an optional pigment. The frame is shared by
  // adjacent rings so tapered tips can turn back without twisting.
  function sweep(tint, rows, motion = 0, finish = 6, sides = low ? 6 : 10) {
    const path = rows.map(([x, y, z]) => new T.Vector3(x, y, z))
    const tangent = new T.Vector3()
    const axis = new T.Vector3()
    const depth = new T.Vector3()
    const point = new T.Vector3()
    let previous = -1
    for (let i = 0; i < rows.length; i++) {
      const t = i / (rows.length - 1)
      const [, , , width, height = width, paint = tint] = rows[i]
      const c = path[i]
      tangent
        .subVectors(path[Math.min(i + 1, rows.length - 1)], path[Math.max(0, i - 1)])
        .normalize()
      if (!i || Math.abs(axis.dot(tangent)) > 0.985) {
        if (Math.abs(tangent.z) > 0.94) axis.set(1, 0, 0)
        else axis.set(-tangent.y, tangent.x, 0)
      }
      axis.addScaledVector(tangent, -axis.dot(tangent)).normalize()
      depth.crossVectors(tangent, axis)
      const base = count()
      if (!width) {
        vertex(c.x, c.y, c.z, paint, motion, finish, 0.9, 0.5, t)
        if (i)
          for (let j = 0; j < sides; j++) tri(base, previous + j, previous + ((j + 1) % sides))
      } else {
        for (let j = 0; j < sides; j++) {
          const a = (j * 2 * PI) / sides
          point
            .copy(c)
            .addScaledVector(axis, width * cos(a))
            .addScaledVector(depth, height * sin(a))
          vertex(
            point.x,
            point.y,
            point.z,
            paint,
            motion,
            finish,
            0.8 + 0.18 * sin(a),
            0.5 + 0.5 * cos(a),
            t,
          )
          if (i && !rows[i - 1][3]) tri(previous, base + ((j + 1) % sides), base + j)
          else if (i) seam(base, j, sides)
        }
      }
      previous = base
    }
  }

  function geometry(orbit) {
    if (orbit) gildedOrbit(orbit, low, vertex, tri)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
    g.setAttribute('panel', new T.Uint8BufferAttribute(panel, 4))
    g.setIndex(index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return { low, pair, sweep, vertex, tri, seam, count, limb, loft, lens, jewel, geometry }
}
