import test from 'node:test'
import assert from 'node:assert/strict'
import { activeId, awake, unlocked } from '../src/realm/bond.js'
import {
  accept,
  advance,
  denFor,
  invite,
  nearbyDen,
  objective,
  pending,
  phaseOf,
  stepFor,
  visibleInWild,
} from '../src/realm/encounters.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { journey } from '../src/realm/journey.js'
import { obstacles, seals, silkFord, surface } from '../src/realm/valley.js'
import { silkMill } from '../src/realm/silk-mill.js'

const read = (raw = {}) => readJournal({ getItem: () => JSON.stringify(raw) }, 'en')
const allSeals = seals.map((s) => s.id)
const chimes = ['bridge', 'lantern', 'waterfall']
const above = (point) => ({ ...point, y: point.y + 8 })
const flying = (point) => ({ ...point, flying: true })

function reload(s) {
  const storage = new Map()
  assert.ok(saveJournal({ setItem: (key, value) => storage.set(key, value) }, s))
  return readJournal({ getItem: (key) => storage.get(key) }, 'en')
}

function begin(s, den) {
  assert.equal(nearbyDen(s, den), den)
  assert.equal(phaseOf(s, den), 'offer')
  assert.equal(accept(s, den, above(den)), false)
  assert.equal(invite(s, den, den), false)
  assert.equal(accept(s, den, den), true)
  assert.equal(accept(s, den, den), false)
  assert.equal(phaseOf(s, den), 'active')
  assert.equal(invite(s, den, den), false)
}

function finish(s, den) {
  assert.equal(phaseOf(s, den), 'ready')
  assert.equal(unlocked(s, den.id), false)
  assert.equal(invite(s, den, above(den)), false)
  assert.equal(invite(s, den, den).id, den.id)
  assert.ok(unlocked(s, den.id))
  assert.equal(s.tasks[den.id], undefined)
  assert.equal(visibleInWild(s, den), false)
  assert.equal(invite(s, den, den), false)
}

test('the entire Moonsilk trial can be walked between the mill sails and dye line', () => {
  const den = denFor('silkmoth')
  const { solids, lintels } = silkMill(silkFord, true)
  const world = obstacles(solids, lintels)
  let from = den
  for (const to of den.steps) {
    for (let i = 0; i <= 100; i++) {
      const x = from.x + (to.x - from.x) * i / 100
      const z = from.z + (to.z - from.z) * i / 100
      assert.ok(!world.blocked(x, surface(x, z), z))
    }
    from = to
  }
})

test('Moonsilk follows the Cloudloom bells at night and stays until its wing is mended', () => {
  const den = denFor('silkmoth')
  const s = read({ night: true, places: ['cloudloom'], windweave: 2, tasks: { silkmoth: 2 } })
  assert.equal(visibleInWild(s, den), false)
  assert.equal(s.tasks.silkmoth, undefined)
  s.windweave |= 1
  s.night = false
  assert.equal(visibleInWild(s, den), false)
  s.night = true
  begin(s, den)
  const [dyes, thread] = den.steps
  assert.equal(advance(s, den, den, 'bloom'), false)
  assert.equal(advance(s, den, dyes, 'bloom'), true)
  s.night = false
  const next = reload(s)
  assert.equal(stepFor(next, den), thread)
  assert.equal(advance(next, den, thread), true)
  assert.equal(advance(next, den, thread, 'nova'), false)
  assert.equal(advance(next, den, den, 'nova'), true)
  finish(next, den)
  assert.deepEqual([...reload(next).friends], ['silkmoth'])
})

test('a real chime satisfies Lumen but only a visit to the den recruits the drake', () => {
  const s = read()
  const den = denFor('lumen')
  begin(s, den)
  assert.equal(advance(s, den, den), false)
  const route = journey(s)
  const bridge = den.steps[0]
  route.cast('nova', bridge, {}, 0)
  assert.equal(route.tick(bridge, 1).note.id, 'bridge')
  assert.ok(advance(s, den, bridge))
  assert.equal(awake(s), false)
  finish(s, den)
  assert.equal(awake(reload(s)), true)
})

test('Flora needs her petal before a nearby Wildbloom cast', () => {
  const s = read()
  const den = denFor('fox')
  const [petal, bloom] = den.steps
  assert.equal(advance(s, den, petal), false)
  begin(s, den)
  assert.equal(pending(s), petal)
  assert.equal(advance(s, den, bloom, 'bloom'), false)
  assert.equal(advance(s, den, above(petal)), false)
  assert.ok(advance(s, den, petal))
  assert.equal(objective(s, den), bloom)
  assert.equal(advance(s, den, bloom, 'nova'), false)
  assert.equal(advance(s, den, petal, 'bloom'), false)
  assert.ok(advance(s, den, bloom, 'bloom'))
  finish(s, den)
  assert.equal(pending(s), undefined)
  assert.equal(activeId(s), 'fox')
})

test('Rime requires the exact four notes, in order, at the den', () => {
  const s = read()
  const den = denFor('owl')
  begin(s, den)
  const song = [1, 0, 2, 1]
  for (const attempt of [
    null,
    '1021',
    Array(4),
    [1, 0, 2],
    [1, 0, 2, 1, 1],
    [1, 2, 0, 1],
    [1, '0', 2, 1],
  ]) {
    assert.equal(advance(s, den, den, 'tune', attempt), false)
  }
  assert.equal(advance(s, den, den, 'nova', song), false)
  assert.equal(advance(s, den, above(den), 'tune', song), false)
  assert.ok(advance(s, den, den, 'tune', song))
  finish(s, den)
})

