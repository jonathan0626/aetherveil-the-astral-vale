import * as T from 'three'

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
  function vertex(x, y, z, tint, motion = 0, light = 0, shade = 1) {
    position.push(x * sign, y, z)
    color.setHex(tint)
    colors.push(
      Math.round(255 * shade * color.r),
      Math.round(255 * shade * color.g),
      Math.round(255 * shade * color.b),
    )
    panel.push(motion, light ? 4 : 0)
    return panel.length / 2 - 1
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
  function loft(tint, rows, facets = low ? 10 : 16) {
    for (let i = 0; i < rows.length; i++) {
      const [z, y, w, h] = rows[i]
      const base = panel.length / 2
      for (let j = 0; j < facets; j++) {
        const a = (2 * PI * j) / facets
        vertex(w * cos(a), y + h * sin(a), z, tint, 0, 0, 0.78 + 0.22 * sin(a))
        if (i) seam(base, j, facets)
      }
    }
  }
  function jewel(tint, x, y, z, w, h, d, angle = 0, lit = false, motion = 0) {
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
    const steps = low ? 4 : 6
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
      const k = vertex(x - v * d, y + u * d, z, tint, motion, lit, 0.72)
      vertex(x, y, z + size * (horn ? 0.9 : 0.49), tint, motion, lit)
      vertex(x + v * d, y - u * d, z, tint, motion, lit, 0.49)
      vertex(x, y, z - size * 0.6, tint, motion, lit, 0.54)
      if (i) for (let j = 0; j < 4; j++) seam(k, j, 4)
      else {
        tri(k, k + 1, k + 2)
        tri(k, k + 2, k + 3)
      }
    }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
    g.setAttribute('panel', new T.Uint8BufferAttribute(panel, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return { pair, loft, jewel, plate, plume, geometry }
}
