import assert from 'node:assert/strict'
import test from 'node:test'
import { meet } from '../src/realm/first-light.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { streetLife } from '../src/realm/street-life.js'
import { streetStory } from '../src/realm/street-stories.js'
import {
  chartStep,
  collectPrisms,
  instrument,
  inviteRays,
  lightPrism,
  prismLights,
  rayNames,
  starDial,
  stargazeHint,
  starPrompt,
} from '../src/realm/star-watch.js'
import { moonsail, newPilot, village } from '../src/realm/valley.js'

const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
const visitor = (chart) => reload({ places: [moonsail.id], met: ['luma'], hour: 20, chart })
const at = (x, z) => ({ ...newPilot(), x: moonsail.x + x, y: moonsail.y, z: moonsail.z + z })
const west = at(-10, 4.7),
  east = at(10, 4.7),
  dial = at(0, 1.7)

// Use the real resident menu, collecting buttons by label as both calf
// names share an icon. Save callbacks record the state at click time.
function menu(s, who = 'luma') {
  const life = streetLife()
  life.update(s.hour, who === 'pip' ? village : at(0, 9))
  const actor = who === 'luma' ? life.observer : life.actors.find((a) => a.id === who)
  const replies = []
  const report = { replies, receipts: [], words: [] }
  const tr = (en, zh) => (s.zh ? zh : en)
  function save() {
    report.saved = reload(s)
    return true
  }
  streetStory(actor, s, {
    tr,
    save,
    line(text) {
      replies.length = 0
      report.words.push(tr(...text))
    },
    choice(icon, label, click) {
      const reply = { icon, label, click, disabled: false }
      replies.push(reply)
      return reply
    },
    paid(a) {
      report.receipts.push(a.id)
      return save()
    },
    mark(text) {
      report.note = text
    },
    action(_, go) {
      report.track = go
    },
    follow(place) {
      report.place = place
    },
    back() {},
    leave() {},
  })
  report.pick = (icon) => replies.find((r) => r.icon === icon)
  return report
}

test('Pip offers directions, but Luma opens the quest only after the visitor accepts', () => {
  const s = reload({ hour: 20 })
  const gossip = menu(s, 'pip')
  gossip.pick('stars').click()
  gossip.track()
  assert.equal(gossip.place, moonsail)
  assert.equal(s.chart, undefined)
  s.places.add(moonsail.id)
  assert.equal(instrument({ ...s, chart: 'chart' }, west), undefined)
  meet(s, 'luma')
  assert.equal(instrument({ ...s, places: new Set(), chart: 'chart' }, west), undefined)
  const talk = menu(s)
  assert.match(stargazeHint(s, dial), /Luma/)
  assert.equal(instrument(s, west), undefined)
  talk.pick('ask').click()
  assert.equal(s.chart, undefined)
  const next = menu(s)
  next.pick('favor').click()
  assert.equal(next.saved.chart, 'chart')
  assert.equal(instrument(next.saved, west), 'west')
  assert.equal(instrument(next.saved, east), 'east')
  assert.equal(menu(next.saved, 'pip').pick('stars'), undefined)
  assert.equal(menu(next.saved).pick('favor'), undefined)
})

test('The two physical prisms work in either order, stay lit after a reload and require solid footing', () => {
  for (const [first, other, flag, side] of [
    [west, east, 1, 'west'],
    [east, west, 2, 'east'],
  ]) {
    let s = visitor('chart')
    assert.equal(prismLights(s), 0)
    for (const patch of [
      { flying: true },
      { landing: true },
      { court: true },
      { onGround: false },
      { y: moonsail.y + 2 },
      { z: moonsail.z + 6.2 },
    ]) {
      assert.equal(lightPrism(s, { ...first, ...patch }), false)
    }
    assert.equal(instrument(s, dial), undefined)
    assert.equal(s.chart, 'chart')
    assert.match(starPrompt(s, first), /prism/)
    assert.match(starPrompt({ ...s, zh: true }, first), /稜鏡/)
    assert.ok(lightPrism(s, first))
    s = reload(s)
    assert.equal(s.chart, side)
    assert.equal(prismLights(s), flag)
    assert.equal(lightPrism(s, first), false)
    assert.equal(instrument(s, dial), undefined)
    assert.ok(lightPrism(s, other))
    s = reload(s)
    assert.equal(s.chart, 'ready')
    assert.equal(prismLights(s), 3)
    assert.equal(instrument(s, dial), 'focus')
    assert.match(chartStep(s), /astrolabe/)
    assert.equal(lightPrism(s, other), false)
  }
})

