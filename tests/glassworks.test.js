import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { glassworks } from '../src/realm/glassworks.js'
import { move, newPilot, obstacles, surface } from '../src/realm/valley.js'

const site = { id: 'glassworks', x: 598, y: 45, z: -119 }
test('both glassworks presets let a walker enter and leave but keep the kiln, benches and roof solid', () => {
  const full = glassworks(site, false)
  for (const low of [false, true]) {
    const { solids, lintels } = low ? glassworks(site, true) : full
    assert.deepEqual(solids, full.solids)
    assert.deepEqual(lintels, full.lintels)
    const world = obstacles(solids, lintels)
    const blocked = (x, y, z) => world.blocked(x + site.x, site.y + y, site.z + z)
    for (let z = -2.8; z <= 40; z += 0.25) {
      for (const x of [-2, 0, 2]) {
        const ground = surface(site.x + x, site.z + z) - site.y
        assert(!blocked(x, ground, z))
      }
    }
    const pilot = { ...newPilot(), x: site.x, y: site.y, z: site.z + 17 }
    for (let i = 0; i < 36; i++) move(pilot, { forward: 1 }, 0.1, world)
    assert(Math.abs(pilot.z - site.z) < 0.5 && pilot.onGround)
    for (let i = 0; i < 23; i++) move(pilot, { forward: -1 }, 0.1, world)
    assert(pilot.z > site.z + 9 && pilot.onGround)
    for (const [x, y, z] of [
      [0, 0, -3.5],
      [0, 2, -4],
      [0, 5, 8],
      [0, 11, 0],
      [0, 15, -5.72],
      [-6.8, 0, 3],
      [4.75, 0, 0.5],
      [-4.75, 0, 0.5],
      [4.33, 0, -6.8],
    ])
      assert(blocked(x, y, z))
    assert(!blocked(0, 20, -5.72))
    assert(world.support(site.x, 80, site.z, site.y) > site.y + 10)
  }
})

test('the forge lights up before the lantern appears, then sleeps at distance', () => {
  for (const low of [true, false]) {
    const { group, update } = glassworks(site, low, new Texture(), new Texture())
    const lantern = group.getObjectByName('Firefly lantern')
    const sparks = group.getObjectByName('Rising embers')
    const kiln = group.getObjectByName('Kiln')
    const light = kiln.material.color.r
    function budget() {
      let calls = 0,
        triangles = 0
      group.traverseVisible((obj) => {
        if (obj.geometry) calls++
        if (obj.isMesh) triangles += obj.geometry.index.count / 3
      })
      return { calls, triangles }
    }
    assert(!sparks.visible && !lantern.visible)
    update(1, site, 1, 0)
    assert(sparks.visible && !lantern.visible)
    assert(kiln.material.color.r > light * 2)
    update(2, site, 2, 1)
    assert(lantern.visible)
    const position = lantern.position.clone()
    const version = sparks.geometry.attributes.position.version
    update(2, site, 2, 1)
    assert.equal(sparks.geometry.attributes.position.version, version)
    update(3, site, 2, 1)
    assert(position.distanceTo(lantern.position) > 0.001)
    assert(budget().calls <= 9 && budget().triangles < (low ? 15000 : 21000))
    group.traverse((obj) => {
      if (!obj.geometry) return
      for (const a of Object.values(obj.geometry.attributes)) assert(a.array.every(Number.isFinite))
    })
    const paused = sparks.geometry.attributes.position.version
    const atDistance = (d) => ({ x: site.x - d, z: site.z })
    update(4, atDistance(165), 2, 1)
    assert(budget().calls === 2 && budget().triangles < 1500)
    assert.equal(sparks.geometry.attributes.position.version, paused)
    update(5, atDistance(331), 2, 1)
    assert(!group.visible)
    update(6, atDistance(320), 2, 1)
    assert(!group.visible)
    update(7, site, 0, 1)
    assert(group.visible && !lantern.visible && !sparks.visible)
  }
})
