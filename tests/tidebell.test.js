import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { tidebell } from '../src/realm/tidebell.js'
import { obstacles, surface } from '../src/realm/valley.js'

const shrine = { id: 'tidebell', x: 443, z: 588, y: 39 }
test('the coral shrine has a clear processional path under a solid bell and an open signal pad', () => {
  const { x, y, z } = shrine
  const { solids, lintels } = tidebell(shrine, true)
  const world = obstacles(solids, lintels)
  for (let i = -14; i <= 17; i += 0.25)
    for (const shift of [-1, 0, 1]) {
      const floor = Math.max(y, surface(x + shift, z + i))
      assert.equal(world.blocked(x + shift, floor, z + i), false)
    }
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32
    const u = x + Math.cos(a) * 3,
      v = z + Math.sin(a) * 3
    assert.equal(world.blocked(u, Math.max(y, surface(u, v)), v), false)
  }
  assert.equal(world.blocked(x, y + 5, z - 11), true)
  assert.equal(world.blocked(x + 6, y + 2, z - 11), true)
})
test('one strike displaces the bronze shell, delayed clapper and pool, with a fixed draw budget', () => {
  for (const low of [true, false]) {
    const { group, update } = tidebell(shrine, low, null, new Texture())
    const shell = group.getObjectByName('Tide bell')
    const weight = group.getObjectByName('Striker')
    const ripples = group.getObjectByName('Echo pool').material.uniforms.ring
    const geometry = new Map()
    let triangles = 0
    group.traverse((o) => {
      if (!o.isMesh) return
      geometry.set(o, o.geometry)
      for (const attr of Object.values(o.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite))
      triangles += o.geometry.index.count / 3
    })
    assert.ok(geometry.size <= 10)
    assert.ok(triangles < (low ? 22000 : 40000))
    update(1, shrine, 0.2, false)
    assert.ok(shell.rotation.z === 0)
    update(1.1, shrine, 0.3, true)
    assert.equal(ripples.value, 0)
    update(1.4, shrine, 0.4, true)
    assert.ok(shell.rotation.z > 0.155)
    assert.ok(weight.rotation.z < shell.rotation.z)
    assert.ok(ripples.value > 2.3)
    update(10, shrine, 1, true)
    assert.ok(Math.abs(shell.rotation.z) === 0)
    assert.ok(ripples.value > 38)
    update(11, { ...shrine, x: shrine.x + 165 }, 1, true)
    assert.equal(group.getObjectByName('Staghorn beds').visible, false)
    update(12, { ...shrine, x: shrine.x + 350 }, 1, true)
    assert.equal(group.visible, false)
    for (const [mesh, g] of geometry) assert.equal(mesh.geometry, g)
  }
})
