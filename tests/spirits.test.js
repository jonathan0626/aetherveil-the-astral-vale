import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ability,
  activeId,
  awake,
  earn,
  evolve,
  evolved,
  rankOf,
  recruit,
  unlocked,
} from '../src/realm/bond.js'
import { combat } from '../src/realm/combat.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { gates, newPilot, obstacles, travel } from '../src/realm/valley.js'

const read = (raw) => readJournal({ getItem: () => JSON.stringify(raw) }, 'en')
const found = ['grove', 'rift', 'abbey']

test('legacy saves unlock companions from completed seals and keep an existing Lumen', () => {
  for (const [site, id] of [
    ['grove', 'fox'],
    ['rift', 'owl'],
    ['abbey', 'ray'],
  ]) {
    const s = read({ found: [site] })
    assert.equal(activeId(s), id)
    assert.ok(awake(s))
    assert.ok(!unlocked(s, 'lumen'))
  }
  const old = read({ found, chimes: ['bridge'], drake: { resting: true } })
  assert.equal(activeId(old), 'lumen')
  assert.ok(!awake(old))
  assert.deepEqual(old.roster.xp, { lumen: 0, fox: 0, owl: 0, ray: 0, hare: 0, ember: 0, hart: 0 })
})

test('recruiting fills the empty slot once, even if the first chime is collected later', () => {
  const s = read({})
  assert.equal(recruit(s, 'ghost'), undefined)
  s.found.add('grove')
  assert.ok(!unlocked(s, 'fox'))
  assert.equal(recruit(s, 'fox').id, 'fox')
  s.chimes.add('bridge')
  recruit(s, 'lumen')
  assert.equal(activeId(s), 'fox')
  assert.ok(unlocked(s, 'lumen'))
})

test('invalid saves cannot award XP or evolution to locked or underlevelled companions', () => {
  const s = read({
    found: ['grove', 'abbey'],
    roster: {
      selected: 'owl',
      xp: { fox: 94, lumen: 100, owl: 145, ray: '95' },
      evolved: ['fox', 'owl', 'ray', 'unknown'],
    },
  })
  assert.equal(activeId(s), 'fox')
  assert.deepEqual(s.roster.xp, { lumen: 0, fox: 94, owl: 0, ray: 0, hare: 0, ember: 0, hart: 0 })
  assert.equal(s.roster.evolved.size, 0)
  assert.ok(!evolve(s, 'owl'))
  assert.ok(!evolve(s, 'fox'))
})

test('level four allows one manual evolution, preserved across save and reload', () => {
  const s = read({ found, roster: { selected: 'fox', xp: { fox: 94 } } })
  assert.ok(earn(s, 1).ready)
  assert.equal(rankOf(s), 4)
  assert.ok(!evolved(s))
  assert.equal(ability(s).radius, 14)
  assert.ok(evolve(s, 'fox'))
  assert.ok(!evolve(s, 'fox'))
  assert.equal(ability(s).radius, 19)
  assert.equal(earn(s, 60).xp, 50)
  assert.equal(rankOf(s), 5)
  assert.equal(earn(s, 1), undefined)
  const storage = new Map()
  assert.ok(saveJournal({ setItem: (k, v) => storage.set(k, v) }, s))
  const after = readJournal({ getItem: (k) => storage.get(k) }, 'en')
  assert.deepEqual(after.roster, s.roster)
  assert.ok(evolved(after))
})

function encounter(selected, cover = false) {
  const s = read({ found, friends: ['fox', 'owl', 'ray', selected], roster: { selected } })
  const p = newPilot()
  const gate = gates[0]
  travel(p, gate)
  // A post halfway between the primary and the second guard.
  const post = { x: gate.x + 3.5, z: gate.z - 17.5, r: 0.5, top: gate.y + 8 }
  const rewards = []
  const world = obstacles(cover ? [post] : [])
  const signal = (kind, reward) => {
    if (kind === 'reward') rewards.push(reward)
  }
  const battle = combat(world, s, signal, undefined, () => 0.99)
  battle.update(p, 0)
  const foes = battle.enemies.filter((e) => e.gate === gate)
  assert.equal(battle.focus, foes[0])
  battle.charge = 2
  return { p, battle, foes, s, rewards }
}

