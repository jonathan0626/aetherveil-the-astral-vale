import assert from 'node:assert/strict'
import test from 'node:test'
import {
  dawn,
  readHour,
  tickDay,
  setHour,
  dial,
  duskAt,
  sleepToDawn,
} from '../src/realm/daylight.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { staminaPool } from '../src/realm/stamina.js'
import { courtNear, courtSolid, crossThreshold } from '../src/realm/court.js'
import { crossesCourtDoor } from '../src/realm/court-doors.js'
import { newPilot } from '../src/realm/valley.js'

function reload(s) {
  return readJournal({ getItem: () => encodeJournal(s) }, 'en')
}
test('per-journey hours survive midnight and migrate the two old lighting choices', () => {
  assert.equal(readHour(reload({ night: true })), 21)
  assert.equal(readHour(reload({ night: false })), 9)
  assert.equal(readHour(reload({ hour: -2, night: true })), 21)
  assert.equal(readHour(reload({ hour: 24 })), 9)
  const s = reload({ hour: 17.99, night: true })
  assert.equal(s.night, false)
  for (const delta of [0, NaN, Infinity, -1]) tickDay(s, delta)
  assert.equal(dial(s.hour), '17:59')
  tickDay(s, 1)
  assert.equal(dial(s.hour), '18:00')
  assert.equal(s.night, true)
  setHour(s, 23.75)
  tickDay(s, 15)
  assert.equal(dial(reload(s).hour), '00:00')
  assert.ok(s.night)
  tickDay(s, 360)
  assert.equal(dial(s.hour), '06:00')
  assert.ok(!s.night)
  for (let h = 4; h < 8; h += 0.05) assert.ok(duskAt(h) >= duskAt(h + 0.05))
  for (let h = 16; h < 20; h += 0.05) assert.ok(duskAt(h) <= duskAt(h + 0.05))
  assert.equal(duskAt(0), duskAt(24))
})
test('walk-in handoff preserves camera and stride in either direction without retriggering', () => {
  for (const x of [-2.72, 0, 2.72]) {
    const p = {
      ...newPilot(),
      x,
      y: 8,
      z: -97,
      onGround: true,
      vz: -4,
      stride: 2,
      pitch: 0.08,
      yaw: 0.17,
      third: true,
      front: true,
    }
    assert.ok(crossesCourtDoor(p))
    crossThreshold(p)
    assert.ok(p.court && !crossesCourtDoor(p) && !courtSolid(p.x, p.z))
    assert.equal(p.vz, -4)
    assert.equal(p.stride, 2)
    p.z = 15.8
    p.vz = 4
    assert.ok(crossesCourtDoor(p))
    crossThreshold(p)
    assert.ok(!p.court && !crossesCourtDoor(p))
    assert.ok(Math.abs(p.x - x) < 1e-7)
    assert.equal(p.vz, 4)
    assert.ok(p.third && p.front)
    assert.equal(p.yaw, 0.17)
    assert.equal(p.pitch, 0.08)
  }
})
test('the bed can be reached on foot and restores both meters without modifying inventory', () => {
  const p = { x: 5.3, z: 14.58 }
  assert.ok(!courtSolid(p.x, p.z))
  assert.equal(courtNear(p)?.id, 'bed')
  assert.equal(courtNear({ x: 0, z: 14.58 })?.id, 'door')
  const s = reload({ night: true, progress: { coins: 35 } })
  const battle = { hp: 3 }
  const stamina = staminaPool()
  assert.ok(stamina.dodge(() => true))
  assert.ok(stamina.value < 100)
  sleepToDawn(s, battle, stamina)
  assert.equal(battle.hp, 100)
  assert.equal(stamina.value, 100)
  assert.equal(s.night, false)
  assert.equal(reload(s).hour, dawn)
  assert.equal(s.progress.coins, 35)
})
