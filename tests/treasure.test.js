import test from 'node:test'
import assert from 'node:assert/strict'
import { combat, delays } from '../src/realm/combat.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { gearTier, rarityColor, rarityName } from '../src/realm/rarity.js'
import { crests, stats } from '../src/realm/progression.js'
import { itemArt } from '../src/realm/item-art.js'
import {
  bonuses,
  chests,
  drink,
  equip,
  gateFor,
  hasGear,
  locked,
  loot,
  nearbyChest,
  reach,
  restock,
  slots,
  sourceOf,
} from '../src/realm/treasure.js'
import { flightMode, gates, newPilot, obstacles, surface, travel } from '../src/realm/valley.js'

const journal = (data) => readJournal({ getItem: () => JSON.stringify(data) }, 'en')
const reload = (settings) => {
  const store = new Map()
  assert.ok(saveJournal({ setItem: store.set.bind(store) }, settings))
  return readJournal({ getItem: store.get.bind(store) }, 'en')
}
const basic = { wand: 'oak', broom: 'reed', armor: 'none' }
const initial = { ...basic, broom: null }
const relics = { wand: 'moon', broom: 'phoenix', armor: 'aegis' }

test('gear and every regional crest have a bilingual tier independent of forge rank', () => {
  const ids = [...Object.values(slots).flat(), ...Object.keys(crests)]
  const tiers = new Set(ids.map(gearTier))
  assert.deepEqual(tiers, new Set(['common', 'uncommon', 'rare', 'epic', 'legendary']))
  assert.equal(new Set([...tiers].map(rarityColor)).size, 5)
  for (const tier of tiers) {
    assert.match(rarityName(tier, true), /^[\u4e00-\u9fff]+$/)
    assert.match(rarityName(tier, false), /^[A-Z][a-z]+$/)
    assert.match(rarityColor(tier), /^#[\da-f]{6}$/)
  }
  for (const id of Object.values(slots).flat()) assert.match(itemArt(id), /^<svg/)
  for (const c of chests) {
    assert.equal(c.legendary, c.tier === 'legendary')
    assert.equal(c.hue, parseInt(rarityColor(c.tier).slice(1), 16))
  }
  assert.equal(gearTier('constructor'), undefined)
})

test('all eighteen chests rest on the walkable surface and require three-dimensional proximity', () => {
  const settings = journal()
  assert.equal(chests.length, 18)
  assert.equal(new Set(chests.map((c) => c.id)).size, 18)
  assert.equal(nearbyChest(newPilot(), settings), sourceOf('vest'))
  for (const c of chests) {
    assert.equal(c.y, surface(c.x, c.z))
    assert.equal(nearbyChest({ ...c, x: c.x + reach - 0.01 }, settings), c)
    for (const axis of ['x', 'y', 'z']) {
      const far = { ...c, [axis]: c[axis] + reach + 0.01 }
      assert.equal(nearbyChest(far, settings), undefined)
      assert.equal(loot(settings, far), null)
    }
  }
  assert.equal(settings.opened.size, 0)
})

test('the bridge supplies a common vest only, with no boss armor after saving or reloading', () => {
  const settings = journal()
  assert.ok(!hasGear(settings, 'vest'))
  const c = loot(settings, newPilot())
  assert.equal(c.tier, 'common')
  assert.equal(gearTier(c.gear), 'common')
  assert.equal(settings.gear.armor, 'vest')
  assert.equal(stats(settings).defense, 8)
  assert.deepEqual(settings.stock, { tonic: 0, elixir: 0 })
  assert.equal(settings.progress.shard + settings.progress.core, 0)
  const saved = reload(settings)
  assert.deepEqual(saved, settings)
  assert.ok(equip(saved, 'none'))
  assert.ok(equip(saved, 'vest'))
  assert.ok(!equip(saved, 'aegis'))
  assert.ok(!hasGear(saved, 'tonic'))
  assert.ok(!hasGear(saved, undefined))
  assert.ok(!hasGear(saved, 'constructor'))
})

test('world supplies never grant relics or forge materials, and only rare ones drop an elixir', () => {
  const field = chests.filter((c) => !c.gate && c.id !== 'landing')
  const drops = { common: [1, 0], uncommon: [2, 0], rare: [1, 1] }
  assert.deepEqual(new Set(field.map((c) => c.tier)), new Set(Object.keys(drops)))
  for (const c of field) {
    assert.ok(!c.gear)
    assert.deepEqual([c.tonic, c.elixir], drops[c.tier])
    assert.equal(c.core + c.shard, 0)
  }
})

test('each gate protects one reachable boss chest, exclusive to its own victory', () => {
  const guarded = chests.filter((c) => c.gate)
  assert.equal(guarded.length, gates.length)
  assert.deepEqual(new Set(guarded.map(gateFor)), new Set(gates))
  assert.deepEqual(
    chests
      .filter((c) => c.legendary)
      .map((c) => c.gear)
      .sort(),
    ['moon', 'phoenix'],
  )
  for (const c of guarded) {
    const settings = journal({ victories: gates.filter((g) => g.id !== c.gate).map((g) => g.id) })
    const p = newPilot()
    travel(p, gateFor(c))
    assert.equal(nearbyChest(p, settings), c)
    assert.ok(Math.hypot(p.x - c.x, p.z - c.z) > 2)
    assert.equal(c.y, p.y)
    assert.ok(['epic', 'legendary'].includes(c.tier))
    assert.deepEqual([c.tonic, c.elixir], [2, 1])
    if (c.gear) assert.equal(gearTier(c.gear), c.tier)
    else assert.ok(c.core >= 1 && c.shard >= 2)
    assert.ok(locked(c, settings))
    assert.equal(loot(settings, p), null)
    assert.equal(settings.opened.size, 0)
    assert.deepEqual(settings.stock, { tonic: 0, elixir: 0 })
    assert.equal(settings.progress.core + settings.progress.shard, 0)
    settings.victories.add(c.gate)
    if (c.gear) assert.equal(equip(settings, c.gear), false)
    assert.equal(loot(settings, p), c)
    if (c.gear) assert.ok(equip(settings, c.gear))
  }
})

test('collecting the bridge vest late never replaces the better armor', () => {
  const settings = journal({ victories: ['mirror'] })
  loot(settings, sourceOf('aegis'))
  loot(settings, newPilot())
  assert.equal(settings.gear.armor, 'aegis')
  assert.equal(stats(settings).defense, 25)
  assert.ok(equip(settings, 'vest'))
  assert.equal(stats(settings).defense, 8)
})

test('the three forge vaults award capped materials once, even after replay and reload', () => {
  for (const [gate, shard, core] of [
    ['briar', 2, 1],
    ['frost', 3, 1],
    ['storm', 4, 2],
  ]) {
    const c = chests.find((chest) => chest.gate === gate)
    const settings = journal({ victories: [gate] })
    assert.equal(loot(settings, c), c)
    const loaded = reload(settings)
    assert.ok(restock(loaded, gateFor(c)))
    assert.equal(loot(loaded, c), null)
    assert.equal(loaded.progress.shard, shard)
    assert.equal(loaded.progress.core, core)
    const full = journal({
      victories: [gate],
      progress: { shard: 9998, core: 9999 },
      stock: { tonic: 98, elixir: 99 },
    })
    loot(full, c)
    assert.equal(full.progress.shard, 9999)
    assert.equal(full.progress.core, 9999)
    assert.deepEqual(full.stock, { tonic: 99, elixir: 99 })
  }
})

test('every reward applies exactly once and remains claimed after a reload', () => {
  const settings = journal({ victories: gates.map((g) => g.id) })
  for (const c of chests) {
    const { tonic, elixir } = settings.stock
    assert.equal(loot(settings, c), c)
    assert.equal(loot(settings, c), null)
    assert.deepEqual(settings.stock, { tonic: tonic + c.tonic, elixir: elixir + c.elixir })
  }
  assert.deepEqual(settings.gear, relics)
  const saved = reload(settings)
  assert.deepEqual(saved, settings)
  for (const c of chests) assert.equal(loot(saved, c), null)
  for (const id of Object.values(basic)) assert.ok(equip(saved, id))
  assert.deepEqual(saved.gear, basic)
  for (const id of Object.values(relics)) assert.ok(equip(saved, id))
  assert.deepEqual(saved.gear, relics)
  assert.equal(equip(saved, 'tonic'), false)
  assert.deepEqual(saved.stock, settings.stock)
})

test('old and malformed journals cannot bypass chest locks or grant invalid supplies', () => {
  const legacy = journal({ found: ['spire'], chimes: ['bridge'] })
  assert.ok(legacy.found.has('spire') && legacy.chimes.has('bridge'))
  assert.deepEqual(legacy.gear, initial)
  assert.deepEqual(legacy.stock, { tonic: 0, elixir: 0 })
  const invalid = journal({
    victories: ['unknown'],
    opened: ['forged', sourceOf('moon').id, sourceOf('phoenix').id],
    gear: relics,
    stock: { tonic: -3, elixir: 1.5 },
  })
  assert.equal(invalid.opened.size, 0)
  assert.deepEqual(invalid.gear, initial)
  assert.deepEqual(invalid.stock, { tonic: 0, elixir: 0 })
  const capped = journal({
    stock: { tonic: 500, elixir: '5' },
    opened: true,
    gear: { wand: 'phoenix' },
  })
  assert.deepEqual(capped.gear, initial)
  assert.deepEqual(capped.stock, { tonic: 99, elixir: 0 })
  loot(
    capped,
    chests.find((c) => c.id === 'quay'),
  )
  assert.equal(capped.stock.tonic, 99)
})

test('tonics only heal a living injured player and elixirs cannot stack or refresh early', () => {
  const settings = journal({ stock: { tonic: 2, elixir: 2 } })
  const battle = combat(obstacles([]), settings)
  assert.equal(drink(settings, battle, 'tonic'), false)
  battle.hp = 0
  for (const item of ['tonic', 'elixir']) assert.equal(drink(settings, battle, item), false)
  assert.deepEqual(settings.stock, { tonic: 2, elixir: 2 })
  battle.hp = 20
  assert.ok(drink(settings, battle, 'tonic'))
  assert.equal(battle.hp, 70)
  assert.ok(drink(settings, battle, 'tonic'))
  assert.equal(battle.hp, 100)
  battle.hp = 50
  assert.equal(drink(settings, battle, 'tonic'), false)
  assert.equal(battle.hp, 50)
  assert.ok(drink(settings, battle, 'elixir'))
  const p = newPilot()
  for (let i = 0; i < 24; i++) battle.update(p, 1)
  assert.equal(battle.power, 1)
  assert.equal(drink(settings, battle, 'elixir'), false)
  assert.equal(battle.power, 1)
  battle.update(p, 1)
  assert.equal(battle.power, 0)
  assert.ok(drink(settings, battle, 'elixir'))
  assert.deepEqual(settings.stock, { tonic: 0, elixir: 0 })
})

test('the vest and Tideguard reduce the same sentry shot by 8 and 25 percent before rounding', () => {
  function firstHit(armor) {
    const settings = journal({ victories: ['mirror'] })
    loot(settings, sourceOf('vest'))
    loot(settings, sourceOf('aegis'))
    assert.ok(equip(settings, armor))
    const battle = combat(obstacles([]), settings)
    const p = newPilot()
    travel(p, gates[0])
    for (let i = 0; i < 360 && battle.hp === 100; i++) battle.update(p, 1 / 60)
    return 100 - battle.hp
  }
  assert.equal(firstHit('none'), 18)
  assert.equal(firstHit('vest'), 17)
  assert.equal(firstHit('aegis'), 14)
})

test('Moonshard and the elixir apply additive bonuses to each spell’s own base damage', () => {
  function hit(wand, powered, kind) {
    const chest = sourceOf('moon')
    const settings = journal({ victories: [chest.gate] })
    loot(settings, chest)
    assert.ok(equip(settings, wand))
    const battle = combat(obstacles([]), settings)
    const p = newPilot()
    travel(p, gateFor(chest))
    battle.update(p, 0)
    const enemy = battle.focus
    if (powered) assert.ok(drink(settings, battle, 'elixir'))
    assert.ok(battle.cast(kind, p, true))
    return enemy.maxHp - enemy.hp
  }
  for (const [kind, oak, moon] of [
    ['bolt', 12, 12],
    ['frost', 22, 22],
    // An unmarked Eclipse and a Chain Lightning hit differ before gear bonuses.
    ['arc', 32, 30],
  ]) {
    assert.equal(hit('oak', false, kind), oak)
    assert.equal(hit('moon', false, kind), Math.round(moon * 1.3))
    assert.equal(hit('oak', true, kind), Math.round(oak * 1.25))
    assert.equal(hit('moon', true, kind), Math.round(moon * 1.55))
  }
})

test('Phoenix accelerates normal and fast flight without changing walking or sprinting', () => {
  function distance(broom, flying, fast) {
    const chest = sourceOf('phoenix')
    const settings = journal({ victories: [chest.gate] })
    loot(settings, sourceOf('reed'))
    loot(settings, chest)
    assert.ok(equip(settings, broom))
    const battle = combat(obstacles([]), settings)
    const p = newPilot()
    const start = p.z
    if (flying) flightMode(p, true)
    for (let i = 0; i < 30; i++) battle.steer(p, { forward: 1, fast }, 1 / 60)
    return start - p.z
  }
  for (const fast of [false, true]) {
    assert.equal(distance('reed', false, fast), distance('phoenix', false, fast))
    const normal = distance('reed', true, fast)
    assert.ok(normal > 0)
    assert.ok(Math.abs(distance('phoenix', true, fast) - normal * (1 + bonuses.broom / 100)) < 1e-6)
  }
})

test('replaying a claimed gate replenishes one of each potion without replacing equipment', () => {
  const settings = journal()
  const chest = sourceOf('phoenix')
  const gate = gateFor(chest)
  const battle = combat(obstacles([]), settings)
  const p = newPilot()
  function clear() {
    battle.reset()
    travel(p, gate)
    battle.update(p, 0)
    for (const e of battle.enemies.filter((e) => e.gate === gate)) {
      e.hp = 1
      p.yaw = Math.atan2(e.x - p.x, p.z - e.z)
      p.pitch = Math.atan2(e.y - p.y - 1.68, Math.hypot(e.x - p.x, e.z - p.z))
      assert.ok(battle.cast('bolt', p, true))
      battle.update(p, delays.bolt + 0.01)
    }
    assert.ok(battle.won)
  }
  clear()
  assert.deepEqual(settings.stock, { tonic: 0, elixir: 0 })
  assert.equal(loot(settings, chest), chest)
  assert.equal(equip(settings, 'reed'), false)
  loot(settings, sourceOf('reed'))
  assert.ok(equip(settings, 'reed'))
  clear()
  assert.deepEqual(settings.stock, { tonic: chest.tonic + 1, elixir: chest.elixir + 1 })
  assert.equal(settings.gear.broom, 'reed')
  assert.equal(loot(settings, chest), null)
  assert.equal(settings.opened.size, 2)
})
