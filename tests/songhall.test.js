import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { songhall } from '../src/realm/songhall.js'
import { obstacles, move, newPilot, surface } from '../src/realm/valley.js'

const site = { id: 'songhall', x: -327, y: 52, z: 503 }

test('both qualities leave a continuous four-metre aisle into the Hall of Reeds', () => {
  const high = songhall(site, false)
  const low = songhall(site, true)
  assert.deepEqual(high.solids, low.solids)
  assert.deepEqual(high.lintels, low.lintels)
  const world = obstacles(high.solids, high.lintels)
  const blocked = (x, z, y = 0) => world.blocked(site.x + x, site.y + y, site.z + z)
  for (let x = site.x - 2; x <= site.x + 2; x += 0.25) {
    for (let z = site.z + 40; z >= site.z - 2.8; z -= 0.25) {
      assert.equal(world.blocked(x, surface(x, z), z), false)
    }
    assert.equal(world.blocked(x, site.y, site.z - 2.8), false)
  }
  const p = { ...newPilot(), x: site.x, z: site.z + 27, y: site.y }
  for (let i = 0; i < 112; i++) move(p, { forward: 1 }, 0.05, world)
  assert.ok(Math.hypot(p.x - site.x, p.z - site.z) < 1)
  assert.equal(p.y, site.y)
  for (let i = 0; i < 25; i++) move(p, { forward: 1 }, 0.05, world)
  assert.ok(p.z > site.z - 3.21 && p.z < site.z - 2.8)
  for (let i = 0; i < 60; i++) move(p, { forward: -1 }, 0.05, world)
  assert.ok(p.z > site.z + 8)
  for (const s of [-1, 1]) {
    assert.ok(blocked(7 * s, -2))
    assert.ok(blocked(4.92 * s, 0.72))
    assert.ok(blocked(3.17 * s, 4.61))
    assert.ok(blocked(3.88 * s, 10.15))
    assert.equal(blocked(4.61 * s, -2), false)
  }
  assert.ok(blocked(0, 7, 4))
  assert.ok(blocked(0, 0, 9))
  assert.equal(blocked(0, 0, 11), false)
  assert.equal(blocked(0, 0, 4), false)
  assert.ok(blocked(0, -7, 0))
  assert.ok(blocked(0, -4.1, 0))
})

test('gold notes wake with the music, freeze outside the hall and reuse their instance buffer', () => {
  for (const low of [false, true]) {
    const { group, update } = songhall(site, low, new Texture(), new Texture())
    const notes = group.getObjectByName('The returning refrain')
    const lamps = group.getObjectByName('Straw and indigo glass')
    const day = lamps.material.color.r
    const stats = () => {
      let draws = 0,
        triangles = 0
      group.traverseVisible((o) => {
        if (!o.geometry) return
        draws++
        if (o.isMesh) triangles += (o.geometry.index.count / 3) * (o.count ?? 1)
      })
      return { draws, triangles }
    }
    assert.equal(notes.visible, false)
    update(2, site, 1)
    const first = notes.count
    assert.ok(first > 0 && notes.visible)
    const buffer = notes.instanceMatrix
    const shape = buffer.array.slice()
    update(3, site, 2, 1)
    assert.ok(lamps.material.color.r > day)
    assert.ok(notes.count > first)
    assert.notDeepEqual(shape, buffer.array)
    assert.ok(buffer.array.every(Number.isFinite))
    assert.equal(notes.instanceMatrix, buffer)
    assert.ok(stats().draws <= 10)
    assert.ok(stats().triangles < (low ? 30000 : 50000))
    const version = buffer.version
    update(3, site, 2, 1)
    update(4, { ...site, z: site.z + 205 }, 2)
    assert.equal(stats().draws, 2)
    assert.ok(stats().triangles < 3500)
    update(5, { ...site, z: site.z + 345 }, 2)
    assert.equal(stats().draws, 0)
    assert.equal(buffer.version, version)
    update(6, site, 0)
    assert.equal(notes.visible, false)
  }
})
