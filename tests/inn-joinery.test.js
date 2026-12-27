import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { frame, masonry } from '../src/realm/citadel-mesh.js'
import { dressInn } from '../src/realm/inn-joinery.js'

test('inn joinery leaves the walk to Rowan open and reuses the market batches', () => {
  for (const low of [true, false]) {
    const scene = new Group()
    const finish = new MeshBasicMaterial({ side: DoubleSide })
    const batch = masonry({ wood: finish, cloth: finish, glow: finish, brass: finish })
    dressInn(frame(0, 0, 0), 11.3, 9.5, batch, low)
    batch.build(scene)
    assert.equal(scene.children.length, 4)
    let triangles = 0
    for (const { geometry } of scene.children) {
      const { position, normal } = geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(normal.array.every(Number.isFinite))
      triangles += geometry.index.count / 3
    }
    assert.ok(triangles <= (low ? 1750 : 3000))
    // Keep both standing and crouch-height sightlines open to Rowan's perch.
    for (const x of [-1, 0, 1]) {
      for (const y of [0.9, 1.63]) {
        const start = new Vector3(x, y, 0)
        const delta = new Vector3(0, 1.365, -5.1).sub(start)
        const end = delta.length()
        const sight = new Raycaster(start, delta.normalize(), 0, end)
        assert.equal(sight.intersectObjects(scene.children).length, 0)
      }
    }
  }
})
