import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { createCitadel } from '../src/realm/citadel.js'
import {
  flightMode,
  heightAt,
  home,
  inReach,
  isClear,
  move,
  nearest,
  newPilot,
  obstacles,
  pathDistance,
  radius,
  seals,
  sites,
  surface,
  tracks,
  travel,
} from '../src/realm/valley.js'

const empty = obstacles([])
const court = createCitadel(new Scene(), { low: true })
const palace = obstacles(court.solids, court.lintels)

function walk(p, input, seconds, world = empty, fps = 30) {
  for (let i = 0; i < seconds * fps; i++) move(p, input, 1 / fps, world)
}

test('paths, arrivals and the full length of the bridge stay clear of foliage', () => {
  for (const points of tracks) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1]
      const [x2, z2] = points[i]
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const a = x + t * (x2 - x)
        const b = z + t * (z2 - z)
        assert.ok(pathDistance(a, b) < 1e-6)
        assert.ok(isClear(a, b))
      }
    }
  }
  for (const s of sites) assert.ok(isClear(s.x, s.z))
  for (let z = -60; z <= home.z; z++) {
    assert.ok(isClear(4, z) && isClear(-4, z))
    assert.ok(Math.abs(surface(0, z) - surface(0, z + 1)) < 0.05)
  }
  assert.ok(heightAt(0, 0) < 0 && surface(0, 0) > 5)
  assert.ok(surface(8, 0) < 1)
})

test('normalised diagonal input, camera-relative heading and frame-rate independence', () => {
  const distance = (p) => Math.hypot(p.x - home.x, p.z - home.z)
  const forward = newPilot()
  const diagonal = newPilot()
  const east = newPilot()
  east.yaw = Math.PI / 2
  walk(forward, { forward: 1 }, 1, empty, 120)
  walk(diagonal, { forward: 1, right: 1 }, 1, empty, 20)
  walk(east, { forward: 1 }, 1)
  assert.ok(forward.z < home.z - 4 && Math.abs(forward.x - home.x) < 1e-6)
  assert.ok(east.x > home.x + 4 && Math.abs(east.z - home.z) < 1e-6)
  assert.ok(Math.abs(distance(forward) - distance(diagonal)) < 0.04)
  assert.ok(Math.abs(distance(forward) - distance(east)) < 0.04)
  const paused = newPilot()
  move(paused, { forward: 1, fast: true }, 30, empty)
  assert.ok(distance(paused) < 2, 'a delayed frame must not teleport the pilot')
})

test('the bridge parapet works from either side without snapping a walker up from the water', () => {
  for (const sign of [-1, 1]) {
    const bridge = { ...newPilot(), z: 0, y: surface(0, 0) }
    const lake = { ...newPilot(), x: 8 * sign, z: 0, y: surface(8 * sign, 0) }
    walk(bridge, { right: sign, fast: true }, 2)
    walk(lake, { right: -sign, fast: true }, 2)
    assert.ok(sign * bridge.x > 3 && sign * bridge.x < 4)
    assert.ok(sign * lake.x > 4.6 && sign * lake.x < 6)
    assert.equal(lake.y, surface(lake.x, lake.z))
    assert.ok(lake.y < 1 && bridge.y > 5)
    flightMode(lake, true)
    walk(lake, { rise: 1 }, 2)
    walk(lake, { right: -sign }, 0.5)
    assert.ok(Math.abs(lake.x) < 4, 'a pilot can clear the bridge in flight')
  }
})

test('the palace gate admits a runner, the seal is reachable and the far wall is solid', () => {
  const spire = seals.findIndex((s) => s.id === 'spire')
  const p = newPilot()
  let reached = false
  for (let i = 0; i < 240; i++) {
    move(p, { forward: 1, fast: true }, 0.1, palace)
    if (inReach(p) === spire) reached = true
    assert.ok(!palace.blocked(p.x, p.y, p.z))
  }
  assert.ok(reached && p.z < -94 && p.z > -98)
  for (let x = -10; x <= 10; x += 0.25) {
    assert.ok(palace.blocked(x, 8, -98), 'the façade must remain solid between pillars')
  }
})

