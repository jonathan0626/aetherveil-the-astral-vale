import { skyline } from '../src/realm/valley.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { blink, echoes, hostNear, hosts, journey, spellbook } from '../src/realm/journey.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { hamlet } from '../src/realm/hamlet.js'
import {
  falls,
  havens,
  sanctuaries,
  landmarks,
  move,
  newPilot,
  obstacles,
  radius,
  surface,
  travel,
  village,
} from '../src/realm/valley.js'

const empty = obstacles([])
const start = () => readJournal(null, 'en')
const almost = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`)

test('Moonveil arrival can reveal the hidden chime without collecting it', () => {
  const p = newPilot()
  const book = journey(start())
  travel(p, falls)
  assert.equal(book.cast('nova', p, empty, 0).revealed, 1)
  assert.ok(book.visible(echoes.find((s) => s.id === 'waterfall')))
  assert.equal(book.tick(p, 1).site, falls)
  assert.equal(book.tick(p, 2), null)
})
test('Wildbloom adds speed even at full sprint', () => {
  for (const flying of [false, true]) {
    const speed = (bloom) => {
      const p = { ...newPilot(), flying }
      for (let i = 0; i < 12; i++) move(p, { forward: 1, fast: true, bloom }, 0.02, empty)
      return -p.vz
    }
    assert.ok(speed(true) > speed(false))
  }
})

test('Starstep sweeps the route before committing and cannot bypass a thin wall or post', () => {
  const barrier = { x: 0, z: 72, w: 8, d: 0.03, bottom: 3, top: 12 }
  const post = { x: 0, z: 72, r: 0.045, top: 12 }
  for (const world of [obstacles([], [barrier]), obstacles([post])]) {
    const p = { ...newPilot(), vx: 2, vy: 1, vz: -3 }
    assert.equal(blink(p, world), true)
    assert.ok(p.z > 72 && p.z < 72.6)
    assert.equal(world.blocked(p.x, p.y, p.z), false)
    assert.deepEqual([p.vx, p.vy, p.vz], [0, 0, 0])
    const before = { ...p }
    const book = journey(start())
    assert.deepEqual(book.cast('blink', p, world, 3), { blocked: true })
    assert.deepEqual(p, before)
    assert.equal(book.ready.blink, 0, 'a blocked attempt must not spend its cooldown')
    p.yaw = Math.PI
    assert.ok(book.cast('blink', p, world, 3))
    almost(p.z - before.z, 12)
  }
})

test('Starstep follows the deck and respects both sides of its parapet until airborne', () => {
  const p = { ...newPilot(), z: 0, y: surface(0, 0) }
  assert.equal(blink(p, empty), true)
  almost(p.z, -12)
  almost(p.y, surface(0, p.z))
  assert.equal(p.onGround, true)
  for (const sign of [-1, 1]) {
    const deck = { ...p, yaw: (sign * Math.PI) / 2 }
    const lake = { ...p, x: sign * 7, y: surface(sign * 7, p.z), yaw: -deck.yaw }
    assert.ok(blink(deck, empty))
    assert.ok(sign * deck.x > 3 && sign * deck.x < 4)
    assert.ok(blink(lake, empty))
    assert.ok(sign * lake.x >= 5 && sign * lake.x < 6)
    assert.ok(lake.y < 1)
    const flying = { ...p, flying: true, y: 30, yaw: deck.yaw }
    assert.ok(blink(flying, empty))
    almost(flying.x, sign * 12)
    assert.ok(flying.flying && !flying.onGround && flying.y === 30)
  }
})

test('midair Starstep neither flies beyond the valley nor tunnels into a suspended platform', () => {
  const flying = { ...newPilot(), flying: true, onGround: false, y: 92 }
  const p = { ...flying, z: 4 - radius }
  assert.ok(blink(p, empty))
  assert.ok(-p.z > radius - 0.3 && -p.z < radius)
  const world = obstacles([{ x: 0, z: 70, r: 1, bottom: 93, top: 95 }])
  const under = { ...flying, y: 90 }
  assert.ok(blink(flying, world))
  assert.ok(flying.z > 71)
  assert.ok(blink(under, world))
  almost(under.z, 66)
})

test('all Lamplight hosts can be approached from the square without crossing a counter', () => {
  const villageModel = hamlet(new Scene(), null, village, true)
  const world = obstacles(villageModel.solids, villageModel.lintels)
  assert.equal(hostNear(village), undefined)
  assert.deepEqual(new Set(hosts.map((s) => s.id)), new Set(['owl', 'fox', 'hare']))
  for (const host of hosts) {
    const p = { ...newPilot(), x: village.x, y: village.y, z: host.z }
    p.yaw = (Math.sign(host.x - p.x) * Math.PI) / 2
    assert.equal(hostNear(p), undefined)
    assert.ok(blink(p, world))
    assert.equal(world.blocked(p.x, p.y, p.z), false)
    assert.equal(hostNear(p), host)
    assert.equal(hostNear({ ...p, y: p.y + 5 }), undefined)
  }
})

test('Nova uses spherical range and an expired reveal cannot be claimed', () => {
  const settings = start()
  const book = journey(settings)
  const first = book.next(newPilot())
  assert.equal(first.id, 'bridge')
  assert.equal(book.tick(first, 0), null)
  assert.equal(book.cast('nova', { ...first, y: first.y + 22.01 }, empty, 0).revealed, 0)
  assert.equal(book.cast('nova', { ...first, y: first.y + 22 }, empty, 4).revealed, 1)
  assert.equal(book.tick(newPilot(), 28.99), null)
  assert.equal(book.visible(first), true)
  assert.equal(book.tick(first, 29), null)
  assert.equal(book.visible(first), false)
  assert.equal(settings.chimes.size, 0)
})

test('new landmarks unlock once, without consuming a chime discovered on the same frame', () => {
  const settings = start()
  const book = journey(settings)
  for (const [i, site] of landmarks.entries()) {
    const note = echoes.find((s) => Math.hypot(s.x - site.x, s.z - site.z) < 14)
    const now = 10 * i
    if (
      skyline.includes(site) ||
      site.species ||
      havens.includes(site) ||
      sanctuaries.includes(site) ||
      site.spell
    ) {
      assert.equal(note, undefined)
      assert.deepEqual(book.tick(site, now), { site })
      assert.equal(book.tick(site, now + 1), null)
      continue
    }
    assert.ok(note, site.id)
    assert.equal(book.tick({ ...site, y: site.y + 20 }, now), null)
    assert.equal(book.cast('nova', note, empty, now).revealed, 1)
    assert.deepEqual(book.tick(note, now), { site })
    assert.ok(settings.places.has(site.id))
    assert.deepEqual(book.tick(note, now + 0.01), { note })
    assert.equal(book.visible(note), false)
    const p = newPilot()
    travel(p, site)
    assert.equal(book.tick(p, now + 0.02), null)
    assert.equal(book.cast('nova', note, empty, now + 5).revealed, 0)
  }
  assert.equal(settings.chimes.size, 2)
  assert.equal(settings.found.size, 0)
})

test('Bloom expires independently of its cooldown and other spells remain usable', () => {
  const book = journey(start())
  const p = newPilot()
  assert.equal(book.cast('toString', p, empty, 0), null)
  assert.ok(!book.boosted(0))
  assert.ok(book.cast('bloom', p, empty, 2))
  assert.ok(book.cast('blink', p, empty, 2))
  assert.ok(book.cast('nova', p, empty, 2))
  assert.equal(book.ready.bloom, 2 + spellbook.bloom)
  assert.ok(book.boosted(6.99))
  assert.ok(!book.boosted(7))
  assert.equal(book.cast('bloom', p, empty, 7), null)
  assert.ok(!book.boosted(7.9))
  assert.ok(book.cast('bloom', p, empty, 8))
  assert.ok(book.boosted(8))
})

test('six unique chimes grant rapid blink, and the journal persists progress but not spell timers', () => {
  const settings = start()
  const book = journey(settings)
  assert.equal(echoes.length, 6)
  let now = 0
  for (const [i, note] of echoes.entries()) {
    assert.equal(book.next(note), note)
    assert.equal(book.done(), false)
    assert.ok(book.cast('blink', newPilot(), empty, now))
    almost(book.ready.blink - now, spellbook.blink)
    book.tick(note, now)
    assert.equal(book.cast('nova', note, empty, now).revealed, 1)
    assert.equal(book.tick({ ...note, y: note.y + 3 }, now), null)
    assert.deepEqual(book.tick(note, now + 1), { note })
    assert.equal(book.tick(note, now + 2), null)
    assert.equal(settings.chimes.size, i + 1)
    now += 8
  }
  assert.equal(book.next(newPilot()), undefined)
  assert.ok(book.done())
  assert.ok(book.cast('blink', newPilot(), empty, now))
  almost(book.ready.blink - now, 0.42)
  assert.equal(book.cast('blink', newPilot(), empty, now + 0.4), null)
  assert.ok(book.cast('blink', newPilot(), empty, now + 0.42))
  assert.ok(book.cast('bloom', newPilot(), empty, now + 1))
  const data = new Map()
  const storage = { setItem: (key, text) => data.set(key, text), getItem: (key) => data.get(key) }
  assert.equal(saveJournal(storage, settings), true)
  const restored = readJournal(storage, 'zh-TW')
  assert.deepEqual(restored.chimes, settings.chimes)
  assert.deepEqual(restored.places, settings.places)
  const resume = journey(restored)
  assert.ok(resume.done() && !resume.boosted(0))
  assert.ok(resume.cast('blink', newPilot(), empty, 0))
  almost(resume.ready.blink, 0.42)
})

test('malformed or duplicated local records cannot manufacture a completion bonus', () => {
  const raw = {
    chimes: ['bridge', 'bridge', 'owl', 'fox', 'sun', 'home'],
    places: ['fox', 'falls', 'falls'],
  }
  const settings = readJournal({ getItem: () => JSON.stringify(raw) }, 'en')
  assert.deepEqual(settings.chimes, new Set(['bridge']))
  assert.deepEqual(settings.places, new Set(['falls']))
  assert.equal(journey(settings).done(), false)
})

test('casting elsewhere preserves the full reveal window of each chime', () => {
  const book = journey(start())
  const [bridge, market] = echoes
  assert.equal(book.cast('nova', bridge, empty, 0).revealed, 1)
  assert.equal(book.cast('nova', market, empty, 5).revealed, 1)
  assert.ok(book.visible(bridge))
  assert.ok(book.visible(market))
  book.tick(newPilot(), 25)
  assert.ok(!book.visible(bridge))
  assert.ok(book.visible(market))
  book.tick(newPilot(), 30)
  assert.ok(!book.visible(market))
})
