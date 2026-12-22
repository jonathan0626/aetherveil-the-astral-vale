import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Matrix4,
  PlaneGeometry,
  Vector3,
} from 'three'
import { assembleStatic } from '../src/realm/static-batch.js'
test('static batches preserve indices, seams, transforms and original geometry', () => {
  const plane = new PlaneGeometry(2, 2)
  const triangle = new BufferGeometry()
  triangle.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
  triangle.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2))
  triangle.computeVertexNormals()
  const matrix = new Matrix4()
    .makeRotationY(Math.PI / 2)
    .scale(new Vector3(1, 2, 3))
    .setPosition(5, 1, 2)
  const parts = [
    { g: plane, offset: [1, 2, 3] },
    { g: triangle, matrix },
  ]
  const batch = assembleStatic(parts, true)
  assert.deepEqual([...batch.index.array], [...plane.index.array, 4, 5, 6])
  assert.deepEqual(
    [...batch.attributes.uv.array],
    [...plane.attributes.uv.array, ...triangle.attributes.uv.array],
  )
  assert.deepEqual([...batch.attributes.position.array.slice(0, 3)], [0, 3, 3])
  assert.deepEqual([...batch.attributes.position.array.slice(-3)], [5, 3, 2])
  assert.equal(batch.attributes.normal.getX(4), 1)
  assert.equal(plane.attributes.position.getX(0), -1)
  assert.equal(triangle.attributes.normal.getZ(0), 1)
  assert.equal(assembleStatic(parts).attributes.uv, undefined)
  assert.ok(batch.boundingSphere.radius > 0)
})

test('batches with more than 65,535 vertices cannot wrap indices', () => {
  const tile = new PlaneGeometry()
  const batch = assembleStatic(Array.from({ length: 16385 }, () => ({ g: tile })))
  assert.ok(batch.index.array instanceof Uint32Array)
  const finalTile = batch.index.array.slice(-tile.index.count)
  assert.deepEqual(
    [...finalTile],
    [...tile.index.array].map((index) => 65536 + index),
  )
})

test('matte batches pack linear albedo and bake shade using final world height', () => {
  const g = new PlaneGeometry()
  const batch = assembleStatic([
    { g, color: new Color(1, 0.5, 0), offset: [0, 2, 0] },
    { g, color: new Color(0, 0.5, 1), matrix: new Matrix4().makeTranslation(0, -2, 0) },
  ])
  const tint = batch.getAttribute('color')
  assert.ok(tint.array instanceof Uint8Array)
  assert.ok(tint.normalized)
  assert.equal(tint.count, batch.getAttribute('position').count)
  assert.equal(tint.getX(0), 1)
  assert.ok(Math.abs(tint.getY(0) - 0.5) < 1 / 255)
  assert.equal(tint.getX(4), 0)
  assert.ok(tint.getZ(4) > 0.7 && tint.getZ(4) < 0.8)
  assert.equal(g.getAttribute('color'), undefined)
  assert.equal(assembleStatic([{ g }]).getAttribute('color'), undefined)
})
