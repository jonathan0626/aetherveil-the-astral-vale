import assert from 'node:assert/strict'
import test from 'node:test'
import { awaken, districtAt } from '../src/realm/awakening.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { districts } from '../src/realm/valley.js'

function restore(data) {
  return readJournal({ getItem: () => encodeJournal(data) }, 'en')
}

function arrival({ x, y, z, entry }) {
  return { x, y, z: z + entry, onGround: true }
}

test('districts require a visit, a grounded cast within 14 m and the matching spell', () => {
  const settings = restore({})
  for (const site of districts) {
    const p = arrival(site)
    assert.equal(districtAt(settings, p), null)
    assert.equal(awaken(settings, site, site.spell), null)
    settings.places.add(site.id)
    assert.equal(districtAt(settings, p), site)
    assert.equal(districtAt(settings, { ...p, z: site.z + 14 }), site)
    for (const overrides of [
      { flying: true },
      { landing: true },
      { onGround: false },
      { y: site.y + 2 },
      { z: site.z + 14.01 },
    ]) {
      assert.equal(districtAt(settings, { ...p, ...overrides }), null)
    }
    assert.equal(awaken(settings, site, 'ward'), null)
    assert.equal(awaken(settings, { ...site }, site.spell), null)
    assert.equal(districtAt(settings, p), site)
  }
  assert.equal(settings.progress.shard, 0)
})

test('the three district spells award three shards only once, even across reloads', () => {
  const route = [
    ['mill', 'bloom'],
    ['library', 'nova'],
    ['basin', 'blink'],
  ]
  let settings = restore({ places: route.map(([id]) => id), progress: { shard: 4 } })
  for (const [i, [id, spell]] of route.entries()) {
    const site = districts.find((s) => s.id === id)
    const p = arrival(site)
    const origin = districtAt(settings, p)
    // A successful step can end outside the district. Use the original cast location.
    if (spell === 'blink') {
      p.z += 12
      assert.equal(districtAt(settings, p), null)
    }
    const complete = i === route.length - 1
    assert.deepEqual(awaken(settings, origin, spell), { complete, count: i + 1 })
    settings = restore(settings)
    assert.equal(districtAt(settings, arrival(site)), null)
    assert.equal(awaken(settings, site, spell), null)
    assert.equal(settings.progress.shard, complete ? 7 : 4)
  }
})

test('a full shard pouch preserves the final district for a later retry', () => {
  const site = districts.find((s) => s.id === 'library')
  const settings = restore({
    places: ['library', 'mill', 'basin'],
    awakened: ['mill', 'basin'],
    progress: { shard: 9997 },
  })
  assert.deepEqual(awaken(settings, site, 'nova'), { full: true })
  const saved = restore(settings)
  assert.equal(saved.progress.shard, 9997)
  assert.equal(districtAt(saved, arrival(site)), site)
  saved.progress.shard -= 1
  assert.deepEqual(awaken(saved, site, 'nova'), { complete: true, count: 3 })
  assert.equal(restore(saved).progress.shard, 9999)
})

test('journal discards unknown, duplicate and unvisited district records', () => {
  const settings = restore({
    places: ['mill', 'mirror'],
    awakened: ['mill', 'mill', 'basin', 'mirror', 'unknown'],
  })
  assert.deepEqual(settings.awakened, new Set(['mill']))
})
