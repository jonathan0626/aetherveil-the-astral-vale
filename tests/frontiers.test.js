import assert from 'node:assert/strict'
import test from 'node:test'
import { frontierDistrict } from '../src/realm/frontiers.js'
import {
  frontiers,
  passes,
  newPilot,
  travel,
  radius,
  obstacles,
  surface,
} from '../src/realm/valley.js'
import { createWildlife, territories } from '../src/realm/wildlife.js'
import { chests } from '../src/realm/treasure.js'
import { journey, canTravel } from '../src/realm/journey.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'

const load = (raw) => readJournal({ getItem: () => raw }, 'zh')
test('a visit adds only that frontier and does not revoke existing landmarks or unlock other routes', () => {
  const settings = load('{"found":["spire"],"places":["village","mirror"],"opened":["landing"]}')
  const book = journey(settings)
  const p = newPilot()
  for (const site of frontiers) {
    assert.equal(canTravel(settings, site), false)
    travel(p, site)
    assert.equal(book.tick({ ...p, flying: true }, 0), null)
    assert.deepEqual(book.tick(p, 1), { site })
    const saved = load(encodeJournal(settings))
    assert.equal(canTravel(saved, site), true)
    assert.ok(saved.places.has('village') && saved.places.has('mirror'))
    assert.ok(saved.found.has('spire') && saved.opened.has('landing'))
  }
})
test('all three passes, treasure locations and nine patrols stay clear on both quality settings', () => {
  const beasts = createWildlife()
  for (const [i, site] of frontiers.entries()) {
    const high = frontierDistrict(site, false)
    const low = frontierDistrict(site, true)
    assert.deepEqual(high.solids, low.solids)
    const world = obstacles(high.solids)
    const open = (x, z) => {
      assert.ok(Math.hypot(x, z) < radius)
      assert.ok(!world.blocked(x, surface(x, z), z), site.id + ' is blocked at ' + [x, z])
    }
    const p = newPilot()
    travel(p, site)
    open(p.x, p.z)
    const local = territories.filter((t) => t.species === site.species)
    assert.equal(local.length, 3)
    assert.ok(beasts.filter((b) => b.species === site.species).every((b) => b.kind.elite))
    for (const t of local)
      for (let j = -10; j <= 10; j++) {
        const x = t.x + (j * t.dx) / 10,
          z = t.z + (j * t.dz) / 10
        open(x, z)
        assert.ok(Math.hypot(x - p.x, z - p.z) > 20)
      }
    const route = passes[i]
    for (let j = 1; j < route.length; j++) {
      const [x, z] = route[j - 1]
      const [u, v] = route[j]
      for (let step = 0; step <= 100; step++)
        open(x + ((u - x) * step) / 100, z + ((v - z) * step) / 100)
    }
    const [x, z] = route.at(-1)
    assert.equal(chests.find((c) => c.x === x && c.z === z)?.tier, 'rare')
  }
})
test('distant districts shed detail and particles without rebuilding geometry or changing collision', () => {
  for (const site of frontiers)
    for (const compact of [true, false]) {
      const { group, solids, update } = frontierDistrict(site, compact)
      const sceneParts = group.children.map((m) => m.geometry)
      const count = solids.length
      const visible = () => group.children.filter((m) => m.visible).length
      const triangles = sceneParts.reduce(
        (sum, geometry) => sum + (geometry.index?.count ?? 0) / 3,
        0,
      )
      assert.ok(triangles < (compact ? 42000 : 65000))
      update(1, site)
      assert.equal(visible(), 5)
      update(2, { x: site.x + 180, z: site.z })
      assert.equal(visible(), 2)
      update(3, { x: site.x + 360, z: site.z })
      assert.equal(group.visible, false)
      update(4, site)
      assert.equal(visible(), 5)
      assert.equal(group.visible, true)
      assert.equal(count, solids.length)
      assert.ok(sceneParts.every((g, i) => group.children[i].geometry === g))
    }
})
