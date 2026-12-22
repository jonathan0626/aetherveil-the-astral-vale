import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { checkpoint, checkpointSite, restoreCheckpoint } from '../src/realm/checkpoint.js'
import { createCitadel } from '../src/realm/citadel.js'
import {
  gates,
  home,
  move,
  newPilot,
  obstacles,
  radius,
  sites,
  surface,
  travel,
} from '../src/realm/valley.js'

const empty = obstacles([])
const standing = (x, z) => ({ ...newPilot(), x, z, y: surface(x, z) })

test('journal roundtrip keeps pose and camera at every travel stop, without momentum', () => {
  for (const site of [...sites, ...gates]) {
    const p = newPilot()
    travel(p, site)
    Object.assign(p, { yaw: -2.58, pitch: 0.72, third: true, vx: 1, vy: -2, vz: 3, stride: 7 })
    const saved = checkpoint(p)
    p.x += 4
    p.yaw = 0
    const raw = JSON.parse(JSON.stringify(saved))
    assert.equal(checkpointSite(raw), site)
    assert.ok(restoreCheckpoint(p, raw, empty))
    assert.deepEqual(checkpoint(p), raw)
    assert.equal(p.x, site.x)
    assert.equal(p.yaw, -2.58)
    assert.equal(p.third, true)
    for (const key of ['vx', 'vy', 'vz', 'stride', 'clearance']) {
      assert.equal(Object.hasOwn(raw, key), false)
      assert.equal(p[key], 0)
    }
  }
})

test('preview labels use altitude as well as map distance', () => {
  assert.equal(checkpointSite({ x: -9, y: 5, z: 38 }).id, 'mirror')
  assert.equal(checkpointSite({ x: -9, y: 90, z: 38 }), home)
})

test('a saved front view remains on foot and older third-person saves still face ahead', () => {
  const p = newPilot()
  const face = checkpoint({ ...p, third: true, front: true })
  assert.ok(restoreCheckpoint(p, face, empty))
  assert.ok(p.third && p.front && !p.flying)
  delete face.front
  assert.ok(restoreCheckpoint(p, face, empty))
  assert.ok(p.third && !p.front)
  assert.equal(checkpoint({ ...p, third: false, front: true }).front, false)
})

test('the bridge deck, the lake and each side of the parapet retain their own floors', () => {
  for (const x of [0, 3.81, -3.81, 5, -5, 11]) {
    const p = newPilot()
    const start = standing(x, 10)
    assert.ok(restoreCheckpoint(p, start, empty))
    move(p, {}, 0.1, empty)
    assert.equal(p.x, x)
    assert.equal(p.y, start.y)
    assert.ok(p.onGround)
  }
})

test('rooftops, flights, descents and the passage under a real palace arch reload independently', () => {
  const court = createCitadel(new Scene(), { low: true })
  const world = obstacles(court.solids, court.lintels)
  const arch = court.lintels.find((b) => b.x === 0)
  const p = newPilot()
  const below = standing(arch.x, arch.z)
  assert.ok(restoreCheckpoint(p, below, world))
  assert.equal(p.y, below.y)
  const above = { ...below, y: arch.top }
  assert.ok(restoreCheckpoint(p, above, world))
  assert.equal(p.y, arch.top)
  assert.ok(p.onGround)
  for (const flying of [true, false]) {
    const air = { ...above, y: arch.top + 6, onGround: false, flying, landing: !flying }
    assert.ok(restoreCheckpoint(p, air, world))
    assert.equal(p.clearance, 6)
    assert.equal(p.y, air.y)
    assert.equal(p.onGround, false)
    assert.equal(p.flying, flying)
    assert.equal(p.landing, !flying)
    for (let i = 0; i < 45; i++) move(p, {}, 0.1, world)
    assert.equal(p.y, flying ? air.y : arch.top)
    assert.equal(p.landing, false)
    assert.equal(p.onGround, !flying)
    assert.ok(!world.blocked(p.x, p.y, p.z))
  }
})

test('missing support and a new obstacle recover locally without spawning in a collider', () => {
  const p = newPilot()
  const start = standing(20, 12)
  const solid = { x: start.x, z: start.z, r: 1.3, top: 12 }
  const world = obstacles([solid])
  assert.ok(restoreCheckpoint(p, start, world))
  assert.ok(Math.hypot(p.x - start.x, p.z - start.z) <= 2)
  assert.ok(!world.blocked(p.x, p.y, p.z))
  assert.ok(p.onGround)
  assert.ok(restoreCheckpoint(p, { ...start, y: solid.top }, world))
  assert.equal(p.y, solid.top)
  world.remove(solid)
  assert.ok(restoreCheckpoint(p, checkpoint(p), world))
  assert.deepEqual(p, start)
})

test('a broom pressed against an overhead island stays directly beneath it', () => {
  const p = { ...standing(42, 8), flying: true }
  const world = obstacles([{ x: p.x, z: p.z, r: 5, bottom: 14, top: 19 }])
  for (let i = 0; i < 36; i++) move(p, { rise: 1 }, 0.1, world)
  const q = newPilot()
  assert.ok(restoreCheckpoint(q, checkpoint(p), world))
  assert.equal(q.x, p.x)
  assert.equal(q.z, p.z)
  assert.ok(Math.abs(q.y - p.y) < 0.002)
  assert.ok(!world.blocked(q.x, q.y, q.z))
})

test('invalid or unsalvageable saves leave the original safe spawn unchanged', () => {
  const p = newPilot()
  for (const raw of [
    null,
    undefined,
    {},
    { ...home, x: '0' },
    { ...home, z: NaN },
    { ...home, x: radius },
    { ...home, y: Infinity },
    { ...home, y: -5 },
    { ...home, y: 116 },
  ]) {
    assert.equal(checkpoint(raw), null)
    assert.equal(checkpointSite(raw), null)
    assert.equal(restoreCheckpoint(p, raw, empty), false)
  }
  const island = obstacles([{ x: 36, z: 19, r: 50, top: 111 }])
  assert.equal(restoreCheckpoint(p, standing(36, 19), island), false)
  assert.deepEqual(p, newPilot())
})

test('the boundary and flight ceiling roundtrip while corrupt orientation is contained', () => {
  const p = newPilot()
  const at = radius / Math.sqrt(2)
  const raw = {
    x: at,
    z: -at,
    y: 115,
    flying: true,
    landing: true,
    third: 'false',
    yaw: NaN,
    pitch: 200,
    vx: Infinity,
  }
  assert.ok(restoreCheckpoint(p, raw, empty))
  assert.equal(p.y, 115)
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - radius) < 1e-8)
  assert.equal(p.third, false)
  assert.equal(p.flying, true)
  assert.equal(p.landing, false)
  assert.equal(p.vx, 0)
  assert.equal(p.yaw, 0)
  assert.equal(p.pitch, 1.43)
})
