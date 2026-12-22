import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fireVolley } from '../src/realm/attacks.js'
import { combat } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { perfectWard } from '../src/realm/timing.js'
import { gates, isClear, newPilot, obstacles, sites, surface, travel } from '../src/realm/valley.js'
import { territories } from '../src/realm/wildlife.js'

function encounter(range = 2, world = obstacles([]), region = 'briar') {
  const settings = readJournal(null, 'en')
  const effects = [],
    signals = []
  const battle = combat(
    world,
    settings,
    (kind) => signals.push(kind),
    (e) => effects.push(e),
    () => 0,
  )
  const p = newPilot()
  const beast = battle.wildlife.find((e) => e.gate.id === region)
  function stand(dx, dz) {
    p.x = beast.x + dx
    p.z = beast.z + dz
    p.y = surface(p.x, p.z)
    p.yaw = Math.atan2(-dx, dz)
    p.pitch = Math.atan2(beast.y - p.y - 1.68, Math.hypot(dx, dz))
  }
  stand(0, range)
  battle.update(p, 0)
  function advance(seconds, fps = 60) {
    const n = Math.ceil(seconds * fps)
    for (let i = 0; i < n; i++) {
      if (battle.roll) battle.steer(p, {}, seconds / n)
      battle.update(p, seconds / n)
    }
  }
  return { battle, settings, beast, p, signals, effects, advance, stand }
}

test('new patrols follow clear trails away from arrivals, the bridge and battle gates', () => {
  for (const region of ['storm', 'crown']) {
    const { beast, battle, advance } = encounter(25, undefined, region)
    const { x, z, dx, dz } = beast.home
    for (const t of [-1, 0, 1]) {
      const a = x + t * dx,
        b = z + t * dz
      assert.ok(isClear(a, b))
      for (const s of sites) assert.ok(Math.hypot(a - s.x, b - s.z) > 22)
      for (const g of gates) assert.ok(Math.hypot(a - g.x, b - g.z + 12) > 42)
    }
    const side = beast.side
    advance(5)
    assert.equal(beast.side, -side)
    assert.equal(battle.hunter, null)
  }
})

test('the ram telegraphs a full shockwave that can be outrun, rolled or blocked by cover', () => {
  for (const response of ['behind', 'retreat', 'roll', 'cover']) {
    const world = obstacles([])
    const { battle, beast, p, effects, advance, stand } = encounter(3.8, world, 'storm')
    advance(beast.kind.tell - 0.12)
    assert.equal(battle.hp, 100)
    assert.ok(beast.charge > 0.8)
    if (response === 'behind') stand(0, -3.8)
    if (response === 'retreat') stand(0, beast.kind.radius + 0.1)
    if (response === 'roll') assert.ok(battle.dodge(p))
    if (response === 'cover') world.add({ x: beast.x, z: beast.z + 2, r: 0.3, top: beast.y + 5 })
    advance(0.6)
    assert.equal(battle.hp, response === 'behind' ? 77 : 100)
    assert.deepEqual(
      effects.filter((e) => e.type === 'cleave').map((e) => e.hit),
      [response === 'behind' || response === 'roll'],
    )
  }
})

test('the lynx locks a lane, moves through it and hits at most once even on slow frames', () => {
  for (const fps of [10, 60, 120]) {
    for (const dodge of [false, true]) {
      const { battle, beast, effects, advance, stand } = encounter(5.4, undefined, 'crown')
      const { x, z } = beast
      advance(0.6, fps)
      if (dodge) stand(2.5, 4)
      advance(0.4, fps)
      assert.equal(beast.z, z)
      assert.equal(battle.hp, 100)
      assert.ok(beast.lunge > 0)
      advance(0.4, fps)
      assert.equal(beast.x, x)
      assert.ok(Math.abs(beast.z - z - beast.kind.travel) < 0.001)
      assert.equal(battle.hp, dodge ? 100 : 78)
      assert.deepEqual(
        effects.filter((e) => e.type === 'cleave').map((e) => e.hit),
        [!dodge],
      )
    }
  }
})

