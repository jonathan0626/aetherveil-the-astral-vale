import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createRider } from '../src/rider/index.js'

test('the kitten and broom fit around the saddle and batch by finish', () => {
  const { root } = createRider()
  const box = new Box3().setFromObject(root, true)
  assert.ok(box.min.z < -1.2 && box.max.z > 1)
  assert.ok(box.min.y > -0.45 && box.max.y < 1.65)
  let batches = 0
  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    batches++
    const { attributes, index } = mesh.geometry
    for (const attr of Object.values(attributes)) {
      assert.equal(attr.count, attributes.position.count)
      assert.ok(attr.array.every(Number.isFinite))
    }
    assert.ok(index.array.every((i) => i < attributes.position.count))
  })
  assert.ok(batches > 0 && batches < 32)
})

test('idle, flight, boost and landing leave the navigation pose alone', () => {
  const { root, update } = createRider()
  root.position.set(3, 2, 7)
  root.rotation.set(0.16, 1.34, -0.31)
  root.updateMatrix()
  const pose = root.matrix.clone()
  const eyes = root.getObjectByName('Gaze')
  let blink = false
  for (let i = 0; i < 900; i++) {
    const t = i / 60
    update(t, 1 / 60, {
      speed: i < 90 || i >= 850 ? 0 : 3 + 3 * Math.sin(t),
      bank: Math.cos(i / 33) * 0.43,
      boosting: i >= 100 && i < 300,
      landed: i >= 850,
    })
    root.updateMatrixWorld(true)
    assert.ok(root.matrix.equals(pose))
    root.traverse((node) => assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
    if (eyes.scale.y < 0.25) blink = true
  }
  assert.ok(blink)
  assert.equal(root.getObjectByName('Flight').position.y, 0)
})

test('dismount shrinks the equipped broom and keeps it hidden while walking or jumping', () => {
  const { root, update } = createRider()
  for (const gear of [{}, { broom: 'phoenix' }]) {
    const mount = root.getObjectByName(gear.broom ? 'Phoenix' : 'Broom')
    const spare = root.getObjectByName(gear.broom ? 'Broom' : 'Phoenix')
    const pose = (state) => {
      update(0, 1 / 60, { gear, flying: false, ...state })
      assert.equal(spare.visible, false)
    }
    pose({ flying: true })
    assert.ok(mount.visible)
    const full = mount.scale.length()
    pose({ landing: 0.4 })
    assert.ok(mount.visible && mount.scale.length() > 0 && mount.scale.length() < full)
    pose({ landed: true, speed: 4 })
    assert.equal(mount.visible, false)
    pose({ landed: false })
    assert.equal(mount.visible, false)
    pose({ flying: true })
    assert.ok(mount.visible)
    assert.equal(mount.scale.length(), full)
  }
})

test('walking alternates foot contact and returns both boots to their resting height', () => {
  const { root, update } = createRider()
  const boots = root.getObjectsByProperty('name', 'Boot')
  assert.equal(boots.length, 2)
  const heights = () => boots.map((boot) => boot.getWorldPosition(new Vector3()).y)
  const standing = { flying: false, landed: true }
  update(0, 0, standing)
  const rest = heights()
  const lifted = new Set()
  for (let i = 1; i <= 120; i++) {
    update(i / 60, 1 / 60, { ...standing, speed: 4.8 })
    const [left, right] = heights().map((y, j) => y - rest[j])
    assert.ok(Math.min(left, right) > -0.02, 'a boot sank through the floor')
    if (left > 0.08 && right < 0.02) lifted.add('left')
    if (right > 0.08 && left < 0.02) lifted.add('right')
  }
  assert.equal(lifted.size, 2)
  for (let i = 1; i <= 60; i++) update(2 + i / 60, 1 / 60, standing)
  heights().forEach((y, j) => assert.ok(Math.abs(y - rest[j]) < 0.01))
})

test('a grounded cast brings the wand tip forward and towards the line of sight', () => {
  const { tip, update } = createRider()
  for (const gear of [{}, { wand: 'moon' }]) {
    const stance = { gear, flying: false, landed: true }
    update(0, 0, stance)
    const rest = tip.getWorldPosition(new Vector3())
    update(0, 0, { ...stance, shot: 1 })
    const cast = tip.getWorldPosition(new Vector3())
    assert.ok(cast.z > rest.z)
    assert.ok(Math.abs(cast.x) < Math.abs(rest.x))
  }
})

test('changing equipment retains the wand socket and reuses the same rider meshes', () => {
  const { root, update, tip } = createRider()
  const gear = { wand: 'moon', broom: 'phoenix', armor: 'aegis' }
  const meshes = []
  root.traverse((node) => {
    if (node.isMesh) meshes.push(node.geometry)
  })
  const visible = (name) => root.getObjectByName(name).visible
  for (const equipped of [false, true, false, true]) {
    update(1.2, 0, { gear: equipped ? gear : undefined })
    root.updateMatrixWorld(true)
    assert.equal(visible('Moonshard'), equipped)
    assert.equal(visible('Orrery'), !equipped)
    assert.equal(visible('Phoenix'), equipped)
    assert.equal(visible('Broom'), !equipped)
    assert.equal(visible('Aegis'), equipped)
    assert.equal(root.getObjectByName('Spell focus'), tip)
    let count = 0
    root.traverse((node) => {
      if (node.isMesh) assert.equal(node.geometry, meshes[count++])
    })
    assert.equal(count, meshes.length)
  }
})
