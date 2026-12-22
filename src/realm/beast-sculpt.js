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
    panel.push(motion, light === true ? 4 : light, Math.round(255 * u), Math.round(255 * v))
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
  // Overlapping convex scales, with a central ridge and swept tip. No
  // separate draw or texture lookup for the pale edging on each scale.
  function scale(tint, x, y, z, w, h, angle, motion = 0, finish = 5) {
    const point = (dx, dy, dz, shade) =>
      vertex(
        x + dx * w * cos(angle) - dy * h * sin(angle),
        y + dx * w * sin(angle) + dy * h * cos(angle),
        z + w * dz,
        tint,
        motion,
        finish,
        shade,
        dx * 0.5 + 0.5,
        (1 - dy) * 0.5,
      )
    const root = point(0, 0.54, 0, 0.42)
    const l = point(-1, 0.02, 0.02, 0.64)
    const r = point(1, 0.02, 0.02, 0.78)
    const v = point(0, -0.12, 0.69, 1)
    const tip = point(0, -1, 0.16, 0.84)
    tri(root, l, v)
    tri(root, v, r)
    if (low) {
      tri(l, tip, v)
      tri(v, tip, r)
    } else {
      const u = point(-0.64, -0.58, 0.08, 0.59)
      const t = point(0.64, -0.58, 0.08, 0.78)
      const edge = point(0, -0.64, 0.47, 0.95)
      tri(l, u, v)
      tri(v, t, r)
      tri(u, edge, v)
      tri(v, edge, t)
      tri(u, tip, edge)
      tri(edge, tip, t)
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
  // A bevelled inset with artist-defined contours and a raised centre.
  function plate(tint, centre, rim, motion = 0, lit = false) {
    const [x, y, z] = centre
    const top = vertex(x, y, z, tint, motion, lit)
    const back = vertex(x, y, z - 0.29, tint, motion, lit, 0.5)
    for (let j = 0; j < rim.length; j++) {
      const [a, b, c] = rim[j]
      const i = vertex(a, b, c, tint, motion, lit, j % 2 ? 0.53 : 0.85)
      const next = top + 2 + ((j + 1) % rim.length)
      tri(top, i, next)
      tri(back, next, i)
    }
  }
  // Taper a ridged cross-section along a quadratic curve. Wing vanes are
  // broadest at the bend, whereas antlers taper from the root.
  function plume(tint, start, bend, end, w, motion = 0, lit = false, horn = false) {
    const [ax, ay, az] = start,
      [bx, by, bz] = bend,
      [cx, cy, cz] = end
    const finish = lit || (horn ? 6 : 5)
    // Thin quills and vein filaments are sub-pixel away from a creature.
    const steps = (low ? 4 : 6) - (w < 0.063 ? 2 : w < 0.134 ? 1 : 0)
    for (let i = 0; i <= steps; i++) {
      const s = i / steps,
        t = 1 - s
      const x = t * t * ax + 2 * s * t * bx + s * s * cx,
        y = t * t * ay + 2 * s * t * by + s * s * cy,
        z = t * t * az + 2 * s * t * bz + s * s * cz
      const u = t * (bx - ax) + s * (cx - bx),
        v = t * (by - ay) + s * (cy - by)
      const size = w * (i === steps ? 0.009 : horn ? 1 - s * 0.89 : 0.28 * t + sin(PI * s) * 0.8)
      const d = size / Math.max(0.0001, hypot(u, v))
      const k = vertex(x - v * d, y + u * d, z, tint, motion, finish, 0.57, 0, s)
      vertex(x, y, z + size * (horn ? 0.9 : 0.49), tint, motion, finish, 1, 0.5, s)
      vertex(x + v * d, y - u * d, z, tint, motion, finish, 0.46, 1, s)
      vertex(x, y, z - size * 0.6, tint, motion, finish, 0.5, 0.5, s)
      if (i) for (let j = 0; j < 4; j++) seam(k, j, 4)
      else {
        tri(k, k + 1, k + 2)
        tri(k, k + 2, k + 3)
      }
    }
  }
  // A curved span of a bat wing. The two outer curves share the wing
  // fingers' endpoints. A recessed seam leaves a scallop in the trailing edge.
  function membrane(tint, start, a, b) {
    const steps = low ? 3 : 6,
      strips = low ? 2 : 4
    const [x, y, z] = start
    const stem = vertex(x, y, z, tint, 1, 9, 0.49, 0.5, 0)
    for (let k = 1; k <= steps; k++) {
      const t = k / steps,
        u = 1 - t
      const base = count()
      for (let i = 0; i <= strips; i++) {
        const s = i / strips
        const span = sin(PI * s)
        const dx = a[0] + (b[0] - a[0]) * s
        const dy = a[1] + (b[1] - a[1]) * s
        const dz = a[2] + (b[2] - a[2]) * s
        vertex(
          u * u * x + 2 * u * t * (dx - 0.11) + t * t * dx,
          u * u * y + 2 * u * t * (0.61 + (dy - 0.02) * 0.55) + t * t * (dy + span * 0.22),
          u * u * z + 2 * u * t * (-0.27 + span * 0.19) + t * t * dz,
          tint,
          1,
          9,
          0.35 + span * 0.37 + t * 0.14,
          s,
          t,
        )
        if (k && i) {
          const v = base + i
          if (k === 1) tri(stem, v - 1, v)
          else {
            tri(v - strips - 2, v - 1, v)
            tri(v - strips - 2, v, v - strips - 1)
          }
        }
      }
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
  // A cambered foil. Each cross-section has a leading edge, raised
  // knuckle and flexible, scalloped trailing edge shared with the quills.
  function foil(tint, sections, motion, finish) {
    const strips = low ? 4 : 8
    for (let i = 0; i < sections.length; i++) {
      const [x, y, z, h, curve] = sections[i]
      for (let j = 0; j <= strips; j++) {
        const t = j / strips
        const spread = i / (sections.length - 1)
        const p = vertex(
          x - t * 0.09 * h,
          y - h * t,
          z + curve * sin(PI * t) - t * 0.27 * h,
          tint,
          motion,
          finish,
          0.86 - 0.48 * t + 0.12 * sin(spread * PI),
          spread,
          t,
        )
        if (i && j) {
          tri(p - strips - 2, p - 1, p)
          tri(p - strips - 2, p, p - strips - 1)
        }
      }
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
  return { low, pair, limb, foil, loft, lens, scale, jewel, plate, plume, membrane, geometry }
}