test('a lynx cannot dash through a thin post, a freeze or arrival protection', () => {
  for (const stop of ['solid', 'freeze', 'grace']) {
    const world = obstacles([])
    const { battle, beast, p, advance } = encounter(5.4, world, 'crown')
    const z = beast.z
    advance(1)
    assert.ok(beast.lunge > 0)
    if (stop === 'solid') world.add({ x: beast.x, z: z + 2, r: 0.08, top: beast.y + 4 })
    if (stop === 'freeze') assert.ok(battle.cast('frost', p))
    if (stop === 'grace') battle.grace = 2
    advance(0.4, 10)
    assert.equal(battle.hp, 100)
    assert.equal(beast.lunge, 0)
    assert.ok(beast.z < z + 2)
  }
})

test('a nearby patrol turns at its endpoint, chases on sight and disengages above flight reach', () => {
  const { battle, beast, stand, p, advance, signals } = encounter(26)
  const { side } = beast
  advance(5.5)
  assert.equal(beast.side, -side)
  assert.ok(beast.stride > 0)
  assert.equal(battle.hunter, null)
  stand(0, 11)
  advance(1)
  assert.equal(battle.hunter, beast)
  assert.ok(Math.hypot(p.x - beast.x, p.z - beast.z) < 9)
  assert.equal(beast.floor, surface(beast.x, beast.z))
  assert.equal(beast.y, beast.floor + 1.05)
  assert.equal(signals.filter((s) => s === 'engage').length, 1)
  p.y += 12
  advance(0.3)
  assert.equal(battle.hunter, null)
  assert.ok(beast.returning)
  assert.equal(beast.charge, 0)
})

test('cover prevents detection and absorbs the cast before it provokes the animal', () => {
  const { x, z } = territories.find((t) => t.gate.id === 'briar')
  const wall = { x, z: z + 4, w: 12, d: 0.2, bottom: 0, top: 30 }
  const { battle, p, beast, advance, effects } = encounter(8, obstacles([], [wall]))
  assert.equal(battle.findTarget(p), beast)
  assert.equal(battle.focus, null)
  assert.ok(battle.cast('bolt', p))
  assert.equal(effects[0].hit, false)
  advance(1)
  assert.equal(beast.hp, beast.maxHp)
  assert.equal(battle.hunter, null)
})

test('an announced cleave respects armor and does not deal damage twice during recovery', () => {
  for (const armored of [false, true]) {
    const { battle, beast, advance, settings, effects } = encounter()
    if (armored) settings.gear.armor = 'aegis'
    advance(beast.kind.tell - 0.06)
    assert.ok(beast.charge > 0.85)
    assert.equal(battle.hp, 100)
    advance(0.12)
    assert.ok(beast.lunge > 0)
    advance(0.75)
    assert.equal(battle.hp, armored ? 88 : 84)
    assert.deepEqual(
      effects.filter((e) => e.type === 'cleave').map((e) => e.hit),
      [true],
    )
  }
})

test('a committed cleave can be sidestepped or rolled through', () => {
  for (const roll of [true, false]) {
    const { battle, p, beast, advance, effects, stand } = encounter()
    advance(beast.kind.tell - 0.12)
    if (roll) assert.ok(battle.dodge(p))
    else stand(2, 0)
    advance(0.18)
    const slash = effects.find((e) => e.type === 'cleave')
    // Rolling straight through the attack tests immunity while still in reach.
    assert.equal(slash.hit, roll)
    assert.equal(battle.hp, 100)
  }
})

