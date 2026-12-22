import assert from 'node:assert/strict'
import test from 'node:test'
import { cameraBoom, cycleView } from '../src/realm/observer.js'
import { flightMode, move, newPilot, obstacles } from '../src/realm/valley.js'

const empty = obstacles([])

test('camera cycling leaves heading and running or flying movement unchanged', () => {
  for (const flight of [false, true]) {
    const p = newPilot()
    if (flight) flightMode(p)
    const first = { ...p }
    for (const [third, front] of [
      [true, false],
      [true, true],
      [false, false],
    ]) {
      cycleView(p)
      assert.equal(p.third, third)
      assert.equal(p.front, front)
      move(p, { forward: 1 }, 0.1, empty)
      move(first, { forward: 1 }, 0.1, empty)
      assert.deepEqual(p, { ...first, third, front })
    }
  }
})

test('the boom orbits to show the face, but aim and attacks always point forward', () => {
  const p = { ...newPilot(), yaw: 0.74, pitch: -0.18, third: true }
  const camera = cameraBoom(empty, true)
  const rear = camera.sample(p, {}, 0, false)
  assert.equal(rear.yaw, p.yaw)
  cycleView(p)
  const side = camera.sample(p, {}, 0.24, false)
  assert.equal(side.yaw, p.yaw + Math.PI / 2)
  const front = camera.sample(p, {}, 0.24, false)
  assert.ok(front.visible)
  assert.equal(front.yaw, p.yaw + Math.PI)
  assert.ok(front.eye.x > p.x && front.eye.z < p.z)
  const firing = camera.sample(p, { firing: true }, 0.016, false)
  assert.equal(firing.yaw, p.yaw)
  assert.ok(firing.visible && firing.eye.z > p.z)
  const aim = camera.sample(p, { aim: true }, 0.016, false)
  assert.equal(aim.visible, false)
  assert.equal(aim.yaw, p.yaw)
  assert.equal(aim.pitch, p.pitch)
  assert.deepEqual(aim.eye, { x: p.x, y: p.y + 1.68, z: p.z })
  assert.ok(p.front)
  assert.equal(camera.sample(p, {}, 0.6, true).yaw, p.yaw + Math.PI)
})

test('front camera retracts before a wall, uses the eyes if necessary and extends on clearance', () => {
  const p = { ...newPilot(), third: true, front: true }
  const wall = { x: 0, z: p.z - 2.7, top: 14, r: 0.4 }
  const world = obstacles([wall])
  const camera = cameraBoom(world, true)
  const front = camera.sample(p, {}, 0, false)
  assert.ok(front.visible && front.distance < 2.1)
  const post = { x: 0, z: p.z - 1.2, top: 14, r: 0.25 }
  world.add(post)
  const close = camera.sample(p, {}, 0.016, false)
  assert.ok(!close.visible && close.distance === 0 && close.yaw === p.yaw)
  world.remove(post)
  world.remove(wall)
  assert.ok(camera.sample(p, {}, 0.016, false).distance < 1.5)
  assert.ok(camera.sample(p, {}, 0.5, false).distance > 3)
})

test('reduced motion and a restored front camera skip the orbit animation', () => {
  const p = newPilot()
  const camera = cameraBoom(empty, false)
  cycleView(p)
  camera.sample(p, {}, 0, true)
  cycleView(p)
  assert.equal(camera.sample(p, {}, 0, true).yaw, Math.PI)
  const restored = cameraBoom(empty, true).sample(p, {}, 0, true)
  assert.equal(restored.yaw, Math.PI)
  assert.ok(restored.visible && restored.distance > 2.5)
})
