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
import { home, seals, falls, silkFord } from '../src/realm/valley.js'
import { spiritFrame } from '../src/realm/atlas.js'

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
      places: ['cloudloom'],
      windweave: 1,
      chimes: ['bridge', 'summit', 'lake'],
    })
    for (const d of dens.filter((d) => d.rare)) {
      s.night = d.id === 'hare' || d.id === 'silkmoth'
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
test('the spirit chart keeps local crests legible and eastern rumors at the mill', () => {
  const s = read()
  const chart = (id, p) => spiritFrame(dens.map(site => ({
    point: trailPoint(s, site), site, selected: site.id === id,
  })), p)
  const west = chart('hare', silkFord)
  assert.equal(west.east, false)
  assert.equal(west.marks.length, 7)
  for (const { site, x, y } of west.marks) {
    assert.notEqual(site.id, 'silkmoth')
    assert.ok(x > 0.08 && x < 0.92 && y > 0.08 && y < 0.92)
    for (const other of west.marks)
      if (site !== other.site) assert.ok(Math.hypot(x - other.x, y - other.y) > 0.136)
  }
  const east = chart('silkmoth', home)
  assert.equal(east.east, true)
  assert.equal(east.marks.length, 1)
  const [pin] = east.marks
  assert.equal(pin.site.id, 'silkmoth')
  assert.equal(pin.x, 0.5 + (silkFord.x - east.x) / east.width)
  assert.equal(pin.y, 0.5 + (silkFord.z - east.z) / east.width)
  const shifted = chart('silkmoth', silkFord).marks[0]
  assert.ok(Math.abs(shifted.x - pin.x) > 0.068)
  s.tasks.silkmoth = 1
  const active = chart('silkmoth', home)
  assert.equal(active.x, east.x)
  assert.equal(active.z, east.z)
  assert.equal(active.width, east.width)
  assert.equal(active.marks[0].entry.point, pin.site.steps[0])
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
