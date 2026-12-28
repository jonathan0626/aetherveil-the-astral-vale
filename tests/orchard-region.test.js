import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Texture } from 'three'
import { atlasHalfSpan } from '../src/realm/atlas.js'
import { createForest } from '../src/realm/forest.js'
import { orchardRoad, skylineTrails } from '../src/realm/high-road.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { knownPlace, mapPoint } from '../src/realm/mini-map.js'
import { orchard as buildOrchard } from '../src/realm/orchard.js'
import { ridgeMarkers } from '../src/realm/skyline-lights.js'
import {
  heightAt,
  isClear,
  move,
  newPilot,
  obstacles,
  orchard,
  orchardCover,
  pathDistance,
  radius,
  skyline,
  surface,
  travel,
} from '../src/realm/valley.js'
import { forestCanvas } from './fixtures/forest-canvas.js'

const roads = skylineTrails.filter(orchardRoad)
const avenue = skylineTrails.find((line) => line[0] === roads[0].at(-1))

test('the orchard roads rise gently from two existing forks, with a chain of apple lights', () => {
  assert.equal(roads.length, 2)
  assert.notDeepEqual(roads[0][0], roads[1][0])
  const apples = ridgeMarkers().filter((m) => m.id === orchard.id)
  for (const road of roads) {
    assert.ok(skylineTrails.some((line) => !orchardRoad(line) && line.includes(road[0])))
    assert.equal(road.at(-1), avenue[0])
    let length = 0
    for (let i = 1; i < road.length; i++) {
      const [x, z] = road[i - 1]
      const dx = road[i][0] - x, dz = road[i][1] - z
      const span = Math.hypot(dx, dz)
      const steps = Math.ceil(2 * span)
      length += span
      let last = surface(x, z)
      for (let j = 1; j <= steps; j++) {
        const u = x + (dx * j) / steps, v = z + (dz * j) / steps
        const h = surface(u, v)
        assert.ok(Math.abs(h - last) * steps < 0.12 * span, 'grade at ' + u + ',' + v)
        last = h
        assert.ok(Math.hypot(u, v) < radius - 50)
        if (Math.hypot(u - road[0][0], v - road[0][1]) <= 250) continue
        if (Math.hypot(u - orchard.x, v - orchard.z) <= 51) continue
        assert.ok(apples.some((m) => (m.x - u) ** 2 + (m.z - v) ** 2 < 25 ** 2))
      }
    }
    assert.ok(length > 1000)
  }
})

test('the pen, mill and shared south avenue sit on one clear, level terrace', () => {
  assert.deepEqual(avenue.at(-1), [orchard.x, orchard.z, orchard.y])
  assert.equal(orchardCover(orchard.x, orchard.z, Math.hypot(orchard.x, orchard.z)), 1)
  for (let z = -21; z <= avenue[0][1] - orchard.z; z++) {
    const width = z <= 26 ? 32 : 2
    for (let x = -width; x <= width; x++) {
      assert.ok(isClear(orchard.x + x, orchard.z + z))
      assert.equal(surface(orchard.x + x, orchard.z + z), orchard.y)
    }
  }
})

test('walking to Amberwind unlocks a saved destination without a new skyline signal', () => {
  const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
  const s = reload({ places: [skyline[0].id], signals: [skyline[0].id, orchard.id] })
  assert.ok(!skyline.includes(orchard))
  assert.ok(Math.hypot(orchard.x, orchard.z) < atlasHalfSpan)
  const p = newPilot()
  const arrow = mapPoint(p, orchard, 100, true)
  assert.ok(arrow.edge && arrow.x > 0 && arrow.y > 0)
  assert.ok(!knownPlace(orchard, s))
  travel(p, orchard)
  assert.equal(p.z, orchard.z + orchard.entry)
  const q = journey(s)
  assert.equal(q.tick({ ...p, flying: true }, 1), null)
  assert.equal(q.tick({ ...p, landing: true }, 2), null)
  assert.ok(!canTravel(s, orchard))
  assert.deepEqual(q.tick(p, 3), { site: orchard })
  const resumed = reload(s)
  assert.ok(knownPlace(orchard, resumed) && canTravel(resumed, orchard))
  assert.deepEqual(resumed.signals, new Set([skyline[0].id]))
})

test('both approaches reach the mill on foot with real forest and building collisions', (t) => {
  forestCanvas(t)
  for (const low of [true, false]) {
    const trees = createForest(new Scene(), { heightAt, isClear, low })
    const mill = buildOrchard(orchard, low, new Texture(), new Texture())
    const world = obstacles([...trees.solids, ...mill.solids], mill.lintels)
    for (const road of roads) {
      const [x, z] = road[0]
      const p = { ...newPilot(), x, z, y: surface(x, z) }
      for (const [a, b] of [...road.slice(1), ...avenue.slice(1)]) {
        const distance = () => Math.hypot(p.x - a, p.z - b)
        for (let i = 0; i < 195 && distance() > 0.45; i++) {
          p.yaw = Math.atan2(a - p.x, p.z - b)
          move(p, { forward: 1, fast: true }, 0.071, world)
          assert.ok(pathDistance(p.x, p.z) < 1.2)
        }
        assert.ok(distance() <= 0.45, 'blocked on way to ' + a + ',' + b)
      }
      assert.ok(p.onGround && !p.flying)
    }
  }
})
