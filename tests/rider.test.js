import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { createRider } from '../src/rider/index.js'

test('the kitten and broom fit around the saddle and batch by finish', () => {
  const { root } = createRider()
  const box = new Box3().setFromObject(root, true)
  assert.ok(box.min.z < -1.2 && box.max.z > 1)
  assert.ok(box.min.y > -0.45 && box.max.y < 1.65)
  let batches = 0
  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    batches++
    const { attributes, index } = mesh.geometry
    for (const attr of Object.values(attributes)) {
      assert.equal(attr.count, attributes.position.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    assert.ok(index.array.every((i) => i < attributes.position.count))
  })
  assert.ok(batches > 0 && batches < 32)
})

test('idle, flight, boost and landing leave the navigation pose alone', () => {
  const { root, update } = createRider()
  root.position.set(3, 2, 7)
  root.rotation.set(0.16, 1.34, -0.31)
  root.updateMatrix()
  const pose = root.matrix.clone()
  const eyes = root.getObjectByName('Gaze')
  let blink = false
  for (let i = 0; i < 900; i++) {
    const t = i / 60
    update(t, 1 / 60, {
      speed: i < 90 || i >= 850 ? 0 : 3 + 3 * Math.sin(t),
      bank: Math.cos(i / 33) * 0.43,
      boosting: i >= 100 && i < 300,
      landed: i >= 850,
    })
    root.updateMatrixWorld(true)
    assert.ok(root.matrix.equals(pose))
    root.traverse((node) => assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
    if (eyes.scale.y < 0.25) blink = true
  }
  assert.ok(blink)
  assert.equal(root.getObjectByName('Flight').position.y, 0)
})
