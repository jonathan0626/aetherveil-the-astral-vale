import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { groundArt } from '../src/realm/ground-art.js'
import { groundBeast } from '../src/realm/ground-beast.js'
import { wardens } from '../src/realm/battle-wardens.js'
import { createWildlife } from '../src/realm/wildlife.js'
import { gates, village, surface, terrainSpacing } from '../src/realm/valley.js'

test('the far silhouettes retain swivel ears, a hinged jaw and both sides of the crown', () => {
  for (const low of [true, false])
    for (const species of ['briar', 'frost']) {
      const g = groundBeast(species, low)
      const { position, rig } = g.attributes
      const ears = new Set(),
        antlers = new Set()
      let throat = false,
        jaw = false
      for (let i = 0; i < g.userData.coarse; i++) {
        const v = g.index.getX(i),
          joint = rig.getX(v)
        const x = position.getX(v),
          y = position.getY(v)
        if (joint === 8 && Math.abs(x) > 0.3) ears.add(Math.sign(x))
        if (joint === 1 && y > 2.4 && Math.abs(x) > 1) antlers.add(Math.sign(x))
        if (joint === 9) throat = true
        if (joint === 2 && position.getZ(v) > 1.45) jaw = true
      }
      assert.equal(ears.size, 2)
      assert.ok(jaw)
      if (species === 'briar') {
        assert.equal(antlers.size, 2)
        assert.ok(throat)
      }
      g.dispose()
    }
})

function stand(low, motion = true) {
  const scene = new Group()
  const render = groundArt(scene, low, motion)
  const deer = createWildlife().find((e) => e.species === 'briar')
  Object.assign(deer, { x: village.x, z: village.z, floor: village.y })
  const batch = scene.getObjectByName('briar prowlers')
  const player = { ...village, z: village.z + 31 }
  const draw = (t, activity) => {
    deer.activity = activity
    render(t, { wildlife: [deer] }, player)
  }
  return { scene, batch, deer, player, draw }
}

test('inspection keeps the fine layer within view without creating another mesh or bypassing distance culling', () => {
  for (const low of [true, false]) {
    const { scene, batch, deer, player, draw } = stand(low)
    const g = batch.geometry
    draw(1, 'listen')
    assert.equal(g.drawRange.count, g.userData.coarse)
    deer.inspected = true
    draw(1.1, 'call')
    assert.equal(g.drawRange.count, g.index.count)
    assert.equal(scene.children.filter((m) => m.visible).length, 2)
    assert.equal(batch.count, 1)
    deer.inspected = false
    draw(1.2, 'drink')
    assert.equal(g.drawRange.count, g.userData.coarse)
    deer.inspected = true
    player.z += 90
    draw(1.3, 'listen')
    assert.equal(batch.visible, false)
  }
})

test('a long trip across the valley cannot reuse paw heights from another terrain row', () => {
  for (const low of [true, false]) {
    const { batch, deer, player, draw } = stand(low)
    const step = terrainSpacing(low)
    // These two vertices collided with the old 1024-cell stride.
    for (const [i, j] of [
      [0, 512],
      [1, -512],
    ]) {
      const x = i * step,
        z = j * step,
        floor = surface(x, z)
      Object.assign(deer, { x, z, floor })
      Object.assign(player, { x, y: floor, z })
      draw(1, 'rest')
      assert.ok(Math.abs(batch.instanceMatrix.array[13] - floor) < 1e-4)
    }
  }
})

test('planted hooves keep their slope, fade with distance and resample after turning', () => {
  const { batch, deer, player, draw } = stand(false)
  const x = 0,
    z = 768,
    floor = surface(x, z)
  Object.assign(deer, { x, z, floor, yaw: 0, speed: 0 })
  Object.assign(player, { x, z, y: floor })
  const feet = (t) => {
    draw(t, 'drink')
    return batch.geometry.attributes.feet.array.slice(0, 4)
  }
  const planted = feet(0)
  assert.deepEqual(feet(1), planted)
  player.z += 23
  const faded = feet(2)
  assert.ok(faded.some((y, k) => Math.abs(y) < Math.abs(planted[k]) && y !== 0))
  player.z = z
  assert.deepEqual(feet(3), planted)
  deer.yaw = 1.7
  assert.notDeepEqual(feet(4), planted)
})

test('the listening pose eases into a call and yields to combat, frost and defeat', () => {
  for (const motion of [true, false]) {
    const { batch, deer, draw } = stand(true, motion)
    const { habit } = batch.geometry.attributes
    draw(1, 'listen')
    assert.equal(habit.getW(0), 1)
    draw(1.05, 'call')
    assert.ok(habit.getZ(0) > 0)
    assert.equal(habit.getZ(0) < 1, motion)
    assert.equal(habit.getW(0) > 0, motion)
    draw(2, 'groom')
    assert.equal(habit.getZ(0), -1)
    draw(3, 'rest')
    assert.equal(habit.getW(0), -1)
    deer.lower = 1
    draw(4, 'drink')
    assert.equal(habit.getX(0), 1)
    for (const patch of [
      { hunting: true },
      { hunting: false, frozen: 1 },
      { frozen: 0, alive: false },
    ]) {
      Object.assign(deer, patch)
      draw(4.1, 'call')
      assert.equal(habit.getZ(0), 0)
      assert.equal(habit.getW(0), 0)
    }
  }
})

test('a resting drake folds its wing independently of its neighbour and opens for an attack', () => {
  const scene = new Group(),
    draw = wardens(scene, true, false)
  const gate = gates.find((g) => g.id === 'ember')
  const a = { gate, x: 3, y: 4, z: 4, alive: true, idleYaw: 0, hit: 0, charge: 0, frozen: 0 }
  const b = { ...a, x: 6 }
  const frame = (t) => draw(t, { enemies: [a, b] }, { x: 0, y: 0, z: 0 })
  const { rage } = scene.getObjectByName('ember wardens').geometry.attributes
  frame(1)
  assert.equal(rage.getY(0), 0)
  a.roost = true
  frame(1.05)
  assert.ok(rage.getY(0) > 0 && rage.getY(0) < 1)
  frame(3)
  assert.equal(rage.getY(0), 1)
  assert.equal(rage.getY(1), 0)
  a.charge = 0.8
  frame(3.01)
  assert.equal(rage.getY(0), 0)
})
