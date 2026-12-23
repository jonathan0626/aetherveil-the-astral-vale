import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { spirits } from '../src/realm/bond.js'
import { familiar, makers, release } from '../src/realm/familiar.js'
import { newPilot } from '../src/realm/valley.js'
import { cameraBoom } from '../src/realm/observer.js'
import { previewFit, previewScale, travelScale } from '../src/realm/companion-size.js'

test('A final form grows from its previous size without motion when requested', () => {
  assert.equal(previewScale(3, 0, false), 1)
  assert.equal(previewScale(3, 0, true), 1.35)
  assert.equal(previewScale(3, 1, false), 1.35)
  assert.equal(previewScale(2, 1, false), 1)
  for (const { id } of spirits) {
    for (const narrow of [true, false])
      for (const third of [true, false]) {
        const second = travelScale(id, 2, third, narrow)
        assert.equal(travelScale(id, 3, third, narrow), 1.35 * second)
      }
  }
})

test('Framing a pair only changes the portrait front camera, never the player or the firing axis', () => {
  const p = { ...newPilot(), third: true, front: true }
  const world = { blocked: () => false }
  const camera = cameraBoom(world, false)
  const portrait = camera.sample(p, {}, 0, true, 0, 0, false, true)
  assert.ok(portrait.distance > 3.5 && portrait.yaw > Math.PI)
  assert.equal(p.yaw, 0)
  assert.equal(camera.sample(p, { firing: true }, 0, true, 0, 0, false, true).yaw, 0)
  assert.equal(camera.sample(p, { aim: true }, 0, true, 0, 0, false, true).yaw, 0)
  assert.equal(camera.sample(p, {}, 0, false, 0, 0, false, true).yaw, Math.PI)
})

test('Turning into aim keeps final companions beside the firing line', () => {
  const p = newPilot(),
    scene = new T.Scene()
  const s = {
    friends: new Set(spirits.map((d) => d.id)),
    roster: { exalted: new Set(spirits.map((d) => d.id)) },
  }
  const engine = {
    scene,
    low: true,
    camera: { aspect: 390 / 844 },
    world: { blocked: () => false },
  }
  const friend = familiar(engine, s)
  for (const { id } of spirits) {
    s.roster.selected = id
    p.yaw = 0
    friend.update(p, 0, 0, false, false, false)
    const { root } = friend.ensure()
    assert.ok(root.visible)
    assert.equal(root.scale.x, travelScale(id, 3, false, true))
    for (const yaw of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) {
      p.yaw = yaw
      friend.update(p, 1 / 60, 0.2, false, false, true)
      const side = (p.x - root.position.x) * Math.cos(yaw) + (p.z - root.position.z) * Math.sin(yaw)
      assert.ok(side > root.scale.x, id + ' crosses the aim ray')
    }
  }
  friend.reset()
})

test('Full-size skinned companions stay framed at portrait and landscape turntable angles', () => {
  const pt = new T.Vector3()
  for (const { id, tint } of spirits) {
    const model = makers[id](false, true, true)
    const { root } = model
    for (const [w, h] of [
      [310, 240],
      [460, 220],
      [370, 506],
    ]) {
      const dist = (previewFit(id, w, h) * h) / (2 * Math.tan((16 * Math.PI) / 180))
      const camera = new T.PerspectiveCamera(32, w / h, 0.04, 40)
      camera.position.set(0, dist * 0.16, dist)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld(true)
      for (let k = 0; k < 8; k++) {
        const t = k * 0.23
        root.scale.setScalar(previewScale(3, 0.48, false))
        root.rotation.y = (k * Math.PI) / 4
        root.position.y = 0.04 * Math.sin(t * 2.3)
        model.update(t, 0.1, { tint, burst: k === 2 ? 1 : 0 })
        root.updateMatrixWorld(true)
        for (const mesh of root.children.filter((n) => n.isSkinnedMesh)) {
          for (let i = 0; i < mesh.geometry.attributes.position.count; i += 11) {
            mesh.getVertexPosition(i, pt).applyMatrix4(mesh.matrixWorld).project(camera)
            if (Math.abs(pt.x) > 1 || Math.abs(pt.y - 0.04) > 1)
              assert.fail(id + ' clipped at ' + k + ' in ' + w + 'x' + h + ' ' + pt.toArray())
          }
        }
      }
    }
    release(model)
  }
})
