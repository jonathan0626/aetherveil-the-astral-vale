import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { buildCourt, courtBlocked } from '../src/realm/court-interior.js'
import { courtFixtures } from '../src/realm/court-people.js'
import { arriveInCourt, courtNear, courtSolid, walkInCourt } from '../src/realm/court.js'
import { newPilot } from '../src/realm/valley.js'

test('the door, guide, both wings and the orrery are connected on foot at walking and running speeds', () => {
  for (const [dt, fast] of [
    [1 / 60, false],
    [0.14, true],
  ]) {
    const p = newPilot()
    arriveInCourt(p)
    assert.equal(courtSolid(p.x, p.z), false)
    function walk(x, z, target) {
      for (let i = 0; i < 1200; i++) {
        const dx = x - p.x,
          dz = z - p.z
        if (Math.hypot(dx, dz) < 0.6) break
        p.yaw = Math.atan2(dx, -dz)
        walkInCourt(p, { forward: 1, fast }, dt)
        assert.equal(courtSolid(p.x, p.z), false)
      }
      assert.ok(Math.hypot(x - p.x, z - p.z) < 0.6, 'blocked path to ' + [x, z])
      if (target) assert.equal(courtNear(p)?.id, target)
    }
    walk(0, 5.6, 'guide')
    walk(0, 0)
    walk(-13.8, 0, 'healer')
    walk(0, 0)
    walk(13.8, 0, 'archivist')
    walk(0, 0)
    walk(0, -10, 'orrery')
    walk(0, 14.9, 'door')
    p.yaw = Math.PI
    for (let i = 0; i < 60; i++) walkInCourt(p, { forward: 1, fast: true }, 0.14)
    assert.equal(courtNear(p).id, 'door')
    assert.ok(p.z >= 17 && p.z < 18.5)
  }
})

test('court collision follows the portal, colonnades, side furnishings and the actors', () => {
  for (const sign of [-1, 1]) {
    for (const z of [-12, -4, 4, 12]) {
      assert.ok(courtBlocked(sign * 6.6, z))
      assert.ok(courtBlocked(sign * 7.6, z, 0.35))
    }
    for (const z of [-8.5, 8.5]) assert.ok(courtBlocked(sign * 9, z))
    assert.ok(courtBlocked(sign * 10, 4))
    assert.ok(courtBlocked(sign * 16, 5))
    assert.ok(courtBlocked(sign * 20, 0))
    assert.equal(courtBlocked(0, sign * 17), sign < 0)
    assert.ok(courtBlocked(sign * 3.4, 17))
    for (let x = 1; x <= 13; x += 0.1) assert.equal(courtBlocked(sign * x, 0, 0.35), false)
  }
  for (const { x, z } of courtFixtures) {
    assert.ok(courtSolid(x, z))
    const p = newPilot()
    arriveInCourt(p, { court: true, x, z, yaw: 0, pitch: 0 })
    assert.equal(courtSolid(p.x, p.z), false)
  }
})

test('court geometry stays batched, both hands advance and low mode omits glints and reflections', () => {
  for (const low of [false, true]) {
    const { group, blocked, update } = buildCourt(new Texture(), low)
    assert.equal(blocked, courtBlocked)
    const hands = group.children.filter((child) => child.name === 'Astral clock hand')
    assert.equal(hands.length, 2)
    update(0, { x: 0 }, false)
    const start = hands.map((hand) => hand.rotation.z)
    update(1, { x: 0 }, true)
    assert.ok(hands.every((hand, i) => hand.rotation.z !== start[i]))
    const dust = group.getObjectByName('Vault dust')
    assert.equal(Boolean(dust?.visible), !low)
    update(3, { x: 18 }, false)
    assert.ok(!dust?.visible)
    const doors = group.getObjectByName('Starclock • passage')
    assert.ok(doors)
    assert.ok(group.children.length <= (low ? 11 : 12))
    let triangles = 0
    for (const mesh of group.children) {
      if (mesh === doors) continue // the animated leaves have a separate mesh budget
      const geometry = mesh.geometry
      assert.ok(geometry.attributes.position.array.every(Number.isFinite))
      if (mesh.isMesh) triangles += geometry.index.count / 3
    }
    assert.ok(triangles < (low ? 26000 : 34000))
  }
})
