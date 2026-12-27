import assert from 'node:assert/strict'
import test from 'node:test'
import { canEvolve, levels } from '../src/realm/bond.js'
import { itemArt } from '../src/realm/item-art.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { staminaPool } from '../src/realm/stamina.js'
import {
  items,
  suppliesInfo,
  supplyBlock,
  tonicDelay,
  useSupply,
} from '../src/realm/treasure.js'

const load = (data) => readJournal({ getItem: () => JSON.stringify(data) }, 'en')

test('the four optional supplies round-trip without adding slots to old bags', () => {
  const s = load({ stock: { tonic: 2, elixir: 1 } })
  assert.deepEqual(s.stock, { tonic: 2, elixir: 1 })
  for (const id of ['mint', 'dew', 'prism', 'pearl']) {
    assert.equal(items[id].length, 2)
    assert.equal(suppliesInfo[id].length, 2)
    const icon = itemArt(id)
    assert.match(icon, /^<svg/)
    assert.ok(!icon.includes('@'))
    for (const [, ref] of icon.matchAll(/url\(#([^)]+)\)/g)) {
      assert.ok(icon.includes('id="' + ref + '"'))
      assert.ok(!itemArt(id).includes('id="' + ref + '"'))
    }
    s.stock[id] = 99
  }
  let saved
  assert.ok(saveJournal({ setItem: (_, value) => (saved = JSON.parse(value)) }, s))
  assert.deepEqual(load(saved).stock, s.stock)
  const bad = load({ stock: { mint: 105, dew: -8, pearl: 1.4, prism: '3', unknown: 1 } })
  assert.deepEqual(bad.stock, { tonic: 0, elixir: 0, mint: 99 })
})

test('Moon dew and the quick tonic cannot bypass each other’s combat cooldown', () => {
  const s = load({ stock: { dew: 2, tonic: 2 } })
  const battle = { hp: 1, active: {}, time: 2 }
  assert.ok(useSupply(s, battle, 'tonic'))
  assert.equal(useSupply(s, battle, 'dew'), false)
  battle.time += 5
  battle.hp = 1
  assert.ok(useSupply(s, battle, 'dew'))
  assert.equal(battle.hp, 100)
  assert.equal(tonicDelay(battle), 5)
  battle.hp = 48
  assert.equal(useSupply(s, battle, 'tonic'), false)
  battle.time += 5
  battle.hp = 100
  assert.equal(useSupply(s, battle, 'dew'), false)
  assert.equal(s.stock.dew, 1)
  assert.equal(s.stock.tonic, 1)
})

test('mint tea restores exhausted stamina and never consumes a second cup at full', () => {
  const s = load({ stock: { mint: 2 } })
  const battle = { hp: 100 }
  const stamina = staminaPool()
  stamina.update({ onGround: true }, { forward: 1, fast: true }, 10)
  assert.equal(stamina.value, 0)
  assert.ok(useSupply(s, battle, 'mint', stamina))
  assert.equal(stamina.value, 100)
  assert.equal(useSupply(s, battle, 'mint', stamina), false)
  assert.equal(s.stock.mint, 1)
  assert.ok(stamina.dodge(() => true))
})

test('a prism restores only the offensive spell row and locks for 30 seconds', () => {
  const s = load({ stock: { prism: 3 } })
  const cooldown = { frost: 0, pulse: 0, arc: 0, ward: 4, bolt: 0.2, roll: 2 }
  const battle = { hp: 85, time: 700, cooldown }
  assert.equal(useSupply(s, battle, 'prism'), false)
  Object.assign(cooldown, { frost: 4, pulse: 6, arc: 2 })
  assert.ok(useSupply(s, battle, 'prism'))
  assert.deepEqual(cooldown, { frost: 0, pulse: 0, arc: 0, ward: 4, bolt: 0.2, roll: 2 })
  cooldown.arc = 6
  battle.time = 729
  assert.equal(supplyBlock(s, battle, 'prism'), 1)
  assert.equal(useSupply(s, battle, 'prism'), false)
  battle.time++
  assert.ok(useSupply(s, battle, 'prism'))
  assert.equal(cooldown.arc, 0)
  assert.equal(s.stock.prism, 1)
})

test('pearls train only the deployed companion, respect evolution and stop at max level', () => {
  const s = load({
    friends: ['fox', 'hare'],
    stock: { pearl: 3 },
    roster: { selected: 'fox', xp: { fox: 190 } },
  })
  const battle = { hp: 70 }
  s.drake.resting = true
  assert.equal(useSupply(s, battle, 'pearl'), false)
  s.drake.resting = false
  assert.ok(useSupply(s, battle, 'pearl'))
  assert.equal(s.roster.xp.fox, 205)
  assert.equal(s.roster.xp.hare, 0)
  assert.ok(canEvolve(s))
  assert.ok(!s.roster.evolved.has('fox'))
  s.roster.xp.fox = levels.at(-1) - 1
  assert.ok(useSupply(s, battle, 'pearl'))
  assert.equal(useSupply(s, battle, 'pearl'), false)
  assert.equal(s.roster.xp.fox, levels.at(-1))
  assert.equal(s.stock.pearl, 1)
  assert.equal(useSupply(load({ stock: { pearl: 1 } }), battle, 'pearl'), false)
})

test('defeat, invalid stock and unknown goods cannot spend or change inventory', () => {
  const s = load({ friends: ['fox'], stock: { mint: 1, prism: 1, dew: 1, pearl: 1 } })
  const stamina = staminaPool()
  stamina.dodge(() => true)
  const battle = { hp: 0, cooldown: { frost: 2 } }
  const before = structuredClone(s)
  for (const id of Object.keys(suppliesInfo)) {
    assert.equal(useSupply(s, battle, id, stamina), false)
  }
  assert.deepEqual(s, before)
  battle.hp = 30
  for (const count of [-1, 0, 100, '2', 2.1, NaN]) {
    s.stock.dew = count
    assert.equal(useSupply(s, battle, 'dew'), false)
    assert.equal(s.stock.dew, count)
  }
  s.stock.mystery = 1
  assert.equal(useSupply(s, battle, 'mystery'), false)
  assert.equal(s.stock.mystery, 1)
  assert.equal(battle.hp, 30)
})
