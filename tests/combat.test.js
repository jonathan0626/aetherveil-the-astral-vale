import { test } from 'node:test'
import assert from 'node:assert/strict'
import { combat, delays } from '../src/realm/combat.js'
import { nextAttack, orbCapacity } from '../src/realm/attacks.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { gates, home, newPilot, obstacles, surface, travel } from '../src/realm/valley.js'

function encounter(gate = gates[0], world = obstacles([]), random) {
  const p = newPilot()
  const settings = readJournal(null, 'en')
  const signals = []
  const effects = []
  const battle = combat(
    world,
    settings,
    (kind) => signals.push(kind),
    (effect) => effects.push(effect),
    random,
  )
  travel(p, gate)
  battle.update(p, 0)
  const guards = battle.enemies.filter((e) => e.gate === gate)
  function advance(seconds) {
    const frames = Math.ceil(seconds * 60)
    for (let i = 0; i < frames; i++) battle.update(p, seconds / frames)
  }
  return { p, battle, settings, signals, effects, guards, advance }
}

function aimAt(p, e) {
  p.yaw = Math.atan2(e.x - p.x, p.z - e.z)
  p.pitch = Math.atan2(e.y - p.y - 1.68, Math.hypot(e.x - p.x, e.z - p.z))
}

test('all gate landings acquire a guardian, fire once per cooldown and reward aiming', () => {
  for (const gate of gates) {
    const {
      p,
      battle,
      guards: [first],
      signals,
      effects,
      advance,
    } = encounter(gate)
    assert.equal(battle.active, gate)
    assert.equal(battle.focus, first)
    assert.ok(battle.cast('bolt', p))
    assert.equal(first.hp, first.maxHp - 9)
    assert.equal(effects[0].hit, true)
    assert.equal(battle.cooldown.bolt, delays.bolt)
    advance(delays.bolt - 0.01)
    assert.equal(battle.cast('bolt', p), false)
    assert.equal(effects.length, 1)
    advance(0.02)
    assert.ok(battle.cast('bolt', p, true))
    assert.equal(first.hp, first.maxHp - 9 - 12)
    assert.deepEqual(signals, ['engage', 'bolt', 'impact', 'bolt', 'impact'])
  }
})

test('each gate increases the damage and staying power of both guards and bosses', () => {
  assert.equal(delays.bolt, 0.34)
  const guardHp = [152, 190, 234, 284, 340, 402, 470]
  const bossHp = [448, 548, 664, 796, 944, 1108, 1288]
  for (const gate of gates) {
    const { p, battle, guards } = encounter(gate)
    const level = gate.rank - 1
    assert.deepEqual(
      guards.map((e) => e.maxHp),
      [guardHp[level], guardHp[level], bossHp[level]],
    )
    for (const e of guards) e.timer = 0
    battle.update(p, 0)
    for (const e of guards) {
      const projectile = battle.orbs.find((o) => o.alive && o.source === e)
      assert.equal(projectile.damage, (e.boss ? 28 : 18) + 2 * level)
      // Compare full recovery, independently of the ice and mirror double shots.
      e.remaining = 0
    }
    const boss = guards[2]
    const cadence = nextAttack(boss)
    assert.ok(cadence < nextAttack(guards[0]))
    boss.enraged = true
    assert.ok(nextAttack(boss) < cadence && nextAttack(boss) >= 1.62)
  }
})

test('touch aim assists a near miss without locking behind the player or beyond range', () => {
  const {
    p,
    battle,
    guards: [first],
  } = encounter()
  p.yaw = 0.12
  assert.equal(battle.findTarget(p), null)
  assert.equal(battle.findTarget(p, false, true), first)
  p.yaw = Math.PI
  assert.equal(battle.findTarget(p, false, true), null)
  p.z += 50
  aimAt(p, first)
  assert.equal(battle.findTarget(p, true, true), null)
})

