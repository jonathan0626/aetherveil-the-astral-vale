import test from 'node:test'
import assert from 'node:assert/strict'
import { combat, delays } from '../src/realm/combat.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { gearTier, rarityColor, rarityName } from '../src/realm/rarity.js'
import { crests } from '../src/realm/progression.js'
import {
  bonuses,
  chests,
  drink,
  equip,
  gateFor,
  locked,
  loot,
  nearbyChest,
  reach,
  slots,
  sourceOf,
} from '../src/realm/treasure.js'
import { flightMode, gates, newPilot, obstacles, surface, travel } from '../src/realm/valley.js'

const journal = (data) => readJournal({ getItem: () => JSON.stringify(data) }, 'en')
const basic = { wand: 'oak', broom: 'reed', armor: 'none' }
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
  for (const c of chests) assert.equal(c.legendary, gearTier(c.gear) === 'legendary')
  assert.equal(gearTier('constructor'), undefined)
})

test('all twelve chests rest on the walkable surface and require three-dimensional proximity', () => {
  const settings = journal()
  assert.equal(chests.length, 12)
  assert.equal(new Set(chests.map((c) => c.id)).size, 12)
  assert.equal(nearbyChest(newPilot(), settings), sourceOf('aegis'))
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

test('each gate protects its own chest and only a claimed relic can be equipped', () => {
  const guarded = chests.filter((c) => c.gate)
  assert.deepEqual(
    guarded.map((c) => gateFor(c).id),
    ['mirror', 'ember', 'crown'],
  )
  assert.deepEqual(
    chests
      .filter((c) => c.legendary)
      .map((c) => c.gear)
      .sort(),
    ['moon', 'phoenix'],
  )
  for (const c of guarded) {
    const settings = journal({ victories: gates.filter((g) => g.id !== c.gate).map((g) => g.id) })
    assert.ok(locked(c, settings))
    assert.equal(loot(settings, c), null)
    assert.equal(settings.opened.size, 0)
    assert.deepEqual(settings.stock, { tonic: 0, elixir: 0 })
    settings.victories.add(c.gate)
    if (c.gear) assert.equal(equip(settings, c.gear), false)
    assert.equal(loot(settings, c), c)
    if (c.gear) assert.ok(equip(settings, c.gear))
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
  const stored = new Map()
  assert.ok(saveJournal({ setItem: stored.set.bind(stored) }, settings))
  const saved = readJournal({ getItem: stored.get.bind(stored) }, 'zh')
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
  assert.deepEqual(legacy.gear, basic)
  assert.deepEqual(legacy.stock, { tonic: 0, elixir: 0 })
  const invalid = journal({
    victories: ['unknown'],
    opened: ['forged', sourceOf('moon').id, sourceOf('phoenix').id],
    gear: relics,
    stock: { tonic: -3, elixir: 1.5 },
  })
  assert.equal(invalid.opened.size, 0)
  assert.deepEqual(invalid.gear, basic)
  assert.deepEqual(invalid.stock, { tonic: 0, elixir: 0 })
  const capped = journal({
    stock: { tonic: 500, elixir: '5' },
    opened: true,
    gear: { wand: 'phoenix' },
  })
  assert.deepEqual(capped.gear, basic)
  assert.deepEqual(capped.stock, { tonic: 99, elixir: 0 })
  loot(capped, sourceOf('aegis'))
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

test('Tideguard reduces the same incoming sentry shot by 25 percent with integer damage', () => {
  function firstHit(armor) {
    const settings = journal()
    loot(settings, sourceOf('aegis'))
    assert.ok(equip(settings, armor))
    const battle = combat(obstacles([]), settings)
    const p = newPilot()
    travel(p, gates[0])
    for (let i = 0; i < 360 && battle.hp === 100; i++) battle.update(p, 1 / 60)
    return 100 - battle.hp
  }
  assert.equal(firstHit('none'), 15)
  assert.equal(firstHit('aegis'), 11)
})

test('Moonshard and the elixir add their bonuses to the original damage before rounding', () => {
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
  for (const [kind, damage] of [
    ['bolt', 16],
    ['frost', 22],
    ['arc', 32],
  ]) {
    assert.equal(hit('oak', false, kind), damage)
    assert.equal(hit('moon', false, kind), Math.round(damage * 1.3))
    assert.equal(hit('oak', true, kind), Math.round(damage * 1.25))
    assert.equal(hit('moon', true, kind), Math.round(damage * 1.55))
  }
})

test('Phoenix accelerates normal and fast flight without changing walking or sprinting', () => {
  function distance(broom, flying, fast) {
    const chest = sourceOf('phoenix')
    const settings = journal({ victories: [chest.gate] })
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
  assert.ok(equip(settings, 'reed'))
  clear()
  assert.deepEqual(settings.stock, { tonic: chest.tonic + 1, elixir: chest.elixir + 1 })
  assert.equal(settings.gear.broom, 'reed')
  assert.equal(loot(settings, chest), null)
  assert.equal(settings.opened.size, 1)
})
