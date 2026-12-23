import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { amberMill } from '../src/realm/amber-mill.js'
import { obstacles } from '../src/realm/valley.js'

// A local fixture over the lake isolates building colliders from terrain.
const site = { x: 0, y: 37, z: 0, en: 'Honeywind Mill' }

test('both mill presets preserve the approach, buildings and open air over the roofs', () => {
  const { solids, lintels } = amberMill(site, false)
  const mobile = amberMill(site, true)
  assert.deepEqual(mobile.solids, solids)
  assert.deepEqual(mobile.lintels, lintels)
  const world = obstacles(solids, lintels)
  for (let x = -3; x <= 3; x += 0.25) {
    for (let z = -7; z <= 32; z += 0.5) {
      assert.equal(world.blocked(x, site.y, z), false)
    }
  }
  assert.ok(world.blocked(0, site.y + 1, -21))
  assert.ok(world.blocked(10.84, site.y + 4, -10))
  assert.ok(world.blocked(-7.93, site.y + 1, -5.65))
  assert.equal(world.blocked(10.84, site.y + 10, -10), false)
  assert.equal(world.blocked(0, site.y + 22, -21), false)
  const shifted = amberMill({ ...site, x: 453, z: 212 }, true)
  for (const [list, original] of [
    [shifted.solids, solids],
    [shifted.lintels, lintels],
  ])
    for (const [i, item] of list.entries()) {
      assert.equal(item.x, original[i].x + 453)
      assert.equal(item.z, original[i].z + 212)
    }
})

test('honeywind accelerates without snapping, warms windows and sleeps beyond the ridge', () => {
  for (const low of [true, false]) {
    const { group, update } = amberMill(site, low, new Texture(), new Texture())
    const wheel = group.getObjectByName('Windshaft')
    const cloth = group.getObjectByName('Sun linen')
    const glow = group.getObjectByName('Hearth light')
    const pollen = group.getObjectByName('Golden pollen')
    const renderCost = () => {
      let calls = 0,
        triangles = 0
      group.traverseVisible((obj) => {
        if (!obj.isMesh && !obj.isPoints) return
        calls++
        if (obj.isMesh) triangles += obj.geometry.index.count / 3
      })
      return { calls, triangles }
    }
    const base = wheel.rotation.z
    const initial = glow.material.color.r
    assert.ok(!pollen.visible)
    update(0.1, site, false)
    const idle = wheel.rotation.z - base
    assert.ok(idle > 0)
    const before = wheel.rotation.z
    update(0.1, site, true)
    assert.equal(wheel.rotation.z, before)
    for (let i = 2; i <= 12; i++) update(i / 10, site, true)
    assert.ok(wheel.rotation.z - before > idle * 22)
    assert.equal(cloth.rotation.z, wheel.rotation.z)
    assert.ok(pollen.visible)
    assert.ok(glow.material.color.r > initial * 2)
    assert.ok(renderCost().calls <= 7)
    assert.ok(renderCost().triangles < (low ? 16000 : 24500))
    update(2, { x: 180, z: 0 }, true)
    assert.equal(renderCost().calls, 4)
    assert.ok(renderCost().triangles < (low ? 5000 : 8000))
    assert.ok(!pollen.visible)
    const paused = wheel.rotation.z
    update(4, { x: 375, z: 0 }, true)
    assert.equal(renderCost().calls, 0)
    assert.equal(wheel.rotation.z, paused)
    update(5, { x: 340, z: 0 }, true)
    assert.equal(renderCost().calls, 0)
    update(6, site, false)
    assert.ok(group.visible && !pollen.visible)
    group.traverse((obj) => {
      if (!obj.geometry) return
      for (const a of Object.values(obj.geometry.attributes))
        assert.ok(a.array.every(Number.isFinite))
    })
  }
})