test('a starting mage needs thirteen aimed hits, while max equipment still leaves a real boss fight', () => {
  const early = encounter(gates.find((g) => g.rank === 1))
  const first = early.guards[0]
  for (let i = 1; i <= 13; i++) {
    aimAt(early.p, first)
    assert.ok(early.battle.cast('bolt', early.p, true))
    assert.equal(first.alive, i < 13)
    early.advance(delays.bolt + 0.01)
  }
  assert.equal(early.signals.filter((s) => s === 'reward').length, 1)

  const { battle, guards, p, settings, advance } = encounter(gates.find((g) => g.rank === 6))
  Object.assign(settings.progress, { xp: 4940, owned: ['ember'], crest: 'ember' })
  settings.progress.ranks.wand = 5
  settings.gear.wand = 'moon'
  settings.friends.add('lumen')
  battle.power = 25
  const boss = guards[2]
  for (const kind of ['bolt', 'frost', 'arc']) {
    aimAt(p, boss)
    assert.ok(battle.cast(kind, p, true))
    advance(0.05)
  }
  // +110% to spell power. The drake contributes a flat 12 on hit three.
  assert.equal(boss.maxHp - boss.hp, 25 + 46 + 120 + 12)
  assert.ok(boss.hp > boss.maxHp * 0.7)
  assert.ok(guards[0].hp > 0 && guards[1].hp > 0)
})

test('shattering a boss keeps its next wind-up safe from repeated owl freezes', () => {
  const { battle, guards, p, settings, advance } = encounter()
  const boss = guards[2]
  settings.friends.add('owl')
  settings.roster.selected = 'owl'
  aimAt(p, boss)
  assert.ok(battle.cast('frost', p))
  assert.equal(boss.frozen, 3)
  advance(0.1)
  assert.ok(battle.cast('arc', p))
  assert.equal(boss.frozen, 0)
  advance(1)
  const timer = boss.timer
  assert.ok(boss.charge > 0)
  aimAt(p, boss)
  assert.ok(battle.cast('bolt', p))
  assert.equal(battle.charge, 0)
  assert.equal(boss.frozen, 0)
  assert.equal(boss.timer, timer)
  advance(5)
  aimAt(p, boss)
  assert.ok(battle.cast('frost', p))
  assert.equal(boss.frozen, 3)
  battle.reset()
  assert.equal(boss.freezeReady, 0)
})

test('fast travel suspends guardian attacks during arrival protection', () => {
  const { p, battle, signals, advance } = encounter()
  battle.reset()
  travel(p, gates[1])
  battle.update(p, 0)
  assert.equal(battle.active, gates[1])
  assert.ok(battle.grace > 0)
  const guard = battle.focus
  guard.timer = 0
  advance(battle.grace - 0.02)
  assert.ok(!signals.includes('launch'))
  advance(0.04)
  assert.ok(signals.includes('launch'))
  assert.equal(battle.grace, 0)
})

test('arrival protection ends on the first damaging hit, not on a ward or miss', () => {
  for (const kind of ['bolt', 'frost', 'arc']) {
    const { battle, p, guards, signals, advance } = encounter()
    battle.reset()
    battle.update(p, 0)
    assert.ok(battle.cast('ward', p))
    p.yaw = Math.PI
    assert.ok(battle.cast('bolt', p))
    advance(0.4)
    assert.ok(battle.grace > 2)
    aimAt(p, guards[0])
    guards[1].timer = 0.01
    assert.ok(battle.cast(kind, p, true))
    assert.equal(battle.grace, 0)
    advance(0.1)
    assert.ok(signals.includes('launch'))
  }
})

test('frost interrupts a charged shot, pins the guardian and expires before its next wind-up', () => {
  const {
    p,
    battle,
    guards: [first],
    advance,
  } = encounter()
  first.timer = 0.1
  advance(0.05)
  assert.ok(first.charge > 0.8)
  const position = [first.x, first.y, first.z]
  assert.ok(battle.cast('frost', p))
  assert.equal(first.frozen, 3)
  assert.equal(first.charge, 0)
  assert.equal(first.hp, first.maxHp - 22)
  advance(2.95)
  assert.deepEqual([first.x, first.y, first.z], position)
  advance(0.1)
  assert.equal(first.frozen, 0)
  assert.ok(first.timer > 0)
  assert.equal(battle.cast('frost', p), false)
  advance(delays.frost - 3)
  aimAt(p, first)
  assert.ok(battle.cast('frost', p))
})

