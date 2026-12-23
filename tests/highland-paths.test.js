import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { highlandPaths } from '../src/realm/highland-paths.js'
import { frontierDistrict } from '../src/realm/frontiers.js'
import {
  frontiers,
  sanctuaries,
  sanctuaryTrails,
  surface,
  pathDistance,
  obstacles,
} from '../src/realm/valley.js'

test('fork signs and lantern gardens leave each pass and crossing clear on both presets', () => {
  const existing = frontiers.flatMap((f) => frontierDistrict(f, false).solids)
  for (const [index, site] of sanctuaries.entries()) {
    const { solids } = highlandPaths(site, false)
    assert.deepEqual(solids, highlandPaths(site, true).solids)
    const path = sanctuaryTrails[index]
    assert.equal(solids.length, 6)
    const world = obstacles(solids)
    const [sign] = solids
    assert.ok(Math.hypot(sign.x - path[0][0], sign.z - path[0][1]) < 10)
    assert.ok(sign.top > surface(sign.x, sign.z) + 3)
    for (const [i, s] of solids.entries()) {
      assert.ok(pathDistance(s.x, s.z) - s.r >= 2.5)
      assert.ok(Math.hypot(s.x - site.x, s.z - site.z) > 30)
      assert.ok(world.blocked(s.x, surface(s.x, s.z), s.z))
      for (const other of existing)
        assert.ok(Math.hypot(s.x - other.x, s.z - other.z) > s.r + other.r + 2)
      if (i) {
        const prev = solids[i - 1]
        const spacing = Math.hypot(s.x - prev.x, s.z - prev.z)
        assert.ok(spacing >= 25 && spacing <= 55)
      }
    }
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1]
      const [u, v] = path[i]
      for (let j = 0; j <= 100; j++) {
        const a = x + ((u - x) * j) / 100,
          b = z + ((v - z) * j) / 100
        assert.equal(world.blocked(a, surface(a, b), b), false)
      }
    }
  }
})
test('trail lighting is one point batch and culls with its nearest station', () => {
  for (const site of sanctuaries)
    for (const low of [true, false]) {
      const { group, solids, update } = highlandPaths(site, low, null, new Texture())
      const original = group.children.map((m) => m.geometry)
      const calls = (at) => {
        update(1, at)
        let n = 0
        group.traverseVisible((o) => {
          if (o.isMesh || o.isPoints) n++
        })
        return n
      }
      assert.equal(calls({ x: 0, z: 0 }), 0)
      for (const station of solids) assert.equal(calls(station), 4)
      assert.equal(
        group.children.find((c) => c.isPoints).geometry.attributes.position.count,
        solids.length - 1,
      )
      assert.equal(calls({ x: site.x, z: site.z - 75 }), 2)
      assert.equal(calls({ x: site.x, z: site.z - 170 }), 0)
      assert.equal(calls(site), 4)
      const count = original.reduce((v, g) => v + (g.index?.count ?? 0) / 3, 0)
      assert.ok(count < (low ? 2400 : 3200))
      for (const [i, g] of original.entries()) {
        assert.equal(group.children[i].geometry, g)
        assert.ok(g.attributes.position.array.every(Number.isFinite))
      }
    }
})
