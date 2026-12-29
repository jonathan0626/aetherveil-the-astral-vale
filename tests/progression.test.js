import test from 'node:test'
import assert from 'node:assert/strict'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import {
  award,
  enhance,
  levelOf,
  meter,
  price,
  readProgress,
  regions,
  setCrest,
  stats,
} from '../src/realm/progression.js'
import { equip, hasGear, loot, sourceOf } from '../src/realm/treasure.js'

const journal = (data) => readJournal({ getItem: () => JSON.stringify(data) }, 'en')
function reload(settings) {
  const store = new Map()
  assert.equal(saveJournal({ setItem: store.set.bind(store) }, settings), true)
  return readJournal({ getItem: store.get.bind(store) }, 'en')
}

// Supply the two independent draws in order, without changing the global RNG.
function defeat(settings, gate, boss, materialRoll = 0.99, crestRoll = 0.99) {
  const draws = [materialRoll, crestRoll]
  return award(settings, { gate, boss }, () => draws.shift())
}

test('the XP meter resets exactly at each threshold and stops at level 20', () => {
  let xp = 0
  for (let level = 1, needed = 80; level < 20; level++, needed += 20) {
    assert.deepEqual(meter(xp), { level, earned: 0, needed })
    xp += needed
    assert.equal(levelOf(xp - 1), level)
    assert.deepEqual(meter(xp - 1), { level, earned: needed - 1, needed })
    assert.equal(levelOf(xp), level + 1)
  }
  assert.equal(xp, 4940)
  assert.deepEqual(meter(xp), { level: 20, earned: 0, needed: 0 })
  const settings = journal({ progress: { xp: xp - 7 } })
  const last = defeat(settings, regions[0], false)
  assert.equal(last.xp, 7)
  assert.equal(last.levelUp, true)
  assert.equal(last.level, 20)
  const capped = defeat(settings, regions[0], true, 0, 0)
  assert.equal(capped.xp, 0)
  assert.equal(capped.levelUp, false)
  assert.equal(capped.shard, 2)
  assert.equal(capped.crest, 'mirror')
  assert.equal(settings.progress.xp, xp)
})

test('experience scales with region and a boss can carry XP across two thresholds', () => {
  assert.deepEqual(
    regions.map((g) => g.id),
    ['mirror', 'briar', 'ember', 'frost', 'crown', 'storm', 'gale'],
  )
  assert.deepEqual(
    regions.map((g) => defeat(journal(), g, false).xp),
    [18, 22, 26, 30, 34, 38, 42],
  )
  assert.deepEqual(
    regions.map((g) => defeat(journal(), g, true).xp),
    [52, 66, 80, 94, 108, 122, 136],
  )
  const settings = journal({ progress: { xp: 79 } })
  const result = defeat(settings, regions.at(-1), true)
  assert.equal(result.levelUp, true)
  assert.deepEqual(meter(settings.progress.xp), { level: 3, earned: 35, needed: 120 })
  assert.deepEqual(stats(settings), { attack: 2, defense: 1, flight: 0 })
})

test('material and crest probabilities use independent, exclusive upper bounds', () => {
  for (const boss of [false, true]) {
    const material = boss ? 0.55 : 0.65
    const crest = boss ? 0.24 : 0.04
    for (const hit of [true, false]) {
      for (const rare of [true, false]) {
        const settings = journal()
        const drop = defeat(
          settings,
          regions[0],
          boss,
          hit ? material - 1e-6 : material,
          rare ? crest - 1e-6 : crest,
        )
        assert.equal(drop.shard, boss ? 2 : Number(hit))
        assert.equal(drop.core, Number(boss && hit))
        assert.equal(drop.crest, rare ? 'mirror' : null)
        assert.equal(settings.progress.shard, drop.shard)
        assert.equal(settings.progress.core, drop.core)
        assert.equal(settings.progress.misses.mirror, Number(boss && !rare))
      }
    }
  }
})

