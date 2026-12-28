import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4 } from 'three'
import { combat } from '../src/realm/combat.js'
import { gates, newPilot, obstacles, surface } from '../src/realm/valley.js'
import { readJournal } from '../src/realm/journal.js'
import { soar, skyRange } from '../src/realm/ecosystem.js'
import { wardens } from '../src/realm/battle-wardens.js'

function scene(hour = 12) {
  const settings = readJournal(null, 'en')
  settings.hour = hour
  const world = obstacles([])
  const state = combat(world, settings)
  const flock = state.enemies.filter((e) => e.gate.id === 'mirror')
  const p = Object.assign(newPilot(), { x: flock[0].x, y: 12, z: flock[0].z + 88 })
  return { settings, world, state, flock, p }
}

test('scouts feed in turns and a lookout circles even when a ground beast is chasing the player', () => {
  const { state, flock, p } = scene()
  const hunter = state.wildlife[0]
  p.x = hunter.x
  p.z = hunter.z + 7
  p.y = hunter.floor
  state.grace = 0
  state.update(p, 0.1)
  assert.equal(state.hunter, hunter)
  const first = flock[0].z
  for (let i = 0; i < 8; i++) state.update(p, 0.05)
  assert.notEqual(flock[0].z, first)
  assert.equal(state.active, null)
  const watch = scene()
  const [left, right, boss] = watch.flock
  const visitors = new Set()
  const height = []
  // A stationary observer well outside combat sees the whole feeding pass.
  for (let i = 0; i < 32 * 30; i++) {
    watch.state.update(watch.p, 1 / 30)
    for (const e of watch.flock) {
      assert.ok(e.y >= surface(e.x, e.z) + (e.boss ? 3.85 : 2.35) - 0.06)
      if (e.activity === 'forage') visitors.add(e)
    }
    assert.equal(boss.activity, 'watch')
    height.push(left.y)
  }
  assert.deepEqual(visitors, new Set([left, right]))
  assert.ok(Math.max(...height) - Math.min(...height) > 1.6)
  assert.equal(watch.state.active, null)
  assert.equal(watch.state.orbs.filter((o) => o.alive).length, 0)
})

test('guardians in the distance move between sparse terrain checks and stop outside the view budget', () => {
  const { world, flock, p } = scene()
  const bird = flock[0]
  const blocked = world.blocked
  let probes = 0
  world.blocked = (...args) => {
    probes++
    return blocked(...args)
  }
  p.z = bird.home.z + 111
  let last = { ...bird }
  for (let i = 0; i < 60; i++) {
    soar(bird, p, world, i / 60, 1 / 60, 11)
    const step = Math.hypot(bird.x - last.x, bird.z - last.z)
    assert.ok(step > 0 && step < 0.1)
    last = { ...bird }
  }
  assert.ok(probes <= 10)
  probes = 0
  p.z = bird.home.z + 190
  for (let i = 0; i < 60; i++) soar(bird, p, world, i / 60, 1 / 60, 11)
  assert.equal(probes, 0)
  assert.deepEqual([bird.x, bird.z], [last.x, last.z])
  assert.equal(bird.glide, null)
})

test('a change from night roost to combat drops all interpolation targets', () => {
  const { state, flock, p } = scene(23)
  const poses = new Set()
  for (let i = 0; i < 700; i++) {
    state.update(p, 0.05)
    poses.add(flock[0].activity)
  }
  assert.deepEqual(poses, new Set(['roost', 'stretch']))
  const home = gates[0]
  Object.assign(p, { x: home.x, y: home.y, z: home.z - 12 })
  state.update(p, 0.05)
  assert.equal(state.active, home)
  for (const e of flock) {
    assert.equal(e.activity, null)
    assert.equal(e.glide, null)
    assert.equal(e.idleYaw, undefined)
  }
})

for (const low of [true, false])
  test('animated aerial formations beyond the old cutoff · ' + (low ? 'low' : 'high'), () => {
    const { state, flock, p } = scene()
    const root = new Group()
    const draw = wardens(root, low, false)
    p.z = flock[0].z + skyRange(low) - 14
    state.update(p, 0.05)
    draw(0.05, state, p)
    const mesh = root.children.find((m) => m.name === 'mirror wardens')
    assert.ok(mesh.visible)
    const before = new Matrix4(),
      after = new Matrix4()
    mesh.getMatrixAt(0, before)
    state.update(p, 0.05)
    draw(0.1, state, p)
    mesh.getMatrixAt(0, after)
    assert.notDeepEqual(before.elements.slice(12, 15), after.elements.slice(12, 15))
    p.z += 32
    draw(0.2, state, p)
    assert.ok(!mesh.visible)
  })
