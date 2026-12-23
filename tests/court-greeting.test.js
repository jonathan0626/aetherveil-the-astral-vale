import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture, Vector3 } from 'three'
import { courtPeople, courtResidents } from '../src/realm/court-people.js'

test('Lyra greets visitors on the central aisle without displacing the staff or her boots', () => {
  const mark = courtResidents.find((m) => m.id === 'guide')
  const { group, update } = courtPeople(new Texture(), true)
  const arm = group.getObjectByName('Lyra • greeting')
  const gaze = group.getObjectByName('guide • gaze')
  const star = group.getObjectByName('Lyra • north star')
  const feet = group.getObjectByName('guide • embroidered robe')
  const position = (o) => o.getWorldPosition(new Vector3())
  const near = { x: 0, z: mark.z + 2.5 }
  update(0, { x: 0, z: mark.z + 9 })
  const staff = position(star),
    idle = arm.rotation.z
  update(0, near)
  const wave = arm.rotation.z
  assert.ok(wave > idle + 1)
  assert.ok(gaze.scale.y > 0.95)
  assert.equal(position(star).distanceTo(staff), 0)
  assert.equal(position(feet).y, 0)
  update(0.2, near)
  assert.ok(arm.rotation.z > wave + 0.12)
  update(0.6, near)
  assert.ok(arm.rotation.z < wave - 0.12)
  update(2, near)
  assert.ok(gaze.scale.y < 0.1)
  update(2.2, near)
  assert.ok(gaze.scale.y > 0.95)
  const face = group.getObjectByName('guide • portrait')
  const reply = { ...near, speaker: 'guide', replyAge: 0.32 }
  update(0, { ...reply, reply: 'quiet' })
  const pause = arm.rotation.z,
    nod = face.rotation.x
  update(0, { ...reply, reply: 'joy' })
  assert.ok(arm.rotation.z > pause)
  assert.ok(face.rotation.x < nod)
  assert.equal(position(star).distanceTo(staff), 0)
  update(0, { x: mark.x, z: mark.z - 2 })
  assert.equal(arm.rotation.z, idle)
})
