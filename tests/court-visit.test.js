import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Scene, Texture } from 'three'
import { conversationView } from '../src/realm/court-camera.js'
import { courtResidents } from '../src/realm/court-people.js'
import { courtTrail } from '../src/realm/court-trail.js'
import {
  courtScene,
  courtSolid,
  courtNear,
  walkInCourt,
  arriveInCourt,
} from '../src/realm/court.js'
import { newPilot } from '../src/realm/valley.js'
import { courtSpawn } from '../src/realm/checkpoint.js'
import { bed } from '../src/realm/court-decor.js'

test('an unsteered walk from the entry finds Lyra and keeps the main aisle open', () => {
  const p = newPilot()
  arriveInCourt(p, courtSpawn)
  assert.equal(courtNear(p), undefined)
  for (let i = 0; i < 60; i++) walkInCourt(p, { forward: 1 }, 1 / 60)
  assert.equal(courtNear(p).id, 'guide')
  for (let i = 0; i < 80; i++) walkInCourt(p, { forward: 1 }, 1 / 60)
  assert.ok(p.z < 3)
})
test('dialogue cameras keep each speaker on the free side of the panel and clear of furniture', () => {
  for (const a of [320 / 700, 390 / 844, 768 / 1024, 1, 1.1, 1366 / 768, 844 / 390, 2560 / 1080]) {
    for (const spot of [...courtResidents, bed]) {
      const view = conversationView(spot, a)
      const { eye, yaw, pitch, fov } = view
      assert.ok(!courtSolid(eye.x, eye.z, 0.1), spot.id)
      const camera = new PerspectiveCamera(fov, a, 0.055, 200)
      camera.position.set(eye.x, eye.y, eye.z)
      camera.rotation.set(pitch, -yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      const face = new Vector3(spot.x, spot.id === 'orrery' ? 2.32 : 1.337, spot.z).project(camera)
      assert.ok(face.z > 0 && face.z < 1)
      const x = (1 + face.x) / 2,
        y = (1 - face.y) / 2
      assert.ok(
        a < 1.1 ? Math.abs(x - 0.5) < 0.01 && y < 0.39 : x > 0.19 && x < 0.38,
        spot.id + ' ' + a + ' ' + x + ',' + y,
      )
      assert.ok(y > 0.15 && y < 0.5)
    }
  }
})
test('a trail reuses its buffers, hides during portraits and photos and clears without new geometry', () => {
  const scene = new Scene()
  const { trace, tick } = courtTrail(scene, true)
  const points = scene.getObjectByName('Lyra · lantern trail')
  const moth = scene.getObjectByName('Lyra · firefly moth')
  assert.ok(!points.visible && !moth.visible)
  const previous = points.geometry.attributes.position
  const p = { x: 0, z: 6 }
  trace([p, { x: 0, z: 0 }, { x: 13.6, z: 0 }])
  tick(1, false, p)
  assert.ok(points.visible && moth.visible)
  assert.ok(points.geometry.drawRange.count < previous.count)
  assert.ok(Math.abs(moth.position.x) < 0.2 && moth.position.z > 1)
  tick(2, true)
  assert.ok(!points.visible && !moth.visible)
  trace([p, { x: 0, z: 6 }, { x: 4, z: 6 }])
  tick(3, false, p)
  assert.equal(points.geometry.attributes.position, previous)
  assert.ok(moth.position.x > 0 && moth.position.x < 4)
  trace(null)
  tick(4, false, p)
  assert.ok(!points.visible && !moth.visible)
})
test('the hall light follows corners in two draws and rests with reduced motion', () => {
  const scene = new Scene()
  const { trace, tick } = courtTrail(scene, false)
  const player = { x: 2, z: 7 }
  trace([player, { x: 2, z: 0 }, { x: 10, z: 0 }])
  tick(1, false, player)
  assert.equal(scene.children.length, 2)
  const [stars, moth] = scene.children
  const { position, ahead } = stars.geometry.attributes
  assert.equal(ahead.count, position.count)
  for (let i = 1; i < stars.geometry.drawRange.count; i++) {
    assert.equal(ahead.getX(i), position.getX(i - 1))
    assert.equal(ahead.getY(i), position.getZ(i - 1))
  }
  const pose = moth.position.clone()
  tick(10, false, player)
  assert.ok(moth.position.equals(pose))
  assert.equal(moth.material.uniforms.seconds.value, 0)
  assert.equal(stars.material.uniforms.seconds.value, 0)
  assert.ok(stars.material.depthTest && moth.material.depthTest)
})
test('day and night have distinct stone, glass and light shafts with bounded indoor effects', () => {
  for (const low of [false, true]) {
    const room = courtScene(new Texture(), low, false)
    const pilot = { x: 0, z: 10 }
    const rays = room.scene.getObjectByName('Sun through lancets')
    const glass = room.scene.getObjectByName('Court · glass')
    const cloth = room.scene.getObjectByName('Court · trim')
    assert.equal(rays.geometry.index.count, 4 * (low ? 2 : 3) * 2 * 6)
    room.tick(5, pilot, false, 0.13, 9)
    const day = glass.material.color.r
    const pillar = cloth.material.color.r
    const east = rays.material.uniforms.sunward.value
    room.tick(7, pilot, true, 1, 21)
    assert.ok(glass.material.color.r < day)
    assert.ok(cloth.material.color.r < pillar)
    assert.equal(rays.material.uniforms.seconds.value, 0)
    assert.ok(east * rays.material.uniforms.sunward.value < 0)
  }
})
