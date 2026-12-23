import test from 'node:test'
import assert from 'node:assert/strict'
import { readJournal } from '../src/realm/journal.js'
import { award, regions } from '../src/realm/progression.js'
import { drink, tonicDelay } from '../src/realm/treasure.js'

for (const encounter of ['active', 'hunter']) {
  test(`Healing during ${encounter} combat takes five simulation seconds to recover`, () => {
    const settings = { stock: { tonic: 3, elixir: 1 } }
    const battle = { hp: 20, time: 9.2, [encounter]: {} }
    assert.ok(drink(settings, battle, 'tonic'))
    assert.equal(battle.hp, 70)
    assert.equal(tonicDelay(battle), 5)
    assert.ok(!drink(settings, battle, 'tonic'))
    assert.ok(drink(settings, battle, 'elixir'))
    battle.time += 4.99
    assert.ok(!drink(settings, battle, 'tonic'))
    assert.equal(settings.stock.tonic, 2)
    assert.equal(battle.hp, 70)
    battle.time += 0.01
    assert.ok(drink(settings, battle, 'tonic'))
    assert.equal(battle.hp, 100)
    assert.equal(settings.stock.tonic, 1)
    battle.won = 12
    assert.equal(tonicDelay(battle), 0)
  })
}

test('Full health and defeat never spend a tonic. Healing after disengaging is immediate', () => {
  const settings = { stock: { tonic: 3 } }
  const battle = { hp: 100, time: 1, hunter: {} }
  assert.ok(!drink(settings, battle, 'tonic'))
  battle.hp = 0
  assert.ok(!drink(settings, battle, 'tonic'))
  assert.equal(tonicDelay(battle), 0)
  battle.hp = 10
  assert.ok(drink(settings, battle, 'tonic'))
  battle.hunter = null
  assert.ok(drink(settings, battle, 'tonic'))
  assert.equal(settings.stock.tonic, 1)
  assert.equal(battle.hp, 100)
})

test('Elites grant half again as much XP as regular patrols but less than bosses at each rank', () => {
  const settings = readJournal({ getItem: () => null }, 'en')
  for (const gate of regions) {
    const defeat = (elite, boss = false) =>
      award(settings, { gate, kind: { elite }, boss }, () => 1)
    const regular = defeat(false)
    const elite = defeat(true)
    assert.equal(elite.xp, regular.xp * 1.5)
    assert.equal(elite.coins, regular.coins + 10)
    assert.ok(elite.xp < defeat(false, true).xp)
    assert.equal(elite.shard, 1)
  }
  settings.progress.xp = 4939
  assert.equal(award(settings, { gate: regions.at(-1), kind: { elite: true } }).xp, 1)
  assert.equal(settings.progress.xp, 4940)
})
