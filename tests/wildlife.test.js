import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fireVolley } from '../src/realm/attacks.js'
import { combat, delays } from '../src/realm/combat.js'
import { combatHint } from '../src/realm/duel.js'
import { labels } from '../src/realm/copy.js'
import { award } from '../src/realm/progression.js'
import { readJournal } from '../src/realm/journal.js'
import { perfectWard } from '../src/realm/timing.js'
import {
  frontiers,
  gates,
  isClear,
  newPilot,
  obstacles,
  radius,
  sites,
  surface,
  travel,
} from '../src/realm/valley.js'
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
  const beast = battle.wildlife.find((e) => e.species === region)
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

test('passive pursuit stays quiet between actionable combat hints', () => {
  const state = { orbs: [] }
  const flyer = { ground: false }
  const beast = { ground: true, kind: { attack: 'dash', tell: 1 } }
  for (const enemy of [flyer, beast]) {
    assert.equal(combatHint(state, enemy, false), null)
    assert.equal(combatHint(state, enemy, true), 'warn')
    assert.equal(combatHint(state, enemy, false), null)
    assert.equal(combatHint(state, { ...enemy, frozen: 1 }, false), 'chill')
  }
  assert.equal(combatHint(state, { ...beast, charge: 0.5 }, false), 'dashWarn')
})

test('each frontier has three elite patrols outside its landing area with distinct reward tables', () => {
  for (const site of frontiers) {
    const { beast, battle, settings } = encounter(6, undefined, site.species)
    const pack = battle.wildlife.filter((e) => e.species === site.species)
    assert.equal(pack.length, 3)
    assert.equal(beast.kind.hue, site.hue)
    assert.ok(beast.gate.rank >= 4 && beast.kind.health > 232)
    assert.ok(beast.kind.zh && beast.kind.en)
    const hint = combatHint(battle, beast, false)
    assert.equal(hint, beast.kind.attack + 'Warn')
    assert.ok(labels[hint].every(Boolean))
    for (const e of pack) {
      assert.equal(e.y, e.floor + e.kind.height)
      for (const t of [-1, 0, 1]) {
        const x = e.x + t * e.home.dx
        const z = e.z + t * e.home.dz
        assert.ok(Math.hypot(x, z) < radius)
        const d = Math.hypot(x - site.x, z - site.z)
        assert.ok(d > 19 && d < 46)
      }
    }
    const reward = award(settings, beast, () => 0.99)
    assert.equal(reward.coins, 18 + 3 * beast.gate.rank)
    assert.equal(reward.shard, 1)
    assert.equal(reward.id, beast.gate.id)
    assert.equal(reward.boss, false)
    assert.equal(settings.victories.size, 0)
    settings.progress.coins = 999998
    settings.progress.shard = 9999
    const capped = award(settings, beast, () => 0.99)
    assert.equal(capped.coins, 1)
    assert.equal(capped.shard, 0)
  }
})

test('the colossus wave hits only at the advancing rim and a timed jump clears it', () => {
  for (const fps of [10, 60, 120]) {
    for (const jump of [true, false]) {
      const { beast, battle, p, effects, advance } = encounter(5.6, undefined, 'colossus')
      advance(1.4, fps)
      assert.equal(battle.hp, 100)
      assert.ok(beast.lunge > 0)
      if (jump) p.vy = 6.3
      for (let i = 0; i < fps; i++) {
        battle.steer(p, {}, 1 / fps)
        battle.update(p, 1 / fps)
      }
      assert.equal(battle.hp, jump ? 100 : 58)
      assert.equal(effects.filter((e) => e.type === 'cleave').length, 1)
      assert.ok(p.onGround)
    }
  }
})

