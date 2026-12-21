import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Matrix4, PlaneGeometry, Scene } from 'three'
import { assembleStatic } from '../src/garden/static-batch.js'
import { ParkStarlight } from '../src/garden/starlight.js'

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

test('compact gardens retain animated starlight in one smaller draw', () => {
  const scene = new Scene()
  const model = { groveLights: [] }
  const dense = new ParkStarlight(scene, model)
  const compact = new ParkStarlight(scene, model, true)
  const count = (stars) => stars.mesh.geometry.index.count
  assert.ok(count(compact) < count(dense))
  assert.equal(scene.children.length, 2)
  compact.update(0.1, 1, { x: 2, z: -3 })
  assert.equal(compact.uniforms.clockTime.value, 0.1)
  assert.deepEqual(compact.uniforms.walker.value.toArray(), [2, -3])
  compact.dispose()
  dense.dispose()
  assert.equal(scene.children.length, 0)
})
