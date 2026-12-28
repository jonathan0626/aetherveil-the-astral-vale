import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Texture } from 'three'
import { village, sunpost, mistfen, obstacles } from '../src/realm/valley.js'
import { mistfen as makeHide } from '../src/realm/mistfen.js'
import { sunpost as makePost } from '../src/realm/sunpost.js'
import { hamlet } from '../src/realm/hamlet.js'
import { keepers } from '../src/realm/keepers.js'
import { awakeAt, streetLife, tendLamps } from '../src/realm/street-life.js'

test('Wick lights four rows at dusk and puts them out in reverse order at dawn', () => {
  const rows = new Float32Array(4)
  for (const [time, expected] of [
    [12, [0, 0, 0, 0]],
    [17.2, [1, 0, 0, 0]],
    [17.5, [1, 1, 0, 0]],
    [17.7, [1, 1, 1, 0]],
    [23, [1, 1, 1, 1]],
    [0, [1, 1, 1, 1]],
    [6.1, [1, 1, 1, 0]],
    [6.3, [1, 1, 0, 0]],
    [6.6, [1, 0, 0, 0]],
    [7, [0, 0, 0, 0]],
  ]) {
    tendLamps(time, rows)
    assert.deepEqual([...rows], expected)
  }
})

test('the postmaster works a separate shift and can reach both shelves without blocking the approach', () => {
  const life = streetLife()
  const lark = life.walkers.find((a) => a.id === 'lark')
  const { solids, lintels } = makePost(sunpost, true, new Texture(), new Texture())
  const world = obstacles(solids, lintels)
  const p = { ...sunpost, x: sunpost.x - 2.8, z: sunpost.z + 3.8, onGround: true, yaw: 0 }
  life.update(20, p, 0, world, true)
  assert.equal(life.nearby(p), lark)
  for (let i = 0; i < 1200; i++) {
    life.update(20 + i / 600, p, 0.1, world)
    assert.ok(!world.blocked(lark.x, lark.y, lark.z))
    assert.ok(lark.speed >= 0 && lark.speed < 1.65)
  }
  life.update(23, p)
  assert.equal(lark.activity, 'sleep')
  assert.equal(life.nearby(p), undefined)
  life.update(5, p)
  assert.equal(lark.activity, 'rest')
  assert.equal(lark.z, sunpost.z + 13, 'waits for the first mail on the porch')
  life.update(5.5, p)
  assert.equal(lark.activity, 'work')
  life.update(6, hero())
  assert.notEqual(life.nearby(hero()), lark)
})

test('Reed walks both banks, greets a visitor and goes off duty independently of Dawnwing', () => {
  const life = streetLife()
  const a = life.walkers.find((w) => w.id === 'reed')
  const { solids, lintels } = makeHide(mistfen, true, new Texture(), new Texture())
  const world = obstacles(solids, lintels)
  const p = { ...mistfen, x: mistfen.x - 3.25, z: mistfen.z + 4, onGround: true, yaw: 0 }
  life.update(4.99, p)
  assert.equal(life.nearby(p), undefined)
  const activities = new Set()
  for (let i = 0; i < 1200; i++) {
    life.update(6 + i / 600, p, 0.1, world)
    if (!i) {
      assert.equal(life.nearby(p), a)
      assert.ok(a.greeting > 0)
      assert.equal(a.lookX, p.x)
    }
    assert.ok(!world.blocked(a.x, a.y, a.z))
    assert.ok(a.speed >= 0 && a.speed < 1.65)
    activities.add(a.activity)
  }
  assert.deepEqual(activities, new Set(['work', 'walk', 'rest']))
  life.update(22, p)
  assert.equal(a.activity, 'sleep')
  assert.equal(life.nearby(p), undefined)
  life.update(9, sunpost)
  assert.equal(a.activity, 'sleep', 'a distant schedule does no work')
  life.update(9, p)
  assert.equal(a.z, mistfen.z + 13)
})

const hero = (x = 0, z = 0) => ({
  ...village,
  x: village.x + x,
  z: village.z + z,
  onGround: true,
  yaw: 0,
})
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('shift handovers and a real encounter between the flower seller and the courier', () => {
  const life = streetLife()
  const [pip, juniper, wick] = life.actors
  for (let h = 0; h < 24; h++) {
    life.update(h, hero())
    assert.equal(awakeAt(pip, h), h >= 6 && h < 22)
    assert.equal(awakeAt(juniper, h), h >= 6 && h < 20)
    assert.equal(awakeAt(wick, h), h >= 17 || h < 7)
    assert.ok(life.actors.some((a) => a.activity !== 'sleep'))
  }
  life.update(12.85, hero())
  assert.equal(pip.activity, 'chat')
  assert.equal(juniper.activity, 'chat')
  assert.equal(pip.lookX, juniper.x)
  assert.equal(juniper.lookX, pip.x)
  assert.ok(distance(pip, juniper) > 1 && distance(pip, juniper) < 3)
  assert.equal(wick.activity, 'sleep')
  life.update(20.85, hero())
  assert.equal(pip.activity, 'rest', 'no chat with someone who has gone home')
  assert.equal(juniper.activity, 'sleep')
  assert.notEqual(wick.activity, 'sleep')
})

test('walking rounds fit the street, keep clear of the booths and rejoin after a skipped hour', () => {
  const group = new Group(),
    market = hamlet(group, null, village, true),
    shops = keepers(group, null, true)
  const world = obstacles([...market.solids, ...shops.solids], market.lintels)
  const life = streetLife()
  const label = life.actors.map((a) => a.id)
  for (let t = 0; t < 1200; t++) {
    const h = 18 + t / 600
    life.update(h, hero(0, 0), 0.1, world)
    for (const a of life.actors) {
      assert.ok(!world.blocked(a.x, a.y, a.z), a.id + ' at ' + t)
      assert.ok(a.speed >= 0 && a.speed < 1.65)
      assert.ok(Number.isFinite(a.stride + a.yaw))
      for (const b of life.actors) if (a !== b) assert.ok(distance(a, b) > 1.1)
    }
  }
  const xy = () => life.actors.map((a) => [a.x, a.z])
  const before = xy()
  assert.equal(life.update(8, hero(300, 100), 1), false)
  assert.deepEqual(xy(), before)
  life.update(8, hero())
  const other = streetLife()
  other.update(8, hero())
  assert.deepEqual(
    xy(),
    other.actors.map((a) => [a.x, a.z]),
  )
  assert.deepEqual(
    life.actors.map((a) => a.id),
    label,
  )
})

test('speaking follows gaze or a selected resident, never an off-duty or airborne target', () => {
  const life = streetLife()
  const [pip, juniper, wick] = life.actors
  const p = hero(1.12, 7)
  life.update(8.85, p, 0.1)
  assert.equal(life.nearby(p), pip)
  assert.equal(life.nearby({ ...p, yaw: Math.PI }), undefined)
  assert.equal(life.nearby({ ...p, yaw: Math.PI }, pip), pip)
  assert.ok(pip.greeting > 0)
  assert.equal(life.nearby({ ...p, flying: true }, pip), undefined)
  assert.equal(life.nearby({ ...p, court: true }, pip), undefined)
  assert.equal(life.nearby({ ...p, y: p.y + 3 }, pip), undefined)
  assert.notEqual(life.nearby(p, wick), wick)
  assert.notEqual(life.nearby(p, juniper), juniper)
  life.update(23, p)
  assert.notEqual(life.nearby(p, pip), pip)
})
