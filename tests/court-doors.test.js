import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { courtDoors, crossesCourtDoor } from '../src/realm/court-doors.js'
import { createCitadel } from '../src/realm/citadel.js'
import { newPilot, obstacles, move, surface } from '../src/realm/valley.js'
import { walkInCourt, courtSolid } from '../src/realm/court.js'

test('the door triggers on foot across the full walking width before either wall stop', () => {
  const gate = createCitadel(new Scene(), { low: true })
  const exterior = obstacles(gate.solids, gate.lintels)
  for (const speed of [false, true])
    for (const dt of [1 / 60, 0.14])
      for (const direction of [-1, 0, 1]) {
        const p = { ...newPilot(), x: direction * 2.69, y: 8, z: -93.6 }
        p.y = surface(p.x, p.z)
        assert.ok(!crossesCourtDoor(p))
        for (let i = 0; i < 100 && !crossesCourtDoor(p); i++)
          move(p, { forward: 1, fast: speed }, dt, exterior)
        assert.ok(crossesCourtDoor(p))
        assert.ok(!exterior.blocked(p.x, p.y, p.z))
        const inside = { ...newPilot(), x: direction * 1.92, y: 0, z: 14.5, court: true }
        assert.ok(!crossesCourtDoor(inside))
        for (let i = 0; i < 100 && !crossesCourtDoor(inside); i++)
          walkInCourt(inside, { forward: -1, fast: speed }, dt)
        assert.ok(crossesCourtDoor(inside))
        assert.ok(!courtSolid(inside.x, inside.z))
      }
})
test('flight, jumping and the walls beside the doors never change rooms', () => {
  for (const p of [
    { court: false, x: 0, y: 8, z: -97.33, onGround: true },
    { court: true, x: 0, y: 0, z: 16, onGround: true },
  ]) {
    assert.ok(crossesCourtDoor(p))
    for (const pose of [
      { landing: true },
      { flying: true },
      { onGround: false },
      { x: 3.3 },
      { x: -4 },
    ])
      assert.ok(!crossesCourtDoor({ ...p, ...pose }))
  }
})
test('approaching opens both leaves in sync and shows just one recessed vista batch', () => {
  for (const inside of [true, false]) {
    const { group, update } = courtDoors(inside)
    const left = group.getObjectByName('Left leaf')
    const right = group.getObjectByName('Right leaf')
    const vista = group.getObjectByName('Threshold • distant court')
    const pilot = { x: 0, z: inside ? 6 : -83, y: inside ? 0 : 8 }
    update(pilot)
    assert.equal(left.rotation.y, 0)
    assert.equal(vista.visible, false)
    pilot.z = inside ? 11 : -89
    update(pilot)
    assert.ok(left.rotation.y > 0 && left.rotation.y < 1.55)
    assert.equal(left.rotation.y, -right.rotation.y)
    assert.ok(vista.visible)
    pilot.z = inside ? 14.5 : -93.6
    update(pilot)
    assert.ok(left.rotation.y > 1.5)
    assert.equal(left.children[0].geometry, right.children[0].geometry)
    let draws = 0,
      triangles = 0
    group.traverseVisible((o) => {
      if (!o.isMesh) return
      draws++
      triangles += o.geometry.index.count / 3
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
    assert.equal(draws, 4)
    assert.ok(triangles < 4200)
    update({ ...pilot, flying: true })
    assert.equal(vista.visible, false)
  }
})
