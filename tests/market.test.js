import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { hamlet } from '../src/realm/hamlet.js'
import { stalls } from '../src/realm/market-stalls.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { nearShop, purchase, defeatCost, stallAt, wares } from '../src/realm/market.js'
import { award, meter, readProgress, regions } from '../src/realm/progression.js'
import { obstacles, village } from '../src/realm/valley.js'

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

test('each specialist has a distinct inventory and a clear approach to the counter', () => {
  assert.deepEqual(stalls.flatMap((s) => s.goods).sort(), wares.map((w) => w.id).sort())
  assert.ok(stallAt(village).goods.includes('tonic'), 'a new arrival can buy the tutorial tonic')
  for (const low of [true, false]) {
    const model = hamlet(new Scene(), null, village, low)
    const world = obstacles(model.solids, model.lintels)
    for (const stall of stalls) {
      const p = { x: village.x + stall.x + 1.25, y: village.y, z: village.z + stall.z }
      assert.ok(nearShop(p))
      assert.equal(stallAt(p), stall)
      assert.equal(world.blocked(p.x, p.y, p.z), false)
      assert.equal(world.blocked(p.x - 1.5, p.y, p.z), true, 'solid counter')
      assert.equal(world.blocked(p.x - 3.95, p.y, p.z), true, 'solid shelves')
    }
  }
})

test('aiming across the plaza selects the sign, but nearby counters take priority', () => {
  const [herb, gem] = stalls
  const aim = (offset) => Math.atan2(gem.x, -offset)
  assert.equal(stallAt({ ...village, yaw: aim(gem.z) }), gem)
  assert.equal(stallAt({ ...village, yaw: aim(herb.z) }), herb)
  assert.equal(stallAt({ ...village, yaw: aim(0.1) }), herb)
  assert.equal(stallAt({ ...village, yaw: aim(0.1) }, 'hare'), gem)
  assert.equal(stallAt({ ...village, yaw: 0 }, 'hare'), gem)
  assert.equal(stallAt({ ...village, yaw: aim(herb.z) }, 'hare'), herb)
  assert.equal(stallAt({ ...village, z: village.z + 2, yaw: 0 }, 'fox'), gem)
  assert.equal(stallAt({ ...village, z: village.z + 2, yaw: 0 }), gem)
  assert.equal(stallAt({
    ...village, x: village.x - 6.5, z: village.z + gem.z, yaw: Math.atan2(-2.5, 6.6),
  }), gem)
})

test('stale stall requests and malformed balances cannot spend gold or mint stock', () => {
  const s = readJournal(null, 'en')
  s.progress.coins = 500
  for (const stall of stalls) {
    for (const { id, cost } of wares) {
      const before = s.progress.coins
      const listed = stall.goods.includes(id)
      assert.equal(purchase(s, id, stall.id), listed)
      assert.equal(s.progress.coins, before - (listed ? cost : 0))
    }
  }
  for (const { id } of wares) assert.equal(s.stock[id] ?? s.progress[id], 1)
  for (const invalid of [Infinity, NaN, undefined, {}, -1, 1.5, '23']) {
    const bad = { progress: { coins: invalid }, stock: { tonic: 1 } }
    const broken = { progress: { coins: 400, core: invalid } }
    assert.equal(purchase(bad, 'tonic', 'herb'), false)
    assert.equal(bad.stock.tonic, 1)
    assert.equal(purchase(broken, 'core', 'gem'), false)
    assert.equal(broken.progress.coins, 400)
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
  assert.equal(s.progress.coins, 137)
  assert.ok(purchase(s, 'core'))
  assert.ok(saveJournal(store, s))
  const after = readJournal(store, 'zh')
  assert.equal(after.progress.coins, 22)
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
    const material = id === 'shard' || id === 'core'
    const bag = material ? s.progress : s.stock
    bag[id] = (material ? 9999 : 99) - 1
    const before = s.progress.coins
    assert.ok(purchase(s, id))
    assert.equal(purchase(s, id), false)
    assert.equal(s.progress.coins, before - cost)
    assert.equal(bag[id], material ? 9999 : 99)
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
