import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { orchard, obstacles, surface, travel, newPilot } from '../src/realm/valley.js'
import { orchard as grow } from '../src/realm/orchard.js'
import { streetLife } from '../src/realm/street-life.js'

const build = (low) => grow(orchard, low, new Texture(), new Texture())
for (const low of [true, false]) {
  const tier = low ? 'Mobile' : 'High'
  test(tier + ' orchard keeps the working circuit and the two feeding lanes clear', () => {
    const { solids, lintels } = build(low)
    const world = obstacles(solids, lintels)
    const p = newPilot()
    travel(p, orchard)
    assert.equal(p.z, orchard.z + 22)
    const blocked = (u, v, h = 0) => {
      const x = u + orchard.x,
        z = v + orchard.z
      return world.blocked(x, surface(x, z) + h, z)
    }
    const walk = (west, east, north, south) => {
      for (let u = west; u <= east; u += 0.25)
        for (let v = north; v <= south; v += 0.25) assert.ok(!blocked(u, v), u + ',' + v)
    }
    walk(-4, 4, 0, 28)
    walk(-12, 9, 3.5, 5)
    walk(-12, 9, 9, 11)
    walk(-32, -13, -6, 6)
    walk(-12, -11, 2, 11)
    walk(9, 9, 2, 11)
    const life = streetLife()
    const keeper = life.walkers.find((a) => a.id === 'bram')
    for (let i = 0; i < 1200; i++) {
      life.update(8 + i / 600, p, 0.1, world)
      assert.ok(!world.blocked(keeper.x, keeper.y, keeper.z))
    }
    for (const [x, z] of [
      [9, 0],
      [0, -1.4],
      [-12, 0],
    ]) {
      assert.ok(blocked(x, z))
      assert.ok(!blocked(x, z + 1.9))
    }
    assert.ok(blocked(0, 0, 3.7), 'canopy')
    assert.ok(blocked(-8.44, -6.31, 2), 'wheel')
  })
  test(tier + ' orchard switches harvest props and batches the wheel', () => {
    const { group, update } = build(low)
    const mesh = (name) => group.getObjectByName('Amberwind · ' + name)
    const stages = ['windfall', 'press', 'cider', 'trough']
    const shapes = group.children.map((o) => o.geometry)
    const at = (d, stage = 0) => update(4, { x: orchard.x + d, z: orchard.z }, 1, stage)
    for (const g of shapes) {
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
      if (g.index) assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    }
    const budget = (draws, tris) => {
      const shown = group.children.filter((o) => o.visible)
      assert.equal(shown.length, draws)
      const cost = shown.reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0)
      assert.ok(cost < tris, 'triangle budget ' + cost + ' / ' + tris)
    }
    for (let stage = 0; stage <= 4; stage++) {
      at(9, stage)
      for (let i = 0; i < 4; i++) assert.equal(mesh(stages[i]).visible, i === Math.min(stage, 3))
      budget(8, low ? 26000 : 32000)
    }
    assert.ok(mesh('wheel').rotation.z > 0)
    at(93)
    budget(7, low ? 26000 : 32000)
    at(200)
    budget(4, low ? 10500 : 13000)
    assert.equal(mesh('wheel').rotation.z, 0)
    at(495)
    assert.ok(!group.visible)
    at(472)
    assert.ok(!group.visible)
    at(464)
    assert.ok(group.visible)
    at(1)
    for (const [i, m] of group.children.entries()) assert.equal(m.geometry, shapes[i])
  })
}
test('The orchard keeps identical collisions when changing quality', () => {
  const high = build(false),
    low = build(true)
  assert.deepEqual(high.solids, low.solids)
  assert.deepEqual(high.lintels, low.lintels)
})
