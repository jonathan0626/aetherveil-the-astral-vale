import assert from 'node:assert/strict'
import test from 'node:test'
import { staminaPool } from '../src/realm/stamina.js'
import { flightMode, move, newPilot, obstacles } from '../src/realm/valley.js'

const run = () => ({ fast: true, forward: 1 })
const roll = () => true

test('walking, standing and spell-induced movement do not spend stamina', () => {
  const pool = staminaPool()
  const p = newPilot()
  for (const input of [{}, { forward: 1 }, { fast: true }, { ...run(), bloom: true }]) {
    pool.update(p, input, 1)
  }
  assert.equal(pool.value, 100)
})

test('the keyboard and full-stick sprint cost and recovery delay are frame independent', () => {
  for (const fps of [10, 60, 120]) {
    const pool = staminaPool()
    const p = newPilot()
    for (let i = 0; i < 5 * fps; i++) pool.update(p, { ...run(), right: 1 }, 1 / fps)
    assert.ok(Math.abs(pool.value - 40) < 1e-6)
    for (let i = 0; i < 0.8 * fps; i++) pool.update(p, {}, 1 / fps)
    assert.ok(Math.abs(pool.value - 40) < 1e-6)
    for (let i = 0; i < fps; i++) pool.update(p, {}, 1 / fps)
    assert.ok(Math.abs(pool.value - 58) < 1e-6)
    pool.update(p, {}, 3)
    assert.equal(pool.value, 100)
  }
})

test('only successful rolls are charged, including while holding sprint', () => {
  const p = newPilot()
  const pool = staminaPool()
  assert.ok(pool.dodge(roll))
  assert.equal(
    pool.dodge(() => false),
    false,
  )
  pool.update(p, run(), 0.2, true)
  assert.equal(pool.value, 76)
  for (let i = 0; i < 3; i++) assert.ok(pool.dodge(roll))
  assert.equal(pool.value, 4)
  assert.equal(
    pool.dodge(() => assert.fail('should not roll with 4 stamina')),
    false,
  )
  pool.reset()
  assert.equal(pool.value, 100)
})

test('holding sprint while depleted walks until enough stamina has returned', () => {
  const pool = staminaPool()
  const p = newPilot()
  pool.update(p, run(), 9)
  assert.equal(pool.value, 0)
  for (let i = 0; i < 25; i++) {
    const held = run()
    pool.update(p, held, 0.1)
    assert.equal(held.fast, false)
  }
  const held = run()
  pool.update(p, held, 0.1)
  assert.equal(held.fast, true)
  assert.ok(pool.value > 29 && pool.value < 30)
})

test('exhaustion neither blocks broom boost nor changes its flight path', () => {
  const pool = staminaPool()
  const p = newPilot()
  pool.update(p, run(), 9)
  flightMode(p, true)
  const normal = { ...p }
  const world = obstacles([])
  for (let i = 0; i < 120; i++) {
    const held = { ...run(), rise: 1 }
    pool.update(p, held, 1 / 60)
    move(p, held, 1 / 60, world)
    move(normal, { ...run(), rise: 1 }, 1 / 60, world)
  }
  assert.deepEqual(p, normal)
  assert.ok(pool.value > 0)
})