test('the armored charge commits to a long lane, then exposes the scarab to full damage', () => {
  for (const response of ['stand', 'sidestep', 'cover', 'freeze']) {
    const world = obstacles([])
    const { beast, battle, p, advance, stand } = encounter(9, world, 'scarab')
    assert.ok(battle.cast('bolt', p, true))
    assert.equal(beast.maxHp - beast.hp, 6)
    const z = beast.z
    advance(0.8)
    if (response === 'cover') world.add({ x: beast.x, z: z + 4, r: 0.08, top: beast.y + 5 })
    if (response === 'sidestep') stand(2.3, 9)
    if (response === 'freeze') assert.ok(battle.cast('frost', p))
    advance(1.15, 10)
    assert.equal(battle.hp, response === 'stand' ? 66 : 100)
    assert.equal(beast.lunge, 0)
    if (response === 'cover') assert.ok(beast.z < z + 4)
    else if (response === 'freeze') {
      assert.equal(beast.z, z)
      assert.equal(beast.maxHp - beast.hp, 28)
    } else {
      assert.ok(Math.abs(beast.z - z - 11) < 0.001)
      assert.equal(combatHint(battle, beast, false), 'chargeSpent')
      stand(0, 4)
      assert.ok(battle.cast('bolt', p, true))
      assert.equal(beast.maxHp - beast.hp, 18)
    }
  }
})

test('three stings follow the original warning lines, respect cover, and can be interrupted', () => {
  for (const response of ['stand', 'move', 'freeze', 'cover', 'ward', 'grace']) {
    const world = obstacles([])
    const { beast, battle, p, advance, signals } = encounter(10, world, 'scorpion')
    advance(0.74)
    assert.ok(!battle.orbs.some((o) => o.alive))
    if (response === 'move') p.x += 6
    if (response === 'cover') world.add({ x: beast.x, z: beast.z + 5, r: 0.3, top: beast.y + 6 })
    if (response === 'freeze') assert.ok(battle.cast('frost', p))
    if (response === 'grace') battle.grace = 3
    if (response === 'ward') assert.ok(battle.cast('ward', p))
    advance(0.31)
    const shots = battle.orbs.filter((o) => o.alive)
    const cancelled = response === 'freeze' || response === 'grace'
    assert.equal(shots.length, cancelled ? 0 : 3)
    if (!cancelled) {
      assert.ok(beast.lunge > 0)
      assert.deepEqual(
        shots.map((o) => Math.sign(o.vx)),
        [-1, 0, 1],
      )
      assert.ok(shots.every((o) => o.source === beast && o.hue === beast.kind.hue))
    }
    advance(1.3)
    assert.equal(battle.hp, response === 'stand' ? 69 : 100)
    assert.equal(signals.filter((s) => s === 'launch').length, cancelled ? 0 : 1)
    assert.ok(!battle.orbs.some((o) => o.alive))
  }
})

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
    assert.equal(battle.hp, response === 'behind' ? 71 : 100)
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
      assert.equal(battle.hp, dodge ? 100 : 73)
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
  assert.equal(battle.hunter, beast)
  advance(2.85)
  assert.equal(battle.hunter, null)
  assert.ok(beast.returning)
  assert.equal(beast.charge, 0)
})

function hover(region, height, world = obstacles([])) {
  const w = encounter(6, world, region)
  const { beast, p } = w
  Object.assign(p, { flying: true, onGround: false, y: beast.floor + height })
  p.pitch = Math.atan2(beast.y - p.y - 1.68, 6)
  return w
}

test('all patrols warn before firing at a hovering mage, even on slow frames', () => {
  for (const fps of [10, 60, 120])
    for (const id of ['briar', 'ember', 'frost', 'storm', 'crown']) {
      const { p, beast, battle, advance, signals } = hover(id, 3)
      assert.equal(battle.findTarget(p, true), beast)
      assert.ok(battle.cast('bolt', p, true))
      advance(0.6, fps)
      const o = battle.orbs.find((o) => o.alive)
      assert.equal(o.source, beast)
      assert.ok(o.windup > 0)
      assert.deepEqual([o.x, o.y, o.z], [beast.x, beast.y, beast.z])
      assert.ok(!signals.includes('launch'))
      assert.equal(battle.hp, 100)
      advance(0.8, fps)
      assert.equal(battle.hp, 100 - beast.kind.power)
      assert.equal(signals.filter((v) => v === 'launch').length, 1)
      assert.ok(!battle.orbs.some((o) => o.alive))
    }
})

