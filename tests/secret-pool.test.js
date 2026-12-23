import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { secretPool } from '../src/realm/secret-pool.js'
import { surface } from '../src/realm/valley.js'

test('pond spirits rise together on foot and settle again as the traveller leaves', () => {
  const scene = new Scene()
  const { update } = secretPool(scene, false)
  const root = scene.getObjectByName('Twin tides')
  const { x, z } = root.position
  const y = surface(x, z)
  const sun = root.getObjectByName('Sun koi')
  const moon = root.getObjectByName('Moon koi')
  update(0, { x, y: y + 18, z })
  assert.ok(sun.position.y < 0.1 && moon.position.y < 0.1)
  for (let i = 0; i < 60; i++) {
    update(i / 9, { x, y, z })
    assert.ok(sun.position.y > 0.72 && moon.position.y > 0.72)
    assert.ok(sun.position.distanceTo(moon.position) > 2.4)
    assert.ok(Math.abs(sun.position.x + moon.position.x) < 1e-8)
    assert.ok(Math.abs(sun.position.z + moon.position.z) < 1e-8)
    assert.ok(Math.abs(Math.hypot(...sun.morphTargetInfluences) - 1) < 1e-8)
  }
  update(7, { x: x + 12, y, z })
  assert.ok(sun.position.y < 0.1 && moon.position.y < 0.1)
})

test('spring batches its petals and shoreline, freezing the koi outside the clearing', () => {
  for (const low of [true, false]) {
    const scene = new Scene()
    const { update } = secretPool(scene, low)
    const root = scene.getObjectByName('Twin tides')
    const fish = root.getObjectByName('Sun koi')
    function measure(time, distance) {
      const { x, y, z } = root.position
      update(time, { x: x + distance, y, z })
      let draws = 0,
        triangles = 0
      root.traverseVisible((o) => {
        if (!o.isMesh) return
        draws++
        triangles += o.geometry.index.count / 3
        for (const attribute of Object.values(o.geometry.attributes)) {
          assert.ok(attribute.array.every(Number.isFinite))
        }
      })
      return { draws, triangles }
    }
    const near = measure(0, 1)
    assert.equal(near.draws, 4)
    assert.ok(near.triangles < (low ? 8000 : 13000))
    const pose = fish.position.clone()
    assert.equal(measure(1, 50).draws, 2)
    assert.equal(measure(2, 99).draws, 0)
    assert.ok(fish.position.equals(pose))
    assert.deepEqual(measure(3, 0), near)
    assert.ok(!fish.position.equals(pose))
  }
})
