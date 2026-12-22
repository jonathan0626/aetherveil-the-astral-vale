import test from 'node:test'
import assert from 'node:assert/strict'
import { distantGrid } from '../src/realm/terrain-lod.js'
for (const n of [34, 48]) {
  test(
    'Distant ' + n + 'x' + n + ' tiles keep their entire fine border and cover the interior once',
    () => {
      const indices = distantGrid(n),
        stride = n + 1
      const edges = new Map()
      const key = (a, b) => Math.min(a, b) * stride * stride + Math.max(a, b)
      const x = (a) => a % stride,
        z = (a) => Math.floor(a / stride)
      let area = 0
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i + 3)
        const winding = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a))
        assert.ok(winding > 0)
        area += winding / 2
        for (const [v, w] of [
          [a, b],
          [b, c],
          [c, a],
        ]) {
          assert.ok(Number.isInteger(v) && v >= 0 && v < stride * stride)
          const k = key(v, w)
          edges.set(k, (edges.get(k) || 0) + 1)
        }
      }
      assert.equal(area, n * n)
      for (let i = 0; i < n; i++) {
        for (const k of [
          key(i, i + 1),
          key(n * stride + i, n * stride + i + 1),
          key(i * stride, (i + 1) * stride),
          key(i * stride + n, (i + 1) * stride + n),
        ]) {
          assert.equal(edges.get(k), 1)
          edges.delete(k)
        }
      }
      for (const count of edges.values()) assert.equal(count, 2)
      assert.ok(indices.length < 6 * n * n * 0.46)
    },
  )
}
