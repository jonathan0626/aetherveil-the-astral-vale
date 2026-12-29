// Broken arcs sit behind the creature, outside the tighter warning ring
// around the projectile. Their components use the existing indexed skin.
// Each silhouette follows its region's element, even before a cast begins.
const { sin, cos, PI } = Math
const styles = {
  mirror: [0x449fbc, 3, 1.93, 0.316],
  briar: [0x8faa51, 8, 1.81, 0.236],
  ember: [0xb2320c, 3, 1.822, 0.321],
  frost: [0x679eda, 6, 1.97, 0.307],
  storm: [0xc6771e, 5, 2.011, 0.24],
  crown: [0x8750ae, 8, 2.119, 0.141],
  gale: [0x63e3d2, 7, 2.05, 0.32],
}
export function gildedOrbit(id, low, vertex, tri) {
  const [tint, lobes, distance, height] = styles[id]
  const len = (low ? 12 : 18) - Math.max(0, lobes - 4)
  for (let j = 0; j < lobes; j++) {
    const point = (u, r, z, shade) => {
      const a = ((j + u) * PI * 2) / lobes
      return vertex(r * sin(a), r * cos(a), z, tint, 9, 13, shade, u, 0.5)
    }
    for (let i = 0; i <= len; i++) {
      const u = i / len
      const t = sin(PI * u)
      let wave = t
      if (id === 'mirror') wave = sin(2 * PI * u)
      if (id === 'frost' || id === 'ember') wave = 1 - Math.abs(u * 2 - 1)
      if (id === 'storm') wave = 2 * (u > 0.54 ? u - 1 : u)
      if (id === 'gale') wave = t * sin(2 * PI * u)
      const r = distance + height * wave
      const w = 0.003 + 0.022 * t ** 2
      const v = point(0.02 + 0.96 * u, r - w, -1.42 + 0.13 * t, 0.47)
      point(0.02 + 0.96 * u, r + w, -1.42 + 0.13 * t, 1)
      if (i) {
        tri(v - 2, v, v + 1)
        tri(v - 2, v + 1, v - 1)
      }
    }
    // A bevelled star at the join, with a pair of smaller glints.
    const knot = (a, r, w, size) => {
      const n = point(a, r + size, -1.36, 0.94)
      point(a - w, r, -1.36, 0.45)
      point(a, r - size, -1.36, 0.67)
      point(a + w, r, -1.36, 0.81)
      point(a, r, -1.244, 1)
      for (let i = 0; i < 4; i++) tri(n + 4, n + i, n + ((i + 1) % 4))
    }
    knot(0, distance, lobes * 0.0055, 0.163)
    if (!low) {
      knot(0.455, distance + height + 0.091, lobes * 0.0016, 0.054)
      knot(0.545, distance + height + 0.091, lobes * 0.0016, 0.054)
    }
  }
}
