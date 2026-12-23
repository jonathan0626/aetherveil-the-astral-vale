import assert from 'node:assert/strict'
import test from 'node:test'
import { nextAttack } from '../src/realm/attacks.js'
import { combat, delays, spellPower } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { gates, newPilot, obstacles, travel } from '../src/realm/valley.js'

const rates = [12, 20, 60, 120]
function arena(id = 'mirror') {
  const p = newPilot()
  const launches = []
  const battle = combat(obstacles([]), readJournal(null, 'en'), (kind) => {
    if (kind === 'launch') launches.push(battle.time)
  })
  const gate = gates.find((g) => g.id === id)
  travel(p, gate)
  const guard = battle.enemies.find((e) => e.gate === gate)
  for (const e of battle.enemies) e.alive = e === guard
  battle.update(p, 0)
  return { p, battle, guard, launches }
}

test('frost follow-ups retain the original cadence over a long fight', () => {
  for (const fps of rates) {
    const { battle, p, guard, launches } = arena('frost')
    const first = guard.timer
    const interval = nextAttack(guard) + 0.62
    battle.ward = 31
    for (let i = 0; i < fps * 30; i++) battle.update(p, 1 / fps)
    assert.equal(launches.length, 16)
    for (const [i, launch] of launches.entries()) {
      const due = first + Math.floor(i / 2) * interval + (i % 2) * 0.62
      assert.ok(launch >= due - 1e-8 && launch <= due + 1 / 60, fps + ' fps at shot ' + i)
    }
  }
})

test('only time after the launch deadline contributes to a new projectile’s flight', () => {
  for (const fps of rates) {
    const { battle, p, guard } = arena('storm')
    const dt = 1 / fps
    guard.timer = dt - 0.002
    battle.update(p, dt)
    const orb = battle.orbs.find((o) => o.alive)
    for (const axis of ['x', 'y', 'z'])
      assert.ok(Math.abs(orb[axis] - guard[axis] - orb['v' + axis] * 0.002) < 1e-8)
    assert.ok(Math.abs(guard.timer - nextAttack(guard) + 0.002) < 1e-8)
  }
})

test('a sideways roll travels the same distance at low and high frame rates', () => {
  const distances = rates.map((fps) => {
    const { battle, p } = arena()
    const start = p.x
    assert.ok(battle.dodge(p, { right: 1 }))
    for (let i = 0; i < fps / 2; i++) {
      battle.steer(p, {}, 1 / fps)
      battle.update(p, 1 / fps)
    }
    assert.equal(battle.roll, 0)
    assert.equal(battle.immune, 0)
    assert.ok(p.x - start > 7)
    return p.x - start
  })
  assert.ok(Math.max(...distances) - Math.min(...distances) < 0.01)
})

test('projectile contact determines whether a dodge or perfect ward succeeds', () => {
  for (const fps of rates) {
    for (const [ward, time, protectedAtContact] of [
      [false, 0.327, true],
      [false, 0.353, false],
      [true, 0.369, true],
      [true, 0.394, false],
    ]) {
      const { battle, guard, p } = arena()
      // Keep the player still to separate immunity timing from movement.
      // Measure to the leading edge of the ward or body, not its centre.
      if (ward) battle.cast('ward', p)
      else battle.dodge(p)
      Object.assign(battle.orbs[0], {
        alive: true,
        source: guard,
        x: p.x,
        y: p.y + 1.2,
        z: p.z - (ward ? 2.5 : 0.97) - time * 10,
        vx: 0,
        vy: 0,
        vz: 10,
        ax: 0,
        az: 0,
        life: 1,
        damage: 18,
      })
      for (let i = 0; i < fps / 2; i++) battle.update(p, 1 / fps)
      assert.equal(battle.hp, ward || protectedAtContact ? 100 : 82)
      assert.equal(guard.maxHp - guard.hp, ward && protectedAtContact ? spellPower.counter : 0)
    }
  }
})

test('a spell can be cast on the exact frame its cooldown expires', () => {
  for (const fps of rates) {
    const { battle, p } = arena()
    assert.ok(battle.cast('frost', p))
    for (let i = 1; i < delays.frost * fps; i++) battle.update(p, 1 / fps)
    assert.equal(battle.cast('frost', p), false)
    battle.update(p, 1 / fps)
    assert.equal(battle.cooldown.frost, 0)
    assert.ok(battle.cast('frost', p))
  }
})