test('arc jumps only between visible guardians of the same gate', () => {
  const { p, battle, guards, effects } = encounter()
  const outsider = battle.enemies.find((e) => e.gate !== battle.active)
  Object.assign(outsider, guards[1].home)
  assert.ok(battle.cast('arc', p))
  assert.deepEqual(
    guards.map((e) => e.maxHp - e.hp),
    [32, 22, 22],
  )
  assert.equal(outsider.hp, outsider.maxHp)
  assert.equal(effects.length, 3)
  assert.equal(effects[1].from, guards[0])
  assert.equal(effects[2].from, guards[1])
  const gate = gates[0]
  const wall = { x: gate.x + 3, z: gate.z - 20, w: 0.1, d: 14, bottom: 0, top: 10 }
  const covered = encounter(gate, obstacles([], [wall]))
  assert.ok(covered.battle.cast('arc', covered.p))
  assert.deepEqual(
    covered.guards.map((e) => e.maxHp - e.hp),
    [32, 0, 22],
  )
})

test('a narrow post midway to a guardian intercepts a bolt before it deals damage', () => {
  for (const g of gates) {
    const post = { x: g.x, z: g.z - 8, r: 0.045, top: g.y + 7 }
    const { battle, p, guards, effects } = encounter(g, obstacles([post]))
    assert.equal(battle.focus, null)
    assert.ok(battle.cast('bolt', p))
    assert.equal(effects[0].hit, false)
    assert.ok(Math.abs(effects[0].to.z - post.z) < 0.15)
    assert.equal(guards[0].hp, guards[0].maxHp)
  }
})

test('a bolt fits beneath a raised lintel but cannot pass through a lowered one', () => {
  for (const g of gates) {
    for (const raised of [true, false]) {
      const beam = {
        x: g.x,
        z: g.z - 8,
        w: 4,
        d: 1,
        bottom: g.y + (raised ? 3 : 2),
        top: g.y + 4,
      }
      const { battle, p, guards, effects } = encounter(g, obstacles([], [beam]))
      assert.ok(battle.cast('bolt', p))
      assert.equal(effects[0].hit, raised)
      assert.equal(guards[0].hp, guards[0].maxHp - (raised ? 9 : 0))
    }
  }
})

test('ward intercepts a live projectile but expires before its cooldown', () => {
  const {
    p,
    battle,
    guards: [first],
    advance,
    signals,
  } = encounter()
  first.timer = 0
  advance(0.4)
  assert.ok(battle.orbs.some((o) => o.alive))
  assert.ok(battle.cast('ward', p))
  advance(2.2)
  assert.ok(signals.includes('block'))
  assert.equal(battle.hp, 100)
  assert.equal(battle.ward, 0)
  assert.equal(battle.cast('ward', p), false)
  advance(2.8)
  assert.ok(signals.includes('hurt'))
  assert.ok(battle.hp < 100)
})

test('a lethal hit signals defeat and the home transfer restores both sides without a win', () => {
  const {
    p,
    battle,
    guards: [first],
    advance,
    signals,
    settings,
  } = encounter()
  assert.ok(battle.cast('bolt', p))
  battle.hp = 1
  first.timer = 0
  advance(2.1)
  assert.equal(battle.hp, 0)
  assert.equal(signals.at(-1), 'defeat')
  // The transfer handler resets the battle before moving the player home.
  battle.reset()
  travel(p, home)
  battle.update(p, 0)
  assert.equal(battle.hp, 100)
  assert.equal(battle.active, null)
  assert.equal(battle.focus, null)
  assert.ok(battle.enemies.every((e) => e.alive && e.hp === e.maxHp))
  assert.ok(!battle.orbs.some((o) => o.alive))
  assert.equal(settings.victories.size, 0)
})

test('a roll keeps its world direction during a camera turn and cannot clip through cover', () => {
  for (const side of [-1, 1]) {
    for (const covered of [false, true]) {
      const g = gates[0]
      const post = { x: g.x + side * 3, z: g.z, r: 0.4, top: 8 }
      const { p, battle } = encounter(g, obstacles(covered ? [post] : []))
      const input = { right: side }
      assert.ok(battle.dodge(p, input))
      assert.ok(battle.immune > 0)
      assert.equal(battle.cast('bolt', p), false)
      p.yaw = Math.PI
      for (let i = 0; i < 21; i++) {
        battle.steer(p, {}, 0.02)
        battle.update(p, 0.02)
      }
      const walked = side * (p.x - g.x)
      assert.ok(covered ? walked > 2 && walked < 2.3 : walked > 5)
      assert.ok(Math.abs(p.z - g.z) < 0.01)
      assert.equal(battle.roll, 0)
      assert.equal(battle.immune, 0)
      assert.equal(battle.dodge(p, input), false)
    }
  }
})

