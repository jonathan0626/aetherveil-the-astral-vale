import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { farPlane } from '../src/realm/valley.js'
import { peaks } from '../src/realm/terrain-surface.js'
import { distantGrid } from '../src/realm/terrain-lod.js'
for (const n of [34, 48]) {
  for (const step of [2, 4, 8])
    test(
      'Distant ' +
        n +
        'x' +
        n +
        ' tiles at step ' +
        step +
        ' keep their entire fine border and cover the interior once',
      () => {
        const indices = distantGrid(n, step),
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
        assert.ok(indices.length < 6 * n * n * (step === 8 ? 0.11 : step === 4 ? 0.18 : 0.46))
      },
    )
}

test('the reflected ridge covers the visible arc through north without changing the main pass', () => {
  for (const low of [true, false]) {
    const scene = new Scene(),
      pass = { mirror: false }
    peaks(scene, low, null, pass)
    const ridge = scene.children[0],
      { index, drawRange, parameters } = ridge.geometry
    const camera = new PerspectiveCamera(61, 1.78, 0.05, farPlane)
    const stride = parameters.widthSegments + 1
    camera.position.set(-10, 8, 64)
    function draw(mirror) {
      pass.mirror = mirror
      ridge.onBeforeRender(null, scene, camera)
      const { start, count } = drawRange
      assert.ok(count > 0 && start + count <= index.count)
      const begin = index.array[start],
        end = index.array[start + count - 2]
      return { count, start, left: begin % stride, right: end % stride }
    }
    for (let i = 0; i < 32; i++) {
      camera.rotation.y = (i * Math.PI) / 16
      camera.updateMatrixWorld()
      const main = draw(false),
        reflection = draw(true)
      assert.ok(reflection.count <= main.count * 0.28)
      assert.ok(main.left - reflection.left >= 0 && main.left - reflection.left <= 1)
      assert.ok(reflection.right - main.right >= 0 && reflection.right - main.right <= 1)
      assert.deepEqual(draw(false), main)
    }
  }
})
