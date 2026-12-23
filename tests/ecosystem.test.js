import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { plates } from '../src/realm/bestiary.js'
import { combat } from '../src/realm/combat.js'
import { routineHint } from '../src/realm/ecosystem.js'
import { groundArt } from '../src/realm/ground-art.js'
import { readJournal } from '../src/realm/journal.js'
import { gates, newPilot, obstacles, pathDistance, skyline, surface } from '../src/realm/valley.js'

function watch(place, hour = 10) {
  const settings = readJournal(null, 'en')
  settings.hour = hour
  const p = Object.assign(newPilot(), {
    x: place.x,
    y: place.y,
    z: place.z + (place.rank ? 24 : 0),
  })
  const battle = combat(obstacles([]), settings)
  const locals = battle.wildlife.filter((e) => Math.hypot(e.x - p.x, e.z - p.z) < 39)
  function advance(seconds) {
    for (let i = 0; i < seconds * 20; i++) battle.update(p, 0.05)
  }
  return { settings, p, battle, locals, advance }
}

test('field notes cover every plate and handle night shifts across midnight', () => {
  for (const entry of plates) {
    assert.match(routineHint(entry, 12, false), /\d\d:00–\d\d:00/)
    assert.match(routineHint(entry, 12, true), /[\u4e00-\u9fff]/)
  }
  const wolf = plates.find((e) => e.tag === 'ground:frost')
  for (const h of [18, 23.99, 0, 6.99]) assert.doesNotMatch(routineHint(wolf, h, false), /At rest/)
  for (const h of [7, 17.99]) assert.match(routineHint(wolf, h, true), /休息中/)
})

test('skyline wildlife stays off the roads and does not aggro at arrivals', () => {
  for (const site of skyline) {
    const { locals, battle, advance } = watch(site)
    assert.ok(locals.length)
    for (const e of locals) {
      const { x, z, dx, dz } = e.home
      assert.equal(e.kind.elite, undefined)
      for (let k = -1; k <= 1; k += 0.125) {
        assert.ok(pathDistance(x + dx * k, z + dz * k) > 20)
        assert.ok(Math.abs(surface(x + dx * k, z + dz * k) - site.y) < 0.15)
      }
    }
    advance(10)
    assert.equal(battle.hunter, null)
    assert.equal(battle.active, null)
    assert.ok(locals.every((e) => e.stride > 0))
  }
})

test('Moonroot stags trade sentry duty with visible poses in a single batch', () => {
  const { p, locals, battle, advance } = watch(skyline.find((s) => s.id === 'moonroot'))
  const [a, b] = locals
  advance(4)
  assert.deepEqual([a.activity, b.activity], ['graze', 'watch'])
  const scene = new Group()
  const render = groundArt(scene, true)
  render(4, battle, p)
  const body = scene.getObjectByName('briar prowlers')
  assert.equal(body.count, 2)
  const pose = body.geometry.attributes.habit
  assert.ok(pose.getX(0) > 0.7 && pose.getX(1) < 0.1)
  advance(10)
  assert.deepEqual([a.activity, b.activity], ['watch', 'graze'])
  render(14, battle, p)
  assert.ok(pose.getX(1) > 0.7 && pose.getX(0) < 0.1)
})

test('a hunting wolf scatters the ram without damage or player combat', () => {
  const { locals, battle, advance } = watch(
    skyline.find((s) => s.id === 'skyport'),
    22,
  )
  const [wolf, ram] = locals
  advance(2)
  assert.equal(ram.activity, 'flee')
  assert.ok(ram.speed > 3)
  assert.ok(ram.z > ram.home.z)
  assert.equal(ram.hp, ram.maxHp)
  assert.equal(wolf.hp, wolf.maxHp)
  assert.equal(battle.hunter, null)
})

test('a resting hound still reacts on sight and releases its rest pose', () => {
  const { locals, p, battle, advance } = watch(skyline.find((s) => s.id === 'tidebell'))
  const [hound] = locals
  advance(8)
  assert.ok(hound.lower > 0.4 && hound.pause > 0)
  assert.equal(hound.activity, 'rest')
  Object.assign(p, { x: hound.x + 7, z: hound.z })
  advance(0.3)
  assert.equal(battle.hunter, hound)
  assert.equal(hound.activity, null)
  assert.equal(hound.pause + hound.lower + hound.look, 0)
})

test('a gate formation circles by day, settles at night and wakes for a fight', () => {
  const gate = gates.find((g) => g.id === 'mirror')
  const { settings, p, battle, advance } = watch(gate)
  const flock = battle.enemies.filter((e) => e.gate === gate)
  const gap = (e) => Math.hypot(e.x - e.home.x, e.z - e.home.z)
  advance(4)
  assert.ok(flock.every((e) => !e.roost && gap(e) > 1 && gap(e) < 3 && Number.isFinite(e.idleYaw)))
  settings.hour = 21
  advance(4)
  assert.ok(flock.every((e) => e.roost && gap(e) < 0.3))
  p.z = gate.z - 12
  advance(0.2)
  assert.equal(battle.active, gate)
  assert.ok(flock.every((e) => !e.roost && e.idleYaw === undefined))
})
