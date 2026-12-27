import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Raycaster, Vector3, MeshBasicMaterial, DoubleSide } from 'three'
import { frame, masonry } from '../src/realm/citadel-mesh.js'
import { keepers } from '../src/realm/keepers.js'
import { stockStall } from '../src/realm/market-props.js'
import { stalls } from '../src/realm/market-stalls.js'
import { village } from '../src/realm/valley.js'

test('the jeweller stays visible between the displays from both sides of the counter', () => {
  for (const low of [true, false]) {
    const shops = new Group()
    const stone = new MeshBasicMaterial({ side: DoubleSide })
    const batch = masonry({ brass: stone, wood: stone, glow: stone, cloth: stone })
    for (const s of stalls) {
      const local = frame(village.x + s.x, village.y, village.z + s.z, Math.PI / 2)
      stockStall(s, local, { ...batch, box() {} }, low)
    }
    batch.build(shops)
    assert.equal(shops.children.length, 4, 'all stock shares the four existing market finishes')
    const people = new Group()
    const residents = keepers(people, null, low)
    const hare = people.getObjectByName('Lapidary · moon hare')
    const booth = stalls.find((s) => s.id === 'gem')
    const pitch = village.z + booth.z
    for (const offset of [-1.65, 0, 1.65]) {
      const visitor = new Vector3(village.x + booth.x + 2.4, village.y + 1.58, pitch + offset)
      residents.update(1.4, visitor)
      const target = hare.getWorldPosition(new Vector3())
      assert.ok(target.x < village.x + booth.x && target.z === pitch)
      const sight = new Raycaster(
        visitor,
        target.clone().sub(visitor).normalize(),
        0,
        visitor.distanceTo(target),
      )
      assert.equal(
        sight.intersectObjects(shops.children).length,
        0,
        'unobstructed at lateral offset ' + offset,
      )
      if (offset) assert.equal(Math.sign(hare.rotation.y), -Math.sign(offset), 'tracks the visitor')
    }
    residents.update(1.6, { x: village.x + 100, y: village.y, z: pitch })
    assert.ok(
      people.children.every((character) => !character.visible),
      'do not draw distant merchants',
    )
  }
})
