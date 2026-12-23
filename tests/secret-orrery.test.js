import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { surface } from '../src/realm/valley.js'
import { secretOrrery } from '../src/realm/secret-orrery.js'

const pilot = (dx, dz) => ({
  x: -118 + dx,
  z: 388 + dz,
  y: surface(-118, 388),
  flying: false,
})

test('the wandering clock waits for four distinct footsteps, in any order', () => {
  const scene = new Scene()
  const { update } = secretOrrery(scene, false)
  const sky = scene.getObjectByName('Swallow')
  const rings = scene.getObjectByName('Crown')
  const stars = scene.getObjectByName('Quarter stars').geometry.attributes.color
  const east = pilot(3, 0)
  update(0, { ...east, flying: true })
  update(0.5, { ...east, onGround: false })
  update(1, { ...east, y: east.y + 2 })
  update(2, pilot(0, 0))
  assert.equal(stars.version, 0)
  update(3, pilot(-3, 0))
  update(4, pilot(0, 3))
  update(5, pilot(0, -3))
  update(6, pilot(-3, 0))
  assert.equal(stars.version, 3)
  assert.equal(sky.visible, false)
  assert.equal(rings.visible, false)
  update(7, east)
  assert.equal(stars.version, 4)
  assert.ok(sky.visible && rings.visible)
  const start = rings.scale.x
  update(9, pilot(0, 5))
  assert.ok(rings.scale.x > start)
  assert.equal(sky.rotation.y, 0)
  update(10, pilot(0, 170))
  assert.equal(scene.children[0].visible, false)
  update(11, east)
  assert.ok(sky.visible && rings.visible)
  assert.equal(stars.version, 4)
  assert.equal(sky.rotation.y, Math.PI / 2)
})

for (const low of [true, false]) {
  test(
    'the hidden clock batches its ornaments and culls distant detail on ' +
      (low ? 'mobile' : 'high'),
    () => {
      const scene = new Scene()
      const { update } = secretOrrery(scene, low)
      const count = () => {
        let calls = 0,
          faces = 0
        scene.traverseVisible((o) => {
          if (!o.isMesh) return
          calls++
          faces += o.geometry.index.count / 3
          assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
          assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))
        })
        return { calls, faces }
      }
      assert.equal(count().calls, 0)
      update(0, pilot(90, 0))
      assert.equal(count().calls, 2)
      const tide = scene.getObjectByName('Tide')
      const positions = tide.geometry.attributes.position
      const version = positions.version
      const dormant = tide.parent.parent.position.y
      for (const [i, [x, z]] of [
        [3, 0],
        [0, 3],
        [-3, 0],
        [0, -3],
      ].entries())
        update(i + 1, pilot(x, z))
      const state = count()
      assert.equal(state.calls, 7)
      assert.ok(state.faces < (low ? 5100 : 10300))
      assert.ok(tide.parent.parent.position.y > dormant)
      const phase = tide.rotation.y
      update(8, pilot(5, 0))
      assert.notEqual(tide.rotation.y, phase)
      assert.equal(positions.version, version)
      update(9, pilot(0, 92))
      assert.equal(count().calls, 2)
      update(10, pilot(0, 260))
      assert.equal(count().calls, 0)
    },
  )
}
