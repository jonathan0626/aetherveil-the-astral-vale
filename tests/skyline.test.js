import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import {
  radius,
  skyline,
  village,
  obstacles,
  isClear,
  pathDistance,
  surface,
  travel,
  newPilot,
} from '../src/realm/valley.js'
import { hamlet } from '../src/realm/hamlet.js'
import { skylineTrails } from '../src/realm/high-road.js'
import { skylineNear, ringSignal, signalName, trailCount } from '../src/realm/signals.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
const abbey = skyline.find((s) => s.id === 'carillon')
const bay = skyline.find((s) => s.id === 'starbay')
const circuit = skyline.filter((s) => ['skyport', 'tidebell', 'moonroot'].includes(s.id))

test('skyline roads form a closed, gently graded loop with level arrivals', () => {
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
        assert.ok(pathDistance(a, b) < 1e-9 && isClear(a, b))
        assert.ok((Math.abs(h - last) * n) / d < 0.4, 'steep grade at ' + a + ',' + b)
        last = h
      }
    }
  assert.ok(length > 4800)
  for (const site of skyline) {
    const p = newPilot()
    travel(p, site)
    assert.equal(p.y, site.y)
    assert.equal(skylineNear(p, site.entry - 0.1), undefined)
    assert.equal(skylineNear(p, site.entry), site)
    assert.equal(skylineNear(p), undefined)
  }
})
test('the northern passes reconnect to the circuit at three different forks', () => {
  const [loop, ...forks] = skylineTrails
  const nave = forks.find((road) => road.at(-1)[0] === abbey.x && road.at(-1)[1] === abbey.z)
  const passes = forks.filter((road) => road.at(-1) === nave[0])
  assert.ok(abbey.z < -812 && abbey.z - 40 > -radius)
  assert.equal(passes.length, 3)
  assert.equal(new Set(passes.map(([start]) => start[0])).size, 3)
  for (const [start] of passes)
    assert.ok(loop.some((point) => point.every((v, i) => v === start[i])))
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const x = abbey.x + Math.cos(a) * 30
    const z = abbey.z + Math.sin(a) * 30
    assert.equal(surface(x, z), abbey.y)
    assert.ok(isClear(x, z))
  }
})
test('three routes from the old loop converge at the south entrance of Starwhale Bay', () => {
  const [loop, ...roads] = skylineTrails
  const pier = roads.find((line) => line.at(-1)[0] === bay.x && line.at(-1)[1] === bay.z)
  assert.ok(Math.hypot(bay.x, bay.z) > 879)
  assert.ok(Math.hypot(bay.x, bay.z) + 35 < radius)
  assert.deepEqual(pier[0], [bay.x, bay.z + 35, bay.y])
  const arcs = roads.filter((line) => line.at(-1) === pier[0])
  assert.equal(arcs.length, 2)
  const climb = roads.find((line) => arcs.some((arc) => arc.slice(1, -1).includes(line.at(-1))))
  assert.ok(climb)
  const starts = new Set(
    [climb, ...arcs].map(([start]) =>
      loop.findIndex((point) => point.every((v, i) => v === start[i])),
    ),
  )
  assert.equal(starts.size, 3)
  assert.ok(!starts.has(-1))
})
test('the bay records a separate echo without changing existing signal rewards', () => {
  const places = skyline.map((site) => site.id)
  const signals = places.filter((id) => id !== bay.id)
  const s = reload({ places, signals, progress: { core: 9999, shard: 9999 } })
  const p = { ...bay, onGround: true }
  assert.equal(signalName({ zh: false }, bay), 'Call the starwhale')
  assert.equal(signalName({ zh: true }, bay), '呼喚星鯨')
  assert.equal(ringSignal(s, { ...p, landing: true }), undefined)
  assert.deepEqual(ringSignal(s, p), { site: bay, count: 3 })
  const after = reload(s)
  assert.equal(trailCount(after), 3)
  assert.equal(after.progress.shard, 9999)
  assert.equal(after.progress.core, 9999)
  assert.ok(after.signals.has(bay.id))
  assert.equal(ringSignal(after, p), undefined)
})
test('signals require a grounded visit, survive reload and only grant one completion bonus', () => {
  let s = reload({ signals: ['skyport', 'unknown'] })
  assert.equal(s.signals, undefined)
  for (const [i, site] of circuit.entries()) {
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
test('the abbey story bell works with a full pack without advancing or replaying the trail bonus', () => {
  const p = { ...abbey, onGround: true }
  let s = reload({ signals: [abbey.id], progress: { core: 9999, shard: 9999 } })
  assert.equal(s.signals, undefined)
  assert.equal(ringSignal(s, p), undefined)
  assert.equal(trailCount(s), 0)
  s.places.add(abbey.id)
  assert.equal(ringSignal(s, { ...p, flying: true }), undefined)
  assert.equal(ringSignal(s, p).site, abbey)
  s = reload(s)
  assert.ok(s.signals.has(abbey.id))
  assert.equal(ringSignal(s, p), undefined)
  assert.equal(s.progress.shard, 9999)
  assert.equal(s.progress.core, 9999)
  s.progress.shard = s.progress.core = 0
  for (const [i, site] of circuit.entries()) {
    s.places.add(site.id)
    const result = ringSignal(s, { ...site, onGround: true })
    assert.equal(result.count, i + 1)
    assert.equal(result.complete, i === 2)
  }
  assert.equal(trailCount(reload(s)), 3)
  assert.equal(s.progress.core, 1)
  const old = reload({ places: [...s.places], signals: circuit.map((site) => site.id) })
  assert.equal(ringSignal(old, p).count, 3)
  assert.equal(old.progress.core, 0)
  assert.equal(old.progress.shard, 0)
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
