import test from 'node:test'
import assert from 'node:assert/strict'
import { createFlight } from '../src/flight/index.js'
import { huntKey, starCount, starHunt } from '../src/flight/hunt.js'

const blank = { round: 0, found: [] }

function slot(value = null) {
  return {
    getItem(key) {
      assert.equal(key, huntKey)
      return value
    },
    setItem(key, next) {
      assert.equal(key, huntKey)
      value = next
    },
  }
}

function fly(hunt, goal) {
  const { round, found } = hunt.read()
  const flight = createFlight('free', found)
  assert.equal(flight.index, found.length)
  for (let frame = 0; frame < 200 && flight.index < goal; frame++) {
    assert.equal(flight.target.collected, false)
    const dx = flight.target.x - flight.x
    const dz = flight.target.z - flight.z
    const d = Math.hypot(dx, dz) || 1
    const events = flight.step(0.25, { x: dx / d, z: dz / d, boost: true })
    if (events.includes('star')) hunt.collect(round, flight.stars)
  }
  assert.equal(flight.index, goal)
  return flight
}

test('a partial flight resumes by star identity, then advances to a fresh hunt', () => {
  const store = slot()
  const first = fly(starHunt(store), 4)
  const second = starHunt(store)
  const restored = createFlight('free', second.read().found)
  assert.deepEqual(restored.stars, first.stars)
  assert.equal(createFlight('orbit', second.read().found).index, 0)
  assert.equal(fly(second, starCount).target, null)
  assert.deepEqual(starHunt(store).read(), { round: 1, found: [] })
  assert.equal(starHunt(store).collect(0, first.stars), null)
})

test('overlapping pickups merge once and a stale tab cannot undo a new round', () => {
  const store = slot()
  const a = starHunt(store)
  const b = starHunt(store)
  const stars = (...found) => createFlight('free', found).stars
  a.collect(0, stars(0, 2))
  const flight = createFlight('free', [2, 5])
  flight.includeStars(b.collect(0, flight.stars))
  assert.equal(flight.index, 3)
  assert.deepEqual(a.read().found, [0, 2, 5])
  b.restart(0)
  b.collect(1, stars(3))
  a.restart(0)
  assert.equal(a.collect(0, stars(6)), null)
  assert.deepEqual(b.read(), { round: 1, found: [3] })
})

test('invalid, duplicate, complete and out-of-range checkpoints are ignored', () => {
  const invalid = [null, {}, { round: -1, found: [] }, { round: 1.2, found: [] }]
  for (const found of ['0', [1, 1], [-1], ['2'], [starCount], [0.5], [...Array(starCount).keys()]]) {
    invalid.push({ round: 0, found })
  }
  for (const value of ['{', ...invalid.map((v) => JSON.stringify(v))]) {
    assert.deepEqual(starHunt(slot(value)).read(), blank)
  }
})

test('missing storage, blocked reads and failed writes retain progress in memory', () => {
  const blocked = () => { throw new Error('blocked') }
  for (const storage of [undefined, { getItem: blocked }, { ...slot(), setItem: blocked }]) {
    const hunt = starHunt(storage)
    hunt.collect(0, createFlight('free', [1]).stars)
    assert.equal(hunt.temporary, true)
    assert.deepEqual(hunt.read().found, [1])
    hunt.restart(0)
    assert.deepEqual(hunt.read(), { round: 1, found: [] })
  }
})
