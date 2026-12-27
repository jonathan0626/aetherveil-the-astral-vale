import assert from 'node:assert/strict'
import test from 'node:test'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { meet } from '../src/realm/first-light.js'
import { hosts } from '../src/realm/journey.js'
import { roomOffer, rateFor, innRate } from '../src/realm/market-inn.js'
import { voices } from '../src/realm/market-lines.js'
import { wares } from '../src/realm/market-trade.js'
import { canClaim, claimFavor, favorPhase, takeFavor, favors, completed } from '../src/realm/market-favors.js'

function reload(s) {
  let raw
  const store = { setItem: (_, value) => { raw = value }, getItem: () => raw }
  assert.ok(saveJournal(store, s))
  return readJournal(store, 'en')
}

test('a completed introduction unlocks its own request and only an explicit gift counts', () => {
  let s = readJournal(null, 'en')
  assert.equal(s.favors, undefined)
  for (const { id } of hosts) {
    assert.equal(takeFavor(s, id), false)
    meet(s, id)
    assert.equal(favorPhase(s, id), 'offer')
    assert.equal(takeFavor(s, id), true)
    assert.equal(takeFavor(s, id), false)
    assert.equal(favorPhase(s, id), 'active')
    assert.equal(claimFavor(s, id, Object.keys(favors[id].gifts)[0]), false)
    s = reload(s)
    assert.equal(favorPhase(s, id), 'active')
  }
  assert.equal(completed(s), 0)
  s.chimes.add('bridge')
  assert.equal(favorPhase(s, 'owl'), 'active')
  s.chimes.add('lantern')
  assert.equal(favorPhase(s, 'owl'), 'ready')
  assert.equal(favorPhase(s, 'fox'), 'active')
  assert.equal(claimFavor(s, 'owl', 'pearl'), true)
  s.places.add('falls')
  s.progress.ranks.armor = 1
  assert.equal(favorPhase(s, 'hare'), 'ready')
  assert.ok(claimFavor(s, 'hare', 'prism'))
  assert.equal(rateFor(s), innRate)
  assert.ok(claimFavor(s, 'fox', 'mint'))
  const restored = reload(s)
  assert.deepEqual(restored.stock, { tonic: 0, elixir: 0, mint: 2, pearl: 1, prism: 1 })
  assert.equal(completed(restored), 3)
  const host = { ...hosts.find((h) => h.id === 'owl'), onGround: true }
  restored.progress.coins = 4
  assert.equal(rateFor(restored), 4)
  assert.equal(roomOffer(restored, host, false), 'ready')
  assert.equal(roomOffer(restored, host, true), 'combat')
  restored.progress.coins--
  assert.equal(roomOffer(restored, host, false), 'short')
  assert.equal(rateFor(readJournal(null, 'zh')), innRate)
})

test('prior visits count, inventory overflow never consumes a choice, reloading cannot duplicate it', () => {
  const s = readJournal(null, 'zh')
  s.places.add('falls')
  meet(s, 'fox')
  assert.ok(takeFavor(s, 'fox'))
  assert.equal(favorPhase(s, 'fox'), 'ready')
  s.stock.mint = 98
  for (const gift of ['mint', 'shard', 'coins', '__proto__', null, ['dew']]) {
    assert.equal(claimFavor(s, 'fox', gift), false)
  }
  assert.equal(s.stock.mint, 98)
  assert.ok(canClaim(s, 'fox', 'dew'))
  s.stock.mint--
  assert.ok(claimFavor(s, 'fox', 'mint'))
  assert.equal(s.stock.mint, 99)
  const after = reload(s)
  assert.equal(takeFavor(after, 'fox'), false)
  assert.equal(claimFavor(after, 'fox', 'dew'), false)
  assert.equal(completed(after), 1)
})

test('the ledger rejects gifts with no matching encounter or objective and undocumented choices', () => {
  const s = readJournal(null, 'zh')
  s.favors = { owl: 'pearl', fox: 'dew', hare: 'coins', other: 'open' }
  s.met = ['fox', 'hare']
  s.chimes.add('lantern')
  assert.equal(reload(s).favors, undefined)
  for (const { id } of hosts) {
    for (const key of Object.keys(favors[id].gifts)) {
      assert.ok(wares.find((w) => w.id === key)?.description)
    }
    for (const field of Object.values(voices[id])) {
      const pair = typeof field === 'function' ? field(s) : field
      assert.equal(pair.length, 2)
      for (const line of pair) assert.ok(line && !line.includes('undefined'))
    }
  }
})
