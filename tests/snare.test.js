import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { denFor, dens, canGreet } from '../src/realm/encounters.js'
import { returnDelay, snare, spiritTier } from '../src/realm/snare.js'
import { wildSpirits } from '../src/realm/wild-spirits.js'
import { newPilot, obstacles, surface } from '../src/realm/valley.js'

function visit(id = 'lumen', { low = false, touch = false, world = obstacles([]) } = {}) {
  const settings = {
    friends: new Set(),
    tasks: {},
    roster: {},
    chimes: new Set(),
    found: new Set(),
    victories: new Set(),
  }
  const den = denFor(id)
  settings.tasks[id] = 1
  const p = { x: den.x, y: surface(den.x, den.z + 6), z: den.z + 6, yaw: 0, pitch: 0 }
  const engine = {
    low,
    world,
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(61, touch ? 0.5 : 1.6),
  }
  const wild = wildSpirits(engine, settings)
  const events = []
  const hunt = snare(engine, settings, wild, (kind, d, amount) =>
    events.push([kind, d?.id, amount]),
  )
  const rope = engine.scene.getObjectByName('Starweave lasso')
  let time = 0
  function tick(dt = 1 / 60) {
    time += dt
    engine.camera.position.set(p.x, p.y + 1.68, p.z)
    engine.camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    wild.update(p, dt, time)
    hunt.update(p, dt, true, touch)
  }
  function target() {
    const v = wild.position
    p.yaw = Math.atan2(v.x - p.x, p.z - v.z)
    p.pitch = Math.atan2(v.y - p.y - 1.68, Math.hypot(v.x - p.x, v.z - p.z))
  }
  function fire() {
    return hunt.fire(p, true, touch)
  }
  function cast() {
    target()
    assert.ok(hunt.toggle())
    assert.ok(fire())
    assert.equal(hunt.phase, 'cast')
    for (let i = 0; i < 30 && hunt.phase === 'cast'; i++) tick()
    assert.equal(hunt.phase, 'reel', id)
    return hunt.zoneEnd - hunt.zoneStart
  }
  tick(0)
  return { den, p, wild, hunt, settings, rope, events, tick, target, fire, cast, engine }
}
test('every species is catchable without damage, rarer spirits need more precise timing', () => {
  const widths = []
  const tiers = []
  const byTier = ['common', 'uncommon', 'rare', 'epic', 'legendary']
  const order = (d) => byTier.indexOf(spiritTier(d.id))
  for (const den of [...dens].sort((a, b) => order(a) - order(b))) {
    const c = visit(den.id)
    tiers.push(spiritTier(den.id))
    widths.push(c.cast())
    for (let i = 0; i < 140 && c.hunt.progress < c.hunt.zoneStart; i++) c.tick()
    c.fire()
    assert.deepEqual([...c.settings.friends], [den.id])
    assert.equal(c.settings.roster.selected, den.id)
    assert.equal(c.settings.tasks[den.id], undefined)
    assert.equal(c.wild.den, null)
    assert.equal(c.hunt.equipped, false)
    assert.equal(c.fire(), false)
    c.tick(1)
    assert.equal(c.rope.visible, false)
    assert.deepEqual(
      c.events.map((e) => e[0]),
      ['cast', 'hook', 'capture'],
    )
  }
  assert.deepEqual(tiers, ['common', 'uncommon', 'rare', 'rare', 'rare', 'epic', 'epic', 'legendary'])
  assert.ok(widths.every((x, i) => x > 0.15 && (!i || x <= widths[i - 1] + 1e-6)))
})
test('a fresh visitor can catch Lumen before taking a trial or collecting any chime', () => {
  const c = visit()
  delete c.settings.tasks.lumen
  Object.assign(c.p, newPilot(), { pitch: 0.02 })
  c.tick(0)
  assert.equal(c.hunt.target, c.den)
  assert.ok(c.hunt.locked)
  c.hunt.toggle()
  c.hunt.fire(c.p, false, false)
  for (let i = 0; i < 13; i++) c.tick(0.115)
  assert.equal(c.hunt.phase, 'reel')
  c.hunt.fire(c.p, false, false)
  assert.ok(c.settings.friends.has('lumen'))
  assert.equal(c.settings.chimes.size, 0)
})
test('targeting respects aim, range, screen direction, cover, and the hidden encounter gate', () => {
  const c = visit()
  assert.ok(c.hunt.locked)
  assert.equal(c.hunt.fire(c.p, false, false), false)
  c.p.yaw = Math.PI
  assert.equal(c.fire(), false)
  c.p.yaw = 0
  c.p.z += 15
  assert.equal(c.fire(), false)
  assert.equal(c.hunt.target, c.den)
  c.hunt.toggle()
  c.fire()
  c.tick(0.35)
  assert.equal(c.events.at(-1)[0], 'miss')
  c.tick(0.5)
  assert.equal(c.hunt.phase, 'idle')
  c.p.z -= 15
  c.engine.world = obstacles([{ x: c.den.x, z: c.den.z + 3, r: 0.8, top: 12 }])
  c.hunt.cancel()
  assert.equal(c.fire(), false)
  assert.equal(c.hunt.target, null)
  const hidden = visit('hare')
  delete hidden.settings.tasks.hare
  assert.equal(hidden.fire(), false)
  hidden.tick()
  assert.equal(hidden.wild.den, null)
})
test('early click, timeout, broken line and cancel never award a companion or trap the user', () => {
  for (const kind of ['early', 'timeout', 'turn', 'cancel']) {
    const c = visit()
    c.cast()
    if (kind === 'early') c.fire()
    if (kind === 'timeout') c.tick(3)
    if (kind === 'turn') {
      c.p.yaw = Math.PI
      c.tick(0.12)
      assert.equal(c.hunt.phase, 'reel')
      c.tick(0.14)
    }
    if (kind === 'cancel') c.hunt.cancel()
    else assert.equal(c.events.at(-1)[0], 'escape')
    c.tick(0.52)
    assert.equal(c.hunt.phase, 'idle')
    assert.equal(c.settings.tasks.lumen, 1)
    assert.equal(c.settings.friends.size, 0)
    c.hunt.cancel()
    assert.equal(c.rope.visible, false)
    assert.equal(c.hunt.equipped, false)
  }
})
test('wild bolts scare spirits and improve the catch window. Touch gets extra leeway.', () => {
  const c = visit()
  const before = c.wild.position.clone()
  c.fire()
  c.fire()
  assert.equal(c.events.length, 1)
  assert.equal(c.events[0][0], 'hit')
  for (let i = 0; i < 42; i++) c.tick()
  assert.ok(c.wild.position.distanceTo(before) > 1.4)
  assert.ok(c.hunt.health < 1)
  const healthy = visit().cast()
  assert.ok(c.cast() > healthy)
  assert.ok(visit('lumen', { touch: true }).cast() > healthy)
})
test('defeated spirits return to their den without losing trial progress or persisting a death flag', () => {
  const c = visit()
  for (let i = 0; i < 3; i++) {
    c.target()
    c.fire()
    c.tick(0.33)
  }
  assert.equal(c.events.at(-1)[0], 'kill')
  assert.equal(c.wild.den, null)
  assert.equal(c.settings.friends.size, 0)
  assert.equal(c.settings.tasks.lumen, 1)
  assert.ok(!canGreet(c.settings, c.den, c.den))
  assert.ok(!JSON.stringify(c.settings).includes('recovering'))
  c.tick(returnDelay)
  c.tick()
  assert.equal(c.wild.den, c.den)
  assert.equal(c.hunt.health, 1)
  assert.ok(canGreet(c.settings, c.den, c.den))
  assert.equal(c.events.at(-1)[0], 'return')
})
test('a single depth-tested batch serves the whole cast and folds away on holster', () => {
  for (const low of [true, false]) {
    const c = visit('lumen', { low })
    const { geometry, material } = c.rope
    const data = geometry.attributes.position.data
    assert.equal(c.rope.visible, false)
    assert.ok(material.depthTest && !material.depthWrite && material.forceSinglePass)
    c.cast()
    for (let i = 0; i < 60; i++) {
      c.tick()
      assert.ok(c.rope.visible)
      assert.equal(data, geometry.attributes.position.data)
      assert.ok(geometry.drawRange.count > 0 && geometry.drawRange.count <= data.count)
    }
    assert.ok(data.array.every(Number.isFinite))
    c.hunt.cancel()
    const previous = data.version
    c.tick()
    assert.equal(c.rope.visible, false)
    assert.equal(data.version, previous)
  }
})
