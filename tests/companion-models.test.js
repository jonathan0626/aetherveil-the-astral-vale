import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { wildSpirits } from '../src/realm/wild-spirits.js'
import { dens } from '../src/realm/encounters.js'
import { familiar } from '../src/realm/familiar.js'
import { spirits } from '../src/realm/bond.js'

for (const low of [true, false]) {
  test(
    'Companion meshes fit the ' +
      (low ? 'low' : 'high') +
      ' preset and evicted rigs release their resources',
    () => {
      const scene = new T.Scene()
      const pet = familiar({ scene, low }, {})
      let disposed = 0
      let built = 0
      for (const { id, tint } of spirits) {
        let previous = 0
        for (const form of [1, 2, 3]) {
          const model = pet.ensure(id, form)
          const { root } = model
          built++
          assert.equal(scene.children.length, 1)
          assert.equal(pet.ensure(id, form), model)
          const parts = root.children.filter((o) => o.isSkinnedMesh)
          assert.ok(parts.length >= 1 && parts.length <= 2)
          const triangles = parts.reduce((n, m) => n + m.geometry.index.count / 3, 0)
          assert.ok(
            triangles <= (low ? 12000 : 26000),
            id + ' exceeded geometry budget at ' + triangles,
          )
          if (form === 3) {
            assert.ok(triangles > previous)
            assert.ok(root.getObjectByName('Astral regalia'))
          }
          previous = triangles
          const rig = parts[0].skeleton
          // Skeleton.dispose also releases the shared GPU texture.
          const dispose = rig.dispose.bind(rig)
          rig.dispose = () => {
            disposed++
            dispose()
          }
          const point = new T.Vector3()
          for (let i = 0; i < 6; i++) {
            model.update(i, 0.12, { tint, speed: i * 5, bank: Math.cos(i), burst: i === 4 ? 1 : 0 })
            root.updateMatrixWorld(true)
            for (const mesh of parts) {
              assert.equal(mesh.skeleton, rig)
              for (let j = 0; j < mesh.geometry.attributes.position.count; j += 9) {
                mesh.getVertexPosition(j, point)
                assert.ok(
                  mesh.boundingSphere.containsPoint(point),
                  id + ' should stay inside its culling sphere',
                )
              }
            }
          }
          assert.equal(disposed, Math.max(0, built - 2))
        }
      }
      pet.reset()
      assert.equal(scene.children.length, 0)
    },
  )
}

test('wild encounters render only one nearby rig and release it on region changes', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const settings = { friends: new Set(), tasks: {}, chimes: new Set() }
  const wild = wildSpirits({ scene, camera }, settings)
  const [bridge, grove] = dens
  const tick = (p) => wild.update(p, 1 / 60, 7)
  tick(bridge)
  const rendered = () => scene.children.filter((o) => o.visible)
  assert.equal(rendered().length, 2)
  const root = rendered().find((o) => o.children.some((c) => c.isSkinnedMesh))
  assert.ok(root)
  let disposed = 0
  root.traverse((o) => o.geometry?.addEventListener('dispose', () => disposed++))
  tick({ ...bridge, y: bridge.y + 54 })
  assert.equal(rendered().length, 0)
  tick(bridge)
  assert.ok(rendered().includes(root))
  settings.tasks.fox = 1
  tick(grove)
  assert.ok(disposed > 0)
  assert.equal(scene.children.length, 3)
  assert.equal(rendered().length, 3)
  settings.friends.add('fox')
  tick(grove)
  assert.equal(rendered().length, 0)
})
