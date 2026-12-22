import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { wardens } from '../src/realm/battle-wardens.js'
import { gates } from '../src/realm/valley.js'

for (const boss of [true, false]) {
  test(`${boss ? 'Boss' : 'Guardian'} meshes batch all armour, eyes and animated details at both quality levels`, () => {
    for (const low of [true, false]) {
      const root = new Group()
      const draw = wardens(root, low, boss)
      const p = { x: 0, y: 0, z: 0 }
      const materials = new Set()
      for (const gate of gates) {
        const e = { gate, boss, alive: true, x: 0, y: 2, z: 5, charge: 0.8, frozen: 0, hit: 0 }
        const opponents = boss ? [e] : [e, { ...e, x: 2 }]
        draw(1, { enemies: opponents, wildlife: [] }, p)
        const active = root.children.filter((o) => o.visible && o.isInstancedMesh)
        assert.equal(active.length, 1)
        const [batch] = active
        materials.add(batch.material)
        assert.equal(batch.count, opponents.length)
        const { geometry: g } = batch
        const { position, normal, panel } = g.attributes
        assert.equal(panel.count, position.count)
        assert.equal(panel.itemSize, 4)
        assert.equal(panel.array.BYTES_PER_ELEMENT, 1)
        const ceiling = gate.id === 'crown' ? (low ? 7000 : 13000) : low ? 4000 : 6500
        assert.ok(g.index.count / 3 <= ceiling, gate.id)
        assert.ok(g.index.array.every((i) => i < position.count))
        assert.ok(position.array.every(Number.isFinite))
        for (let i = 0; i < normal.count; i++) {
          assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-4)
        }
        draw(2, { enemies: opponents, wildlife: [] }, { ...p, z: 160 })
        assert.equal(batch.visible, false)
      }
      assert.equal(materials.size, 1)
    }
  })
}
