import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Color, Vector3, PerspectiveCamera } from 'three'
import { gateCamera, passage } from '../src/realm/passage.js'
import {
  gate,
  crossesCourtDoor,
  crossThreshold,
  gateOpening,
  offsetZ,
  slideAtGate,
} from '../src/realm/threshold.js'
import { courtDoors } from '../src/realm/court-doors.js'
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
    { court: true, x: 0, y: 0, z: 17.05, onGround: true },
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
test('a single swing clears the arch, with detailed backs and no backdrop mesh', () => {
  const { group, update } = courtDoors()
  const left = group.getObjectByName('Left leaf'),
    right = group.getObjectByName('Right leaf')
  assert.equal(group.getObjectByName('Threshold • distant court'), undefined)
  const p = { x: 0, y: gate.terrace, z: gate.north + 13 }
  update(p)
  assert.equal(Math.abs(left.rotation.y), 0)
  p.z = gate.north + 8
  update(p)
  assert.ok(left.rotation.y < 0 && left.rotation.y > -1.55)
  assert.equal(left.rotation.y, -right.rotation.y)
  p.z = gate.north + 4.9
  update(p)
  assert.ok(Math.abs(left.rotation.y) > 1.5)
  assert.equal(left.children[0].geometry, right.children[0].geometry)
  assert.equal(left.children[0].geometry, left.children[1].geometry)
  assert.equal(left.children[1].scale.z, -1)
  let draws = 0,
    triangles = 0
  group.traverseVisible((o) => {
    if (!o.isMesh) return
    draws++
    triangles += o.geometry.index.count / 3
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  })
  assert.equal(draws, 5)
  assert.ok(triangles < 4500)
  for (const mode of ['flying', 'landing', 'gateLocked'])
    assert.equal(gateOpening({ ...p, [mode]: true }), 0)
  const inside = courtDoors(true)
  inside.update({ x: 0, y: 0, z: 11, court: true })
  assert.equal(inside.group.getObjectByName('Left leaf').visible, false)
})

test('crossing either way changes only the local origin, even off centre and mid-stride', () => {
  for (const x of [-2.72, 0.15, 2.72])
    for (const court of [true, false])
      for (const dz of [0.00001, 0.13, 0.52]) {
        const p = {
          ...newPilot(),
          court,
          x,
          y: court ? 0 : 8,
          z: court ? 17 + dz : gate.north - dz,
          third: true,
          front: true,
          yaw: 0.37,
          pitch: -0.325,
          stride: 12.34,
          vx: 0.15,
          vz: court ? 4 : -4,
        }
        const before = { ...p }
        const worldZ = (p) => (p.court ? p.z - offsetZ : p.z)
        assert.ok(crossesCourtDoor(p))
        crossThreshold(p)
        assert.ok(!crossesCourtDoor(p))
        assert.ok(Math.abs(worldZ(p) - worldZ(before)) < 1e-10)
        assert.equal(p.y, p.court ? 0 : 8)
        assert.deepEqual({ ...p, y: before.y, z: before.z, court }, before)
        if (p.court) assert.ok(!courtSolid(p.x, p.z))
      }
})
test('both live views share projected rays and cull a closed or off-camera doorway', () => {
  const events = []
  const valley = new Scene(),
    room = new Scene(),
    backdrop = (room.background = new Color(0x172542))
  const renderer = {
    autoClear: true,
    clearDepth() {
      events.push('depth')
    },
    render(object, camera) {
      if (object === valley && camera.position.z < gate.north) {
        const inside = new Vector3(0, 10, -99).project(camera)
        const hem = new Vector3(1, 9, gate.north - 0.84).project(camera)
        assert.ok(hem.z > -1 && hem.z < 1, 'the trailing cloak clears the exterior clip')
        const outside = new Vector3(0, 10, -90).project(camera)
        assert.ok(inside.z < -1 && outside.z > -1 && outside.z < 1)
      }
      events.push(
        object === valley
          ? 'valley'
          : object === room
            ? 'hall'
            : object.material.colorWrite
              ? 'bad'
              : 'aperture',
      )
    },
  }
  const lens = {
    render(scene, view, sun, dusk, time, draw) {
      draw()
    },
  }
  const join = passage(renderer, lens, valley, {})
  const eye = new PerspectiveCamera(61, 1.7, 0.055, 1200)
  const p = { court: true, x: 0.1, y: 0, z: 12 }
  eye.position.set(0.1, 1.68, 12)
  assert.equal(join.align(eye, p), false)
  eye.rotation.y = Math.PI
  assert.equal(join.align(eye, p), true)
  const a = new Vector3(1, 2, 17).project(join.hall)
  const b = new Vector3(1, 10, gate.north).project(join.outdoor)
  assert.ok(a.distanceTo(b) < 1e-8)
  join.render(room, 0.7, 313)
  assert.deepEqual(events, ['valley', 'depth', 'hall'])
  assert.equal(renderer.autoClear, true)
  assert.equal(room.background, backdrop)
  events.length = 0
  eye.position.set(0.1, 1.65, 19)
  eye.rotation.y = 0
  // Player inside, third-person camera still outside.
  assert.ok(join.align(eye, p))
  join.render(room, 0.2, 13)
  assert.deepEqual(events, ['hall', 'depth', 'aperture', 'valley'])
  assert.equal(join.align(eye, { ...p, z: 1 }), false)
  assert.equal(gateCamera(p, 0.1, 1.55, 18.3), false)
  assert.equal(gateCamera(p, 3.48, 1.55, 17), true)
  assert.equal(gateCamera(p, 0, 7.2, 17), true)
})
test('the player slides along the oak from either side and cannot push through a shut gate', () => {
  for (const sign of [-1, 1]) {
    const p = { ...newPilot(), x: sign * 3.45, y: 8, z: gate.north + 2.3, vx: 4 }
    slideAtGate(p, { x: sign * 2.9 })
    assert.ok(Math.abs(p.x) < 3.1 && p.vx === 0)
    p.x = sign * 3.55
    slideAtGate(p, { x: sign * 4.2 })
    assert.ok(Math.abs(p.x) > 4.05)
    p.x = 0
    p.z = gate.north - 0.15
    p.gateLocked = true
    slideAtGate(p, { x: 0 })
    assert.ok(p.z > gate.north && !crossesCourtDoor(p))
  }
})
