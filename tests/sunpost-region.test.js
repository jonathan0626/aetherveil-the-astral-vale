import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Texture } from 'three'
import { atlasHalfSpan } from '../src/realm/atlas.js'
import { createForest } from '../src/realm/forest.js'
import { postRoad, skylineTrails } from '../src/realm/high-road.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { knownPlace, mapPoint } from '../src/realm/mini-map.js'
import { ridgeMarkers } from '../src/realm/skyline-lights.js'
import { skyport } from '../src/realm/skyport.js'
import { sunpost as buildPost } from '../src/realm/sunpost.js'
import {
  heightAt,
  isClear,
  landmarks,
  move,
  newPilot,
  obstacles,
  pathDistance,
  radius,
  sites,
  skyline,
  sunpost,
  surface,
  travel,
} from '../src/realm/valley.js'

const passes = skylineTrails.filter(postRoad)
const landing = skylineTrails.find((path) => path[0] === passes[0].at(-1))
const port = skyline.find((s) => s.id === 'skyport')

test('both mail roads branch off the ring and gently climb to the south gate', () => {
  assert.equal(passes.length, 2)
  assert.equal(passes[0][0][0], port.x)
  assert.notDeepEqual(passes[0][0], passes[1][0])
  assert.deepEqual(landing.at(-1), [sunpost.x, sunpost.z, sunpost.y])
  assert.ok(Math.hypot(sunpost.x, sunpost.z) > 1328)
  assert.ok(Math.hypot(sunpost.x, sunpost.z) + 70 < radius)
  const markers = ridgeMarkers().filter((m) => m.id === sunpost.id)
  for (const line of passes) {
    assert.ok(skylineTrails[0].some((p) => p.every((v, i) => v === line[0][i])))
    assert.equal(line.at(-1), landing[0])
    let length = 0
    for (let n = 1; n < line.length; n++) {
      const [x, z] = line[n - 1]
      const dx = line[n][0] - x,
        dz = line[n][1] - z
      const span = Math.hypot(dx, dz)
      const steps = Math.ceil(span * 2)
      let last = surface(x, z)
      length += span
      for (let j = 1; j <= steps; j++) {
        const a = x + (dx * j) / steps,
          b = z + (dz * j) / steps
        const y = surface(a, b)
        assert.ok(pathDistance(a, b) < 1e-9 && isClear(a, b))
        assert.ok(Math.abs(y - last) < (0.15 * span) / steps)
        last = y
      }
      if (Math.hypot(x - port.x, z - port.z) > 248) {
        assert.ok(markers.some((m) => Math.hypot(m.x - x, m.z - z) < 46))
      }
    }
    assert.ok(length > 700)
  }
  for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 32) {
    const [x, z] = [sunpost.x + 35 * Math.cos(angle), sunpost.z + 35 * Math.sin(angle)]
    assert.equal(surface(x, z), sunpost.y)
    assert.ok(isClear(x, z, 0.1))
  }
})

test('the northeast pin and the arrival pad share a grounded visit, without earning a signal', () => {
  const read = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
  const state = read({ places: [port.id], signals: [port.id, sunpost.id] })
  assert.ok(landmarks.includes(sunpost) && sites.includes(sunpost))
  assert.ok(!skyline.includes(sunpost))
  assert.ok(!knownPlace(sunpost, state))
  const bearing = mapPoint(port, sunpost, 100, true)
  assert.ok(bearing.edge && bearing.x > 0 && bearing.y < 0)
  assert.ok(Math.hypot(sunpost.x, sunpost.z) < atlasHalfSpan)
  const player = newPilot()
  travel(player, sunpost)
  assert.equal(player.z, sunpost.z + 20)
  assert.equal(player.y, sunpost.y)
  assert.equal(player.pitch, sunpost.pitch)
  const quest = journey(state)
  assert.equal(quest.tick({ ...player, flying: true }, 1), null)
  assert.equal(canTravel(state, sunpost), false)
  assert.deepEqual(quest.tick(player, 2), { site: sunpost })
  const resumed = read(state)
  assert.ok(knownPlace(sunpost, resumed) && canTravel(resumed, sunpost))
  assert.deepEqual(resumed.signals, new Set([port.id]))
})

test('a runner can cover either mail road through the actual tree collisions on both presets', (t) => {
  const original = globalThis.document
  t.after(() => {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  })
  const context = {
    scale() {},
    beginPath() {},
    fill() {},
    fillRect() {},
    lineTo() {},
    moveTo() {},
    quadraticCurveTo() {},
    stroke() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  for (const low of [true, false]) {
    const trees = createForest(new Scene(), { heightAt, isClear, low })
    const docks = skyport(port, low)
    const post = buildPost(sunpost, low, new Texture(), new Texture())
    const world = obstacles(
      [...trees.solids, ...docks.solids, ...post.solids],
      [...docks.lintels, ...post.lintels],
    )
    for (const line of passes) {
      const [x, z] = line[0]
      const p = { ...newPilot(), x, z, y: surface(x, z) }
      for (const [a, b] of [
        ...line.slice(1),
        [sunpost.x, sunpost.z + sunpost.entry],
        [sunpost.x, sunpost.z],
      ]) {
        const distance = () => Math.hypot(p.x - a, p.z - b)
        for (let n = 0; n < 175 && distance() > 0.45; n++) {
          p.yaw = Math.atan2(a - p.x, p.z - b)
          move(p, { forward: 1, fast: true }, 0.071, world)
          assert.ok(pathDistance(p.x, p.z) < 1.2)
        }
        assert.ok(distance() <= 0.45, 'blocked near ' + a + ',' + b)
      }
      assert.ok(p.onGround && !p.flying)
    }
  }
})
