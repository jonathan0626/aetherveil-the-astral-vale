import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFlight } from '../src/flight/index.js'
import { pilotData } from '../src/pilot.js'

const quick = [130, 280, 400, 530, 720]
const steady = [140, 300, 410, 550, 780]
function memory(initial = {}) {
  let raw = JSON.stringify(initial)
  return {
    getItem: () => raw,
    setItem(_, v) {
      raw = v
    },
  }
}

test('a split belongs to the tick crossing a gate, not the end of a slow frame', () => {
  const f = createFlight()
  Object.assign(f, f.target)
  f.step(0.25)
  assert.deepEqual(f.splits, [1])
  assert.equal(f.elapsed, 0.25)
  assert.deepEqual(createFlight().splits, [])
  const free = createFlight('free')
  Object.assign(free, free.target)
  free.step(0.25)
  assert.equal(free.index, 1)
  assert.deepEqual(free.splits, [])
})

test('a slower lap cannot replace the record or any of its individual splits', () => {
  const store = memory()
  const pilot = pilotData(store)
  const times = quick.slice()
  assert.ok(pilot.record('orbit', 7.2, times))
  times[0] = 12
  assert.equal(pilot.record('orbit', 7.8, [110, ...steady.slice(1)]), false)
  assert.deepEqual(pilotData(store).splits.orbit, quick)
})

test('two open tabs keep the faster run, other courses, completed hunt and independent preferences', () => {
  const s = memory()
  const a = pilotData(s),
    b = pilotData(s)
  a.record('orbit', 7.2, quick)
  a.explored = true
  a.sound = false
  a.save()
  b.night = false
  b.save()
  assert.equal(b.record('orbit', 7.8, steady), false)
  b.record('weave', 14)
  a.quality = 'smooth'
  a.save()
  const c = pilotData(s)
  assert.deepEqual(c.best, { orbit: 7.2, weave: 14 })
  assert.deepEqual(c.splits.orbit, quick)
  assert.ok(c.explored)
  assert.equal(c.night, false)
  assert.equal(c.sound, false)
  assert.equal(c.quality, 'smooth')
})

test('legacy bests survive and can gain splits on a tie', () => {
  const s = memory({ best: { orbit: 7.2 } })
  const a = pilotData(s)
  assert.deepEqual(a.splits, {})
  assert.equal(a.record('orbit', 7.8, steady), false)
  assert.deepEqual(a.splits, {})
  assert.equal(a.record('orbit', 7.2, quick), false)
  assert.deepEqual(pilotData(s).splits.orbit, quick)
  a.record('orbit', 7)
  assert.deepEqual(pilotData(s).splits, {})
})

test('corrupt, partial and mismatched splits never invalidate a best', () => {
  for (const times of [
    null,
    'bad',
    [],
    [120, 110, 300, 400, 720],
    [1, 2, 3, 4, 719],
    [1, 2, 3, 4.5, 720],
    [1, 2, 3, '4', 720],
    [-1, 2, 3, 4, 720],
    [1, 2, 3, 4, 5, 720],
  ]) {
    const p = pilotData(memory({ best: { orbit: 7.2 }, splits: { orbit: times } }))
    assert.deepEqual(p.best, { orbit: 7.2 })
    assert.deepEqual(p.splits, {})
  }
})

test('a full or unavailable store still allows an in-memory best', () => {
  const p = pilotData({
    getItem: () => null,
    setItem() {
      throw Error('full')
    },
  })
  assert.ok(p.record('orbit', 7.2, quick))
  assert.deepEqual(p.splits.orbit, quick)
  assert.equal(p.record('orbit', 7.8, steady), false)
  assert.equal(p.save(), false)
})
