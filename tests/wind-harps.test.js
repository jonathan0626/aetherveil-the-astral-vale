import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { havens, obstacles, pathDistance, surface } from '../src/realm/valley.js'
import { windHarps } from '../src/realm/wind-harps.js'

const site = havens.find((s) => s.id === 'harps')

test('Wind Harps leaves room on the trail and keeps a walkable passage under the strings', () => {
  const { solids } = windHarps(site, false)
  assert.deepEqual(windHarps(site, true).solids, solids)
  for (const { x, z, r } of solids) {
    assert.ok(Math.hypot(x - site.x, z - site.z) - r >= 7)
    assert.ok(pathDistance(x, z) - r >= 5)
  }
  const world = obstacles(solids)
  for (let z = site.z - 19; z <= site.z + 11; z += 0.25) {
    const y = surface(site.x, z)
    assert.equal(world.blocked(site.x, y, z), false)
    assert.equal(world.support(site.x, y, z, y), y)
  }
  const lintel = solids.find((s) => s.x === site.x && s.bottom !== undefined)
  assert.ok(world.blocked(site.x, lintel.bottom, lintel.z))
})

test('a single dynamic batch animates wires and chimes only while the player is near', () => {
  for (const low of [true, false]) {
    const { group, update } = windHarps(site, low, new Texture(), new Texture())
    const geometry = group.children.map((mesh) => mesh.geometry)
    const triangles = geometry.reduce((n, g) => n + g.index.count / 3, 0)
    assert.ok(triangles < (low ? 15000 : 28000))
    for (const g of geometry) {
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
    }

    const sound = group.getObjectByName('Strings and chimes')
    const wires = sound.geometry.attributes.position
    const rest = wires.array.slice()
    const at = (distance) => ({ x: site.x + distance, z: site.z })
    const calls = () => {
      let n = 0
      group.traverseVisible((o) => {
        if (o.isMesh || o.isSprite) n++
      })
      return n
    }
    update(1, site)
    assert.ok(calls() <= 7)
    assert.equal(sound.visible, true)
    assert.ok(!rest.every((v, i) => v === wires.array[i]))
    const version = wires.version
    update(1, site)
    update(2, at(180))
    assert.equal(wires.version, version)
    assert.equal(sound.visible, false)
    assert.equal(calls(), 3)
    update(3, at(360))
    assert.equal(calls(), 0)
    update(4, at(320))
    assert.equal(calls(), 0)
    update(5, site)
    assert.equal(wires.version, version + 1)
    assert.ok(geometry.every((g, i) => group.children[i].geometry === g))
  }
})
