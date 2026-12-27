import assert from 'node:assert/strict'
import test from 'node:test'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { purchase, quote, sell } from '../src/realm/market-trade.js'

const player = () => ({
  progress: { coins: 500, shard: 6, core: 3 },
  stock: { tonic: 5, elixir: 4 },
})

test('the counter previews the whole stack without reserving stock or gold', () => {
  const s = player()
  assert.deepEqual(quote(s, 'tonic', 'herb', 'buy', 7), {
    unit: 10,
    owned: 5,
    max: 50,
    total: 70,
    balance: 430,
    ok: true,
    reason: 'ok',
  })
  assert.deepEqual(quote(s, 'core', 'gem', 'sell', 3), {
    unit: 57,
    owned: 3,
    max: 3,
    total: 171,
    balance: 671,
    ok: true,
    reason: 'ok',
  })
  assert.deepEqual(s, player())
  assert.ok(sell(s, 'core', 'gem', 3))
  const singles = player()
  for (let i = 0; i < 3; i++) assert.ok(sell(singles, 'core', 'gem'))
  assert.deepEqual(s, singles)
  assert.equal(s.progress.coins, 671)
  assert.equal(s.progress.core, 0)
})

test('selling back every purchase cannot create stock or gold, even after loading a save', () => {
  let data
  const storage = {
    getItem: () => data,
    setItem: (_, value) => {
      data = value
    },
  }
  const s = readJournal(storage, 'zh')
  s.progress.coins = 2 * (10 + 22 + 26 + 12 + 32 + 115 + 44 + 58)
  const goods = [
    ['tonic', 'herb'],
    ['elixir', 'herb'],
    ['dew', 'herb'],
    ['mint', 'herb'],
    ['shard', 'gem'],
    ['core', 'gem'],
    ['prism', 'gem'],
    ['pearl', 'gem'],
  ]
  for (const [id, stall] of goods) assert.ok(purchase(s, id, stall, 2))
  assert.equal(s.progress.coins, 0)
  assert.ok(saveJournal(storage, s))
  const loaded = readJournal(storage, 'en')
  for (const [id, stall] of goods) {
    assert.ok(sell(loaded, id, stall, 2))
    assert.equal(sell(loaded, id, stall), false)
  }
  assert.ok(saveJournal(storage, loaded))
  const after = readJournal(storage, 'zh')
  assert.equal(after.progress.coins, 2 * (5 + 11 + 13 + 6 + 16 + 57 + 22 + 29))
  for (const [id, stall] of goods) {
    assert.equal(quote(after, id, stall, 'sell').reason, 'stock')
    assert.equal(sell(after, id, stall), false)
  }
})

test('old journals can add new supplies without treating corrupt inventory as empty', () => {
  for (const [id, stall] of [
    ['dew', 'herb'],
    ['mint', 'herb'],
    ['prism', 'gem'],
    ['pearl', 'gem'],
  ]) {
    const s = player()
    const before = structuredClone(s)
    assert.equal(quote(s, id, stall).owned, 0)
    assert.equal(sell(s, id, stall), false)
    assert.deepEqual(s, before)
    assert.ok(purchase(s, id, stall, 2))
    assert.equal(s.stock[id], 2)
    for (const stock of [null, false, 0, [], '3', { [id]: null }, { [id]: undefined }, { [id]: 100 }]) {
      const bad = { stock, progress: { coins: 200 } }
      const copy = structuredClone(bad)
      assert.equal(quote(bad, id, stall).reason, 'invalid')
      assert.equal(purchase(bad, id, stall), false)
      assert.equal(sell(bad, id, stall), false)
      assert.deepEqual(bad, copy)
    }
  }
})

test('potion, material, purse and per-trade limits never clip a requested quantity', () => {
  const s = player()
  s.progress.coins = 999999 - 57
  s.stock.tonic = 98
  s.progress.shard = 9998
  const before = structuredClone(s)
  for (const [id, stall, mode, reason] of [
    ['tonic', 'herb', 'buy', 'full'],
    ['shard', 'gem', 'buy', 'full'],
    ['core', 'gem', 'sell', 'purse'],
  ]) {
    const q = quote(s, id, stall, mode, 2)
    assert.equal(q.max, 1)
    assert.equal(q.reason, reason)
    assert.equal(q.balance, s.progress.coins)
    const commit = mode === 'buy' ? purchase : sell
    assert.equal(commit(s, id, stall, 2), false)
  }
  assert.deepEqual(s, before)
  assert.ok(sell(s, 'core', 'gem'))
  assert.equal(s.progress.coins, 999999)
  assert.equal(sell(s, 'core', 'gem'), false)
  assert.equal(s.progress.core, 2)
  assert.ok(purchase(s, 'tonic', 'herb'))
  assert.ok(purchase(s, 'shard', 'gem'))
  assert.equal(quote(s, 'tonic', 'herb').max, 0)
  assert.equal(quote(s, 'shard', 'gem').max, 0)
  assert.equal(quote(s, 'shard', 'gem', 'sell').max, 2)
  s.progress.coins = 4000
  assert.equal(quote(s, 'shard', 'gem', 'sell').max, 99)
  assert.equal(sell(s, 'shard', 'gem', 100), false)
  assert.ok(sell(s, 'shard', 'gem', 99))
  assert.equal(quote(s, 'shard', 'gem').max, 99)
  assert.ok(purchase(s, 'shard', 'gem', 99))
  assert.equal(s.progress.shard, 9999)
  assert.equal(s.progress.coins, 4000 - 99 * 16)
})

test('a repeated transaction is checked against the latest stock and balance', () => {
  const s = player()
  assert.ok(purchase(s, 'core', 'gem', 4))
  assert.equal(quote(s, 'core', 'gem', 'buy', 4).reason, 'short')
  assert.equal(purchase(s, 'core', 'gem', 4), false)
  assert.equal(s.progress.coins, 40)
  assert.equal(s.progress.core, 7)
  assert.ok(sell(s, 'elixir', 'herb', 3))
  assert.equal(quote(s, 'elixir', 'herb', 'sell', 3).reason, 'stock')
  assert.equal(sell(s, 'elixir', 'herb', 3), false)
  assert.equal(s.progress.coins, 73)
  assert.equal(s.stock.elixir, 1)
})

test('wrong vendors, unknown goods and malformed requests leave both sides untouched', () => {
  const s = player()
  assert.equal(quote(s, 'tonic', 'herb', 'swap').reason, 'invalid')
  for (const commit of [purchase, sell]) {
    for (const [id, vendor] of [
      ['tonic', 'gem'],
      ['core', 'herb'],
      ['coins', 'gem'],
      ['shard', null],
    ]) {
      assert.equal(commit(s, id, vendor), false)
    }
    for (const n of [0, -1, 100, 1.5, '2', NaN, Infinity, null, {}, 2n]) {
      assert.equal(quote(s, 'tonic', 'herb', 'buy', n).reason, 'quantity')
      assert.equal(commit(s, 'tonic', 'herb', n), false)
    }
    for (const key of ['coins', 'tonic', 'core']) {
      const id = key === 'tonic' ? 'tonic' : 'core'
      const stall = key === 'tonic' ? 'herb' : 'gem'
      for (const n of [-1, 1000000, 1.5, undefined, NaN, '10']) {
        const bad = player()
        const bag = key === 'tonic' ? bad.stock : bad.progress
        bag[key] = n
        const before = structuredClone(bad)
        assert.equal(commit(bad, id, stall), false)
        assert.deepEqual(bad, before)
      }
    }
  }
  assert.deepEqual(s, player())
})
