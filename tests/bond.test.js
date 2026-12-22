import test from 'node:test'
import assert from 'node:assert/strict'
import { awake, plumage, tintOf } from '../src/realm/bond.js'
import { combat, delays } from '../src/realm/combat.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { echoes } from '../src/realm/journey.js'
import { gates, newPilot, obstacles, travel } from '../src/realm/valley.js'

const notes = echoes.map((e) => e.id)
const read = (raw) => readJournal({ getItem: () => JSON.stringify(raw) }, 'en')

test('legacy journals awaken Lumen from the first real chime, not a claimed bond', () => {
  const empty = read({ chimes: ['unknown'], drake: { color: 'lilac', resting: true } })
  assert.deepEqual(empty.drake, { color: 'tide', resting: false })
  assert.equal(awake(empty), false)
  const old = read({ chimes: [notes[0]] })
  assert.ok(awake(old))
  assert.deepEqual(old.drake, { color: 'tide', resting: false })
  assert.equal(tintOf(old), plumage[0].tint)
})

test('a save only restores unlocked colours and an explicit boolean rest preference', () => {
  for (const [count, color] of [
    [1, 'tide'],
    [3, 'sun'],
    [6, 'lilac'],
  ]) {
    const before = read({ chimes: notes.slice(0, count) })
    before.drake = { color, resting: true }
    const storage = new Map()
    assert.ok(saveJournal({ setItem: (k, v) => storage.set(k, v) }, before))
    const after = readJournal({ getItem: (k) => storage.get(k) }, 'en')
    assert.deepEqual(after.drake, before.drake)
    assert.equal(tintOf(after), plumage.find((p) => p.id === color).tint)
    assert.equal(awake(after), false)
  }
  for (const [count, color] of [
    [2, 'sun'],
    [5, 'lilac'],
    [6, 'unknown'],
  ]) {
    const s = read({
      chimes: [...notes.slice(0, count), notes[0], 'invalid'],
      drake: { color, resting: 'true' },
    })
    assert.equal(s.chimes.size, count)
    assert.deepEqual(s.drake, { color: 'tide', resting: false })
    assert.ok(awake(s))
  }
})

function encounter(
  count,
  { resting = false, cover = false, gate = gates.find((g) => g.rank === 5) } = {},
) {
  const settings = read({ chimes: notes.slice(0, count), drake: { resting } })
  const p = newPilot()
  travel(p, gate)
  const post = { x: gate.x, z: gate.z - 8, r: 0.1, top: gate.y + 7 }
  const signals = []
  const battle = combat(obstacles(cover ? [post] : []), settings, (kind, target) =>
    signals.push({ kind, target }),
  )
  battle.update(p, 0)
  battle.hp = 75
  const foes = battle.enemies.filter((e) => e.gate === gate)
  function hit(kind = 'bolt') {
    const target = foes[0]
    p.yaw = Math.atan2(target.x - p.x, p.z - target.z)
    p.pitch = Math.atan2(target.y - p.y - 1.68, Math.hypot(target.x - p.x, target.z - p.z))
    const was = target.hp
    assert.ok(battle.cast(kind, p))
    return was - target.hp
  }
  const recover = () => battle.update(p, delays.bolt + 0.01)
  return {
    battle,
    settings,
    p,
    foes,
    hit,
    recover,
    events: (kind) => signals.filter((s) => s.kind === kind),
  }
}

test('only an awake companion charges once per direct hit and contributes on every third', () => {
  for (const [count, heal] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 4],
    [5, 4],
    [6, 8],
  ]) {
    const { battle, p, foes, hit, recover, events } = encounter(count)
    for (let i = 1; i <= 2; i++) {
      assert.equal(hit(), 12)
      assert.equal(battle.cast('bolt', p), false)
      assert.equal(battle.charge, count ? i : 0)
      assert.equal(battle.hp, 75)
      assert.equal(events('assist').length, 0)
      recover()
    }
    assert.equal(hit(), count ? 24 : 12)
    assert.equal(battle.hp, 75 + heal)
    assert.equal(battle.charge, 0)
    assert.equal(events('assist').length, count ? 1 : 0)
    if (count) assert.equal(events('assist')[0].target, foes[0])
    recover()
    assert.equal(hit(), 12)
    assert.equal(battle.charge, count ? 1 : 0)
  }
})

test('chain lightning charges once and its secondary jumps never receive the bonus', () => {
  for (const charged of [false, true]) {
    const { battle, foes, hit, recover, events } = encounter(6)
    if (charged) {
      hit()
      recover()
      hit()
      recover()
    }
    assert.equal(hit('arc'), charged ? 44 : 32)
    assert.deepEqual(
      foes.slice(1).map((e) => e.maxHp - e.hp),
      [22, 22],
    )
    assert.equal(battle.charge, charged ? 0 : 1)
    assert.equal(events('assist').length, charged ? 1 : 0)
    assert.equal(battle.hp, charged ? 83 : 75)
  }
})

test('an assisted frost lance freezes the target and caps healing at full health', () => {
  const { battle, foes, hit, recover } = encounter(6)
  hit()
  recover()
  hit()
  recover()
  battle.hp = 98
  assert.equal(hit('frost'), 34)
  assert.ok(foes[0].frozen > 0)
  assert.equal(battle.hp, 100)
})

test('misses, ward casts and intercepted shots never advance the bond', () => {
  const { battle, p, hit, events } = encounter(6, { cover: true })
  assert.equal(hit(), 0)
  p.yaw = Math.PI
  assert.equal(battle.findTarget(p), null)
  assert.ok(battle.cast('arc', p))
  assert.ok(battle.cast('ward', p))
  assert.equal(battle.charge, 0)
  assert.equal(battle.hp, 75)
  assert.equal(events('impact').length, 0)
  assert.equal(events('assist').length, 0)
})

test('resting disables the assist and travel clears partial charge without erasing the bond', () => {
  const { battle, p, settings, hit, recover, events } = encounter(6, { resting: true })
  for (let i = 0; i < 3; i++) {
    assert.equal(hit(), 12)
    recover()
  }
  assert.equal(battle.hp, 75)
  assert.equal(battle.charge, 0)
  assert.equal(events('assist').length, 0)
  settings.drake.resting = false
  hit()
  recover()
  hit()
  assert.equal(battle.charge, 2)
  battle.reset()
  travel(p, gates[0])
  battle.update(p, 0)
  assert.equal(battle.charge, 0)
  assert.ok(battle.cast('bolt', p))
  assert.equal(battle.charge, 1)
  assert.equal(events('assist').length, 0)
})

test('lethal assists award a single kill even when the bonus exhausts the target HP', () => {
  const { battle, hit, recover, events, foes } = encounter(1, { gate: gates[0] })
  hit()
  recover()
  hit()
  recover()
  // Enough health to survive an unassisted bolt.
  foes[0].hp = 24
  assert.equal(hit(), 24)
  assert.equal(foes[0].alive, false)
  assert.equal(events('assist').length, 1)
  assert.equal(events('reward').length, 1)
  assert.equal(battle.charge, 0)
})
