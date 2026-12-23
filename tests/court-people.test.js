import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { courtPeople, courtResidents, courtFixtures } from '../src/realm/court-people.js'

test('all court stations have physical footprints and clear approaches for a visitor', () => {
  const blocked = (x, z) =>
    courtFixtures.some((f) => Math.hypot(x - f.x, z - f.z) < f.radius + 0.35)
  for (const { x, z, yaw } of courtResidents) {
    assert.ok(blocked(x, z))
    for (let d = 1.75; d <= 3; d += 0.125)
      assert.ok(!blocked(x + d * Math.sin(yaw), z + d * Math.cos(yaw)))
  }
  for (let z = -11; z < 17; z += 0.125) assert.ok(!blocked(0, z))
  for (let x = -15; x <= 15; x += 0.125) assert.ok(!blocked(x, 0))
})

test('the staff, gaze and clock remain animated using the same bounded geometry at both qualities', () => {
  for (const low of [true, false]) {
    const { group, update } = courtPeople(new Texture(), low)
    const buffers = new Map()
    let triangles = 0
    group.traverse((node) => {
      if (!node.isMesh) return
      const geometry = node.geometry
      assert.ok(geometry.attributes.position.array.every(Number.isFinite))
      assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
      triangles += geometry.index.count / 3
      buffers.set(node, geometry)
    })
    assert.ok(buffers.size <= 20)
    assert.ok(triangles < (low ? 21000 : 48000))
    const sun = group.getObjectByName('Meridian • sun')
    const gaze = group.getObjectByName('guide • portrait')
    const star = group.getObjectByName('Lyra • north star')
    const time = 1.25
    const guide = courtResidents.find((person) => person.id === 'guide')
    update(time, { x: guide.x + 1.5, z: guide.z + 2 }, false)
    const daylight = sun.material.color.r,
      angle = gaze.rotation.y,
      altitude = star.position.y
    update(time + 0.5, { x: guide.x - 1.5, z: guide.z + 2 }, true)
    assert.ok(angle > gaze.rotation.y)
    assert.ok(daylight > sun.material.color.r)
    assert.notEqual(altitude, star.position.y)
    group.updateMatrixWorld(true)
    for (const [node, geometry] of buffers) {
      assert.equal(node.geometry, geometry)
      assert.ok(node.matrixWorld.elements.every(Number.isFinite))
    }
  }
})
