import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Texture } from 'three'
import { orchard as mill } from '../src/realm/orchard.js'
import { orchard, obstacles } from '../src/realm/valley.js'
import {
  advanceBeast,
  createWildlife,
  feedFlock,
  flockStage,
  provoke,
} from '../src/realm/wildlife.js'
import { groundArt } from '../src/realm/ground-art.js'

const { solids, lintels } = mill(orchard, true, new Texture(), new Texture())
const field = obstacles(solids, lintels)
const at = (x, z = 0) => ({ x: orchard.x + x, y: orchard.y, z: orchard.z + z })
const trough = at(-10)
function farm(hour = 10.25, dt = 0.05) {
  const herd = createWildlife()
  const pair = herd.filter((e) => e.home.habitat === 'fold')
  const sounds = []
  const sound = (type, e) => sounds.push({ type, z: e.z, time })
  let time = 0
  function run(seconds, player = trough, world = field, check) {
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      time += dt
      for (const e of pair) {
        advanceBeast(
          e,
          world,
          player,
          player,
          time,
          dt,
          false,
          () => false,
          () => {},
          () => false,
          sound,
          hour + time / 60,
          herd[e.neighbour],
        )
        assert.ok(!field.blocked(e.x, e.floor, e.z))
      }
      check?.(pair)
    }
  }
  return { herd, pair, run, sounds }
}

test('An orchard meal draws two live rams into separate lanes with a staggered call, then releases them', () => {
  for (const dt of [1 / 60, 0.1]) {
    const { herd, pair, run, sounds } = farm(10.25, dt)
    assert.equal(pair.length, 2)
    assert.equal(herd[pair[0].neighbour], pair[1])
    assert.equal(herd[pair[1].neighbour], pair[0])
    run(6)
    assert.ok(feedFlock(herd))
    assert.equal(flockStage(herd), 'approach')
    assert.ok(!feedFlock(herd))
    run(8, trough, field, () => {
      for (const e of pair) {
        assert.ok(Math.abs(e.z - orchard.z) >= 2.3)
        assert.ok(!e.hunting)
      }
    })
    assert.equal(flockStage(herd), 'feeding')
    assert.deepEqual(
      sounds.map((e) => e.type),
      ['call', 'call'],
    )
    assert.ok(sounds[0].z < sounds[1].z && sounds[1].time - sounds[0].time > 0.8)
    for (const e of pair) {
      assert.ok(Math.abs(e.x - orchard.x + 15.6) < 0.33)
      assert.ok(Math.abs(Math.abs(e.z - orchard.z) - 2.4) < 0.33)
      assert.ok(e.activity === 'feed' && e.lower > 0.88)
    }
    run(9, at(-22))
    assert.equal(flockStage(herd), 'feeding')
    assert.ok(!feedFlock(herd))
    run(7)
    assert.equal(flockStage(herd), 'departing')
    run(7)
    assert.equal(flockStage(herd), 'idle')
    assert.ok(pair.every((e) => e.x < orchard.x - 23 && !e.hunting))
  }
})

test('Visitors can watch the herd graze and sleep in shifts without being attacked near the mill', () => {
  for (const [hour, pose] of [
    [2, 'rest'],
    [8, 'graze'],
  ]) {
    const { pair, run } = farm(hour)
    const seen = new Set()
    run(50, at(-14), field, () => {
      assert.ok(!pair.some((e) => e.hunting))
      const active = pair.filter((e) => e.activity === pose)
      assert.ok(active.length <= 1)
      active.forEach((e) => seen.add(e))
    })
    assert.equal(seen.size, 2)
    run(0.4, at(-27))
    assert.ok(pair.every((e) => e.hunting))
  }
})

test('A morning spar has a wind-up and one clack without damaging visitors or crossing lanes', () => {
  const { run, sounds } = farm(7 + 20 / 60)
  const poses = new Set()
  run(15, trough, field, ([north, south]) => {
    for (const e of [north, south]) {
      assert.ok(!e.hunting && !e.charge && !e.lunge && e.hp === e.maxHp)
      poses.add(e.activity)
    }
    assert.ok(south.z - north.z >= 3.099)
    if (north.activity === 'clash') assert.ok(south.z - north.z < 3.14)
    if (poses.has('clash') && north.activity === 'walk' && south.z - north.z < 6.4) {
      assert.ok(Math.cos(north.yaw) > 0.9 && Math.cos(south.yaw) < -0.9)
    }
  })
  assert.ok(poses.has('paw') && poses.has('clash'))
  assert.deepEqual(
    sounds.map((e) => e.type),
    ['clash'],
  )
})

test('Feeding cannot bypass a fight, heal a wounded ram or revive a lost animal', () => {
  const {
    herd,
    pair: [a, b],
    run,
  } = farm()
  assert.ok(feedFlock(herd))
  run(8)
  a.hp -= 37
  provoke(a)
  run(0.3)
  assert.equal(flockStage(herd), 'away')
  assert.ok(!feedFlock(herd))
  assert.ok(a.hunting && !a.meal)
  assert.equal(b.meal, 'departing')
  run(5, at(160))
  assert.equal(a.hp, a.maxHp - 37)
  assert.ok(!a.meal && !b.meal)
  a.alive = false
  assert.ok(!feedFlock(herd))
  assert.ok(!a.alive && !b.meal)
  assert.equal(flockStage([]), 'away')
})

test('Blocked lanes and travel out of range release the trough, with no offscreen walks or calls', () => {
  const { herd, pair, run, sounds } = farm()
  assert.ok(feedFlock(herd))
  run(10, trough, { blocked: () => true })
  assert.equal(flockStage(herd), 'idle')
  assert.ok(feedFlock(herd))
  run(7)
  pair[0].hp -= 33
  run(1, at(160))
  assert.equal(flockStage(herd), 'idle')
  assert.equal(pair[0].hp, pair[0].maxHp - 33)
  sounds.length = 0
  run(58, at(160), { blocked: () => assert.fail('offscreen terrain probe') })
  assert.equal(sounds.length, 0)
})

test('Horns, ears, muzzle and neck animate in the same two-instance draw on both settings', () => {
  for (const low of [true, false]) {
    const root = new Group()
    const render = groundArt(root, low)
    const { pair } = farm()
    render(1, { wildlife: pair }, trough)
    const rams = root.getObjectByName('storm prowlers')
    assert.equal(rams.count, 2)
    const g = rams.geometry
    const { rig } = g.attributes
    const tags = new Set()
    for (let i = 0; i < rig.count; i++) tags.add(rig.getX(i))
    for (const k of [1, 2, 8, 9]) assert.ok(tags.has(k))
    assert.ok(g.index.count / 3 <= (low ? 3200 : 6800))
    render(2, { wildlife: pair }, at(160))
    assert.ok(!rams.visible)
  }
})
