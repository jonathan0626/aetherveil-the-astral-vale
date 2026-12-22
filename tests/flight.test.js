import test from 'node:test'
import assert from 'node:assert/strict'
import { canLand, clearance, parkBounds } from '../src/garden/layout.js'
import { courses, createFlight, crossed, medal } from '../src/flight/index.js'

const { minX, maxX, minZ, maxZ } = parkBounds

function checkEnvelope({ x, y, z }) {
  assert.ok(x >= minX && x <= maxX && z >= minZ && z <= maxZ)
  assert.ok(y >= clearance(x, z) && y <= 8.5)
}

// A player with no altitude keys and a 250 ms steering reaction time.
// These runs go through the public controls, never moving the gates or rider.
function flyCourse(id, boost) {
  const f = createFlight(id)
  const events = []
  for (let i = 0; f.target && i < 240; i++) {
    const dx = f.target.x - f.x,
      dz = f.target.z - f.z
    const length = Math.hypot(dx, dz) || 1
    const key = (axis) => Math.round(axis / length)
    const input = boost
      ? { x: key(dx), z: key(dz), boost: true }
      : { x: dx / length, z: dz / length }
    // Sample each physics tick so a forced jump to the terrain floor cannot
    // hide inside a slower render frame.
    const dt = 1 / 120
    for (let tick = 0; f.target && tick < 30; tick++) {
      const previousY = f.y
      events.push(...f.step(dt, input))
      checkEnvelope(f)
      const climb = (f.y - previousY) / dt
      assert.ok(climb <= 8 + 1e-8, `${id} climbed at ${climb} m/s near target ${f.index + 1}`)
    }
  }
  assert.equal(f.target, null, id + ' stalled on target ' + f.index)
  return { f, events }
}

test('routes fit the garden, with distinct checkpoints and ordered medal thresholds', () => {
  assert.deepEqual(
    courses.map((c) => c.rings.length),
    [5, 8, 12],
  )
  for (const { id, rings, gold, silver } of courses) {
    for (const ring of rings) checkEnvelope(ring)
    assert.equal(new Set(rings.map((p) => JSON.stringify(p))).size, rings.length)
    assert.ok(gold > 0 && silver > gold)
    assert.equal(medal(id, gold), 'gold')
    assert.equal(medal(id, silver), 'silver')
    assert.equal(medal(id, silver + 0.01), 'bronze')
    assert.equal(medal(id, 0), null)
  }
  assert.throws(() => createFlight('missing'), RangeError)
  assert.equal(medal('free', 5), null)
})

for (const race of courses) {
  test(race.id + ' is finishable with keyboard boost or analog cruise alone', () => {
    const { f, events } = flyCourse(race.id, true)
    assert.deepEqual(events, [...race.rings.map(() => 'ring'), 'finish'])
    assert.equal(f.index, race.rings.length)
    assert.equal(f.done, true)
    assert.equal(medal(race.id, f.elapsed), 'gold')
    assert.equal(f.splits.length, race.rings.length)
    assert.ok(f.splits.every((time, i) => time > (f.splits[i - 1] ?? 0)))
    assert.equal(f.splits.at(-1) / 100, f.elapsed)
    const finish = f.elapsed
    assert.equal(finish, Number(finish.toFixed(2)))
    assert.deepEqual(f.step(0.5, { x: 1 }), [])
    assert.equal(f.elapsed, finish)
    assert.equal(f.action(), '')
    assert.equal(medal(race.id, flyCourse(race.id, false).f.elapsed), 'silver')
  })
}

test('only the current ring counts and an overtime run can still finish', () => {
  const f = createFlight()
  Object.assign(f, f.course.rings[1])
  for (let i = 0; i < 18; i++) assert.deepEqual(f.step(1), [])
  assert.equal(f.index, 0)
  for (const p of f.course.rings) {
    Object.assign(f, p)
    assert.ok(f.step(1 / 60).includes('ring'))
  }
  assert.equal(medal(f.id, f.elapsed), 'bronze')
  assert.equal(f.done, true)
})

test('swept gate detection includes grazes and rejects high and past passes', () => {
  const gate = { x: 0, y: 3, z: 0 }
  assert.ok(crossed(-2, 4, 0, { x: 2, y: 4, z: 0 }, gate, 1))
  assert.ok(!crossed(-2, 5, 0, { x: 2, y: 5, z: 0 }, gate, 1))
  assert.ok(!crossed(2, 3, 0, { x: 3, y: 3, z: 0 }, gate, 1))
  assert.ok(crossed(0, 3, 0, gate, gate, 1))
})

