import assert from 'node:assert/strict'
import test from 'node:test'
import {
  achievementCount,
  achievements,
  canClaimAchievement,
  claimAchievement,
  monsterId,
  recordMonster,
  rewardText,
} from '../src/realm/achievements.js'
import { combat } from '../src/realm/combat.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { echoes } from '../src/realm/journey.js'
import { journeys } from '../src/realm/journeys.js'
import { gates, landmarks, newPilot, obstacles, seals, travel } from '../src/realm/valley.js'

const read = (data = {}) => readJournal({ getItem: () => JSON.stringify(data) }, 'en')
const reload = (s) => read(JSON.parse(encodeJournal(s)))
const medal = (s, id) => achievements(s).find((m) => m.id === id)
const ids = (list) => list.map(({ id }) => id)

test('the bestiary distinguishes all 24 monsters, including elites with shared loot', () => {
  const s = read()
  const { enemies, wildlife } = combat(obstacles([]), s)
  for (const e of [...enemies, ...wildlife]) {
    if (e.home.habitat === 'loom') {
      assert.equal(monsterId(e), null)
      assert.equal(recordMonster(s, e, true), false)
      continue
    }
    const seen = Object.hasOwn(s.bestiary, monsterId(e))
    assert.equal(recordMonster(s, e), !seen)
    assert.equal(recordMonster(s, e), false)
  }
  assert.equal(Object.keys(s.bestiary).length, 24)
  assert.ok(medal(s, 'bestiary').ready)
  assert.equal(medal(s, 'hunt').ready, false)
  const elites = wildlife.filter((e) => e.kind.elite && e.home.habitat !== 'loom')
  for (const e of elites) {
    assert.equal(monsterId(e), 'ground:' + e.species)
    assert.ok(recordMonster(s, e, true))
    assert.equal(recordMonster(s, e), false)
    assert.equal(s.bestiary['boss:' + e.gate.id], 0)
    assert.equal(s.bestiary['warden:' + e.gate.id], 0)
  }
  assert.equal(s.bestiary['ground:colossus'], 3)
  assert.equal(s.victories.size, 0)
  assert.ok(medal(s, 'elites').ready)
  assert.deepEqual(reload(s).bestiary, s.bestiary)
})

test('only proven gate clears backfill old saves and the migration never runs twice', () => {
  const s = read({
    victories: ['storm', 'storm', 'bogus'],
    progress: { xp: 400, owned: ['briar'] },
  })
  assert.deepEqual(s.bestiary, { 'warden:storm': 2, 'boss:storm': 1 })
  assert.equal(achievementCount(s), 2)
  recordMonster(s, { gate: { id: 'storm' }, boss: true }, true)
  assert.deepEqual(reload(s).bestiary, { 'warden:storm': 2, 'boss:storm': 2 })
  assert.deepEqual(read({ victories: ['storm'], bestiary: {} }).bestiary, {})
  assert.deepEqual(read({ places: ['briar'], progress: { xp: 900 } }).bestiary, {})
})

test('each chained kill reaches the bestiary before the reward autosave', () => {
  const s = read()
  const snapshots = []
  const battle = combat(obstacles([]), s, (event) => {
    if (event === 'reward') snapshots.push(reload(s).bestiary)
  })
  const p = newPilot()
  travel(p, gates[0])
  battle.update(p, 0)
  for (const e of battle.enemies) if (e.gate === gates[0]) e.hp = 1
  assert.ok(battle.cast('arc', p))
  assert.equal(snapshots.length, 3)
  assert.deepEqual(
    snapshots.map((row) => row['warden:mirror']),
    [1, 2, 2],
  )
  assert.equal(snapshots[2]['boss:mirror'], 1)
  assert.ok(medal(s, 'gate').ready)
  battle.reset()
  assert.deepEqual(reload(s).bestiary, snapshots[2])
})

test('invalid counts, unknown species and duplicate receipts cannot create extra rewards', () => {
  const s = read({
    bestiary: {
      'boss:ember': 0,
      'warden:ember': '3',
      'ground:ember': -2,
      'ground:scarab': 0.5,
      'boss:frost': 2 ** 54,
      'ground:mirror': 10,
      constructor: 34,
    },
    opened: ['landing'],
    claimed: ['landing', 'landing', ['hunt'], null, 'unknown', '__proto__'],
  })
  assert.deepEqual(s.bestiary, { 'boss:ember': 0 })
  assert.deepEqual(s.claimed, new Set(['landing']))
  assert.equal(achievementCount(s), 0)
  assert.equal(recordMonster(s, { ground: true, species: 'moon' }, true), false)
  assert.equal(
    claimAchievement(s, 'landing', () => true),
    false,
  )
  assert.equal(
    claimAchievement(s, '__proto__', () => true),
    false,
  )
  assert.equal(s.progress.shard, 0)
})

