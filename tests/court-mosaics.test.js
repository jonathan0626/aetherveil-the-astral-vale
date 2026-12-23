import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { alignPavement } from '../src/realm/court-mosaics.js'

test('the nave, herbary and library occupy distinct regions of one floor atlas', () => {
  const vertices = [
    [-10, 17],
    [10, 17],
    [10, -17],
    [-10, -17],
    [-20, 6],
    [-20, -6],
    [-10, -6],
    [-10, 6],
    [20, -6],
    [20, 6],
    [10, 6],
    [10, -6],
  ]
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      vertices.flatMap(([x, z]) => [x, 0, z]),
      3,
    ),
  )
  // Server-side geometry tests omit textures and UVs.
  alignPavement(g)
  const uv = new Float32BufferAttribute(new Float32Array(2 * vertices.length), 2)
  g.setAttribute('uv', uv)
  alignPavement(g)
  const coordinates = uv.array.slice()
  alignPavement(g)
  assert.deepEqual(uv.array, coordinates)
  assert.equal(uv.getY(0), 0.25)
  assert.equal(uv.getY(2), 1)
  assert.equal(uv.getX(0), 0)
  assert.equal(uv.getX(2), 1)
  for (let i = 4; i < uv.count; i++) {
    assert.ok(uv.getY(i) > 0 && uv.getY(i) < 0.25)
    assert.equal(uv.getX(i), i < 6 ? 0 : i === 8 || i === 9 ? 1 : 0.5)
  }
  // Both wing runners meet the crossing at z=0, with a gutter on either side.
  assert.equal((uv.getY(6) + uv.getY(7)) / 2, 0.125)
  assert.equal((uv.getY(10) + uv.getY(11)) / 2, 0.125)
})
