import assert from 'node:assert/strict'
import test from 'node:test'
import { streetLife, activityName } from '../src/realm/street-life.js'
import { cloudloom, village } from '../src/realm/valley.js'
import { streetStory } from '../src/realm/street-stories.js'
import { townsfolkEyes } from '../src/realm/townsfolk.js'
import { marketCamera } from '../src/realm/market-camera.js'
import { greetings, meet, readPrelude } from '../src/realm/first-light.js'

function arrive(hour) {
  const street = streetLife()
  const p = { ...cloudloom, z: cloudloom.z + 14, yaw: 0, onGround: true }
  street.update(hour, p)
  const [iri, courier] = street.present
  assert.equal(iri.id, 'iri')
  assert.equal(courier.id, 'kestrel')
  return { street, p, iri, courier }
}

test('Both watch shifts meet without a jump, remain approachable and leave the bell lane clear', () => {
  const { street, p, iri, courier } = arrive(0)
  const prior = new Map()
  const frame = marketCamera()
  for (let minute = 0; minute <= 1440; minute++) {
    street.update((minute % 1440) / 60, p, 1)
    for (const a of street.present) {
      const dx = (a.x - p.x) * (a === iri ? -1 : 1)
      assert.ok(dx >= 3 && dx <= 8)
      assert.ok(a.z >= cloudloom.z + 3 && a.z <= cloudloom.z + 12)
      const prev = prior.get(a)
      if (prev) assert.ok(Math.hypot(a.x - prev.x, a.z - prev.z) < 1.02)
      prior.set(a, { x: a.x, z: a.z })
      assert.notEqual(a.activity, 'sleep')
      assert.ok(activityName(a, true) && activityName(a, false))
      assert.equal(street.nearby({ ...p, x: a.x, z: a.z + 2 }), a)
    }
  }
  street.update(12, p)
  assert.ok(!iri.offDuty && courier.offDuty)
  street.update(1, p)
  assert.ok(iri.offDuty && !courier.offDuty)
  street.update(17.55, p)
  assert.equal(iri.activity, 'chat')
  assert.equal(courier.activity, 'chat')
  assert.equal(iri.lookX, courier.x)
  assert.equal(courier.lookX, iri.x)
  for (const a of street.present) {
    a.eyeLevel = townsfolkEyes[a.id]
    for (const aspect of [0.5, 1.78]) {
      const { eye } = frame(a, aspect)
      assert.ok(eye.z > a.z + 2 && eye.y > a.y + a.eyeLevel)
    }
  }
  street.update(17.58, village)
  assert.ok(!street.present.includes(iri) && !street.present.includes(courier))
})

test('First meetings stay optional and persist without changing older journeys', () => {
  const legacy = { met: ['bram'], lesson: 8 }
  const s = readPrelude(legacy)
  assert.deepEqual(s, { met: ['bram'] })
  for (const id of ['iri', 'kestrel']) {
    assert.ok(greetings[id][0].every(line => line.length))
    meet(s, id)
    meet(s, id)
  }
  assert.deepEqual(readPrelude(s), { met: ['bram', 'iri', 'kestrel'] })
  assert.deepEqual(legacy.met, ['bram'])
})

function hear(a, s) {
  const ui = {
    tr: (en, zh) => s.zh ? zh : en,
    line: words => { ui.words = ui.tr(...words) },
    choice: (kind, label, run) => { ui[kind] = run },
    action() {}, back() {}, leave() {},
    paid() { ui.claims++; return true },
    mark(text) { ui.status = text },
    claims: 0,
  }
  streetStory(a, s, ui)
  return ui
}

test('Each speaker gives bilingual clues without starting or advancing either secret', () => {
  const { iri, courier } = arrive(7)
  for (const a of [iri, courier]) for (const zh of [false, true]) {
    const s = { zh }
    const ui = hear(a, s)
    assert.notEqual(ui.words, hear(a, { ...s, night: true }).words)
    ui.ask()
    assert.match(ui.words, zh ? /緋絹風磨/ : /Silk Mill/)
    ui.stars()
    assert.match(ui.words, zh ? /西.*東.*中/ : /west.*east.*middle/)
    assert.equal(s.windweave, undefined)
    const after = hear(a, { zh, windweave: 1 })
    after.stars()
    assert.notEqual(ui.words, after.words)
  }
})

test('Only Kestrel takes the spool, even off duty. A full purse can be retried, never double paid', () => {
  const { iri, courier } = arrive(12)
  const s = { zh: true, windweave: 3, progress: { coins: 999999 } }
  const hint = hear(iri, s)
  assert.equal(hint.take, undefined)
  hint.ask()
  assert.match(hint.words, /風隼/)
  const full = hear(courier, s)
  full.take()
  assert.match(full.words, /錢袋/)
  assert.equal(full.claims, 0)
  assert.equal(s.windweave, 3)
  s.progress.coins = 10
  const visit = hear(courier, s)
  visit.take()
  visit.take()
  assert.equal(visit.claims, 1)
  assert.equal(s.progress.coins, 26)
  assert.equal(s.windweave, 7)
  assert.equal(hear(courier, s).take, undefined)
})
