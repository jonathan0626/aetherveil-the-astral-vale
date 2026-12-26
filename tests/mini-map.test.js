import test from 'node:test'
import assert from 'node:assert/strict'
import { hallDestination, knownPlace, mapPoint } from '../src/realm/mini-map.js'
import { courtResidents } from '../src/realm/court-people.js'
import { door } from '../src/realm/court.js'
import { home, seals, skyline } from '../src/realm/valley.js'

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