test('Only three north-aligned stars at the central table summon the family', () => {
  const s = visitor('ready')
  const rings = starDial()
  const start = rings.stops.slice()
  for (const [i, d] of [
    [-1, 1],
    [3, 1],
    [0.5, 1],
    [0, 0],
    [0, 2],
    [0, '-1'],
  ])
    assert.equal(rings.turn(i, d), false)
  assert.deepEqual(rings.stops, start)
  for (let i = 0; i < 8; i++) assert.ok(rings.turn(0, -1))
  assert.deepEqual(rings.stops, start)
  assert.equal(inviteRays(s, dial), false)
  for (const [i, n] of [
    [0, 3],
    [1, 2],
    [2, -3],
  ]) {
    assert.equal(inviteRays(s, dial, rings), false)
    for (let j = 0; j < Math.abs(n); j++) assert.ok(rings.turn(i, Math.sign(n)))
  }
  assert.deepEqual(rings.stops, [0, 0, 0])
  assert.ok(rings.aligned())
  assert.equal(rings.turn(1), false)
  assert.equal(inviteRays(s, west, rings), false)
  assert.equal(inviteRays(s, { ...dial, flying: true }, rings), false)
  assert.equal(inviteRays(visitor('east'), dial, rings), false)
  assert.ok(inviteRays(s, dial, rings))
  const saved = reload(s)
  assert.equal(saved.chart, 'called')
  assert.equal(prismLights(saved), 7)
  assert.equal(starPrompt(saved, dial, true), undefined)
  assert.match(starPrompt(saved, dial, false), /star rays/)
  assert.match(stargazeHint(saved, dial), /Luma/)
  assert.equal(saved.stock.prism, undefined)
  assert.ok(inviteRays(saved, dial))
  assert.equal(saved.chart, 'called')
  assert.deepEqual(starDial().stops, start)
})

for (const [key, zh] of [
  ['comet', false],
  ['ripple', true],
]) {
  test('Naming the calf ' + key + ' pays once and remembers the name on a return visit', () => {
    const s = visitor('called')
    s.zh = zh
    const talk = menu(s)
    const choices = talk.replies.filter((b) => b.icon === 'name')
    assert.equal(choices.length, 2)
    const chosen = rayNames[key].name[+zh]
    assert.equal(s.stock.prism, undefined)
    choices.find((b) => b.label === chosen).click()
    for (const b of choices) b.click()
    assert.deepEqual(talk.receipts, ['luma'])
    const kept = talk.saved
    assert.equal(kept.chart, 'kept')
    assert.equal(kept.rayName, key)
    assert.equal(kept.stock.prism, 2)
    assert.equal(stargazeHint(kept, dial), undefined)
    assert.ok(inviteRays(kept, dial))
    assert.equal(collectPrisms(kept), false)
    assert.equal(kept.stock.prism, 2)
    for (const hour of [5, 20]) {
      const revisit = menu({ ...kept, hour })
      assert.ok(revisit.words[0].includes(chosen))
      assert.equal(revisit.pick('name'), undefined)
    }
  })
}

