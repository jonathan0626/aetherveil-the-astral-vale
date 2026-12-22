import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundBeast } from '../src/realm/ground-beast.js'
import { territories } from '../src/realm/wildlife.js'

test('each patrol has a rigged single-mesh silhouette within the mobile and desktop budgets', () => {
  const ids = new Set(territories.map(({ gate }) => gate.id))
  assert.deepEqual(ids, new Set(['briar', 'ember', 'frost', 'storm', 'crown']))
  for (const low of [true, false]) {
    const silhouettes = new Set()
    for (const id of ids) {
      const g = groundBeast(id, low)
      const { position, normal, color, rig } = g.attributes
      const parts = new Set()
      assert.equal(rig.count, position.count)
      assert.equal(color.count, position.count)
      assert.ok(normal.array.every(Number.isFinite))
      assert.ok(position.array.every(Number.isFinite))
      assert.equal(g.groups.length, 0)
      assert.ok(g.index.count / 3 <= (low ? 3200 : 6800))
      for (let i = 0; i < rig.count; i++) parts.add(rig.getX(i))
      for (const joint of [0, 1, 3, 4, 5, 6, 7]) assert.ok(parts.has(joint))
      g.computeBoundingBox()
      silhouettes.add(g.boundingBox.max.toArray().join(','))
      g.dispose()
    }
    assert.equal(silhouettes.size, ids.size)
  }
})
