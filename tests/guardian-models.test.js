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
        const ceiling = gate.id === 'crown' ? (low ? 6700 : 11800) : low ? 3700 : 6400
        assert.ok(g.index.count / 3 <= ceiling, gate.id)
        const joints = new Set()
        const finishes = new Set()
        for (let i = 0; i < panel.count; i++) {
          joints.add(panel.getX(i))
          finishes.add(panel.getY(i))
        }
        assert.equal(joints.has(9), boss, 'the outer aureole is reserved for bosses')
        assert.ok(finishes.has(gate.id === 'crown' ? 1 : 10), 'missing iris')
        const signature = { mirror: 8, briar: 6, ember: 5, frost: 5, storm: 1, crown: 7 }
        assert.ok(joints.has(signature[gate.id]), 'missing regional articulation')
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

test('fury and charge update in place while a freeze slows the rig clock', () => {
  const root = new Group()
  const tick = wardens(root, true, true)
  const foe = {
    gate: gates[0],
    boss: true,
    alive: true,
    x: 1,
    y: 1,
    z: 7,
    charge: 0,
    frozen: 0,
    hit: 0,
  }
  const render = (time) => tick(time, { enemies: [foe] }, { x: 0, y: 0, z: 0 })
  render(1)
  const batch = root.children.find((m) => m.visible)
  const { position, state, rage } = batch.geometry.attributes
  assert.equal(rage.getX(0), 0)
  assert.equal(rage.array.BYTES_PER_ELEMENT, 1)
  foe.enraged = true
  foe.charge = 0.75
  render(2)
  assert.equal(rage.getX(0), 1)
  assert.equal(state.getX(0), 0.75)
  const last = state.getW(0)
  const version = rage.version
  foe.charge = 0
  foe.frozen = 1
  render(3)
  assert.ok(state.getW(0) > last && state.getW(0) - last < 0.1)
  assert.equal(state.getY(0), 1)
  assert.equal(rage.version, version)
  assert.equal(batch.geometry.attributes.position, position)
  foe.enraged = false
  render(4)
  assert.equal(rage.getX(0), 0)
  foe.alive = false
  render(5)
  assert.equal(batch.visible, false)
})