test('A full bag leaves the naming decision open until both spell prisms fit', () => {
  const s = visitor('called')
  for (const count of [98, 99, -1, 1.2, NaN]) {
    s.stock.prism = count
    assert.equal(collectPrisms(s), false)
    assert.equal(s.stock.prism, count)
    assert.equal(s.chart, 'called')
    if (count >= 98) {
      const talk = menu(s)
      const options = talk.replies.filter((r) => r.icon === 'name')
      assert.equal(options.length, 2)
      assert.ok(options.every((r) => r.disabled))
      options[0].click()
      assert.equal(s.rayName, undefined)
      assert.deepEqual(talk.receipts, [])
    }
  }
  s.stock.prism = 97
  const talk = menu(s)
  talk.pick('name').click()
  assert.equal(talk.saved.stock.prism, 99)
  assert.equal(talk.saved.chart, 'kept')
})

test('Incomplete and malformed journals cannot invent an earned gift or an extra calf name', () => {
  for (const data of [
    { chart: 'called', met: ['luma'] },
    { chart: 'kept', places: [moonsail.id] },
    { chart: 'constructor', met: ['luma'], places: [moonsail.id] },
    { chart: ['ready'], met: ['luma'], places: [moonsail.id] },
  ]) {
    const s = reload({ ...data, rayName: 'comet' })
    assert.equal(s.chart, undefined)
    assert.equal(s.rayName, undefined)
    assert.equal(collectPrisms(s), false)
  }
  assert.equal(reload({ ...visitor('called'), rayName: 'ripple' }).rayName, undefined)
  const legacy = reload({ ...visitor('kept'), rayName: '__proto__' })
  assert.equal(legacy.rayName, 'comet')
  assert.equal(collectPrisms(legacy), false)
})

test('Luma’s two-hour rounds cross midnight with one family signal at minute 47 on each watch', () => {
  const p = at(0, 21),
    life = streetLife()
  const luma = life.walkers.find((a) => a.id === 'luma')
  const calls = []
  for (let i = 0; i < 24 * 600; i++) {
    const hour = (16 + i / 600) % 24
    const already = life.skyFlight
    life.update(hour, p, 0.1)
    const onDuty = hour >= 16 || hour < 8
    assert.equal(life.observer, onDuty ? luma : undefined)
    assert.equal(luma.activity === 'sleep', !onDuty)
    if (life.skyFlight && !already) {
      assert.equal(luma.activity, 'rest')
      assert.ok(luma.signal > 0)
      assert.equal(luma.lookZ, moonsail.z + 15)
      calls.push(Math.round(hour * 60))
    }
    if (!onDuty) assert.equal(life.skyFlight, false)
  }
  assert.deepEqual(
    calls,
    [16, 18, 20, 22, 0, 2, 4, 6].map((h) => h * 60 + 47),
  )
})

test('The family stays in view across midnight and leaves when the signal ends', () => {
  const p = at(0, 11)
  const life = streetLife()
  life.update(23.999, p, 0.1)
  life.callRays()
  life.update(0.001, p, 0.1)
  assert.ok(life.skyFlight)
  for (let i = 0; i < 171; i++) life.update(0.001 + i / 10000, p, 0.1)
  assert.equal(life.skyFlight, false)
})

test('Fast travel and a skipped hour do not replay a missed flight, but the dial works by day', () => {
  const p = at(0, 11),
    life = streetLife()
  life.update(16 + 47 / 60, p, 0.1)
  assert.equal(life.skyFlight, false)
  life.update(18 + 47 / 60, p, 0.1)
  assert.equal(life.skyFlight, false)
  life.update(20 + 46.95 / 60, village, 0.05)
  life.update(20 + 47.05 / 60, p, 0.1)
  assert.equal(life.skyFlight, false)
  life.update(11, p, 0.1)
  assert.equal(life.observer, undefined)
  life.callRays()
  life.update(11.001, p, 0.06)
  assert.ok(life.skyFlight)
  life.update(11.002, village, 0.06)
  assert.equal(life.skyFlight, false)
})