test('only missed bosses advance their region and the fifth kill guarantees its crest after reload', () => {
  let settings = journal()
  for (let attempt = 1; attempt <= 4; attempt++) {
    for (const gate of regions) {
      assert.equal(defeat(settings, gate, true).crest, null)
      assert.equal(defeat(settings, gate, false).crest, null)
      settings = reload(settings)
      assert.equal(settings.progress.misses[gate.id], attempt)
    }
  }
  for (const gate of regions) {
    assert.equal(defeat(settings, gate, true).crest, gate.id)
    settings = reload(settings)
    assert.equal(settings.progress.misses[gate.id], 0)
    assert.equal(settings.progress.crest, null)
  }
  assert.deepEqual(
    settings.progress.owned,
    regions.map((g) => g.id),
  )
})

test('an early normal drop clears pity and duplicates become cores alongside boss loot', () => {
  const settings = journal({ progress: { misses: { mirror: 4 } } })
  const gate = regions[0]
  assert.equal(defeat(settings, gate, false, 0.9, 0).crest, 'mirror')
  assert.equal(settings.progress.misses.mirror, 0)
  assert.equal(defeat(settings, gate, false, 0, 0).core, 1)
  const duplicate = defeat(settings, gate, true, 0, 0)
  assert.equal(duplicate.crest, null)
  assert.equal(duplicate.core, 2)
  for (let i = 0; i < 5; i++) assert.equal(defeat(settings, gate, true).core, 0)
  assert.equal(settings.progress.core, 3)
  assert.deepEqual(settings.progress.owned, ['mirror'])
  assert.equal(settings.progress.misses.mirror, 0)
})

test('old journals keep chest gear, victories and consumables without granting new rewards', () => {
  const old = journal({
    victories: ['ember', 'crown'],
    opened: ['landing', 'plume', 'lunar'],
    gear: { armor: 'aegis', broom: 'phoenix', wand: 'moon' },
    stock: { tonic: 4, elixir: 2 },
  })
  assert.deepEqual(old.progress, readProgress())
  assert.deepEqual(old.stock, { tonic: 4, elixir: 2 })
  assert.deepEqual(old.victories, new Set(['ember', 'crown']))
  assert.deepEqual(old.opened, new Set(['landing', 'plume', 'lunar']))
  assert.deepEqual(stats(old), { attack: 30, defense: 25, flight: 25 })
  assert.deepEqual(reload(old), old)
})

test('a legacy bridge owner keeps unworn Tideguard without bypassing the Glasswater lock', () => {
  const settings = reload(journal({ opened: ['landing'], gear: { armor: 'none' } }))
  assert.equal(settings.gear.armor, 'none')
  assert.ok(hasGear(settings, 'aegis'))
  assert.ok(equip(settings, 'aegis'))
  assert.equal(stats(settings).defense, 25)
  assert.ok(equip(settings, 'vest'))
  const glass = sourceOf('aegis')
  assert.equal(loot(settings, glass), null)
  settings.victories.add('mirror')
  assert.equal(loot(settings, glass), glass)
  assert.equal(settings.gear.armor, 'vest')
  assert.deepEqual(settings.stock, { tonic: 2, elixir: 1 })
  assert.equal(loot(reload(settings), glass), null)
  assert.ok(!hasGear(journal({ legacyAegis: true }), 'aegis'))
})

