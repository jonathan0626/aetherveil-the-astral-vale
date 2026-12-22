// Coarsen the interior of a terrain tile without removing ANY vertex on its
// boundary. Adjacent tiles can therefore use different detail without seams.
export function distantGrid(n) {
  if (!Number.isInteger(n) || n < 2 || n % 2 !== 0)
    throw new RangeError('Expected an even grid size')
  const stride = n + 1
  const out = []
  for (let z = 0; z < n; z += 2) {
    for (let x = 0; x < n; x += 2) {
      const a = z * stride + x,
        b = a + stride * 2,
        c = b + 2,
        d = a + 2
      if (x && z && x + 2 < n && z + 2 < n) {
        out.push(a, b, d, b, c, d)
        continue
      }
      const center = a + stride + 1
      const edge = (v, w, split) => {
        if (split) out.push(center, v, (v + w) / 2, center, (v + w) / 2, w)
        else out.push(center, v, w)
      }
      edge(a, b, x === 0)
      edge(b, c, z + 2 === n)
      edge(c, d, x + 2 === n)
      edge(d, a, z === 0)
    }
  }
  return out
}
