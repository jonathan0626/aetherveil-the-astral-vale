import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three'
import { frame, masonry } from '../src/realm/citadel-mesh.js'
import { stockStall } from '../src/realm/market-props.js'
import { stalls } from '../src/realm/market-stalls.js'

test('both shop displays have clean facets and visible wares at eye level on either tier', () => {
  const p = frame(0, 0, 0, Math.PI / 2)
  const finish = new MeshBasicMaterial()
  const glass = new MeshBasicMaterial()
  const face = new Triangle()
  for (const low of [true, false]) {
    for (const stall of stalls) {
      const batch = masonry({ brass: finish, wood: finish, cloth: finish, glow: glass })
      stockStall(stall, p, { ...batch, box() {} }, low)
      const shop = new Group()
      batch.build(shop)
      for (const { geometry } of shop.children) {
        const ids = geometry.index.array
        for (let i = 0; i < ids.length; i += 3) {
          face.setFromAttributeAndIndices(
            geometry.attributes.position,
            ids[i],
            ids[i + 1],
            ids[i + 2],
          )
          assert.ok(face.getArea() > 0, 'no collapsed or invalid triangles')
        }
      }
      // Look straight at each raised display. A back-facing cut lets the ray
      // pass through to a shelf even though the bottle or stone looks solid.
      for (const side of [-1, 1]) {
        const eye = new Vector3(...p(side * 1.06, 1.64, 2))
        const ray = new Raycaster(eye, new Vector3(-1, 0, 0), 0, 2.5)
        const [hit] = ray.intersectObjects(shop.children)
        assert.equal(hit?.object.material, glass, stall.id + ' display needs a front face')
      }
    }
  }
})