test('the last guardian clears live shots and saves only known gate victories', () => {
  const { p, battle, guards, advance, signals, settings } = encounter()
  guards[0].timer = 0
  advance(0.05)
  assert.ok(battle.orbs.some((o) => o.alive))
  for (const e of guards) {
    assert.equal(settings.victories.size, 0)
    e.hp = 1
    aimAt(p, e)
    assert.ok(battle.cast('bolt', p, true))
    assert.equal(e.alive, false)
    advance(delays.bolt + 0.01)
  }
  assert.equal(signals.at(-1), 'victory')
  assert.ok(!battle.orbs.some((o) => o.alive))
  assert.ok(battle.won > 0)
  assert.deepEqual([...settings.victories], [gates[0].id])
  const storage = new Map()
  settings.victories.add('unknown-gate')
  assert.ok(saveJournal({ setItem: storage.set.bind(storage) }, settings))
  const loaded = readJournal({ getItem: storage.get.bind(storage) }, 'en')
  assert.deepEqual([...loaded.victories], [gates[0].id])
})

test('each region has a distinct opening attack and uses the regional rank', () => {
  const counts = { mirror: 1, ember: 3, crown: 2, briar: 5, frost: 1, storm: 1, gale: 2 }
  for (const g of gates) {
    const { battle, guards, p, advance } = encounter(g)
    const [first] = guards
    assert.deepEqual(
      guards.map((e) => e.boss),
      [false, false, true],
    )
    assert.ok(guards.every((e) => e.level === g.rank - 1))
    p.vx = 5
    first.timer = 0
    battle.update(p, 0)
    const shots = battle.orbs.filter((o) => o.alive)
    assert.equal(shots.length, counts[g.id], g.id)
    assert.ok(shots.every((o) => o.hue === g.hue))
    if (g.id === 'mirror') assert.equal(shots[0].vx, 0)
    if (g.id === 'storm') assert.ok(shots[0].vx > 0)
    if (g.id === 'frost') assert.equal(first.remaining, 1)
    if (g.id === 'briar') assert.ok(shots.some((o) => o.vy > 0))
    if (g.id === 'ember') assert.ok(shots[1].vx * shots[2].vx < 0)
    if (g.id === 'crown') {
      assert.ok(shots[0].ax * shots[1].ax < 0)
      advance(0.45)
      assert.ok(Math.abs(shots[0].x - shots[1].x) > 2)
      advance(0.9)
      assert.ok(battle.hp < 100, 'the two arcs converge back on the player')
    }
  }
})

test('bosses enrage once, telegraph a wider volley, and reset on departure', () => {
  for (const gate of gates) {
    const { battle, guards, signals, advance, p } = encounter(gate)
    const boss = guards[2]
    const expected = { mirror: 3, ember: 7, crown: 6, briar: 9, frost: 3, storm: 5, gale: 6 }
    boss.hp = boss.maxHp / 2 + 12
    aimAt(p, boss)
    assert.ok(battle.cast('bolt', p, true))
    assert.equal(boss.enraged, true)
    advance(1)
    assert.ok(boss.charge > 0.8)
    assert.ok(!signals.includes('launch'))
    aimAt(p, boss)
    battle.cast('bolt', p, true)
    advance(0.17)
    assert.equal(signals.filter((k) => k === 'enrage').length, 1)
    assert.equal(battle.orbs.filter((o) => o.alive).length, expected[gate.id], gate.id)
    battle.reset()
    assert.ok(!boss.enraged && !boss.remaining)
    assert.ok(!battle.orbs.some((o) => o.alive))
  }
})

test('freezing a wolf cancels its pending follow-up', () => {
  const {
    p,
    battle,
    guards: [wolf],
    advance,
    signals,
  } = encounter(gates.find((g) => g.id === 'frost'))
  wolf.timer = 0
  advance(0.1)
  assert.equal(wolf.remaining, 1)
  aimAt(p, wolf)
  battle.cast('frost', p)
  assert.equal(wolf.remaining, 0)
  advance(1)
  assert.equal(signals.filter((k) => k === 'launch').length, 1)
})

