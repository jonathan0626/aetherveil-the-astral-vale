import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Texture } from 'three'
import { atlasHalfSpan } from '../src/realm/atlas.js'
import { createForest } from '../src/realm/forest.js'
import { fenRoad, skylineTrails } from '../src/realm/high-road.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { knownPlace, mapPoint } from '../src/realm/mini-map.js'
import { mistfen as buildHide } from '../src/realm/mistfen.js'
import { ridgeMarkers } from '../src/realm/skyline-lights.js'
import { starbay } from '../src/realm/starbay.js'
import {
  fenCover,
  heightAt,
  isClear,
  mistfen,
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

const approaches = skylineTrails.filter(fenRoad)
const bay = skyline.find((s) => s.id === 'starbay')
const lane = skylineTrails.find((r) => r[0] === approaches[0].at(-1))

test('both paths descend from the bay network to a level lane outside the east grazing ground', () => {
  assert.equal(approaches.length, 2)
  assert.ok(Math.hypot(mistfen.x, mistfen.z) > 1464)
  assert.equal(fenCover(mistfen.x, mistfen.z, Math.hypot(mistfen.x, mistfen.z)), 1)
  assert.deepEqual(lane.at(-1), [mistfen.x, mistfen.z, mistfen.y])
  assert.equal(approaches[0][0][0], bay.x)
  assert.notDeepEqual(approaches[0][0], approaches[1][0])
  const bells = ridgeMarkers().filter((m) => m.id === mistfen.id)
  for (const line of approaches) {
    assert.ok(skylineTrails.some((r) => !fenRoad(r) && r.includes(line[0])))
    assert.equal(line.at(-1), lane[0])
    let length = 0
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [a, b] = line[i]
      const span = Math.hypot(a - x, b - z),
        steps = Math.ceil(span * 2)
      length += span
      let h = surface(x, z)
      for (let j = 1; j <= steps; j++) {
        const u = x + ((a - x) * j) / steps,
          v = z + ((b - z) * j) / steps
        const y = surface(u, v)
        assert.ok(Math.abs(y - h) * steps < 0.12 * span, 'grade at ' + u + ',' + v)
        assert.ok(Math.hypot(u, v) < radius - 50)
        const dx = u - mistfen.x,
          dz = v - mistfen.z
        assert.ok(dx < 23 || dx > 80 || Math.abs(dz) > 48)
        h = y
      }
      if (Math.hypot(a - bay.x, b - bay.z) > 250 && Math.hypot(a - mistfen.x, b - mistfen.z) > 51) {
        assert.ok(
          bells.some((m) => Math.hypot(m.x - a, m.z - b) < 45),
          'missing chime at ' + a + ',' + b,
        )
      }
    }
    assert.ok(length > 800)
  }
  for (let x = -4; x <= 4; x += 0.5)
    for (let z = 0; z <= 30; z++) assert.equal(surface(mistfen.x + x, mistfen.z + z), mistfen.y)
})

test('Mistbell is a grounded discovery, separate from the Starwhale signal', () => {
  const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
  const s = reload({ places: [bay.id], signals: [mistfen.id, bay.id] })
  assert.ok(!skyline.includes(mistfen))
  assert.ok(Math.hypot(mistfen.x, mistfen.z) < atlasHalfSpan)
  const arrow = mapPoint(bay, mistfen, 100, true)
  assert.ok(arrow.edge && arrow.x < 0 && arrow.y > 0)
  assert.ok(!knownPlace(mistfen, s))
  const p = newPilot()
  travel(p, mistfen)
  assert.equal(p.z, mistfen.z + 21)
  assert.equal(p.pitch, mistfen.pitch)
  const q = journey(s)
  assert.equal(q.tick({ ...p, flying: true }, 1), null)
  assert.equal(q.tick({ ...p, landing: true }, 2), null)
  assert.ok(!canTravel(s, mistfen))
  assert.deepEqual(q.tick(p, 3), { site: mistfen })
  const resumed = reload(s)
  assert.ok(knownPlace(mistfen, resumed) && canTravel(resumed, mistfen))
  assert.deepEqual(resumed.signals, new Set([bay.id]))
})

test('walk both Mistbell routes on low and high with the actual trees, pier and hide', (t) => {
  forestCanvas(t)
  for (const low of [true, false]) {
    const trees = createForest(new Scene(), { heightAt, isClear, low })
    const dock = starbay(bay, low)
    const hide = buildHide(mistfen, low, new Texture(), new Texture())
    const world = obstacles(
      [...trees.solids, ...dock.solids, ...hide.solids],
      [...dock.lintels, ...hide.lintels],
    )
    for (const line of approaches) {
      const [x, z] = line[0]
      const p = { ...newPilot(), x, z, y: surface(x, z) }
      for (const [a, b] of [...line.slice(1), ...lane.slice(1)]) {
        const distance = () => Math.hypot(p.x - a, p.z - b)
        for (let i = 0; i < 195 && distance() > 0.45; i++) {
          p.yaw = Math.atan2(a - p.x, p.z - b)
          move(p, { forward: 1, fast: true }, 0.071, world)
          assert.ok(pathDistance(p.x, p.z) < 1.2, 'left trail near ' + a + ',' + b)
        }
        assert.ok(distance() <= 0.45, 'blocked on way to ' + a + ',' + b)
      }
      assert.ok(p.onGround && !p.flying)
    }
  }
})
