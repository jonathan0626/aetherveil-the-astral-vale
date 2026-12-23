import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { wagonCamp } from '../src/realm/wagon-camp.js'
import { obstacles } from '../src/realm/valley.js'

const site = { x: 38, z: 484, y: 48 }
test('the caravan and telescope leave a clear approach to the fire on either preset', () => {
  const mobile = wagonCamp(site, true)
  const high = wagonCamp(site, false)
  assert.deepEqual(mobile.solids, high.solids)
  assert.deepEqual(mobile.lintels, high.lintels)
  const world = obstacles(high.solids, high.lintels)
  for (let x = -3; x <= 3; x += 0.25)
    for (let z = -4; z <= 16; z += 0.25) {
      assert.equal(world.barrier(site.x + x, site.y, site.z + z), undefined)
      for (const s of high.solids)
        assert.ok(Math.hypot(s.x - site.x - x, s.z - site.z - z) > s.r + 0.34)
    }
  assert.ok(world.barrier(site.x - 5, site.y, site.z - 9))
  assert.ok(world.barrier(site.x + 6.48, site.y, site.z - 5.27))
  assert.ok(!world.barrier(site.x - 3, site.y, site.z - 5.66))
  assert.ok(world.barrier(site.x - 3, site.y + 2, site.z - 5.66))
})

test('lantern spirits approach at dusk, hide on a high flyover and sleep outside the clearing', () => {
  for (const low of [true, false]) {
    const { group, update } = wagonCamp(site, low, new Texture(), new Texture())
    const spirits = group.getObjectByName('Wandering lights')
    const sample = () => {
      let calls = 0,
        triangles = 0
      group.traverseVisible((obj) => {
        if (!obj.geometry) return
        calls++
        if (obj.isMesh) triangles += obj.geometry.index.count / 3
      })
      return { calls, triangles }
    }
    update(1, site, 0)
    const noon = spirits.scale.x,
      brightness = spirits.material.color.r
    update(2, site, 1)
    assert.ok(spirits.visible && spirits.scale.x > noon && spirits.material.color.r > brightness)
    assert.equal(sample().calls, 6)
    assert.ok(sample().triangles < (low ? 8500 : 13000))
    update(3, { ...site, y: 100 }, 1)
    assert.ok(!spirits.visible)
    update(4, { ...site, x: site.x + 112 })
    assert.equal(sample().calls, 2)
    const paused = spirits.rotation.y
    update(5, { ...site, x: site.x + 213 })
    update(6, { ...site, x: site.x + 202 })
    assert.equal(sample().calls, 0)
    assert.equal(spirits.rotation.y, paused)
    update(7, site)
    assert.ok(spirits.visible && sample().calls === 6)
  }
})
