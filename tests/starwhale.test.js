import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture, Vector3 } from 'three'
import { skyWhale, starwhale } from '../src/realm/whale.js'

for (const low of [true, false]) {
  test('bay and crossing share only immutable buffers on ' + (low ? 'mobile' : 'high'), () => {
    const scene = new Scene()
    skyWhale(scene, new Texture(), low)
    const crossing = scene.getObjectByName('The star carrier')
    const bay = starwhale(low)
    assert.equal(bay.group.children.length, 2)
    bay.update(0, 0, false, 225 ** 2)
    let triangles = 0
    for (const [i, mesh] of bay.group.children.entries()) {
      const { geometry: g } = mesh
      const other = crossing.children[i]
      triangles += g.index.count / 3
      assert.notEqual(mesh.material, other.material)
      assert.equal(g.index, other.geometry.index)
      assert.equal(g.attributes.position, other.geometry.attributes.position)
      assert.ok(g.drawRange.count < g.index.count)
      assert.ok(other.geometry.drawRange.count >= g.index.count)
    }
    assert.ok(triangles <= (low ? 12000 : 25500))
    bay.update(1, 1, false, 0)
    for (const { geometry: g } of bay.group.children) assert.equal(g.drawRange.count, g.index.count)
    const uv = bay.group.children[0].geometry.attributes.mantleUv
    assert.ok(uv.array.every(Number.isFinite))
  })
}

test('the call starts smoothly, turns the whale toward the dock and persists its settled pose', () => {
  const { group, update } = starwhale(false)
  update(0, 1, false)
  const start = group.position.clone()
  const yaw = group.rotation.y
  update(0, 1, true)
  assert.ok(group.position.equals(start))
  update(3.1, 1, true)
  const glow = group.children[1].material.color.r
  update(8, 1, true)
  assert.ok(group.position.z > start.z + 20)
  assert.ok(group.rotation.y < yaw)
  assert.ok(group.children[1].material.color.r < glow)
  const saved = starwhale(false)
  saved.update(8, 1, true)
  assert.ok(group.position.equals(saved.group.position))
  assert.ok(group.quaternion.equals(saved.group.quaternion))
  const nose = new Vector3()
  for (let t = 8; t < 80; t++) {
    update(t, 1, true)
    nose.set(16.65, 0.55, 0)
    group.localToWorld(nose)
    assert.ok(nose.z < -12 && nose.y > 6)
  }
})
