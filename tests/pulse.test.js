import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { battleArt } from '../src/realm/battle-art.js'
import { battleSpells, combat, spellPower } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { gates, newPilot, obstacles, travel } from '../src/realm/valley.js'

function encounter(posts = []) {
  const settings = readJournal(null, 'en')
  const p = newPilot()
  travel(p, gates[0])
  const signals = []
  const effects = []
  const battle = combat(
    obstacles(posts),
    settings,
    (key) => signals.push(key),
    (event) => effects.push(event),
    () => 0,
  )
  battle.update(p, 0)
  // Use a flat plane in the air to isolate range and cover from terrain.
  p.y = 30
  p.yaw = p.pitch = 0
  const guards = battle.enemies.filter((e) => e.gate === gates[0])
  function place(target, x, z, y = 0) {
    Object.assign(target, { x: p.x + x, y: p.y + 1.68 + y, z: p.z + z })
  }
  place(guards[0], 0, -6)
  place(guards[1], 0, 8)
  place(guards[2], -8, 0, 0.5)
  return { p, battle, guards, signals, effects, settings, place }
}

test('Sunburst hits a sphere in all directions once, preserves frost and has its own cooldown', () => {
  const { p, battle, guards, signals, effects, settings } = encounter()
  assert.deepEqual(Object.keys(battleSpells), ['frost', 'arc', 'pulse', 'ward'])
  assert.ok(battle.cast('frost', p))
  const frozen = guards[0].frozen
  assert.ok(frozen > 0)
  assert.ok(battle.cast('pulse', p))
  assert.equal(guards[0].frozen, frozen)
  assert.deepEqual(
    guards.map((e) => e.maxHp - e.hp),
    [22 + 36, 26, 0],
  )
  assert.deepEqual(signals.slice(-2), ['pulse', 'impact'])
  assert.equal(effects.at(-1).radius, spellPower.pulseRadius)
  assert.equal(effects.at(-1).hit, true)
  assert.equal(battle.cooldown.pulse, 7.5)
  settings.gear.wand = 'moon'
  assert.equal(battle.cast('pulse', p), false)
  assert.ok(battle.cast('ward', p))
  assert.equal(battle.cooldown.ward, 8)
  battle.reset()
  assert.equal(battle.cooldown.pulse, 0)
})

test('Moonwake uses Moonbrand once on its target but leaves the mark for Eclipse', () => {
  const { p, battle, settings, guards, effects } = encounter()
  settings.gear.wand = 'moon'
  assert.ok(battle.cast('frost', p))
  const hp = guards.map((e) => e.hp)
  assert.ok(battle.cast('pulse', p))
  assert.deepEqual(
    guards.map((e, i) => hp[i] - e.hp),
    [47, 34, 0],
  )
  assert.equal(battle.brand, guards[0])
  assert.equal(battle.brandTime, 5)
  assert.ok(battle.cast('arc', p))
  assert.equal(battle.brand, null)
  assert.ok(effects.some((e) => e.eclipse))
})

test('cover, returning guards and other territories protect against a pulse', () => {
  const gate = gates[0]
  const { p, battle, guards, signals, effects, place } = encounter([
    { x: gate.x, z: gate.z - 3, r: 0.4, top: 50 },
  ])
  guards[1].returning = true
  const outsider = battle.enemies.find((e) => e.gate !== gate)
  place(outsider, 1, 1)
  assert.ok(battle.cast('pulse', p))
  assert.equal(effects.at(-1).hit, false)
  assert.equal(signals.includes('impact'), false)
  assert.ok(battle.enemies.every((e) => e.hp === e.maxHp))
})

test('a pulse provokes a ground patrol and a lethal cast grants one reward', () => {
  const { p, battle, signals } = encounter()
  battle.reset()
  const foe = battle.wildlife[0]
  Object.assign(p, { x: foe.x + 2, y: foe.y, z: foe.z })
  assert.ok(battle.cast('pulse', p))
  assert.ok(foe.hunting && foe.hp < foe.maxHp)
  foe.hp = 1
  battle.cooldown.pulse = 0
  assert.ok(battle.cast('pulse', p))
  assert.ok(!foe.alive)
  battle.cooldown.pulse = 0
  assert.ok(battle.cast('pulse', p))
  assert.equal(signals.filter((s) => s === 'reward').length, 1)
})

test('solar spokes and lunar crests share the two bounded spell streams on both presets', () => {
  const from = { x: 0, y: 1.68, z: 0 }
  for (const low of [true, false]) {
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera()
    camera.position.copy(from)
    const art = battleArt({ scene, camera, low, tex: new T.Texture() })
    const batches = ['Spell filaments', 'Spell embers'].map((id) => scene.getObjectByName(id))
    const rays = batches[0].geometry
    const frames = []
    for (const wand of ['oak', 'moon']) {
      art.emit({
        type: 'pulse',
        from,
        to: from,
        hue: 0xffda8c,
        hit: true,
        wand,
        radius: spellPower.pulseRadius,
      })
      const tick = (dt) => art.update(dt, { enemies: [], orbs: [] }, { x: 0, y: 0, z: 0 })
      tick(0.036)
      tick(0.1)
      for (const batch of batches) {
        const { attributes, drawRange } = batch.geometry
        assert.ok(
          batch.visible && drawRange.count > 0 && drawRange.count < attributes.position.count,
        )
        for (const a of Object.values(attributes))
          assert.ok(a.array.subarray(0, drawRange.count * a.itemSize).every(Number.isFinite))
      }
      assert.equal(batches[0].geometry, rays)
      frames.push(rays.drawRange.count)
      tick(0.7)
      assert.ok(batches.every((batch) => !batch.visible))
    }
    assert.notEqual(frames[0], frames[1])
  }
})
