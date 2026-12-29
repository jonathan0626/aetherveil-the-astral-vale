import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundBeast } from '../src/realm/ground-beast.js'
import { Group } from 'three'
import { groundArt } from '../src/realm/ground-art.js'
import { createWildlife, territories } from '../src/realm/wildlife.js'

test('each patrol has a rigged single-mesh silhouette within the mobile and desktop budgets', () => {
  const ids = new Set(territories.map(({ species, gate }) => species ?? gate.id))
  assert.deepEqual(
    ids,
    new Set([
      'briar', 'ember', 'frost', 'storm', 'crown', 'colossus', 'scarab', 'scorpion',
      'plume', 'pangolin',
    ]),
  )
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
      if (id === 'scorpion' || id === 'scarab') {
        assert.ok(parts.has(12) && parts.has(13))
        for (let joint = 4; joint < (id === 'scarab' ? 10 : 12); joint++)
          assert.ok(parts.has(joint))
      }
      g.computeBoundingBox()
      const bounds = g.boundingBox
      assert.ok(Math.abs(bounds.min.y) < 0.03)
      if (id === 'plume') for (let joint = 8; joint < 14; joint++) assert.ok(parts.has(joint))
      const height = { colossus: 3.35, scarab: 1.865, scorpion: 2.22, plume: 2.29, pangolin: 1.76 }[id]
      if (height) assert.ok(Math.abs(height - bounds.max.y) < 0.1)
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

test('elite silhouettes never fall back to their region, including on the same screen', () => {
  for (const low of [true, false]) {
    const root = new Group()
    const render = groundArt(root, low)
    const animals = createWildlife()
    const ids = Array.from(new Set(animals.map((e) => e.species)))
    const wildlife = ids.map((id, i) => {
      const e = animals.find((a) => a.species === id)
      Object.assign(e, { x: i - 4, z: 78, floor: 5, stride: 0.74 + i, speed: 2.1 })
      if (!e.kind.elite) delete e.species
      return e
    })
    const player = { x: 1, z: 79, y: 6 }
    const shadows = root.getObjectByName('Paw shadows')
    const meshes = ids.map((id) => root.getObjectByName(id + ' prowlers'))
    assert.equal(new Set(meshes.map((m) => m.material)).size, 1)
    assert.equal(new Set(meshes.map((m) => m.geometry)).size, ids.length)
    const pose = (charge, lunge, frozen) => {
      for (const e of wildlife) Object.assign(e, { charge, lunge, frozen })
      render(1.04, { wildlife }, player)
      assert.equal(root.children.filter((m) => m.visible).length, ids.length + 1)
      assert.equal(shadows.count, ids.length)
      assert.ok(shadows.geometry.attributes.extent.array.every(Number.isFinite))
      for (const mesh of meshes) {
        assert.equal(mesh.count, 1)
        const { attributes: a } = mesh.geometry
        assert.equal(a.state.getX(0), charge)
        assert.equal(a.state.getW(0), lunge)
        assert.equal(a.state.getZ(0), Number(!!frozen))
        assert.ok(a.motion.array.every(Number.isFinite))
        assert.ok(a.feet.array.every(Number.isFinite))
        assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
        if (frozen) assert.equal(a.motion.getY(0), 0)
      }
    }
    pose(0.75, 0, 0)
    pose(0, 0.5, 0)
    pose(0, 0, 1)
    for (const e of wildlife) e.alive = false
    render(2, { wildlife }, player)
    render(2.4, { wildlife }, player)
    assert.ok(root.children.every((m) => !m.visible))
  }
})
