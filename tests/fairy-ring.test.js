import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { fairyRing } from '../src/realm/fairy-ring.js'
import { obstacles } from '../src/realm/valley.js'

// Probe the freestanding model above the terrain to isolate collider clearance.
const clearings = [
  { x: -253, z: 65, y: 90 },
  { x: 218, z: 144, y: 90 },
]

test('both geodes keep a four metre walking lane and consistent rock colliders', () => {
  const colors = []
  for (const site of clearings) {
    const { solids, group } = fairyRing(site, false)
    assert.deepEqual(solids, fairyRing(site, true).solids)
    const world = obstacles(solids)
    for (let x = -2; x <= 2; x += 0.125)
      for (let z = -14; z <= 14; z += 0.25)
        assert.equal(world.blocked(site.x + x, site.y, site.z + z), false)
    for (const side of [-1, 1]) {
      const x = site.x + 4.87 * side,
        z = site.z - 0.56 * side
      assert.ok(world.blocked(x, site.y + 0.34, z))
      assert.equal(world.blocked(x, site.y + 11, z), false)
    }
    colors.push(group.getObjectByName('Lantern swarm').material.color.getHex())
  }
  assert.notEqual(colors[0], colors[1])
})

test('fairy rings attract the swarm, react to height and go dormant at range', () => {
  for (const low of [true, false]) {
    const site = clearings[0],
      tex = new Texture()
    const { group, update } = fairyRing(site, low, tex, tex)
    const swarm = group.getObjectByName('Lantern swarm')
    const particles = swarm.geometry.attributes.position
    const bells = group.getObjectByName('Luminous bells')
    const at = (time, x = 0, y = 0) => {
      update(time, { ...site, x: site.x + x, y: site.y + y })
      let draws = 0,
        triangles = 0
      group.traverseVisible((o) => {
        if (!o.geometry) return
        draws++
        if (o.isMesh) triangles += o.geometry.index.count / 3
      })
      return { draws, triangles }
    }
    at(0, 0, 23)
    const previous = particles.version,
      light = bells.material.color.r
    const near = at(1)
    assert.ok(near.draws <= 6 && near.triangles < 10000)
    assert.ok(particles.version > previous)
    assert.ok(bells.material.color.r > light)
    const far = at(2, 110)
    assert.equal(far.draws, 2)
    assert.ok(far.triangles < near.triangles)
    const version = particles.version
    assert.equal(at(3, 161).draws, 0)
    assert.equal(at(4, 155).draws, 0)
    assert.equal(particles.version, version)
    assert.deepEqual(at(5, 0), near)
  }
})