test('Petal storm hits the primary once and respects cover on each secondary path', () => {
  for (const cover of [false, true]) {
    const { p, battle, foes } = encounter('fox', cover)
    assert.ok(battle.cast('bolt', p))
    assert.deepEqual(
      foes.map((e) => e.maxHp - e.hp),
      [26, cover ? 0 : 12, 12],
    )
    assert.equal(battle.charge, 0)
  }
})

test('each kill grants XP to the active companion only, including splash kills and bosses', () => {
  const { p, battle, foes, s, rewards } = encounter('fox')
  for (const e of foes) e.hp = 1
  assert.ok(battle.cast('bolt', p))
  assert.deepEqual(
    rewards.map((r) => r.bond.xp),
    [10, 10, 30],
  )
  assert.deepEqual(s.roster.xp, { lumen: 0, fox: 50, owl: 0, ray: 0, hare: 0, ember: 0, hart: 0 })
  s.roster.selected = 'ray'
  earn(s, 12)
  s.drake.resting = true
  earn(s, 12)
  assert.deepEqual(s.roster.xp, { lumen: 0, fox: 50, owl: 0, ray: 12, hare: 0, ember: 0, hart: 0 })
})

test('Hoarfrost interrupts a volley without shattering its own freeze or shortening frost', () => {
  for (const kind of ['arc', 'frost']) {
    const { p, battle, foes } = encounter('owl')
    const foe = foes[0]
    foe.charge = 0.9
    foe.remaining = 2
    assert.ok(battle.cast(kind, p))
    assert.equal(foe.maxHp - foe.hp, kind === 'arc' ? 53 : 39)
    assert.equal(foe.frozen, kind === 'arc' ? 0.9 : 3)
    assert.equal(foe.charge, 0)
    assert.equal(foe.remaining, 0)
  }
})

test('Sunshield blocks without parrying and preserves an overlapping perfect ward', () => {
  const { p, battle, foes } = encounter('ray')
  const source = foes[0]
  function projectile() {
    Object.assign(battle.orbs[0], {
      alive: true,
      source,
      life: 1,
      damage: 12,
      x: p.x,
      y: p.y + 1.68,
      z: p.z,
      vx: 0,
      vy: 0,
      vz: 0,
      ax: 0,
      az: 0,
    })
    battle.update(p, 0.01)
    assert.equal(battle.orbs[0].alive, false)
  }
  assert.ok(battle.cast('bolt', p))
  assert.equal(battle.sunshield, 0.7)
  const hp = source.hp
  projectile()
  assert.equal(battle.hp, 100)
  assert.equal(source.hp, hp)
  assert.ok(battle.cast('ward', p))
  projectile()
  assert.equal(source.hp, Math.max(0, hp - 40))
  assert.equal(battle.parry, false)
  assert.equal(battle.hp, 100)
  battle.reset()
  assert.equal(battle.sunshield, 0)
})

test('Moonskip restores dodge time while Heartwood heals and restores ward time', () => {
  for (const id of ['hart', 'hare']) {
    const { battle, p } = encounter(id)
    battle.cooldown.ward = 2
    battle.cooldown.roll = 0.5
    battle.hp = 96
    assert.ok(battle.cast('bolt', p))
    assert.equal(battle.cooldown.ward, id === 'hart' ? 1 : 2)
    assert.equal(battle.cooldown.roll, id === 'hare' ? 0 : 0.5)
    assert.equal(battle.hp, id === 'hart' ? 100 : 96)
  }
})
test('Last light executes only when the target was already at or below half health', () => {
  for (const extra of [0, 1]) {
    const { battle, p, foes } = encounter('ember')
    const foe = foes[0]
    foe.maxHp = 160
    const before = (foe.hp = 80 + extra)
    assert.ok(battle.cast('bolt', p))
    assert.equal(before - foe.hp, extra ? 28 : 42)
  }
})