test('the wild countershot commits before release and respects cover, ice, wards and retreat', () => {
  for (const action of ['move', 'cover', 'freeze', 'ward', 'retreat']) {
    const world = obstacles([])
    const { p, beast, battle, advance, signals } = hover('briar', 6, world)
    assert.ok(battle.cast('bolt', p, true))
    advance(0.4)
    assert.ok(battle.orbs.some((o) => o.alive && o.windup > 0))
    if (action === 'move') p.x += 4
    if (action === 'cover') world.add({ x: beast.x, z: beast.z + 3, r: 0.25, top: beast.y + 10 })
    if (action === 'freeze') assert.ok(battle.cast('frost', p, true))
    if (action === 'ward') assert.ok(battle.cast('ward', p))
    if (action === 'retreat') battle.grace = 3
    advance(1.52)
    assert.equal(battle.hp, 100, action)
    assert.equal(signals.includes('launch'), !['freeze', 'retreat'].includes(action), action)
    assert.ok(!battle.orbs.some((o) => o.alive), action)
  }
})

test('shattering immediately after a freeze cannot restart a cancelled shot', () => {
  const { p, battle, advance, signals } = hover('briar', 5)
  assert.ok(battle.cast('bolt', p, true))
  advance(0.4)
  assert.ok(battle.orbs.some((o) => o.alive && o.windup > 0))
  assert.ok(battle.cast('frost', p, true))
  assert.ok(battle.cast('arc', p, true))
  advance(1.42)
  assert.ok(!signals.includes('launch'))
  assert.equal(battle.hp, 100)
})

test('high flight breaks mutual targeting and repeated shots cannot prolong a chase', () => {
  const { p, beast, battle, advance } = hover('storm', 6)
  battle.grace = 2.6
  assert.ok(battle.cast('bolt', p, true))
  assert.equal(battle.grace, 0)
  p.y += 8
  p.pitch = Math.atan2(beast.y - p.y - 1.68, 6)
  const hp = beast.hp
  for (let i = 0; i < 9; i++) {
    advance(delays.bolt + 0.01)
    assert.notEqual(battle.findTarget(p, true), beast)
    assert.ok(battle.cast('bolt', p, true))
  }
  assert.equal(beast.hp, hp)
  assert.ok(!beast.hunting)
  assert.equal(battle.hunter, null)
  assert.equal(battle.hp, 100)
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
    assert.equal(battle.hp, armored ? 86 : 81)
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
  for (let i = 0; i < 5; i++) {
    assert.ok(battle.cast('bolt', p, true))
    advance(delays.bolt + 0.01)
  }
  assert.equal(beast.alive, false)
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

test('a retreating beast keeps its wounds and cancels its own strike at the edge of its territory', () => {
  for (const fps of [10, 60, 120]) {
    const { battle, beast, p, stand, advance, signals } = encounter(11)
    // The stag follows even 38 m from its own route, beyond the former limit.
    beast.x = beast.home.x - 38
    beast.floor = surface(beast.x, beast.z)
    beast.y = beast.floor + 1.05
    stand(0, 4)
    p.y = beast.floor
    advance(0.3, fps)
    assert.equal(battle.hunter, beast)
    assert.ok(beast.hunting)
    beast.x = beast.home.x - 56.1
    beast.floor = surface(beast.x, beast.z)
    beast.y = beast.floor + 1.05
    beast.hp = 32
    beast.charge = 0.999
    stand(0, 2)
    p.y = beast.floor
    advance(0.12, fps)
    assert.equal(beast.hunting, false)
    assert.ok(beast.returning)
    assert.equal(beast.charge, 0)
    assert.equal(beast.hp, 32)
    assert.equal(battle.hp, 100)
    assert.ok(!signals.includes('cleave'))
  }
})
