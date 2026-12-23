import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { glasshouse } from '../src/realm/glasshouse.js'
import { sanctuaries, obstacles, surface, pathDistance } from '../src/realm/valley.js'

const site = sanctuaries.find((s) => s.id === 'glasshouse')

test('glasshouse paths stay clear beneath the vault on both quality levels', () => {
  const { solids } = glasshouse(site, false)
  assert.deepEqual(solids, glasshouse(site, true).solids)
  const world = obstacles(solids)
  for (const { x, z, r, bottom } of solids) {
    if (bottom === undefined) {
      assert.ok(pathDistance(x, z) - r > 6)
      assert.equal(world.blocked(x, surface(x, z), z), true)
    }
  }
  for (let dx = -3; dx <= 3; dx += 0.5) {
    for (let dz = -16; dz <= 22; dz += 0.25) {
      const x = site.x + dx,
        z = site.z + dz,
        y = surface(x, z)
      assert.equal(world.blocked(x, y, z), false)
      assert.equal(world.support(x, y, z, y), y)
    }
  }
  // Aerial travel collides with the upper lantern and the eave above the gate.
  assert.ok(world.blocked(site.x, site.y + 10.9, site.z - 13))
  assert.ok(world.blocked(site.x, site.y + 5.2, site.z - 5.3))
})

test('the glasswing flaps mirrored shared wings and stops moving beyond its draw range', () => {
  for (const low of [true, false]) {
    const { group, update } = glasshouse(site, low, new Texture(), new Texture())
    const creature = group.getObjectByName('Glasswing')
    const left = group.getObjectByName('Left wing')
    const right = group.getObjectByName('Right wing')
    assert.equal(left.geometry, right.geometry)
    assert.equal(left.scale.x, -right.scale.x)
    const panes = group.getObjectByName('Opaline vault').material
    assert.ok(panes.forceSinglePass && panes.transparent && !panes.depthWrite)
    const measure = (time, distance) => {
      update(time, { x: site.x + distance, z: site.z })
      let draws = 0,
        triangles = 0
      group.traverseVisible((obj) => {
        if (!obj.isMesh && !obj.isSprite) return
        draws++
        triangles += obj.geometry.index.count / 3
      })
      return { draws, triangles }
    }
    const near = measure(1, 0)
    assert.ok(near.draws <= 9 && near.triangles < (low ? 14500 : 28000))
    const angle = left.rotation.y
    const pose = creature.position.clone()
    measure(2, 0)
    assert.notEqual(left.rotation.y, angle)
    assert.equal(left.rotation.y, -right.rotation.y)
    assert.ok(!creature.position.equals(pose))
    const paused = creature.position.clone()
    assert.equal(measure(3, 180).draws, 3)
    assert.ok(!creature.visible && creature.position.equals(paused))
    assert.equal(measure(4, 360).draws, 0)
    assert.equal(measure(5, 320).draws, 0)
    assert.deepEqual(measure(6, 0), near)
    assert.ok(creature.visible && !creature.position.equals(paused))
    group.traverse((o) => {
      if (!o.isMesh) return
      for (const attr of Object.values(o.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite))
    })
  }
})
