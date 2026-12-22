import assert from 'node:assert/strict'
import { test } from 'node:test'
import { combat } from '../src/realm/combat.js'
import { labels } from '../src/realm/copy.js'
import { combatHint } from '../src/realm/duel.js'
import { readJournal } from '../src/realm/journal.js'
import { gates, newPilot, obstacles, travel } from '../src/realm/valley.js'

const gate = gates.find((g) => g.id === 'mirror')

function encounter(world = obstacles([])) {
  const settings = readJournal(null, 'en')
  settings.gear.wand = 'moon'
  const p = newPilot()
  travel(p, gate)
  const effects = []
  const signals = []
  const battle = combat(
    world,
    settings,
    (kind) => signals.push(kind),
    (fx) => effects.push(fx),
  )
  battle.update(p, 0)
  const foes = battle.enemies.filter((e) => e.gate === gate)
  function hit(kind, enemy = foes[0]) {
    p.yaw = Math.atan2(enemy.x - p.x, p.z - enemy.z)
    p.pitch = Math.atan2(enemy.y - p.y - 1.68, Math.hypot(enemy.x - p.x, enemy.z - p.z))
    assert.ok(battle.cast(kind, p, true))
  }
  function shot() {
    Object.assign(battle.orbs[0], {
      alive: true,
      source: foes[0],
      life: 1,
      damage: 18,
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
    assert.ok(!battle.orbs[0].alive)
  }
  return { settings, battle, p, foes, hit, effects, signals, shot }
}

test('Moonbrand leaves the cast wind-up running and marks one enemy for five seconds', () => {
  const { battle, p, foes, hit, effects } = encounter()
  const [first, second] = foes
  first.charge = 0.75
  hit('frost')
  assert.equal(battle.brand, first)
  assert.equal(battle.brandTime, 5)
  assert.equal(first.frozen, 0)
  assert.equal(first.charge, 0.75)
  assert.equal(first.maxHp - first.hp, 29)
  hit('arc', second)
  assert.equal(second.maxHp - second.hp, 39)
  assert.equal(battle.brand, first)
  assert.ok(!effects.some((e) => e.eclipse))
  battle.grace = 6
  battle.update(p, 4.9)
  assert.ok(battle.brand)
  battle.update(p, 0.1)
  assert.equal(battle.brand, null)
  assert.equal(battle.brandTime, 0)
})

test('Eclipse consumes the mark on a lethal hit and credits each nearby kill once', () => {
  const { battle, foes, hit, effects, signals, settings } = encounter()
  settings.friends.add('lumen')
  hit('frost')
  // The boss spawns just beyond 9 m. Move it inside the area of effect.
  foes[2].z += 1
  for (const foe of foes) foe.hp = 1
  hit('arc')
  assert.equal(battle.brand, null)
  assert.equal(battle.charge, 2)
  assert.equal(battle.strike.technique, 'eclipse')
  assert.equal(effects.find((e) => e.eclipse).radius, 9)
  assert.equal(effects.filter((e) => e.wand === 'moon' && e.type === 'arc').length, 3)
  assert.equal(signals.filter((s) => s === 'reward').length, 3)
  assert.equal(signals.filter((s) => s === 'victory').length, 1)
})

test('a moon burst stops at walls and 9 m, without chaining or consuming an owl freeze', () => {
  const wall = { x: gate.x + 3, z: gate.z - 20, w: 0.1, d: 14, bottom: 0, top: 10 }
  for (const blocked of [true, false]) {
    const { foes, hit } = encounter(obstacles([], blocked ? [wall] : []))
    const [first, second, boss] = foes
    boss.x = first.x - 10
    first.frozen = 0.9
    hit('frost')
    hit('arc')
    assert.equal(first.frozen, 0.9)
    assert.equal(first.maxHp - first.hp, 29 + 74)
    assert.equal(second.maxHp - second.hp, blocked ? 0 : 23)
    assert.equal(boss.maxHp, boss.hp)
  }
})

test('Moonveil heals once per cast, even outside the parry window, without a riposte', () => {
  for (const initial of [54, 97]) {
    const { p, battle, foes, effects, shot } = encounter()
    for (const foe of foes) foe.timer = 10
    battle.hp = initial
    assert.ok(battle.cast('ward', p))
    battle.update(p, 0.5)
    shot()
    shot()
    assert.equal(battle.hp, Math.min(initial + 12, 100))
    assert.equal(foes[0].hp, foes[0].maxHp)
    assert.ok(!effects.some((e) => e.reflected))
    assert.ok(effects.every((e) => e.wand === 'moon'))
    battle.update(p, 1.6)
    assert.equal(battle.wardWand, null)
    const hp = battle.hp
    shot()
    assert.equal(battle.hp, hp - 18)
  }
})

test('switching wands clears marks and keeps cooldowns and the original shield response', () => {
  const { battle, p, settings, hit, shot, effects } = encounter()
  hit('frost')
  battle.hp = 60
  assert.ok(battle.cast('ward', p))
  settings.gear.wand = 'oak'
  shot()
  assert.equal(battle.hp, 72)
  assert.equal(battle.brand, null)
  assert.ok(!battle.cast('frost', p))
  assert.ok(!battle.cast('ward', p))
  battle.reset(0)
  assert.equal(battle.wardWand, null)
  assert.ok(battle.cast('ward', p))
  settings.gear.wand = 'moon'
  shot()
  const reflected = effects.find((e) => e.reflected)
  assert.equal(reflected.wand, 'oak')
  assert.equal(reflected.to.maxHp - reflected.to.hp, 40)
})

test('cover intercepts Moonbrand and death or travel clears any attached crescent', () => {
  const wall = { x: gate.x, z: gate.z - 8, r: 0.25, top: gate.y + 7 }
  const blocked = encounter(obstacles([wall]))
  blocked.hit('frost')
  assert.equal(blocked.battle.brand, null)
  assert.equal(blocked.effects[0].hit, false)
  const { battle, foes, hit, effects } = encounter()
  hit('frost')
  foes[0].hp = 1
  hit('bolt')
  assert.equal(battle.brand, null)
  assert.equal(effects.find((e) => e.type === 'bolt').wand, 'moon')
  battle.reset()
  hit('frost')
  assert.ok(battle.brand)
  battle.reset()
  assert.equal(battle.brand, null)
  assert.equal(battle.brandTime, 0)
})

test('attack warnings outrank a lunar mark and describe each kind of dodge in both languages', () => {
  const { battle, p, foes, hit } = encounter()
  hit('frost')
  assert.equal(combatHint(battle, foes[0], false), 'brand')
  assert.equal(combatHint(battle, foes[0], true), 'warn')
  for (const [region, key] of [
    ['storm', 'pulseWarn'],
    ['crown', 'dashWarn'],
    ['briar', 'claws'],
  ]) {
    const enemy = battle.wildlife.find((e) => e.gate.id === region)
    enemy.charge = 0.5
    battle.brand = enemy
    assert.equal(combatHint(battle, enemy, false), key)
    assert.ok(labels[key][0] && labels[key][1])
    enemy.charge = 0
    enemy.lunge = 1
    assert.equal(combatHint(battle, enemy, false), key === 'dashWarn' ? key : 'brand')
    enemy.struck = true
    assert.equal(combatHint(battle, enemy, false), 'brand')
  }
  assert.ok(battle.cast('ward', p))
  assert.equal(combatHint(battle, foes[0], true), 'veilActive')
  assert.ok(labels.veilActive[0] && labels.veilActive[1])
})

test('a nearer hunter cannot mask a second beast that is about to strike', () => {
  const battle = combat(obstacles([]), readJournal(null, 'zh'))
  const first = battle.wildlife.find((e) => e.gate.id === 'briar')
  const other = battle.wildlife.find((e) => e !== first && e.gate.id === 'briar')
  const p = { ...newPilot(), x: first.x, z: first.z + 1.5, y: first.floor }
  Object.assign(first, { hunting: true, timer: 1 })
  Object.assign(other, first, { z: first.z - 1, charge: 0.65 })
  battle.update(p, 0)
  assert.equal(battle.hunter, other)
  first.charge = 0.85
  battle.update(p, 0)
  assert.equal(battle.hunter, first)
})
