import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFlight } from '../src/flight/index.js'

test('144 Hz frames keep moving between 120 Hz ticks without moving the clock', () => {
  const f = createFlight('free')
  const input = { x: 1, z: 0 }
  for (let i = 0; i < 8; i++) f.step(1 / 120, input)
  let last = f.pose().x
  for (let i = 0; i < 100; i++) {
    f.step(1 / 144, input)
    const elapsed = f.elapsed,
      point = f.x,
      pose = f.pose()
    assert.ok(pose.x > last && pose.x <= point)
    assert.ok(Math.abs(pose.elapsed - (7 / 120 + (i + 1) / 144)) < 1e-8)
    assert.equal(f.x, point)
    assert.equal(f.elapsed, elapsed)
    assert.equal(pose.target, f.target)
    last = pose.x
  }
})
test('interpolated turns take the short path across the yaw seam', () => {
  const f = createFlight()
  f.yaw = Math.PI - 0.001
  f.step(1.5 / 120, { x: -0.1, z: -1 })
  assert.ok(f.yaw < 0)
  assert.ok(Math.abs(f.pose().yaw) > 3)
})
