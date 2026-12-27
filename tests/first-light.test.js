import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstDeparture, greetings, meet, nextLight, readPrelude } from '../src/realm/first-light.js'
import { hosts } from '../src/realm/journey.js'
import { gateOpening, crossThreshold, crossesCourtDoor } from '../src/realm/threshold.js'
import { chests } from '../src/realm/treasure.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'

test('merchant greetings persist separately from wild companions and the prologue', () => {
  const state = { departure: 'meet' }
  for (const { id } of hosts) {
    assert.ok(greetings[id].length)
    for (const [en, zh] of greetings[id]) {
      assert.match(en, /[a-z]/)
      assert.match(zh, /[\u4e00-\u9fff]/)
    }
    meet(state, id)
    meet(state, id)
  }
  const loaded = readJournal({ getItem: () => encodeJournal(state) }, 'zh')
  assert.deepEqual(loaded.met, hosts.map((host) => host.id))
  assert.equal(loaded.departure, 'meet')
  assert.equal(loaded.friends.size, 0)
})

test('only a completed conversation with Lyra starts the prologue and persists per slot', () => {
  const state = { departure: 'meet', lesson: 0 }
  meet(state, 'healer')
  assert.equal(state.departure, 'meet')
  meet(state, 'guide')
  meet(state, 'guide')
  assert.equal(state.departure, 'doors')
  const storage = { getItem: (key) => (key === 'second' ? encodeJournal(state) : null) }
  assert.deepEqual(readJournal(storage, 'en', 'second').met, ['guide', 'healer'])
  assert.equal(readJournal(storage, 'en', 'second').departure, 'doors')
  assert.equal(readJournal(storage, 'en', 'first').met, undefined)
  assert.deepEqual(readPrelude({ departure: 'meet', opened: ['landing'] }), {})
  assert.deepEqual(readPrelude({ departure: 'road', lesson: 5 }), {})
  assert.deepEqual(readPrelude({ departure: 'doors', position: { z: 70 } }), {})
  assert.deepEqual(readPrelude({ departure: 'fly', met: ['notAnNpc'] }), {})
})

test('leaving before the conversation needs a deliberate opt-out, with no lock on older saves', () => {
  const p = { court: true, onGround: true, x: 0, z: 14, y: 0 }
  firstDeparture(p, { departure: 'meet' }, 0.1)
  assert.equal(gateOpening(p), 0)
  firstDeparture(p, {}, 0.1)
  assert.equal(gateOpening(p), 1)
})

test('the first door swings open on input, never passing the closed leaves or losing momentum', () => {
  const settings = { departure: 'doors' }
  const p = { court: true, onGround: true, x: 0.21, y: 0, z: 17.06, vz: 4 }
  firstDeparture(p, settings, 0.1)
  assert.equal(gateOpening(p), 0)
  assert.ok(p.z < 17 && !crossesCourtDoor(p))
  settings.departure = 'road'
  firstDeparture(p, settings, 0.4)
  assert.ok(gateOpening(p) > 0 && gateOpening(p) < 1)
  firstDeparture(p, settings, 0.6)
  p.z = 17.06
  p.vz = 4
  assert.equal(gateOpening(p), 1)
  assert.ok(crossesCourtDoor(p))
  crossThreshold(p)
  assert.equal(p.vz, 4)
  assert.equal(p.x, 0.21)
  assert.ok(Math.abs(p.z + 96.84) < 0.001)
  assert.equal(p.y, 8)
  assert.equal(p.court, false)
})

test('successive lights stay ahead along the causeway and converge on the real first chest', () => {
  let leg = 0
  for (let z = -96; z <= 70; z++) {
    const point = nextLight({ z }, chests[0])
    assert.ok(point.z > z)
    assert.ok(Number.isFinite(point.y))
    if (point.z !== leg) assert.ok(!leg || point.z > leg)
    leg = point.z
  }
  assert.equal(nextLight({ z: 71 }, chests[0]), chests[0])
})
