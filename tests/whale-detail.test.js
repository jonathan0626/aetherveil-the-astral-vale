import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture, Box3, Vector3 } from 'three'
import { skyWhale } from '../src/realm/whale.js'

function bounds(g) {
  const box = new Box3(),
    v = new Vector3()
  const n = Math.min(g.drawRange.count, g.index.count)
  for (let j = 0; j < n; j++)
    box.expandByPoint(v.fromBufferAttribute(g.attributes.position, g.index.getX(j)))
  return box
}

for (const low of [true, false]) {
  test('sky whale keeps the bridge silhouette on ' + (low ? 'mobile' : 'high'), () => {
    const scene = new Scene(),
      update = skyWhale(scene, new Texture(), low)
    const whale = scene.getObjectByName('The star carrier')
    assert.equal(whale.children.length, 3)
    const [skin, stars, wake] = whale.children
    const eye = whale.position.clone()
    const size = bounds(skin.geometry).getSize(new Vector3())
    const pose = whale.quaternion.clone()
    const full = wake.geometry.drawRange.count
    const geometry = whale.children.map((m) => m.geometry)
    update(0, new Vector3(0, 6, 78))
    assert.ok(pose.equals(whale.quaternion))
    assert.equal(wake.geometry.drawRange.count, Math.ceil(full / 3))
    assert.ok(wake.visible && stars.visible && skin.visible)
    for (const m of [skin, stars]) assert.ok(m.geometry.drawRange.count < m.geometry.index.count)
    assert.ok(stars.geometry.drawRange.count > 0)
    const far = bounds(skin.geometry).getSize(new Vector3())
    assert.ok(far.x > size.x - 0.15 && far.z > size.z - 0.15 && far.y > size.y - 0.15)
    const version = wake.geometry.attributes.position.version
    update(0, new Vector3(0, 6, 78))
    update(1, new Vector3(-214, 53, -380))
    assert.equal(wake.visible, false)
    assert.equal(wake.geometry.attributes.position.version, version)
    update(0, eye)
    assert.equal(wake.visible, true)
    assert.equal(wake.geometry.drawRange.count, full)
    assert.ok(geometry.every((g, i) => g === whale.children[i].geometry))
    for (const { geometry: g } of [skin, stars]) {
      assert.equal(g.drawRange.count, g.index.count)
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(g.attributes.normal.array.every(Number.isFinite))
    }
  })
}
