import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { skyhouse } from '../src/realm/skyhouse.js'
import { halls, move, newPilot, obstacles, surface } from '../src/realm/valley.js'

const site = halls.find((s) => s.id === 'skyhouse')

test('Whalewatch allows a round trip through its door and a vertical flight through its oculus', () => {
  const high = skyhouse(site, false)
  const low = skyhouse(site, true)
  assert.deepEqual(high.lintels, low.lintels)
  assert.deepEqual(high.solids, low.solids)
  const world = obstacles(high.solids, high.lintels)
  const blocked = (x, z, y = 0) => world.blocked(site.x + x, site.y + y, site.z + z)
  for (let x = -2; x <= 2; x += 0.25)
    for (let z = -2.8; z <= 40; z += 0.2) {
      const ground = surface(site.x + x, site.z + z)
      assert.equal(world.blocked(site.x + x, ground, site.z + z), false)
      if (z < 14) assert.equal(ground, site.y)
    }
  const p = Object.assign(newPilot(), site, { z: site.z + 20 })
  for (let j = 0; j < 42; j++) move(p, { forward: 1 }, 0.1, world)
  assert.ok(Math.abs(p.z - site.z) < 1 && p.onGround)
  for (let j = 0; j < 42; j++) move(p, { forward: -1 }, 0.1, world)
  assert.ok(p.z - site.z > 18 && p.onGround)
  for (let y = 0; y <= 24; y += 0.2) assert.equal(blocked(0, 0, y), false)
  assert.equal(blocked(0, 11.6, 7), true)
  assert.equal(blocked(0, 11.6, 3), false)
  assert.equal(blocked(0, -4.65), true)
  assert.equal(blocked(0, -11.6, 4.5), true)
  assert.equal(blocked(0, -8.2), false)
  for (const sign of [-1, 1]) {
    assert.equal(blocked(sign * 8, 0, 17), true)
    assert.equal(blocked(sign * 8, 0, 22), false)
    assert.equal(blocked(sign * 11.6, 0), true)
    assert.equal(blocked(sign * 5.18, -2.65), true)
    assert.equal(blocked(sign * 3, -4.65), false)
  }
})

test('the wheel, opal and whale respond to quest progress and stop animating at range', () => {
  for (const low of [true, false]) {
    const { group, update } = skyhouse(site, low, new Texture(), new Texture())
    const wheel = group.getObjectByName('Sidereal wheel')
    const opal = group.getObjectByName('Meridian opal')
    const whale = group.getObjectByName('Whale of the meridian')
    const stats = () => {
      let faces = 0,
        calls = 0
      group.traverseVisible((node) => {
        if (!node.isMesh) return
        faces += node.geometry.index.count / 3
        calls++
      })
      return { faces, calls }
    }
    update(0, site, 0)
    assert.equal(whale.visible, false)
    assert.equal(opal.material.uniforms.charge.value, 0)
    const angle = wheel.rotation.z
    update(1, site, 1)
    assert.equal(whale.visible, false)
    assert.notEqual(wheel.rotation.z, angle)
    assert.equal(opal.material.uniforms.charge.value, 1)
    update(2, site, 2, 1)
    assert.equal(whale.visible, true)
    const starHeight = whale.position.y
    update(3, site, 2, 1)
    assert.notEqual(whale.position.y, starHeight)
    const { faces, calls } = stats()
    assert.ok(calls <= 10)
    assert.ok(faces < (low ? 30000 : 50000))
    const last = wheel.rotation.z
    update(4, { ...site, x: site.x + 210 }, 2, 1)
    assert.equal(wheel.rotation.z, last)
    assert.equal(stats().calls, 2)
    update(5, { ...site, z: site.z + 331 }, 2, 1)
    assert.equal(stats().calls, 0)
    update(6, site, 0)
    assert.equal(whale.visible, false)
  }
})