test('Sol requires the broom and both flight rings in order, then a return to the den', () => {
  const s = read()
  const den = denFor('ray')
  const [first, second] = den.steps
  begin(s, den)
  assert.equal(advance(s, den, first), false)
  assert.equal(advance(s, den, flying(above(first))), false)
  assert.equal(advance(s, den, flying(second)), false)
  assert.ok(advance(s, den, flying(first)))
  assert.equal(advance(s, den, flying(first)), false)
  assert.ok(advance(s, den, flying(second)))
  assert.equal(invite(s, den, second), false)
  finish(reload(s), den)
})

test('Luna appears after three chimes at night and a partial encounter survives dawn and reload', () => {
  const den = denFor('hare')
  const s = read({ friends: [], night: true, chimes: chimes.slice(0, 2) })
  assert.equal(nearbyDen(s, den), undefined)
  assert.equal(objective(s, den), den.area)
  assert.equal(accept(s, den, den), false)
  s.night = false
  s.chimes.add(chimes[2])
  assert.equal(accept(s, den, den), false)
  s.night = true
  begin(s, den)
  const [first, second, nova] = den.steps
  assert.equal(advance(s, den, second), false)
  assert.ok(advance(s, den, first))
  s.night = false
  const after = reload(s)
  assert.equal(nearbyDen(after, den), den)
  assert.equal(pending(after), second)
  assert.equal(invite(after, den, den), false)
  assert.ok(advance(after, den, second))
  assert.equal(advance(after, den, second, 'nova'), false)
  assert.equal(advance(after, den, nova, 'bloom'), false)
  assert.ok(advance(after, den, nova, 'nova'))
  finish(after, den)
})

test('Cinder needs the Emberfield victory and daylight to start, then both updrafts and a song', () => {
  const den = denFor('ember')
  const s = read({ victories: ['crown'] })
  assert.equal(accept(s, den, den), false)
  s.victories.add('ember')
  s.night = true
  assert.equal(accept(s, den, den), false)
  s.night = false
  begin(s, den)
  const [first, second] = den.steps
  const song = [0, 2, 1, 0, 1, 2]
  assert.equal(advance(s, den, den, 'tune', song), false)
  assert.ok(advance(s, den, flying(first)))
  assert.ok(advance(s, den, flying(second)))
  s.night = true
  const after = reload(s)
  assert.equal(objective(after, den), den)
  assert.equal(advance(after, den, den, 'tune', [1, 0, 2, 1]), false)
  assert.ok(advance(after, den, den, 'tune', song))
  finish(after, den)
})

test('Sylvan needs all seals, Wildbloom, the seed and spark, then Resonance', () => {
  const den = denFor('hart')
  const s = read({ friends: [], found: allSeals.slice(1) })
  assert.equal(accept(s, den, den), false)
  s.found.add(allSeals[0])
  begin(s, den)
  const [bloom, seed, spark, nova] = den.steps
  assert.equal(advance(s, den, bloom, 'nova'), false)
  assert.ok(advance(s, den, bloom, 'bloom'))
  assert.equal(advance(s, den, spark), false)
  assert.ok(advance(s, den, seed))
  assert.ok(advance(s, den, spark))
  assert.ok(advance(s, den, nova, 'nova'))
  finish(s, den)
  assert.deepEqual([...reload(s).friends], ['hart'])
})

test('new journals do not turn seals or chimes into friends on reload', () => {
  const s = read()
  for (const id of allSeals) s.found.add(id)
  s.chimes.add('bridge')
  const after = reload(s)
  assert.equal(after.friends.size, 0)
  assert.equal(awake(after), false)
  finish(after, denFor('lumen'))
  assert.deepEqual([...reload(after).friends], ['lumen'])
})

test('only legacy saves without a friends field infer the original four companions', () => {
  const progress = { found: allSeals, chimes, victories: ['ember'] }
  const legacy = reload(read(progress))
  assert.deepEqual(legacy.friends, new Set(['lumen', 'fox', 'owl', 'ray']))
  for (const friends of [[], null, 'fox', { fox: true }]) {
    assert.equal(read({ ...progress, friends }).friends.size, 0)
  }
  const explicit = read({ friends: ['ray', 'ray', 'unknown'], chimes })
  finish(explicit, denFor('lumen'))
  assert.equal(activeId(explicit), 'ray')
  assert.deepEqual(reload(explicit).friends, new Set(['ray', 'lumen']))
})

test('journals discard unknown, malformed, out-of-range and already completed tasks', () => {
  const s = read({
    friends: ['owl'],
    tasks: { unknown: 1, owl: 1, fox: 2, ray: 4, ember: -1, hare: 1.5, hart: '2', lumen: 0 },
  })
  assert.deepEqual(s.tasks, { fox: 2 })
  assert.equal(stepFor(s, denFor('fox')).type, 'bloom')
  assert.equal(visibleInWild(s, denFor('owl')), false)
  assert.deepEqual(read({ tasks: null }).tasks, {})
})

test('stale task counters cannot replace missing chimes, a boss victory or all five seals', () => {
  const s = read({
    friends: [],
    chimes: ['invalid'],
    victories: ['crown'],
    found: allSeals.slice(1),
    tasks: { lumen: 2, hare: 4, ember: 4, hart: 5 },
  })
  for (const id of ['lumen', 'hare', 'ember', 'hart']) {
    const den = denFor(id)
    assert.equal(invite(s, den, den), false, id)
    if (den.rare) assert.equal(visibleInWild(s, den), false, id)
  }
  assert.equal(s.friends.size, 0)
})
