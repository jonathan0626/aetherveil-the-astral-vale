import { test } from 'node:test'
import assert from 'node:assert/strict'
import { combat } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { gates, newPilot, obstacles, surface, travel } from '../src/realm/valley.js'
import { species } from '../src/realm/wildlife.js'

function arena() {
  const events = []
  const p = newPilot()
  const battle = combat(
    obstacles([]),
    readJournal(null, 'en'),
    undefined,
    undefined,
    () => 0,
    (event, enemy) => events.push({ event, enemy }),
  )
  function advance(seconds, fps = 60) {
    const frames = Math.ceil(seconds * fps)
    for (let i = 0; i < frames; i++) battle.update(p, seconds / frames)
  }
  const heard = (e) => events.filter(({ enemy }) => enemy === e).map(({ event }) => event)
  return { p, battle, events, advance, heard }
}

function patrol(id, range, height = 0) {
  const scene = arena()
  const { battle, p } = scene
  const enemy = battle.wildlife.find((e) => e.species === id)
  p.x = enemy.x
  p.z = enemy.z + range
  p.y = height ? enemy.floor + height : surface(p.x, p.z)
  p.yaw = 0
  p.pitch = Math.atan2(enemy.y - p.y - 1.68, range)
  battle.update(p, 0)
  return { ...scene, enemy }
}

test('each gate announces one guard, then one tell per volley and one sound per release', () => {
  for (const gate of gates) {
    const { battle, p, events, advance, heard } = arena()
    travel(p, gate)
    battle.update(p, 0)
    const guards = battle.enemies.filter((e) => e.gate === gate)
    assert.equal(events.length, 1)
    assert.equal(events[0].enemy, guards[0])
    // Align the guards to exercise a simultaneous chorus and the shorter
    // follow-up interval without reaching another full attack cycle.
    for (const e of guards) e.timer = 1.2
    advance(1.9, 10)
    for (const [i, e] of guards.entries()) {
      const expected = i === 0 ? ['aggro'] : []
      expected.push('windup', 'attack')
      if (gate.id === 'frost') expected.push('attack')
      assert.deepEqual(heard(e), expected, gate.id + ' ' + i)
    }
  }
})

test('patrol tells and attacks occur once per action, including leaps, waves and sting fans', () => {
  for (const id of Object.keys(species)) {
    const distance = species[id].reach ? species[id].reach - 1 : 2
    const { enemy, advance, heard } = patrol(id, distance)
    assert.deepEqual(heard(enemy), ['aggro', 'windup'], id)
    advance(enemy.kind.tell + 0.03)
    assert.deepEqual(heard(enemy), ['aggro', 'windup', 'attack'], id)
    advance(0.82)
    assert.deepEqual(heard(enemy), ['aggro', 'windup', 'attack'], id)
  }
})

test('interrupted countershots stay quiet and repeated hits do not restart pursuit', () => {
  for (const interrupt of [true, false]) {
    const { p, battle, enemy, advance, heard } = patrol('briar', 6, 6)
    assert.deepEqual(heard(enemy), [])
    battle.cast('bolt', p, true)
    advance(0.4)
    assert.deepEqual(heard(enemy), ['aggro', 'hurt', 'windup'])
    if (interrupt) battle.cast('frost', p, true)
    advance(0.6)
    assert.deepEqual(heard(enemy), ['aggro', 'hurt', 'windup', interrupt ? 'hurt' : 'attack'])
  }
})

test('rage and killing blows replace the ordinary hit voice on the affected target', () => {
  const { p, battle, heard } = arena()
  travel(p, gates[0])
  battle.update(p, 0)
  const boss = battle.enemies[2]
  p.yaw = Math.atan2(boss.x - p.x, p.z - boss.z)
  p.pitch = Math.atan2(boss.y - p.y - 1.68, Math.hypot(boss.x - p.x, boss.z - p.z))
  boss.hp = boss.maxHp / 2 + 12
  battle.cast('bolt', p, true)
  assert.deepEqual(heard(boss), ['enrage'])
  for (const guard of battle.enemies.slice(0, 3)) guard.hp = 1
  battle.cast('arc', p, true)
  assert.deepEqual(heard(boss), ['enrage', 'death'])
  assert.deepEqual(heard(battle.enemies[0]), ['aggro', 'death'])
  assert.deepEqual(heard(battle.enemies[1]), ['death'])
})
