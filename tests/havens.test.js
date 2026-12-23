import assert from 'node:assert/strict'
import test from 'node:test'
import {
  havens,
  havenTrails,
  newPilot,
  radius,
  travel,
  obstacles,
  surface,
} from '../src/realm/valley.js'
import { journey, canTravel } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { playHaven } from '../src/realm/harmonics.js'
import { vesperArch } from '../src/realm/vesper-arch.js'
import { windHarps } from '../src/realm/wind-harps.js'

const load = (raw) => readJournal({ getItem: () => JSON.stringify(raw) }, 'en')
const reload = (s) => load(JSON.parse(encodeJournal(s)))

test('a duet needs two landings and two casts in either order, once per journey', () => {
  for (const [first, second] of [havens, [...havens].reverse()]) {
    const p = newPilot()
    const old = load({ places: ['falls'], found: ['grove'] })
    travel(p, first)
    const q = journey(old)
    assert.equal(canTravel(old, first), false)
    assert.equal(playHaven(old, p), null)
    assert.equal(q.tick({ ...p, landing: true }, 1), null)
    assert.deepEqual(q.tick(p, 2), { site: first })
    for (const move of [
      { flying: true },
      { landing: true },
      { onGround: false },
      { y: p.y + 4 },
      { x: p.x + 15 },
    ])
      assert.equal(playHaven(old, { ...p, ...move }), null)
    assert.equal(playHaven(old, p).next, second)
    assert.equal(playHaven(old, p), null)
    const saved = reload(old)
    assert.ok(saved.places.has('falls') && saved.found.has('grove'))
    assert.equal(saved.progress.shard, 0)
    assert.ok(canTravel(saved, first) && !canTravel(saved, second))
    travel(p, second)
    assert.deepEqual(journey(saved).tick(p, 0), { site: second })
    assert.equal(playHaven(saved, p).next, undefined)
    assert.equal(saved.progress.shard, 2)
    const done = reload(saved)
    for (const site of havens) {
      travel(p, site)
      assert.equal(playHaven(done, p), null)
    }
    assert.equal(done.progress.shard, 2)
  }
})
test('ignore corrupt duet progress and keep the reward pending until there is space', () => {
  const s = load({
    voices: ['harps', 'harps', 'vesper', 'unknown'],
    places: ['vesper'],
    progress: { shard: 9998 },
  })
  assert.deepEqual([...s.voices], ['vesper'])
  const p = newPilot()
  travel(p, havens[1])
  journey(s).tick(p, 0)
  assert.equal(playHaven(s, p).full, true)
  assert.equal(s.progress.shard, 9998)
  assert.equal(s.voices.size, 1)
  s.progress.shard--
  playHaven(s, p)
  assert.equal(s.progress.shard, 9999)
  assert.equal(s.voices.size, 2)
})
test('both haven trails and arrival pads stay traversable with either geometry budget', () => {
  for (const [i, site] of havens.entries()) {
    const build = i === 0 ? vesperArch : windHarps
    const high = build(site, false)
    const low = build(site, true)
    assert.deepEqual(high.solids, low.solids)
    const world = obstacles(high.solids)
    const open = (x, z) => {
      assert.ok(Math.hypot(x, z) < radius)
      assert.ok(!world.blocked(x, surface(x, z), z), site.en + ' blocked at ' + [x, z])
    }
    const path = havenTrails[i]
    const p = newPilot()
    travel(p, site)
    open(p.x, p.z)
    for (let n = 1; n < path.length; n++) {
      const [ax, az] = path[n - 1],
        [bx, bz] = path[n]
      for (let j = 0; j <= 80; j++) open(ax + ((bx - ax) * j) / 80, az + ((bz - az) * j) / 80)
    }
  }
})
test('Vesper Arch keeps its central span open, batches ornament and culls distant movement', () => {
  const site = havens[0]
  for (const compact of [true, false]) {
    const { group, solids, update } = vesperArch(site, compact)
    const world = obstacles(solids)
    assert.equal(world.blocked(site.x, site.y, site.z - 13), false)
    assert.equal(world.blocked(site.x + 5.72, site.y, site.z - 13), true)
    assert.equal(world.blocked(site.x, site.y + 9, site.z - 13), true)
    assert.ok(group.children.length <= 5)
    const tris = group.children.reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0)
    assert.ok(tris < (compact ? 18500 : 28000), 'triangles ' + tris)
    update(1, { x: 0, z: 0 })
    assert.equal(group.visible, false)
    update(2, { x: site.x + 180, z: site.z })
    assert.equal(group.children.filter((m) => m.visible).length, 2)
    update(3, site)
    assert.ok(group.visible && group.children.every((m) => m.visible))
  }
})