test('a patrol survives shatter, then grants one reward after a follow-up, never a gate win', () => {
  const { battle, p, beast, advance, effects, settings, signals } = encounter()
  advance(0.6)
  assert.ok(beast.charge > 0)
  assert.ok(battle.cast('frost', p))
  advance(1)
  assert.equal(beast.charge, 0)
  assert.ok(beast.frozen > 0)
  assert.equal(battle.hp, 100)
  const remaining = beast.hp
  assert.ok(battle.cast('arc', p))
  assert.equal(beast.frozen, 0)
  assert.ok(beast.alive)
  assert.equal(battle.strike.technique, 'shatter')
  assert.equal(battle.strike.amount, 32 + 25)
  assert.equal(beast.hp, remaining - 57)
  assert.equal(effects.filter((e) => e.shatter).length, 1)
  advance(0.1)
  assert.ok(battle.cast('bolt', p, true))
  advance(0.3)
  assert.ok(battle.cast('bolt', p, true))
  assert.equal(beast.alive, false)
  advance(0.3)
  assert.equal(battle.hunter, null)
  assert.ok(battle.cast('bolt', p))
  battle.reset()
  assert.equal(signals.filter((s) => s === 'reward').length, 1)
  assert.equal(settings.progress.xp, 22)
  assert.equal(settings.progress.shard, 1)
  assert.equal(settings.victories.size, 0)
  assert.equal(battle.won, 0)
  assert.ok(!signals.includes('victory'))
})

test('a kill survives reset and respawns only after the delay and away from the player', () => {
  const { battle, beast, p, stand } = encounter()
  beast.hp = 1
  assert.ok(battle.cast('bolt', p))
  battle.reset()
  assert.equal(beast.alive, false)
  assert.ok(beast.deadUntil > battle.time)
  stand(0, 26)
  battle.update(p, 0.1)
  assert.equal(beast.alive, false)
  stand(0, 2)
  battle.time = beast.deadUntil
  battle.update(p, 0.1)
  assert.equal(beast.alive, false)
  stand(0, 26)
  battle.update(p, 0.1)
  assert.ok(beast.alive)
  assert.equal(beast.hp, beast.maxHp)
  assert.equal(beast.hunting, false)
  assert.deepEqual([beast.x, beast.z], [beast.home.x, beast.home.z])
})

test('only the opening ward window counters a melee attack, but both timings block it', () => {
  for (const inWindow of [true, false]) {
    const { battle, p, beast, effects, advance } = encounter()
    advance(beast.kind.tell - perfectWard + (inWindow ? 0.05 : -0.05))
    assert.ok(battle.cast('ward', p))
    advance(perfectWard + 0.1)
    assert.ok(effects.some((e) => e.type === 'cleave' && e.hit))
    assert.equal(battle.hp, 100)
    assert.equal(beast.maxHp - beast.hp, inWindow ? 40 : 0)
    assert.equal(effects.filter((e) => e.reflected).length, Number(inWindow))
    if (inWindow) assert.equal(battle.strike.technique, 'counter')
  }
})

test('shatter adds 25 to an arc even when the target survives the combo', () => {
  const { battle, p, advance } = encounter()
  const gate = gates.find((g) => g.id === 'mirror')
  travel(p, gate)
  battle.update(p, 0)
  const boss = battle.enemies.find((e) => e.boss && e.gate === gate)
  p.yaw = Math.atan2(boss.x - p.x, p.z - boss.z)
  p.pitch = Math.atan2(boss.y - p.y - 1.68, Math.hypot(boss.x - p.x, boss.z - p.z))
  assert.ok(battle.cast('frost', p))
  advance(0.1)
  assert.ok(battle.cast('arc', p))
  assert.equal(boss.maxHp - boss.hp, 22 + 32 + 25)
  assert.equal(boss.frozen, 0)
  assert.ok(boss.alive)
})

test('one ward intercepts simultaneous shots but reflects only once at their source', () => {
  const { battle, p, effects, advance, signals } = encounter()
  const gate = gates.find((g) => g.id === 'mirror')
  travel(p, gate)
  battle.update(p, 0)
  const source = battle.focus
  const eye = { x: p.x, y: p.y + 1.68, z: p.z }
  for (let i = 0; i < 2; i++) assert.equal(fireVolley(battle.orbs, source, eye, p), 1)
  advance(1.55)
  assert.ok(battle.cast('ward', p))
  advance(perfectWard)
  assert.equal(signals.filter((s) => s === 'block').length, 2)
  assert.equal(effects.filter((e) => e.reflected).length, 1)
  assert.equal(effects.find((e) => e.reflected).to, source)
  assert.equal(source.hp, source.maxHp - 40)
  assert.equal(battle.hp, 100)
})