test('a chained kill rewards each defeated target exactly once before victory', () => {
  const { p, battle, guards, signals, settings } = encounter(gates[0], obstacles([]), () => 0)
  for (const e of guards) e.hp = 1
  battle.cast('arc', p)
  assert.deepEqual(signals.slice(3), ['reward', 'break', 'reward', 'break', 'reward', 'victory'])
  assert.equal(settings.progress.xp, 88)
  assert.deepEqual(settings.progress.owned, [gates[0].id])
  battle.cast('bolt', p)
  battle.reset()
  assert.equal(settings.progress.xp, 88)
})

test('sustained combat reuses a fixed pool, leaves other regions asleep and respects terrain', () => {
  const { battle, guards, p } = encounter(gates.find((g) => g.id === 'briar'))
  const pool = battle.orbs.slice()
  assert.equal(pool.length, orbCapacity)
  p.y -= 9
  for (let frame = 0; frame < 120; frame++) {
    if (frame === 20) p.y += 9
    for (const e of guards) e.timer = 0
    battle.ward = 1
    battle.update(p, 1 / 30)
    assert.ok(guards.every((e) => e.y >= surface(e.x, e.z) + 2.2))
    assert.ok(battle.orbs.every((o, i) => o === pool[i]))
  }
  for (const e of battle.enemies.filter((e) => e.gate !== battle.active)) {
    assert.deepEqual([e.x, e.y, e.z], [e.home.x, e.home.y, e.home.z])
  }
})

test('guards follow past the old arena while the player stays within their reach', () => {
  for (const fps of [10, 60, 120]) {
    const { battle, guards, p, signals } = encounter()
    battle.ward = 30
    for (let i = 0; i < fps * 12; i++) {
      p.z += 4.1 / fps
      p.y = surface(p.x, p.z)
      battle.update(p, 1 / fps)
    }
    assert.ok(p.z - gates[0].z + 12 > 60)
    assert.equal(battle.active, gates[0])
    assert.ok(guards.every((e) => e.z - e.home.z > 26))
    assert.ok(signals.includes('launch'))
    assert.equal(signals.filter((k) => k === 'engage').length, 1)
    assert.ok(!signals.includes('escape'))
  }
})

test('a guardian withdraws alone without a free gate clear or resetting the other two', () => {
  const { battle, guards, p, signals, settings } = encounter()
  const [first, second, boss] = guards
  first.hp = 42
  first.x = first.home.x + 68.1
  first.charge = 0.99
  first.timer = 0.001
  first.remaining = 1
  second.hp = 27
  const x = first.x
  battle.update(p, 0.04)
  assert.ok(first.returning)
  assert.equal(first.charge, 0)
  assert.equal(first.remaining, 0)
  assert.equal(second.hp, 27)
  assert.equal(battle.active, gates[0])
  assert.ok(!signals.includes('launch'))
  battle.update(p, 0.04)
  assert.ok(first.x < x && first.x > first.home.x)
  second.alive = boss.alive = false
  battle.update(p, 0.04)
  assert.equal(battle.active, null)
  assert.equal(battle.won, 0)
  assert.equal(settings.victories.size, 0)
  assert.equal(first.hp, 42)
  assert.equal(signals.filter((k) => k === 'escape').length, 1)
})

test('a brief separation is reversible and a sustained escape preserves cooldowns, damage and kills', () => {
  const { battle, guards, p, signals, advance } = encounter()
  const [first, second] = guards
  const origin = p.x
  p.x += 87
  advance(1.6)
  assert.equal(battle.active, gates[0])
  p.x = origin
  advance(0.14)
  assert.equal(first.lost, 0)
  p.x += 105
  battle.hp = 52
  first.hp = 58
  second.alive = false
  battle.cooldown.arc = 4.9
  advance(3.1)
  assert.equal(battle.active, null)
  assert.equal(battle.hp, 52)
  assert.ok(battle.cooldown.arc > 1.7)
  assert.equal(second.alive, false)
  assert.ok(!battle.orbs.some((o) => o.alive))
  assert.equal(signals.filter((k) => k === 'escape').length, 1)
  advance(12)
  assert.ok(!first.returning)
  assert.equal(first.hp, 58)
  assert.equal(first.x, first.home.x)
  assert.equal(first.z, first.home.z)
  p.x = origin
  advance(0.02)
  assert.equal(battle.active, gates[0])
  assert.equal(second.alive, false)
})
