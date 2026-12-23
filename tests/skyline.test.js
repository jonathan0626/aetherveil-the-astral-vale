import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import {
  radius,
  skyline,
  village,
  obstacles,
  surface,
  travel,
  newPilot,
} from '../src/realm/valley.js'
import { hamlet } from '../src/realm/hamlet.js'
import { skylineTrails } from '../src/realm/high-road.js'
import { skylineNear, ringSignal, signalName } from '../src/realm/signals.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')

test('skyline roads form a closed, gently graded loop with three level arrivals', () => {
  const loop = skylineTrails[0]
  assert.deepEqual(loop[0], loop.at(-1))
  let length = 0
  for (const line of skylineTrails)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const d = Math.hypot(x - u, z - v),
        n = Math.ceil(d * 4)
      if (line === loop) length += d
      let last = surface(x, z)
      for (let step = 1; step <= n; step++) {
        const a = x + ((u - x) * step) / n,
          b = z + ((v - z) * step) / n,
          h = surface(a, b)
        assert.ok(Math.hypot(a, b) < radius - 12)
        assert.ok((Math.abs(h - last) * n) / d < 0.4, 'steep grade at ' + a + ',' + b)
        last = h
      }
    }
  assert.ok(length > 4800)
  for (const site of skyline) {
    const p = newPilot()
    travel(p, site)
    assert.equal(p.y, site.y)
    assert.equal(skylineNear(p, 15), site)
    assert.equal(skylineNear(p), undefined)
  }
})
test('signals require a grounded visit, survive reload and only grant one completion bonus', () => {
  let s = reload({ signals: ['skyport', 'unknown'] })
  assert.equal(s.signals, undefined)
  for (const [i, site] of skyline.entries()) {
    const p = { ...site, onGround: true }
    assert.ok(signalName(s, site))
    assert.equal(ringSignal(s, p), undefined)
    s.places.add(site.id)
    for (const patch of [
      { flying: true },
      { onGround: false },
      { landing: true },
      { y: site.y + 2 },
      { court: true },
    ])
      assert.equal(ringSignal(s, { ...p, ...patch }), undefined)
    assert.equal(ringSignal(s, p).complete, i === 2)
    s = reload(s)
    assert.equal(ringSignal(s, p), undefined)
    assert.equal(s.signals.size, i + 1)
    assert.equal(s.progress.shard, i + 1)
    assert.equal(s.progress.core, i === 2 ? 1 : 0)
  }
})
test('full material pouches never consume the final signal or part of its reward', () => {
  const places = skyline.map((e) => e.id)
  const s = reload({ places, signals: places.slice(0, 2), progress: { core: 9999 } })
  const p = { ...skyline[2], onGround: true }
  assert.ok(ringSignal(s, p).full)
  assert.equal(s.progress.shard, 0)
  s.progress.shard = 9999
  s.progress.core--
  assert.ok(ringSignal(s, p).full)
  assert.equal(s.signals.size, 2)
  s.progress.shard--
  assert.ok(ringSignal(s, p).complete)
  assert.equal(s.progress.core, 9999)
})
test('the festival arches leave an open high street on both graphics tiers', () => {
  for (const low of [true, false]) {
    const scene = new Scene()
    const model = hamlet(scene, null, village, low)
    const world = obstacles(model.solids, model.lintels)
    for (let z = -28; z <= 28; z += 0.25)
      for (const dx of [-1, 0, 1]) {
        assert.ok(!world.blocked(village.x + dx, village.y, village.z + z), 'blocked aisle at ' + z)
      }
    for (const side of [-1, 1])
      assert.ok(world.blocked(village.x + 4.05, village.y, village.z + side * 24.5))
    assert.ok(scene.children[0].children.length <= 12)
  }
})