test('a flying pilot can pass below or land above a palace arch, never through it', () => {
  const gate = court.lintels.find((b) => b.x === 0)
  const p = { ...newPilot(), z: gate.z, y: surface(0, gate.z) }
  flightMode(p, true)
  walk(p, { rise: 1, fast: true }, 1, palace)
  assert.ok(p.y > 10 && p.y < gate.bottom)
  assert.equal(p.onGround, false)
  assert.ok(!palace.blocked(p.x, p.y, p.z))
  assert.ok(palace.blocked(p.x, p.y + 0.1, p.z))
  p.y = gate.top + 5
  walk(p, { rise: -1, fast: true }, 1, palace)
  assert.equal(p.y, gate.top)
  assert.ok(!palace.blocked(p.x, p.y, p.z))
  assert.ok(palace.blocked(p.x, p.y - 0.1, p.z))
  flightMode(p, false)
  walk(p, {}, 1, palace)
  assert.ok(p.onGround && p.y === gate.top && p.vy === 0)
})

test('a freestanding tower supports a landing and releases the pilot at the edge', () => {
  const roof = { x: 24, z: 19, r: 2.4, top: 26 }
  const world = obstacles([roof])
  const p = { ...newPilot(), x: roof.x, z: roof.z, y: 30, onGround: false }
  walk(p, {}, 1, world)
  assert.ok(p.onGround && p.y === roof.top && p.vy === 0)
  walk(p, { right: 1 }, 1, world)
  assert.ok(!p.onGround && p.y < roof.top && p.vy < 0)
})

test('a thin obstacle that spans two spatial cells blocks fast flight but permits overflight', () => {
  const pole = { x: -12.1, z: 12, r: 0.28, top: 22 }
  const world = obstacles([pole])
  const p = { ...newPilot(), x: pole.x, z: 18, y: 15, flying: true }
  assert.ok(world.nearby(-11.95, 11.9).includes(pole))
  assert.ok(world.blocked(-11.95, 15, 11.9))
  walk(p, { forward: 1, fast: true }, 1, world, 10)
  assert.ok(p.z > pole.z && p.z < pole.z + 1)
  p.y = pole.top + 1
  walk(p, { forward: 1, fast: true }, 1, world, 10)
  assert.ok(p.z < pole.z - 10)
})

test('flight stays within the valley and returns to the local surface on foot', () => {
  const p = newPilot()
  flightMode(p, true)
  p.third = true
  walk(p, { forward: 1, right: -1, fast: true, rise: 1 }, (radius + home.z) / 23 + 1)
  // The wind turns the rider before reaching the numerical safety bound.
  assert.ok(Math.hypot(p.x, p.z) > radius - 4 && Math.hypot(p.x, p.z) <= radius)
  const start = { ...p }
  walk(p, { forward: 1, right: -1, fast: true }, 1)
  assert.ok(Math.hypot(p.x - start.x, p.z - start.z) > 21)
  assert.ok(Math.hypot(p.x, p.z) <= radius)
  assert.ok(p.y > 80 && p.y <= 115)
  flightMode(p, false)
  walk(p, {}, 16)
  assert.ok(p.third && !p.flying && !p.landing && p.onGround)
  assert.equal(p.y, surface(p.x, p.z))
})

