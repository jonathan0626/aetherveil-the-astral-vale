import test from 'node:test'
import assert from 'node:assert/strict'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { journey, canTravel } from '../src/realm/journey.js'
import { frostHint, frostveil, ringSignal, traceWing, trailCount } from '../src/realm/signals.js'
import { move, newPilot, obstacles, travel } from '../src/realm/valley.js'
import { frostveil as cloister } from '../src/realm/frostveil.js'
import { cloisterLens } from '../src/realm/observer.js'

const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
const inside = (z = 0) => ({ ...frostveil, z: frostveil.z + z, onGround: true })

test('portrait view opens smoothly at the moth and leaves aim and wide screens alone', () => {
  const eye = { ...inside(), y: frostveil.y + 1.6 }
  const phone = 390 / 844
  const near = cloisterLens(eye, phone, 0)
  const aisle = cloisterLens({ ...eye, z: eye.z + 10 }, phone, 0)
  assert.ok(near > 20 && near <= 26 && aisle > 0 && aisle < near)
  assert.equal(cloisterLens(eye, phone, 0.5), near / 2)
  assert.equal(cloisterLens(eye, phone, 1), 0)
  assert.equal(cloisterLens(eye, 16 / 9, 0), 0)
  assert.equal(cloisterLens({ ...eye, z: eye.z + 17 }, phone, 0), 0)
  assert.equal(cloisterLens({ ...eye, y: eye.y + 40 }, phone, 0), 0)
})

test('two distinct wing seals in either order, even across a reload, lead to one awakening', () => {
  for (const [first, second, bit] of [
    [12, 6, 1],
    [6, 12, 2],
  ]) {
    const state = reload({ places: ['frostveil', 'moonroot'], signals: ['moonroot'] })
    assert.equal(ringSignal(state, inside()), undefined)
    assert.equal(traceWing(state, inside(first)), bit)
    assert.equal(traceWing(state, inside(first)), undefined)
    const s = reload(state)
    assert.equal(s.wings, bit)
    assert.match(frostHint(s, inside(first)), /1\/2/)
    assert.equal(ringSignal(s, inside()), undefined)
    assert.equal(traceWing(s, inside(second)), 3 - bit)
    assert.equal(ringSignal(s, inside(3)), undefined)
    assert.equal(ringSignal(s, inside()).site, frostveil)
    const saved = reload(s)
    assert.equal(saved.wings, undefined)
    assert.equal(trailCount(saved), 1)
    assert.equal(saved.progress.shard, 0)
    assert.ok(saved.signals.has('frostveil'))
    assert.equal(traceWing(saved, inside(first)), undefined)
    assert.equal(ringSignal(saved, inside()), undefined)
  }
})

test('an undiscovered, airborne or invalid visit cannot unlock the cloister', () => {
  const state = reload({ wings: 3 })
  assert.equal(canTravel(state, frostveil), false)
  assert.equal(traceWing(state, inside(12)), undefined)
  assert.equal(state.wings, undefined)
  for (const wings of [-1, 4, 1.2, '3', true, null]) {
    assert.equal(reload({ places: ['frostveil'], wings }).wings, undefined)
  }
  state.places.add('frostveil')
  for (const patch of [
    { flying: true },
    { landing: true },
    { court: true },
    { onGround: false },
    { y: 89 },
  ]) {
    assert.equal(traceWing(state, { ...inside(6), ...patch }), undefined)
  }
  assert.equal(state.wings, undefined)
})

test('walk and sprint down the actual aisle from the travel pad at low update rates', () => {
  for (const fast of [true, false]) {
    const s = reload({}),
      p = newPilot()
    const model = cloister(frostveil, true)
    const world = obstacles(model.solids, model.lintels)
    const quest = journey(s)
    travel(p, frostveil)
    assert.equal(canTravel(s, frostveil), false)
    for (let i = 0; i < 35 && p.z > frostveil.z + 1; i++) {
      move(p, { forward: 1, fast }, 0.14, world)
      quest.tick(p, i * 0.14)
      traceWing(s, p)
    }
    assert.equal(canTravel(s, frostveil), true)
    assert.equal(s.wings, 3)
    assert.equal(ringSignal(s, p).site, frostveil)
  }
})
