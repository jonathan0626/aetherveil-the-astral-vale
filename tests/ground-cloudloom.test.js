import assert from 'node:assert/strict'
import test from 'node:test'
import { combat } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { cloudloom, newPilot, obstacles, surface } from '../src/realm/valley.js'
import {
  advanceBeast, createWildlife, isArmored, isLoomWard, loomMeal, provoke, territories,
} from '../src/realm/wildlife.js'

const world = obstacles([])
const silent = () => assert.fail('non-combatants must not scan, fire or strike')
const idles = [['plume', 11, 'peck'], ['pangolin', 21, 'dig']]

test('the two tower wards follow separate shifts, approach on foot and never enter combat', () => {
  const crew = createWildlife().filter(isLoomWard)
  assert.equal(crew.length, 2)
  assert.ok(!territories.some((home) => home.habitat === 'loom'))
  assert.equal(loomMeal('iri', 5 + 12 / 60), true)
  assert.equal(loomMeal('iri', 18 + 24 / 60), false)
  assert.equal(loomMeal('iri', 19 + 18 / 60), false)
  assert.equal(loomMeal('kestrel', 16.75), true)
  assert.equal(loomMeal('kestrel', 23.75), true)
  assert.equal(loomMeal('kestrel', 0.75), true)
  assert.equal(loomMeal('kestrel', 8.75), false)
  assert.equal(loomMeal('unknown', 16.75), false)
  for (const [id, hour, activity] of idles) {
    const e = crew.find((a) => a.species === id)
    const bird = id === 'plume', start = bird ? 12 : 45, end = bird ? 24 : 55
    const goal = cloudloom.z + (bird ? 5.8 : 4.7)
    const player = { x: e.x, y: e.floor, z: goal }
    provoke(e, silent)
    // Approach from the far end of the ordinary route and walk back after the meal.
    e.z += e.home.dz
    for (let tick = -5 * 30; tick <= 30 * (end - start + 4); tick++) {
      const previous = e.z
      const minute = start + tick / 30
      advanceBeast(e, world, player, player, minute, 1 / 30, false,
        silent, silent, silent, silent, hour + minute / 60)
      assert.ok(Math.abs(e.z - previous) <= 2.13 / 30)
      assert.ok(!e.hunting && !e.charge && !e.lunge && e.hp === e.maxHp)
      if (minute >= start && minute < end) {
        assert.equal(e.activity, activity)
        assert.ok(Math.abs(e.z - goal) <= 0.24)
      }
    }
    assert.ok(e.z > goal + 3)
  }
})

test('a ward standing in the spell path cannot be targeted or hit by an area cast', () => {
  for (const [id] of idles) {
    const p = newPilot(), battle = combat(world, readJournal(null, 'en'))
    const e = battle.wildlife.find((a) => a.species === id && isLoomWard(a))
    Object.assign(p, { x: e.x, y: e.floor, z: e.z + 4, pitch: Math.atan2(e.y - e.floor - 1.68, 4), yaw: 0 })
    battle.update(p, 0)
    assert.equal(battle.focus, null)
    battle.cast('bolt', p, true)
    assert.equal(battle.cast('pulse', p, true), true)
    assert.ok(!e.hunting && e.hp === e.maxHp)
  }
})

test('day birds trade calls and night diggers take turns on the same bounded feeding trails', () => {
  for (const [id, hour, behavior] of idles) {
    for (const awake of [true, false]) {
      const all = createWildlife()
      const pair = all.filter((e) => e.species === id && !isLoomWard(e))
      assert.equal(pair.length, 2)
      const p = { x: pair[0].x, y: pair[0].floor, z: pair[0].z - 31 }
      const called = new Set(), feeding = new Set(), sleeping = new Set()
      const hear = (name, e) => { if (name === 'call') called.add(e) }
      for (let tick = 0; tick < 52 * 20; tick++) {
        for (const e of pair) {
          advanceBeast(e, world, p, p, tick / 20, 1 / 20, false,
            silent, silent, silent, hear, awake ? hour : (hour + 12) % 24, all[e.neighbour])
          assert.ok(Math.hypot(e.x - e.home.x, e.z - e.home.z) < 5)
          if (e.activity === behavior && e.lower > 0.74) feeding.add(e)
          if (e.activity === 'rest') sleeping.add(e)
        }
        assert.ok(!pair.every((e) => e.activity === behavior))
      }
      assert.equal(called.size, awake && id === 'plume' ? 2 : 0)
      assert.equal(feeding.size, awake ? 2 : 0)
      assert.equal(sleeping.size, awake ? 0 : 2)
    }
  }
})

test('hunters alternate warnings and use their own attack even on sloped ground', () => {
  for (const [id, hour] of idles) {
    const all = createWildlife()
    const pair = all.filter((e) => e.species === id && !isLoomWard(e))
    const x = (pair[0].x + pair[1].x) / 2, z = (pair[0].z + pair[1].z) / 2 - 4
    const p = { x, y: surface(x, z), z }, eye = { ...p, y: p.y + 1.68 }
    const strikes = new Set()
    const volley = (e, target, fan) => {
      assert.equal(id, 'plume')
      assert.equal(fan, true)
      assert.equal(e.kind.fan.length, 3)
      strikes.add(e)
    }
    for (let tick = 0; tick < 6 * 30; tick++) {
      for (const e of pair) {
        advanceBeast(e, world, p, eye, tick / 30, 1 / 30, false, () => false,
          () => {}, volley, undefined, hour, all[e.neighbour])
        if (e.lunge && id === 'pangolin') {
          assert.ok(isArmored(e))
          strikes.add(e)
        }
      }
      assert.ok(!pair.every((e) => e.charge || e.lunge))
    }
    assert.equal(strikes.size, 2)
    for (const e of pair) assert.ok(Math.hypot(e.x - e.home.x, e.z - e.home.z) > 1)
  }
})