test('broom cruise, boost and lift hit their target speeds without a diagonal advantage', () => {
  for (const fps of [10, 30, 120]) {
    for (const fast of [false, true]) {
      const p = newPilot()
      flightMode(p)
      walk(p, { forward: 1, right: 1, rise: 1, fast }, 2, empty, fps)
      assert.ok(Math.abs(Math.hypot(p.vx, p.vz) - (fast ? 23 : 10)) < 0.001)
      assert.ok(Math.abs(p.vy - (fast ? 13 : 7)) < 0.001)
      walk(p, { rise: -1, fast }, 1.5, empty, fps)
      assert.ok(Math.abs(p.vy + (fast ? 13 : 7)) < 0.005)
    }
  }
})

test('releasing the broom brakes horizontally while keeping independent lift control', () => {
  for (const fps of [10, 30, 120]) {
    const p = newPilot()
    flightMode(p)
    walk(p, { forward: 1, fast: true, rise: 1 }, 1, empty, fps)
    const { y, z } = p
    walk(p, { fast: true, rise: 1 }, 1, empty, fps)
    assert.ok(z - p.z > 2 && z - p.z < 2.4, 'coast briefly and stop within the ring')
    assert.ok(Math.abs(p.vz) < 0.002)
    assert.ok(p.y - y > 12.9)
  }
})

test('every destination is reachable, resets flight and drops out of guidance after discovery', () => {
  const p = newPilot()
  const found = new Set()
  assert.equal(inReach(p), -1)
  for (const [i, site] of seals.entries()) {
    flightMode(p, true)
    Object.assign(p, { third: true, vx: 8, vz: -4 })
    travel(p, site)
    assert.ok(!p.flying && !p.third && p.onGround)
    assert.deepEqual([p.vx, p.vy, p.vz], [0, 0, 0])
    assert.equal(p.y, surface(p.x, p.z))
    assert.ok(!palace.blocked(p.x, p.y, p.z))
    assert.equal(inReach(p), i)
    assert.equal(inReach({ ...p, y: site.y + 12 }), -1)
    assert.equal(nearest(p, found), i)
    found.add(site.id)
    assert.notEqual(nearest(p, found), i)
  }
  assert.equal(nearest(p, found), -1)
  travel(p, home)
  assert.deepEqual(p, newPilot())
})

test('dismount glides, flares and lands without touching the camera setting', () => {
  for (const fps of [10, 30, 120]) {
    const p = { ...newPilot(), third: true }
    flightMode(p)
    walk(p, { rise: 1 }, 3, empty, fps)
    flightMode(p)
    assert.ok(p.landing && !p.flying)
    const altitude = p.y
    let quickest = 0,
      lastSpeed
    for (let i = 0; i < fps * 6 && p.landing; i++) {
      const height = p.y
      lastSpeed = -p.vy
      move(p, {}, 1 / fps, empty)
      assert.ok(p.y <= height && p.vy >= -10)
      quickest = Math.max(quickest, -p.vy)
    }
    assert.ok(p.third && p.onGround && !p.landing && !p.flying)
    assert.ok(quickest > 8 && lastSpeed < 1.8 && altitude > p.y + 20)
    assert.equal(p.y, surface(p.x, p.z))
    assert.equal(p.clearance, 0)
    assert.equal(p.vy, 0)
  }
})

test('the broom brakes above a roof and can resume flight before touching down', () => {
  const p = newPilot()
  const roof = { x: p.x, z: p.z, bottom: 12, top: 15, w: 10, d: 10 }
  const world = obstacles([], [roof])
  assert.equal(world.support(p.x, 6, p.z, 5), 5)
  Object.assign(p, { y: 32, onGround: false, flying: true, clearance: 17 })
  flightMode(p, false)
  walk(p, {}, 1, world)
  const at = p.y
  assert.ok(p.landing && at > 15 && at < 32)
  assert.equal(p.clearance, at - 15)
  flightMode(p, true)
  walk(p, { rise: 1 }, 0.5, world)
  assert.ok(!p.landing && p.flying && p.y > at)
  flightMode(p, false)
  walk(p, {}, 5, world)
  assert.ok(p.onGround && !p.landing && !p.third)
  assert.equal(p.y, roof.top)
})
