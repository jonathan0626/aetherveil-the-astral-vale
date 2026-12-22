import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { sceneryBatch } from '../src/realm/land.js'

test('rocks keep reflected silhouettes and their colour across visibility changes', () => {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 4)
  const positions = [
    [-20, 0, -6],
    [0, 6, -6],
    [0, 0, -6],
    [12, 0, -6],
  ]
  for (const [i, p] of positions.entries()) {
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(...p))
    mesh.setColorAt(i, new T.Color(i / 4, 0, 0))
  }
  const cull = sceneryBatch(mesh)
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 20)
  function view(x, y) {
    camera.position.set(x, y, 0)
    camera.updateMatrixWorld()
    const f = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    cull(f)
  }
  function check(i) {
    assert.equal(mesh.count, 1)
    assert.ok(mesh.visible)
    assert.deepEqual([...mesh.instanceMatrix.array.slice(12, 15)], positions[i])
    assert.equal(mesh.instanceColor.array[0], i / 4)
  }
  assert.equal(mesh.count, 4)
  view(0, 0)
  check(2)
  view(0, -6)
  check(1)
  const v = mesh.instanceMatrix.version
  view(0, 6)
  assert.equal(mesh.instanceMatrix.version, v)
  view(24, 0)
  assert.ok(!mesh.visible)
  assert.equal(mesh.count, 0)
  view(12, 0)
  check(3)
  cull(null)
  assert.equal(mesh.count, 4)
  assert.equal(mesh.instanceMatrix.array[12], -20)
})
