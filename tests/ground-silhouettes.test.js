import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundBeast } from '../src/realm/ground-beast.js'
import { Group } from 'three'
import { groundArt } from '../src/realm/ground-art.js'
import { createWildlife, territories } from '../src/realm/wildlife.js'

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
      assert.equal(g.userData.coarse % 3, 0)
      assert.ok(g.userData.coarse < g.index.count * 0.95)
      assert.ok(g.userData.anatomy.every(Number.isFinite))
      for (let i = 0; i < g.index.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => g.index.getX(i + k))
        assert.ok(a !== b && b !== c && a !== c)
        assert.ok(a < position.count && b < position.count && c < position.count)
      }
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

test('a patrol shares a single draw per species, with hysteresis on the fine coat', () => {
  for (const low of [true, false]) {
    const root = new Group()
    const render = groundArt(root, low)
    const [far, near] = createWildlife().filter((beast) => beast.gate.id === 'briar')
    const batch = root.getObjectByName('briar prowlers')
    const g = batch.geometry
    const shadow = root.getObjectByName('Paw shadows')
    const player = { x: 0, y: 5, z: 78 }
    const battle = { wildlife: [near, far] }
    Object.assign(far, { x: 41, z: 78, floor: 5 })
    Object.assign(near, { x: 1, z: 78, floor: 5 })
    const threshold = low ? 15 : 23
    const renderAt = (distance) => {
      near.x = distance
      render(1, battle, player)
      assert.equal(batch.count, 2)
      assert.equal(shadow.count, 2)
      assert.equal(root.children.filter((mesh) => mesh.visible).length, 2)
      assert.equal(g, batch.geometry)
      return g.drawRange.count
    }
    assert.equal(renderAt(2), g.index.count)
    assert.equal(renderAt(threshold + 1), g.index.count)
    assert.equal(renderAt(threshold + 4), g.userData.coarse)
    assert.equal(renderAt(threshold + 1), g.userData.coarse)
    assert.equal(renderAt(threshold - 1), g.index.count)
    far.x = near.x = 90
    render(2, battle, player)
    assert.equal(batch.visible, false)
    assert.equal(shadow.visible, false)
  }
})
