import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { newPilot, frontiers, travel } from '../src/realm/valley.js'
import { createHabitats } from '../src/realm/habitats.js'
import { habitatBudget } from '../src/realm/frame-budget.js'
import { habitatArt } from '../src/realm/habitat-art.js'

function setup(low) {
  const viewer = newPilot(), scene = new T.Scene()
  const sim = createHabitats({ hour: 10 })
  const draw = habitatArt(scene, null, low)
  const visible = () => scene.children.filter((m) => m.visible)
  const view = (home, t, distance = 0) => {
    travel(viewer, home)
    sim.update(viewer, 1 / 30)
    viewer.z += distance
    draw(t, viewer, sim.local)
  }
  return { scene, viewer, sim, draw, visible, view }
}

for (const low of [false, true]) {
  const quality = low ? 'compact' : 'full'
  test(quality + ' · fixed instanced rigs reuse detail buffers between crossings', () => {
    const { scene, visible, view, draw, viewer, sim } = setup(low)
    const initial = scene.children.map((m) => [m.geometry, m.material, m.instanceMatrix])
    assert.equal(visible().length, 0)
    const seen = new Set()
    for (let lap = 0; lap < 8; lap++) {
      for (const home of frontiers) {
        view(home, lap)
        assert.equal(visible().length, 4)
        let triangles = 0
        for (const m of visible()) {
          assert.ok(m.isInstancedMesh && m.frustumCulled && !m.castShadow)
          assert.ok(m.count <= m.instanceMatrix.count && m.count <= habitatBudget.slots)
          assert.ok(m.instanceMatrix.array.every(Number.isFinite))
          const g = m.geometry
          triangles += m.count * g.index.count / 3
          if (m.material.isMeshBasicMaterial) continue
          assert.equal(g.drawRange.count, g.index.count)
          if (seen.has(g)) continue
          seen.add(g)
          const { position, normal, color, hinge, gleam, limb, display } = g.attributes
          for (const a of [normal, color, hinge, gleam]) {
            assert.equal(a.count, position.count)
            assert.ok(a.array.every(Number.isFinite))
          }
          for (const a of [limb, display]) {
            assert.ok(a.isInstancedBufferAttribute)
            assert.equal(a.count, m.instanceMatrix.count)
          }
          assert.ok(g.index.array.every((i) => i < position.count))
        }
        assert.ok(triangles < (low ? 16000 : 34000))
        view(home, lap + 0.1, 44)
        assert.equal(visible().length, 3, 'contact shadows stop before the far band')
        for (const { geometry: g } of visible()) {
          assert.equal(g.drawRange.count, g.userData.outline)
          assert.ok(g.drawRange.count > 0 && g.drawRange.count < g.index.count)
        }
        draw(lap + 0.2, viewer, null)
        assert.equal(visible().length, 0)
        assert.ok(scene.children.every((m) => m.count === 0))
        view(home, lap + 0.3, 110)
        assert.ok(sim.local)
        assert.equal(visible().length, 0)
      }
    }
    assert.equal(seen.size, 9)
    assert.equal(scene.children.length, initial.length)
    for (const [i, m] of scene.children.entries()) {
      const [g, material, matrix] = initial[i]
      assert.equal(m.geometry, g)
      assert.equal(m.material, material)
      assert.equal(m.instanceMatrix, matrix)
    }
  })
}

test('grazing ears and flared gills follow the actual head pivot in the shared rig', () => {
  const { view, sim, viewer, draw, visible } = setup(false)
  for (const [site, id, activity] of [[0, 'hare', 'graze'], [2, 'newt', 'display']]) {
    view(frontiers[site], 1)
    const b = sim.local
    const a = b.families[id].members[0]
    a.activity = activity
    draw(2, viewer, b, false)
    const mesh = visible().find((m) => m.name.endsWith(id))
    const { hinge, display, limb } = mesh.geometry.attributes
    let head = false, crest = false
    for (let i = 0; i < hinge.count; i++) {
      if (Math.abs(hinge.getW(i)) === 5) crest = true
      if (hinge.getW(i) !== 3) continue
      head = true
      assert.equal(hinge.getY(i), display.getY(0))
      assert.equal(hinge.getZ(i), display.getZ(0))
    }
    assert.ok(head && crest && Math.abs(limb.getZ(0)) > 0.3)
  }
})

test('hidden animals never draw a stale pose and reduced motion keeps a resting pose still', () => {
  const { view, sim, viewer, draw, visible } = setup(false)
  view(frontiers[1], 1)
  const b = sim.local
  const m = visible().find((o) => o.name.endsWith('sunbird'))
  const [bird, sibling] = b.animals
  bird.live = false
  sibling.emerging = 1
  const render = (time) => draw(time, viewer, b, false)
  render(2)
  assert.equal(m.count, 1)
  sibling.emerging = 0.5
  sibling.activity = 'rest'
  render(3)
  assert.equal(m.count, 2)
  const scale = new T.Vector3().setFromMatrixScale(new T.Matrix4().fromArray(m.instanceMatrix.array))
  assert.ok(scale.x > 0 && scale.x < 1)
  const before = m.instanceMatrix.array.slice()
  const limb = m.geometry.attributes.limb.array.slice()
  render(4)
  assert.deepEqual(m.instanceMatrix.array, before)
  assert.deepEqual(m.geometry.attributes.limb.array, limb)
  b.animals[3].activity = 'tell'
  render(5)
  const mantis = visible().find((o) => o.name.endsWith('mantis'))
  assert.ok(mantis.geometry.attributes.display.getW(0) > 0, 'warning retained without flashing')
})
