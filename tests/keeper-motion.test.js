import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { hosts } from '../src/realm/journey.js'
import { keepers } from '../src/realm/keepers.js'
import { marketCamera } from '../src/realm/market-camera.js'

const tools = {
  owl: 'Innkeeper · room key',
  fox: 'Apothecary · moon mint',
  hare: 'Lapidary · prism',
}
const approach = (h, distance, offset = 0) => ({
  x: h.x + h.facing * distance,
  y: h.y,
  z: h.z + offset,
})

test('keepers greet the traveller once per visit, regardless of third-person camera position', () => {
  const street = new Group()
  const locals = keepers(street, null)
  for (const [i, h] of hosts.entries()) {
    const head = street.children[i].getObjectByName('Eyes').parent
    const hand = street.getObjectByName(tools[h.id])
    const camera = approach(h, 5, -1)
    function pose(time, distance) {
      locals.update(time, camera, approach(h, distance, 1))
      return hand.rotation.x
    }
    pose(0, 12)
    const rest = pose(1, 2)
    const greeting = pose(1.5, 2)
    assert.ok(greeting < rest - 0.09, h.id)
    assert.equal(Math.sign(head.rotation.y), -h.facing, 'looks at player, not lens')
    assert.equal(pose(3, 2), rest)
    pose(4, 4.3)
    pose(5, 2)
    assert.equal(pose(5.5, 2), rest, 'one step back does not reset the greeting')
    pose(6, 9)
    pose(7, 2)
    assert.equal(pose(7.5, 2), greeting)
  }
})

test('hands work between visits and settle during dialogue, including reduced motion', () => {
  const frame = marketCamera()
  for (const motion of [false, true]) {
    const street = new Group()
    const locals = keepers(street, null, true, motion)
    for (const h of hosts) {
      const hand = street.getObjectByName(tools[h.id])
      const far = approach(h, 12)
      const { eye } = frame(h, 1.6)
      const idle = new Set()
      for (let t = 0; t < 8; t += 0.25) {
        locals.update(t, far, far)
        idle.add(hand.rotation.x)
      }
      assert.equal(idle.size > 1, motion)
      const pose = (age) => {
        locals.update(10 + age, eye, { ...eye, reply: 'joy', replyAge: age })
        return hand.rotation.x
      }
      const rest = pose(0)
      assert.equal(pose(0.3) < rest, motion)
      assert.equal(pose(1), rest)
      assert.equal(pose(5), rest)
    }
  }
})

test('each tool shares one pivot and finish with its hand, with no per-frame geometry updates', () => {
  for (const low of [true, false]) {
    const street = new Group()
    const locals = keepers(street, null, low)
    const meshes = []
    street.traverse((node) => {
      if (node.isMesh) meshes.push(node)
    })
    assert.ok(meshes.length <= 17)
    const triangles = meshes.reduce((sum, m) => sum + m.geometry.index.count / 3, 0)
    assert.ok(triangles <= (low ? 11600 : 29500))
    const geometry = meshes.map((m) => m.geometry)
    for (const h of hosts) {
      const hand = street.getObjectByName(tools[h.id])
      assert.equal(hand.material, hand.parent.material)
      assert.ok(hand.geometry.boundingSphere.radius < 1)
      for (let t = 0; t < 4; t += 0.25) {
        const p = approach(h, 8 - t * 2)
        locals.update(t, p, p)
      }
    }
    for (const [i, m] of meshes.entries()) {
      assert.equal(m.geometry, geometry[i])
      assert.equal(m.geometry.attributes.position.version, 0)
    }
  }
})
