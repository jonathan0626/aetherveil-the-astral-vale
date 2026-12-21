import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pixelBudget, createPacer, chase } from '../src/view/pacing.js'

test('auto ignores a single long frame and warms up after a pause', () => {
  const p = createPacer()
  for (let i = 0; i < 200; i++) p.sample(i === 8 ? 0.19 : 1 / 60)
  p.reset()
  p.sample(18)
  assert.equal(p.scale, 1)
})
test('sustained load reduces resolution and recovery uses longer windows', () => {
  const p = createPacer()
  for (let i = 0; i < 600; i++) p.sample(0.038)
  assert.equal(p.scale, 0.68)
  for (let i = 0; i < 160; i++) p.sample(1 / 60)
  assert.equal(p.scale, 0.68)
  for (let i = 0; i < 1600; i++) p.sample(1 / 60)
  assert.equal(p.scale, 1)
})
test('manual quality choices obey the pixel cap and ignore auto history', () => {
  for (const low of [false, true]) {
    const detail = pixelBudget(1920, 1080, 3, low, 'detail', 0.68)
    assert.equal(detail, pixelBudget(1920, 1080, 3, low, 'auto'))
    assert.ok(detail * detail * 1920 * 1080 <= (low ? 1350000 : 2900000) + 1)
    assert.ok(pixelBudget(1920, 1080, 3, low, 'smooth') < detail)
  }
})
test('switching from a left to a right target glides without overshooting at different frame rates', () => {
  const f = { x: 0, y: 5, z: 0, vx: 0, vz: 0, course: true, target: { x: -9, y: 5, z: 0 } }
  for (const rate of [30, 60, 120]) {
    const follow = chase()
    f.target.x = -9
    let last = follow.update(f, 0).x
    f.target.x = 9
    for (let i = 0; i < 2 * rate; i++) {
      const next = follow.update(f, 1 / rate).x
      if (i === 0) assert.ok(next - last < 0.25)
      assert.ok(next >= last && next <= 3.2)
      last = next
    }
    assert.ok(last > 3.19)
    follow.reset()
    f.target.x = 0
    assert.equal(follow.update(f, 0).x, 0)
  }
})
test('reduced motion eliminates boost zoom and velocity lead', () => {
  const f = { x: 0, y: 2, z: 0, vx: 6, vz: 0, boosting: true }
  const out = chase().update(f, 0.1, true)
  assert.equal(out.zoom, 1)
  assert.equal(out.x, 0)
})
