import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { groundArt } from '../src/realm/ground-art.js'
import { surface } from '../src/realm/valley.js'
import { advanceBeast, createWildlife, wildlifeDistance } from '../src/realm/wildlife.js'

function patrol() {
  const [e] = createWildlife()
  const player = { x: e.x, y: e.floor, z: e.z }
  let time = 0,
    probes = 0
  const world = {
    blocked() {
      probes++
      return false
    },
  }
  const unexpected = () => assert.fail('a remote patrol cannot scan for hits, attack or emit audio')
  function step(distance, hour = 11) {
    player.z = e.home.z + distance
    time += 1 / 60
    advanceBeast(
      e,
      world,
      player,
      player,
      time,
      1 / 60,
      false,
      unexpected,
      unexpected,
      unexpected,
      unexpected,
      hour,
    )
    return time
  }
  return { e, player, step, probes: () => probes }
}

test('distant stags graze, chew and step to a second tuft before resuming their walk', () => {
  const near = patrol()
  for (let i = 0; i < 12 * 60; i++) near.step(40)
  for (const distance of [95, 147]) {
    const { e, step, probes } = patrol()
    let firstTuft,
      chewing = false,
      moving = false,
      lifted = false
    for (let i = 0; i < 12 * 60; i++) {
      step(distance)
      assert.ok(!e.hunting && e.hp === e.maxHp)
      if (e.activity !== 'graze') continue
      firstTuft ??= e.x
      chewing ||= e.lower > 0.8
      moving ||= chewing && e.lower > 0.7 && e.x - firstTuft > 0.12
      lifted ||= moving && e.lower < 0.62
    }
    assert.ok(moving && lifted)
    assert.equal(e.activity, 'walk')
    assert.ok(e.x > firstTuft + 3)
    assert.ok(probes() > 0 && probes() < near.probes() / 4)
  }
  const night = patrol()
  for (let i = 0; i < 9 * 60; i++) night.step(94, 0)
  assert.equal(night.e.activity, 'rest')
})

test('distant silhouettes reuse rigged vertices, skip shadows and animate between terrain checks', () => {
  for (const low of [true, false]) {
    const root = new Group()
    const render = groundArt(root, low)
    for (const id of new Set(createWildlife().map((e) => e.species))) {
      const near = root.getObjectByName(id + ' prowlers').geometry
      const far = root.getObjectByName(id + ' silhouettes').geometry
      for (const name of ['position', 'normal', 'color', 'rig']) {
        assert.equal(far.getAttribute(name), near.getAttribute(name))
      }
      const indices = far.index.array
      assert.ok(indices.length > 0 && indices.length < near.userData.coarse * 0.65)
      assert.ok(indices.every((i) => i < near.getAttribute('position').count))
    }
    const { e, player, step } = patrol()
    const far = root.getObjectByName('briar silhouettes')
    const shadow = root.getObjectByName('Paw shadows')
    const battle = { wildlife: [e] }
    let before = null,
      smooth = 0
    for (let i = 0; i < 96; i++) {
      render(step(low ? 95 : 145), battle, player)
      assert.deepEqual(
        root.children.filter((mesh) => mesh.visible),
        [far],
      )
      assert.equal(far.count, 1)
      const x = far.instanceMatrix.array[12]
      const pose = far.geometry.getAttribute('motion').getX(0)
      if (before && e.x === before.actual && x !== before.x && pose !== before.pose) smooth++
      if (before) assert.ok(Math.abs(x - before.x) < 0.042)
      before = { x, actual: e.x, pose }
    }
    assert.ok(smooth > 60)
    for (let distance = 94; distance > 40; distance -= 0.4) {
      render(step(distance), battle, player)
      const mesh = far.visible ? far : root.getObjectByName('briar prowlers')
      assert.ok(mesh.visible && shadow.visible !== far.visible)
      const x = mesh.instanceMatrix.array[12]
      assert.ok(Math.abs(x - before.x) < 0.075)
      before.x = x
    }
    render(step(wildlifeDistance(low) + 10), battle, player)
    assert.ok(root.children.every((mesh) => !mesh.visible))
  }
})

test('a wounded patrol walks home in sight, resets only offscreen and sleeps beyond the view budget', () => {
  const { e, step, probes } = patrol()
  e.returning = true
  e.hp -= 9
  e.x += 4
  e.floor = surface(e.x, e.z)
  const x = e.x
  step(100)
  assert.equal(e.x, x)
  for (let i = 0; i < 20; i++) step(100)
  assert.ok(e.x < x && e.x > e.home.x)
  step(200)
  assert.equal(e.hp, e.maxHp - 9)
  assert.equal(e.x, e.home.x)
  assert.equal(e.trail, null)
  const calls = probes()
  for (let i = 0; i < 60; i++) step(200)
  assert.equal(probes(), calls)
})
