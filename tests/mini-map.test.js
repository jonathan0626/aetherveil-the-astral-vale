import test from 'node:test'
import assert from 'node:assert/strict'
import { hallDestination, knownPlace, mapPoint } from '../src/realm/mini-map.js'
import { courtResidents } from '../src/realm/court-people.js'
import { door } from '../src/realm/court.js'
import { hosts } from '../src/realm/journey.js'
import { onMarketStreet, streetPilot, streetTarget } from '../src/realm/market-plan.js'
import { stalls } from '../src/realm/market-stalls.js'
import { home, seals, skyline, village } from '../src/realm/valley.js'

test('hall onboarding points to Lyra, then the physical doors, before revealing other stations', () => {
  assert.equal(hallDestination('meet'), courtResidents.find((s) => s.id === 'guide'))
  assert.equal(hallDestination('doors'), door)
  assert.equal(hallDestination('road'), door)
  assert.equal(hallDestination(undefined), undefined)
})
test('only the bridge and discovered sites get permanent pins', () => {
  const settings = { found: new Set(), places: new Set() }
  assert.ok(knownPlace(home, settings))
  assert.ok(!knownPlace(seals[0], settings))
  assert.ok(!knownPlace(skyline[0], settings))
  settings.found.add(seals[0].id)
  settings.places.add(skyline[0].id)
  assert.ok(knownPlace(seals[0], settings))
  assert.ok(knownPlace(skyline[0], settings))
  assert.ok(!knownPlace(skyline[1], settings))
})
test('the dial matches the atlas axes and only tracked points clamp to its rim', () => {
  const p = { x: 17, z: 32, yaw: Math.PI }
  assert.deepEqual(mapPoint(p, { x: 17, z: -18 }, 100), { x: 0, y: -29, edge: false })
  assert.deepEqual(mapPoint(p, { x: 67, z: 32 }, 100), { x: 29, y: 0, edge: false })
  assert.deepEqual(mapPoint(p, p, 100, true), { x: 0, y: 0, edge: false })
  const far = { x: 317, z: 432 }
  assert.equal(mapPoint(p, far, 100), undefined)
  const pin = mapPoint(p, far, 100, true)
  assert.equal(pin.edge, true)
  assert.ok(Math.abs(Math.hypot(pin.x, pin.y) - 58) < 1e-8)
  assert.ok(Math.abs(pin.x / pin.y - 3 / 4) < 1e-8)
  assert.equal(mapPoint(p, null, 100, true), undefined)
  assert.equal(mapPoint(p, { x: Infinity, z: 0 }, 100, true), undefined)
})

const street = (x, z) => ({ x: village.x + x, z: village.z + z, y: village.y, onGround: true })

test('both gates, the counters and inn share one street plan until departure or takeoff', () => {
  for (const p of [
    street(0, 0),
    street(0, -24.5),
    street(0, 24.5),
    ...hosts,
    ...stalls.map((s) => street(s.x + 1.25, s.z)),
  ]) {
    assert.ok(onMarketStreet(p))
    assert.equal(onMarketStreet({ ...p, flying: true }, true), false)
    assert.equal(onMarketStreet({ ...p, landing: true }, true), false)
    assert.equal(onMarketStreet({ ...p, y: village.y + 8 }, true), false)
  }
  const jumping = { ...street(0, 0), onGround: false, y: village.y + 1.5 }
  assert.equal(onMarketStreet(jumping), false)
  assert.ok(onMarketStreet(jumping, true))
  for (const side of [-1, 1]) {
    const verge = street(0, side * 26)
    assert.equal(onMarketStreet(verge), false)
    assert.ok(onMarketStreet(verge, true))
    assert.equal(onMarketStreet(street(0, side * 28), true), false)
    assert.equal(onMarketStreet(street(side * 19, 0), true), false)
  }
})

test('the scrolling street plan keeps local positions and off-dial bearings true', () => {
  for (const p of [street(-4, -24.5), street(3.5, 24.5), street(13, 0), street(-8, 3)]) {
    const pilot = streetPilot(p)
    assert.ok(Math.hypot(pilot.x, pilot.y) < 58)
    assert.equal(streetTarget(pilot, undefined, 58), undefined)
    assert.deepEqual(streetTarget(pilot, p, 58), { x: pilot.x, y: pilot.y, edge: false })
    for (const stall of stalls) {
      const pin = streetTarget(pilot, street(stall.x, stall.z), 58)
      assert.equal(pin.edge, false)
      assert.ok(pin.x < 0)
    }
    for (const far of [street(25, 155), street(-380, -120), street(200, 0)]) {
      const pin = streetTarget(pilot, far, 58)
      assert.ok(pin.edge)
      assert.ok(Math.abs(Math.hypot(pin.x, pin.y) - 58) < 1e-8)
      const dx = pin.x - pilot.x
      const dy = pin.y - pilot.y
      assert.ok(Math.abs(dx * (far.z - p.z) - dy * (far.x - p.x)) < 1e-8)
      assert.ok(dx * (far.x - p.x) + dy * (far.z - p.z) > 0)
    }
  }
})