test('earned progress is stable across languages and all milestones are attainable', () => {
  const s = read({
    opened: ['landing'],
    places: ids(landmarks),
    found: ids(seals),
    chimes: ids(echoes),
    victories: ids(gates),
    friends: ['lumen', 'fox', 'hare'],
    roster: { xp: { lumen: 445 }, evolved: ['lumen'], exalted: ['lumen'] },
  })
  for (const e of combat(obstacles([]), s).wildlife) recordMonster(s, e, true)
  const english = achievements(s)
  assert.equal(english.length, 15)
  assert.equal(achievementCount(s), english.length)
  assert.equal(new Set(ids(english)).size, english.length)
  assert.equal(achievementCount(read()), 0)
  s.zh = true
  for (const [i, row] of achievements(s).entries()) {
    assert.equal(row.id, english[i].id)
    assert.ok(row.ready && !row.claimed && row.value === row.goal)
    assert.match(row.title + row.description, /\p{Script=Han}/u)
    assert.doesNotMatch(english[i].title + english[i].description, /\p{Script=Han}/u)
    assert.notEqual(rewardText(row.reward, true), rewardText(row.reward, false))
    assert.ok(claimAchievement(s, row.id, () => true))
    assert.equal(achievementCount(s), english.length - i - 1)
  }
  assert.ok(achievements(reload(s)).every((m) => m.claimed && !m.ready))
})

test('claiming writes the receipt with the reward and rolls back on any failed save', () => {
  const s = read()
  assert.equal(
    claimAchievement(s, 'landing', () => true),
    false,
  )
  s.opened.add('landing')
  const before = encodeJournal(s)
  for (const result of [false, undefined, new Error('Quota exceeded')]) {
    let attempted
    const ok = claimAchievement(s, 'landing', () => {
      attempted = {
        shard: s.progress.shard,
        claimed: s.claimed.has('landing'),
        duplicate: claimAchievement(s, 'landing', () => true),
      }
      if (result instanceof Error) throw result
      return result
    })
    assert.deepEqual(attempted, { shard: 1, claimed: true, duplicate: false })
    assert.equal(ok, false)
    assert.equal(encodeJournal(s), before)
  }
  assert.ok(claimAchievement(s, 'landing', () => true))
  const saved = reload(s)
  assert.equal(saved.progress.shard, 1)
  assert.equal(
    claimAchievement(saved, 'landing', () => true),
    false,
  )
  assert.equal(saved.progress.shard, 1)
})

test('a full inventory cannot consume any part of a mixed reward', () => {
  const s = read({ victories: ids(gates), progress: { shard: 9996 } })
  assert.ok(medal(s, 'victory').ready)
  assert.equal(canClaimAchievement(s, 'victory'), false)
  assert.equal(
    claimAchievement(s, 'victory', () => true),
    false,
  )
  assert.equal(s.progress.core, 0)
  assert.equal(s.progress.shard, 9996)
  s.progress.shard--
  assert.ok(canClaimAchievement(s, 'victory'))
  assert.ok(claimAchievement(s, 'victory', () => true))
  assert.equal(s.progress.core, 3)
  assert.equal(reload(s).progress.shard, 9999)
})

test('reloading, stale tabs and starting another journey cannot duplicate a payout', () => {
  const memory = new Map()
  const storage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }
  const slots = journeys(storage)
  const s = read()
  recordMonster(s, { gate: gates[0], boss: false }, true)
  assert.ok(slots.save(s))
  const stale = journeys(storage)
  const other = readJournal(storage, 'en', stale.current)
  assert.ok(claimAchievement(s, 'hunt', () => slots.save(s)))
  assert.equal(
    claimAchievement(other, 'hunt', () => stale.save(other)),
    false,
  )
  assert.equal(other.progress.coins, 0)
  assert.ok(!other.claimed.has('hunt'))
  assert.ok(slots.select(slots.list()[1], s))
  const next = readJournal(storage, 'en', journeys(storage).current)
  assert.deepEqual(next.bestiary, {})
  assert.equal(next.claimed.size, 0)
  assert.equal(next.progress.coins, 0)
  const original = readJournal(storage, 'en', slots.current)
  assert.equal(original.progress.coins, 10)
  assert.ok(original.claimed.has('hunt'))
})
