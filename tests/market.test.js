import assert from 'node:assert/strict'
import test from 'node:test'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { nearShop, purchase, defeatCost, wares } from '../src/realm/market.js'
import { award, meter, readProgress, regions } from '../src/realm/progression.js'
import { village } from '../src/realm/valley.js'

test('the market requires a landing and stays available on both sides of the square', () => {
  for (const dx of [-12, 0, 12]) assert.ok(nearShop({ ...village, x: village.x + dx }))
  for (const patch of [
    { onGround: false },
    { flying: true },
    { landing: true },
    { y: village.y + 5 },
    { z: village.z - 13 },
  ]) {
    assert.equal(nearShop({ ...village, ...patch }), false)
  }
})

test('a first kill pays for a tonic, and purchases survive a reload in the same journey', () => {
  let raw
  const store = {
    getItem: () => raw,
    setItem: (_, value) => {
      raw = value
    },
  }
  const s = readJournal(store, 'en')
  assert.equal(purchase(s, 'tonic'), false)
  award(s, { gate: regions[0], boss: false }, () => 0.9)
  assert.equal(s.progress.coins, 11)
  assert.ok(purchase(s, 'tonic'))
  assert.equal(purchase(s, 'tonic'), false)
  award(s, { gate: regions.at(-1), boss: true }, () => 0.9)
  assert.equal(s.progress.coins, 125)
  assert.ok(purchase(s, 'core'))
  assert.ok(saveJournal(store, s))
  const after = readJournal(store, 'zh')
  assert.equal(after.progress.coins, 10)
  assert.equal(after.progress.core, 1)
  assert.equal(after.stock.tonic, 1)
  assert.deepEqual(after.progress, s.progress)
})

test('purchases charge once and never debit a full bag or an invalid item', () => {
  const s = readJournal(null, 'en')
  s.progress.coins = 500
  assert.equal(purchase(s, 'other'), false)
  assert.equal(s.progress.coins, 500)
  for (const { id, cost } of wares) {
    const potions = id === 'tonic' || id === 'elixir'
    const bag = potions ? s.stock : s.progress
    bag[id] = (potions ? 99 : 9999) - 1
    const before = s.progress.coins
    assert.ok(purchase(s, id))
    assert.equal(purchase(s, id), false)
    assert.equal(s.progress.coins, before - cost)
    assert.equal(bag[id], potions ? 99 : 9999)
  }
})
test('defeat takes only a fraction of carried gold and current-level progress', () => {
  const s = readProgress({ xp: 121, coins: 101, shard: 17, core: 3 })
  assert.deepEqual(defeatCost(s), { xp: 3, coins: 11 })
  assert.equal(s.xp, 118)
  assert.equal(s.coins, 90)
  assert.equal(s.shard, 17)
  assert.equal(s.core, 3)
  for (const xp of [0, 1, 79, 80, 81, 180, 300, 9999]) {
    const state = readProgress({ xp, coins: 1 })
    const before = meter(state.xp)
    defeatCost(state)
    assert.equal(meter(state.xp).level, before.level)
    assert.equal(state.coins, 0)
  }
  assert.deepEqual(defeatCost(readProgress()), { xp: 0, coins: 0 })
  assert.equal(readProgress({ coins: -1 }).coins, 0)
  assert.equal(readProgress({ coins: Infinity }).coins, 0)
  const capped = { progress: readProgress({ coins: 999998 }) }
  award(capped, { gate: regions[0], boss: true })
  assert.equal(capped.progress.coins, 999999)
})
