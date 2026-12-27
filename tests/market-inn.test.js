import assert from 'node:assert/strict'
import test from 'node:test'
import { hosts } from '../src/realm/journey.js'
import { inn, innRate, roomOffer } from '../src/realm/market-inn.js'

const guest = { ...hosts.find((host) => host.id === 'owl'), onGround: true }

test('only grounded visitors at the inn can rent a room between fights', () => {
  const s = { progress: { coins: innRate } }
  assert.equal(roomOffer(s, guest, false), 'ready')
  assert.equal(roomOffer(s, guest, true), 'combat')
  for (const patch of [
    { flying: true },
    { landing: true },
    { court: true },
    { onGround: false },
    { x: 66 },
  ])
    assert.equal(roomOffer(s, { ...guest, ...patch }, false), 'away')
  for (const coins of [innRate - 1, 8.5, '8', -1, Infinity, NaN, 1000000]) {
    s.progress.coins = coins
    assert.equal(roomOffer(s, guest, false), 'short')
  }
})

test('inn confirmations expire when dismissed, recheck the purse and charge once', (t) => {
  const room = { querySelector: () => ({}), classList: { add() {}, remove() {} } }
  globalThis.document = { getElementById: () => room }
  t.after(() => {
    delete globalThis.document
  })
  const settings = { progress: { coins: innRate * 2 } }
  let stays = 0
  const lodging = inn(
    settings,
    guest,
    () => false,
    () => stays++,
  )
  lodging.offer()
  const stale = room.onclick
  stale()
  lodging.close()
  stale()
  assert.equal(stays, 0)
  assert.equal(settings.progress.coins, innRate * 2)
  lodging.offer()
  stale()
  assert.equal(stays, 0)
  room.onclick()
  const pay = room.onclick
  settings.progress.coins = 0
  pay()
  assert.equal(stays, 0)
  settings.progress.coins = innRate * 2
  pay()
  pay()
  assert.equal(stays, 1)
  assert.equal(settings.progress.coins, innRate)
})
