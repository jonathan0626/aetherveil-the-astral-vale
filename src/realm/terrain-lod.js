// Keep every vertex on a mixed-detail boundary. Two horizon tiles can
// explicitly agree to share a coarser edge via opposite bits in "paired".
export function distantGrid(n, step = 2, paired = 0) {
  if (!Number.isInteger(n) || n < 2 || n % 2 !== 0)
    throw new RangeError('Expected an even grid size')
  if (![2, 4, 8].includes(step)) throw new RangeError('Expected a two-, four- or eight-cell step')
  const stride = n + 1
  const out = []
  // The 34-cell mobile grid ends with a two-cell strip. Subdivide
  // boundary edges by their actual length so every LOD stays watertight.
  for (let z = 0; z < n; z += step) {
    const height = Math.min(step, n - z)
    for (let x = 0; x < n; x += step) {
      const width = Math.min(step, n - x)
      const a = z * stride + x,
        b = a + stride * height,
        c = b + width,
        d = a + width
      // Two horizon neighbours can decimate their common edge together.
      // Bits W S E N always refer to world directions, not the camera.
      const west = !x && !(paired & 1),
        south = z + height === n && !(paired & 2)
      const east = x + width === n && !(paired & 4),
        north = !z && !(paired & 8)
      if (!west && !east && !south && !north) {
        out.push(a, b, d, b, c, d)
        continue
      }
      const center = (a + c) / 2
      const edge = (v, w, parts) => {
        const delta = (w - v) / parts
        for (let i = 0; i < parts; i++) out.push(center, v + i * delta, v + (i + 1) * delta)
      }
      edge(a, b, west ? height : 1)
      edge(b, c, south ? width : 1)
      edge(c, d, east ? height : 1)
      edge(d, a, north ? width : 1)
    }
  }
  return out
}
