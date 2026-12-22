import test from 'node:test'
import assert from 'node:assert/strict'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { dens, denFor, advance, accept } from '../src/realm/encounters.js'
import {
  pinTrail,
  trailPoint,
  trialInfo,
  travelSite,
  rumorStatus,
  titleFor,
} from '../src/realm/trails.js'
import { home, seals, falls } from '../src/realm/valley.js'

const read = (data = {}) =>
  readJournal({ getItem: () => JSON.stringify({ friends: [], ...data }) }, 'en')
const reload = (s) => {
  let json
  assert.ok(
    saveJournal(
      {
        setItem: (_, value) => {
          json = value
        },
      },
      s,
    ),
  )
  return read(JSON.parse(json))
}
test('one pinned quest survives switches, advancing another quest and a reload', () => {
  const s = read({ tasks: { fox: 1, ray: 2 } })
  const ray = denFor('ray'),
    fox = denFor('fox')
  assert.equal(trailPoint(s), fox.steps[0])
  assert.equal(pinTrail(s, ray), ray.steps[1])
  assert.equal(advance(s, fox, fox.steps[0]), true)
  const copy = reload(s)
  assert.equal(copy.trail, 'ray')
  assert.equal(trailPoint(copy), ray.steps[1])
  assert.equal(pinTrail(copy, fox), fox.steps[1])
  assert.equal(trialInfo(copy, fox).stage, 1)
  assert.ok(advance(copy, fox, fox, 'bloom'))
  assert.equal(trailPoint(reload(copy)), fox)
  assert.equal(trialInfo(copy, fox).goal, 'Invite Flora')
  pinTrail(copy, null)
  assert.equal(trailPoint(reload(copy)), null)
  assert.deepEqual(reload(copy).tasks, { fox: 3, ray: 2 })
})
test('a journal cannot track an arbitrary location or a recruited companion', () => {
  for (const trail of [null, 14, 'unknown', 'constructor', { x: 3 }, 'owl']) {
    const s = read({ trail, friends: ['owl'] })
    assert.equal(trailPoint(s), null)
    assert.equal(pinTrail(s, denFor('owl')), null)
  }
})
test('rumors never disclose a hidden den in either language, even when it can spawn', () => {
  for (const zh of [true, false]) {
    const s = read({
      zh,
      night: true,
      found: seals.map((d) => d.id),
      victories: ['ember'],
      chimes: ['bridge', 'summit', 'lake'],
    })
    for (const d of dens.filter((d) => d.rare)) {
      s.night = d.id === 'hare'
      const mark = pinTrail(s, d)
      assert.equal(mark.type, 'rumor')
      assert.equal(mark.x, d.area.x)
      assert.equal(mark.z, d.area.z)
      assert.notDeepEqual([mark.x, mark.z], [d.x, d.z])
      assert.notEqual(titleFor(s, d), zh ? d.zh : d.en)
      assert.ok(accept(s, d, d))
      const next = reload(s)
      assert.equal(trailPoint(next), d.steps[0])
      assert.equal(titleFor(next, d), zh ? d.zh : d.en)
    }
  }
})
test('unlocked destinations are the only travel shortcuts', () => {
  const s = read()
  assert.equal(travelSite(s, dens[0]), home)
  for (const d of dens.slice(1)) assert.equal(travelSite(s, d), null)
  s.places.add('falls')
  assert.equal(travelSite(s, denFor('hare')), falls)
  s.found.add('spire')
  assert.equal(travelSite(s, denFor('hart')), seals[0])
  assert.equal(travelSite(s, denFor('ember')), null)
})
test('live rumor hints reflect permanent and time-dependent requirements', () => {
  const s = read(),
    d = denFor('hare')
  assert.match(rumorStatus(s, d), /0 \/ 3/)
  s.chimes = new Set(['lake', 'bridge', 'summit'])
  assert.match(rumorStatus(s, d), /night/)
  s.night = true
  assert.equal(rumorStatus(s, d), 'Search the area')
  s.zh = true
  assert.equal(rumorStatus(s, d), '搜尋附近')
})