test('malformed progression is normalized field by field and capped on load and award', () => {
  for (const progress of [null, 1, [], 'mirror', { owned: 'mirror', crest: 'mirror' }]) {
    assert.deepEqual(journal({ progress }).progress, readProgress())
  }
  const settings = journal({
    progress: {
      xp: 99999,
      shard: 9998,
      core: 10000,
      owned: ['mirror', 'mirror', null, 'bogus'],
      crest: 'storm',
      misses: { mirror: 4, briar: 92, ember: 1.2, crown: -2, storm: '3', other: 2 },
      ranks: { wand: 100, broom: '3', armor: -3, other: 2 },
    },
  })
  const p = settings.progress
  assert.deepEqual(p.owned, ['mirror'])
  assert.equal(p.crest, null)
  assert.deepEqual(p.misses, { mirror: 0, briar: 4, ember: 0, crown: 0, storm: 0, frost: 0, gale: 0 })
  assert.deepEqual(p.ranks, { wand: 5, armor: 0, broom: 0 })
  assert.equal(p.xp, 4940)
  assert.equal(p.core, 9999)
  const gained = defeat(settings, regions[0], true, 0, 0)
  assert.equal(gained.shard, 1)
  assert.equal(gained.core, 0)
  assert.equal(p.shard, 9999)
  assert.equal(p.core, 9999)
  assert.deepEqual(
    readProgress({ xp: -1, shard: 1.5, core: Number.MAX_SAFE_INTEGER + 1 }),
    readProgress(),
  )
})

test('only one owned crest applies at a time, including after saving and unequipping', () => {
  const settings = journal({ progress: { owned: ['frost', 'storm'] } })
  const p = settings.progress
  assert.ok(setCrest(p, 'frost'))
  for (const invalid of ['ember', 'moon', 'constructor', undefined]) {
    assert.equal(setCrest(p, invalid), false)
    assert.equal(p.crest, 'frost')
  }
  assert.deepEqual(stats(settings), { attack: 8, defense: 7, flight: 0 })
  assert.ok(setCrest(p, 'storm'))
  assert.deepEqual(stats(reload(settings)), { attack: 0, defense: 0, flight: 23 })
  assert.ok(setCrest(p, null))
  assert.deepEqual(stats(settings), { attack: 0, defense: 0, flight: 0 })
})

test('each forge slot charges the exact price through +5 and refuses partial payments', () => {
  const costs = [
    [2, 0],
    [4, 0],
    [6, 1],
    [8, 2],
    [10, 3],
  ]
  for (const slot of ['wand', 'armor', 'broom']) {
    const p = readProgress({ shard: 30, core: 6 })
    for (const [rank, [shard, core]] of costs.entries()) {
      assert.deepEqual(price(rank), { shard, core })
      for (const resource of core ? ['shard', 'core'] : ['shard']) {
        const short = { ...p, ranks: { ...p.ranks }, [resource]: price(rank)[resource] - 1 }
        const before = structuredClone(short)
        assert.equal(enhance(short, slot), false)
        assert.deepEqual(short, before)
      }
      const before = structuredClone(p)
      assert.ok(enhance(p, slot))
      assert.equal(p.ranks[slot], rank + 1)
      assert.equal(p.shard, before.shard - shard)
      assert.equal(p.core, before.core - core)
    }
    assert.equal(p.shard + p.core, 0)
    assert.equal(price(5), null)
    p.shard = p.core = 100
    const maxed = structuredClone(p)
    for (const invalid of [slot, 'moon', 'crest', '__proto__']) {
      assert.equal(enhance(p, invalid), false)
      assert.deepEqual(p, maxed)
    }
  }
})

test('ranks stick to their slot across gear swaps and stack with XP, relics and a crest', () => {
  const settings = journal({
    victories: ['ember', 'crown'],
    opened: ['landing', 'plume', 'lunar'],
    progress: { xp: 180, owned: ['briar'], crest: 'briar', shard: 20, core: 1 },
  })
  for (const slot of ['wand', 'armor', 'broom', 'wand', 'broom', 'wand']) {
    assert.ok(enhance(settings.progress, slot))
  }
  assert.deepEqual(settings.progress.ranks, { wand: 3, armor: 1, broom: 2 })
  assert.deepEqual(stats(settings), { attack: 14, defense: 11, flight: 16 })
  for (const id of ['moon', 'aegis', 'phoenix']) assert.ok(equip(settings, id))
  const restored = reload(settings)
  assert.deepEqual(stats(restored), { attack: 44, defense: 36, flight: 41 })
  assert.ok(equip(restored, 'oak'))
  assert.deepEqual(stats(restored), { attack: 14, defense: 36, flight: 41 })
  assert.deepEqual(restored.progress, settings.progress)
})
