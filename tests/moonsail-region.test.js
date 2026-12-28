import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Texture } from 'three'
import { createForest } from '../src/realm/forest.js'
import { moonsailRoad, skylineTrails, winterPass } from '../src/realm/high-road.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { moonsail as observatory } from '../src/realm/moonsail.js'
import { ridgeMarkers } from '../src/realm/skyline-lights.js'
import {
  heightAt,
  isClear,
  moonCover,
  moonsail,
  move,
  newPilot,
  obstacles,
  pathDistance,
  radius,
  skyline,
  surface,
  travel,
} from '../src/realm/valley.js'
import { forestCanvas } from './fixtures/forest-canvas.js'

const routes = skylineTrails.filter(moonsailRoad)
const shared = skylineTrails.find((line) => line[0] === routes[0].at(-1))
const pad = [moonsail.x, moonsail.z + moonsail.entry]

test('the two walls of the gorge have gently graded, starlit approaches', () => {
  assert.equal(routes.length, 2)
  assert.ok(skylineTrails.some((line) => winterPass(line) && line.includes(routes[0][0])))
  assert.ok(skylineTrails[0].includes(routes[1][0]))
  assert.deepEqual(shared.at(-1), [moonsail.x, moonsail.z, moonsail.y])
  const stars = ridgeMarkers().filter((m) => m.id === moonsail.id)
  for (const line of routes) {
    assert.equal(line.at(-1), shared[0])
    let length = 0
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1]
      const dx = line[i][0] - a, dz = line[i][1] - b
      const span = Math.hypot(dx, dz)
      const count = Math.ceil(2 * span)
      let last = surface(a, b)
      for (let j = 1; j <= count; j++) {
        const x = a + (dx * j) / count, z = b + (dz * j) / count
        const y = surface(x, z)
        assert.ok(Math.abs(y - last) * count < 0.09 * span, 'grade at ' + x + ',' + z)
        assert.ok(Math.hypot(x, z) < radius - 50)
        last = y
        if (Math.hypot(x - line[0][0], z - line[0][1]) <= 250) continue
        if (Math.hypot(x - moonsail.x, z - moonsail.z) <= 62) continue
        assert.ok(stars.some((m) => (x - m.x) ** 2 + (z - m.z) ** 2 <= 24 ** 2))
      }
      length += span
    }
    assert.ok(length > 1200)
  }
})

test('Moonsail rises above the ravine and has a flat clearing to land on', () => {
  const { x, y, z } = moonsail
  assert.ok(Math.hypot(x, z) > 1782 && Math.hypot(x, z) + 45 < radius - 50)
  assert.ok(surface(x, -1360) < surface(x - 201, -1360) - 12)
  for (let dx = -45; dx <= 45; dx++) {
    for (let dz = -45; dz <= 45; dz++) {
      if (dx * dx + dz * dz > 45 ** 2) continue
      assert.equal(moonCover(x + dx, z + dz), 1)
      assert.equal(heightAt(x + dx, z + dz), y)
      assert.ok(isClear(x + dx, z + dz))
    }
  }
  const load = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
  const s = load({})
  const p = newPilot()
  travel(p, moonsail)
  assert.deepEqual([p.x, p.z], pad)
  const q = journey(s)
  assert.equal(q.tick({ ...p, flying: true }, 1), null)
  assert.ok(!canTravel(s, moonsail))
  assert.deepEqual(q.tick(p, 2), { site: moonsail })
  assert.ok(!skyline.includes(moonsail) && canTravel(load(s), moonsail))
})

test('hike from both forks to the arrival pad and into the court with real colliders', (t) => {
  forestCanvas(t)
  for (const low of [true, false]) {
    const trees = createForest(new Scene(), { low, heightAt, isClear })
    const hall = observatory(moonsail, low, new Texture(), new Texture())
    const world = obstacles([...trees.solids, ...hall.solids], hall.lintels)
    for (const line of routes) {
      const [x, z] = line[0]
      const p = { ...newPilot(), x, z, y: surface(x, z) }
      for (const [a, b] of [...line.slice(1), pad, [moonsail.x, moonsail.z + 3]]) {
        const distance = () => Math.hypot(p.x - a, p.z - b)
        for (let step = 0; distance() > 0.45 && step < 195; step++) {
          p.yaw = Math.atan2(a - p.x, p.z - b)
          move(p, { forward: 1, fast: true }, 0.071, world)
          assert.ok(pathDistance(p.x, p.z) < 1.2 && p.onGround)
        }
        assert.ok(distance() <= 0.45, 'blocked near ' + a + ',' + b)
      }
    }
  }
})