test('free flight can collect all stars exactly once and keep flying', () => {
  const { f, events } = flyCourse('free', true)
  const cruise = flyCourse('free', false)
  assert.deepEqual(cruise.events, events)
  assert.ok(f.elapsed < cruise.f.elapsed)
  assert.equal(f.stars.length, 12)
  assert.deepEqual(
    events,
    f.stars.map(() => 'star'),
  )
  assert.equal(f.index, f.stars.length)
  assert.ok(f.stars.every((s) => s.collected))
  assert.ok(!f.done)
  assert.deepEqual(f.step(0.5, { x: 1 }), [])
  assert.ok(f.speed > 0)
  assert.ok(createFlight('free').stars.every((s) => !s.collected))
})

test('landing over the fountain glides to dry ground and waits for takeoff', () => {
  const f = createFlight('free')
  Object.assign(f, { x: 0, z: 0, y: 5 })
  assert.ok(!canLand(f.x, f.z))
  assert.equal(f.action(), 'land')
  assert.equal(f.action(), '')
  assert.equal(f.trick(), '')
  for (let i = 0; i < 5; i++) f.step(1, { x: 1, boost: true })
  assert.ok(f.landed && canLand(f.x, f.z))
  assert.equal(f.speed, 0)
  assert.ok(f.y < 1)
  assert.equal(f.action(), 'takeoff')
  f.step(1)
  assert.ok(!f.landed)
  checkEnvelope(f)
})

test('keyboard, touch and high refresh controls share the same fixed physics tick', () => {
  function steer(hz) {
    const f = createFlight()
    for (const input of [{ z: -1 }, { x: 1, z: -1, boost: true }, { vertical: 1 }, {}]) {
      for (let i = 0; i < hz; i++) f.step(1 / hz, input)
    }
    return f
  }
  assert.deepEqual(steer(30), steer(144))
  const f = steer(60)
  assert.deepEqual(f, steer(24))
  assert.equal(f.elapsed, 4)
  assert.ok(f.speed < 0.01)
})

test('the broom banks then levels, slides along edges and cannot outrun the canopy', () => {
  const f = createFlight()
  f.step(0.15, { x: 1 })
  assert.ok(Math.abs(f.bank) > 0.02 && Math.abs(f.bank) < 0.6)
  f.step(1, { x: 1, z: -1 })
  assert.ok(f.speed <= 4 && Math.abs(f.bank) < 0.01)
  for (const [x, z] of [
    [1, -1],
    [-1, -1],
    [0, 1],
    [1, 0],
  ]) {
    for (let i = 0; i < 720; i++) {
      f.step(1 / 120, { x, z, vertical: -1, boost: true })
      checkEnvelope(f)
    }
  }
  assert.equal(f.x, maxX)
  assert.equal(f.z, maxZ)
  assert.equal(f.speed, 0)
  assert.ok(!f.boosting)
})

test('boost exhausts, regenerates and rewards a trick only once per cooldown', () => {
  const f = createFlight()
  for (let i = 0; i < 3; i++) f.step(1, { z: -1, boost: true })
  assert.ok(f.exhausted && !f.boosting)
  const energy = f.energy
  assert.equal(f.action(), 'trick')
  assert.ok(f.energy > energy)
  assert.equal(f.action(), '')
  f.step(1)
  assert.equal(f.trickCooldown, 1)
  assert.equal(f.trick(), '')
  f.step(1)
  assert.equal(f.trick(), 'trick')
  assert.ok(!f.exhausted)
  f.step(1, { x: 1, boost: true })
  assert.ok(f.boosting)
})

test('manual altitude returns to guidance and invalid inputs never poison state', () => {
  const f = createFlight()
  f.step(NaN)
  f.step(-1)
  f.step(Infinity)
  assert.equal(f.elapsed, 0)
  f.step(1, { vertical: 1 })
  f.step(1, { vertical: 1 })
  assert.equal(f.y, 8.5)
  f.step(1, { x: NaN, z: Infinity, vertical: -Infinity })
  checkEnvelope(f)
  assert.ok(f.y < 3)
})
