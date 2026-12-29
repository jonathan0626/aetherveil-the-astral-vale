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
        const ceiling = low ? 3700 : 6400
        assert.ok(g.index.count / 3 <= ceiling, gate.id)
        const joints = new Set()
        const finishes = new Set()
        for (let i = 0; i < panel.count; i++) {
          joints.add(panel.getX(i))
          finishes.add(panel.getY(i))
        }
        assert.equal(joints.has(9), boss, 'the outer aureole is reserved for bosses')
        assert.ok(finishes.has(gate.id === 'crown' ? 1 : 10), 'missing iris')
        const signature = { mirror: 8, briar: 6, ember: 5, frost: 5, storm: 1, crown: 7, gale: 12 }
        assert.ok(joints.has(signature[gate.id]), 'missing regional articulation')
        assert.ok(g.index.array.every((i) => i < position.count))
        assert.ok(position.array.every(Number.isFinite))
        for (let i = 0; i < normal.count; i++) {
          assert.ok(
            Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-4,
          )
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

test('both presets keep wing spans, paws and tails readable outside the head, without the spell halo', () => {
  const extents = new Map()
  for (const low of [false, true]) {
    for (const boss of [true, false]) {
      const root = new Group()
      wardens(root, low, boss)
      for (const gate of gates) {
        const id = gate.id
        const name = id + (boss ? ' boss' : ' wardens')
        const geometry = root.getObjectByName(name).geometry
        const { position, panel, drake } = geometry.attributes
        assert.equal(drake.getX(0), Number(id === 'ember'))
        let minX = Infinity,
          maxX = -Infinity,
          minZ = Infinity,
          maxZ = -Infinity
        for (let i = 0; i < position.count; i++) {
          if (panel.getX(i) === 9) continue
          minX = Math.min(minX, position.getX(i))
          maxX = Math.max(maxX, position.getX(i))
          minZ = Math.min(minZ, position.getZ(i))
          maxZ = Math.max(maxZ, position.getZ(i))
        }
        const span = maxX - minX,
          depth = maxZ - minZ
        if (id === 'frost' || id === 'briar') assert.ok(depth > 3.7, name)
        else assert.ok(span > (id === 'crown' ? 5.5 : 6.4), name)
        if (low) {
          const high = extents.get(name)
          assert.ok(
            Math.abs(span - high.span) < 0.08 && Math.abs(depth - high.depth) < 0.08,
            name,
          )
          assert.ok(geometry.index.count < high.indices * 0.72, name)
        } else extents.set(name, { span, depth, indices: geometry.index.count })
      }
    }
  }
})

test('flight leans into pursuit and faces the player for a volley without moving the hit centre', () => {
  for (const motion of [false, true]) {
    const group = new Group()
    const draw = wardens(group, false, true, motion)
    const gate = gates.find((g) => g.id === 'ember')
    const e = {
      gate,
      boss: true,
      alive: true,
      x: -1,
      y: 1.6,
      z: -11,
      charge: 0,
      frozen: 0,
      hit: 0,
    }
    const frame = (time) => draw(time, { enemies: [e] }, { x: 0, y: 0, z: 0 })
    const m = group.getObjectByName('ember boss')
    frame(1)
    e.x = 0
    frame(1.2)
    const pose = m.instanceMatrix.array
    assert.equal(Math.abs(pose[8]) > 0.12, motion)
    assert.ok(Math.abs(pose[13] - 1.6) < 1e-6)
    assert.equal(pose[12], 0)
    assert.equal(pose[14], -11)
    const { state } = m.geometry.attributes
    const beat = state.getW(0)
    e.charge = 1
    frame(1.3)
    assert.equal(state.getX(0), 1)
    assert.equal(state.getW(0) > beat, motion)
    assert.ok(Math.abs(pose[8]) < 1e-6 && pose[10] > 1.5)
    e.charge = 0
    frame(1.31)
    assert.ok(Math.abs(pose[8]) < 0.07, 'no instant snap back after firing')
  }
})
