import test from 'node:test'
import assert from 'node:assert/strict'
import { sites, gates, surface, village, orchard, sunpost, mistfen, moonsail, aqueduct, cloudloom } from '../src/realm/valley.js'
import { streetLife, awakeAt, activityName } from '../src/realm/street-life.js'
import { keepers, keeperFor } from '../src/realm/constellations.js'
import { lit, landmarks, nextStar, stepHint, stepSite, reward, joinStars } from '../src/realm/star-trails.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { greetings, meet } from '../src/realm/first-light.js'
import { riddles, roadTalk } from '../src/realm/road-talk.js'
import { plate, badge, woodcut } from '../src/realm/star-plates.js'
import { starPoint } from '../src/realm/sky-sign.js'
import { marketCamera } from '../src/realm/market-camera.js'

const reload = data => readJournal({ getItem: () => JSON.stringify(data) }, 'zh-TW')
const restore = s => reload(JSON.parse(encodeJournal(s)))
const original = sites.filter(place => place !== cloudloom)
const ids = original.map(site => site.id)
const site = id => sites.find(place => place.id === id)
function veteran(changes) {
  return reload({
    found: ids, places: ids, signals: ids, photos: ids, awakened: ids, voices: ids,
    chimes: ['bridge', 'lantern'], mintBed: { leaf: 'brewed' }, fen: 'kept', chart: 'kept',
    mail: { phase: 'sent' }, harvest: 'bottled', sluices: 7, opened: ['landing'],
    fieldwork: { spirefall: 4, canopy: 4, kiln: 4 },
    met: ['fox', 'pip', 'reed', 'bram', 'luma'], progress: { coins: 33 },
    ...changes,
  })
}

test('eight trails still cover the original 31 sites without a new requirement for old saves', () => {
  assert.equal(keepers.length, 8)
  assert.equal(sites.length, 32)
  assert.equal(original.length, 31)
  assert.equal(keeperFor(cloudloom), undefined)
  assert.equal(starPoint(cloudloom), undefined)
  assert.equal(keepers.flatMap(k => k.stops).length, original.length)
  assert.deepEqual(new Set(keepers.flatMap(k => k.stops)), new Set(original))
  assert.deepEqual(Object.keys(landmarks).sort(), [...ids].sort())
  assert.equal(keeperFor({ ...sites[0] }), undefined)
  for (const gate of gates) assert.equal(lit(veteran(), gate), false)
  const empty = reload({})
  for (const place of original) {
    assert.ok(keeperFor(place).stops.includes(place))
    assert.equal(lit(empty, place), false)
    assert.ok(sites.includes(stepSite(empty, place)))
    const anchor = starPoint(place)
    assert.ok([anchor.x,anchor.y,anchor.z].every(Number.isFinite), place.id)
    assert.ok(anchor.y > place.y)
    for (const zh of [false, true]) {
      empty.zh = zh
      const hint = stepHint(empty, place)
      assert.match(hint, zh ? /[一-龥]/ : /[a-z]/, place.id)
      assert.doesNotMatch(hint, /undefined|NaN/)
    }
  }
  const shapes = new Set()
  for (const k of keepers) {
    assert.ok(k.stops.includes(k.home))
    assert.equal(k.stops.length, k.lights.length)
    assert.equal(greetings[k.id][0], k.greeting)
    assert.ok(k.greeting.every(Boolean))
    assert.ok(woodcut(k.id).includes('path'))
    assert.ok(!plate(k, k.stops.map(() => true)).includes('undefined'))
    shapes.add(badge(k))
  }
  assert.equal(shapes.size, 8)
})

test('returning visitors keep their photos, letters, surveys and cuttings and cannot duplicate gold', () => {
  let s = veteran()
  assert.equal(s.skies, undefined)
  let gold = 33
  for (const k of keepers) {
    assert.equal(nextStar(s,k), undefined, k.id)
    assert.equal(joinStars(s,k), false, 'speaking still matters')
    meet(s,k.id)
    assert.ok(joinStars(s,k), k.id)
    gold += reward(k)
    assert.equal(s.progress.coins, gold)
    assert.equal(joinStars(s,k), false)
    s = restore(s)
    assert.ok(s.skies.has(k.id))
    assert.equal(joinStars(s,k), false)
    assert.equal(s.progress.coins, gold)
  }
  assert.equal(gold, 33 + 4 * original.length)
  assert.equal(s.skies.size, keepers.length)
  assert.equal(s.mintBed.leaf, 'brewed')
  assert.equal(s.mail.phase, 'sent')
  assert.equal(s.chart, 'kept')
  assert.equal(s.fen, 'kept')
  assert.equal(s.harvest, 'bottled')
  assert.deepEqual(s.photos, new Set(['rookery', 'glasshouse']))
  assert.deepEqual(s.fieldwork, { spirefall: 4, canopy: 4, kiln: 4 })
  assert.doesNotMatch(encodeJournal(s), /"legs"|"keeper"|"activity"|"stops"/)
})

test('unearned skies, fake biographies, unfinished fieldwork and full purses are rejected', () => {
  const keys = keepers.map(k => k.id)
  assert.equal(reload({ met: keys, skies: keys }).skies, undefined)
  assert.equal(veteran({ skies: keys }).skies, undefined)
  assert.equal(veteran({ skies: 'marlow' }).skies, undefined)
  const k = keepers[0]
  const s = veteran({ met: [k.id], skies: ['fake', 'rivet'], chimes: ['lantern'] })
  assert.equal(nextStar(s,k).id, 'home')
  assert.equal(joinStars(s,k), false)
  s.chimes.add('bridge')
  s.progress.coins = 999999 - reward(k) + 1
  assert.equal(joinStars(s,k), false)
  assert.equal(s.skies, undefined)
  s.progress.coins--
  assert.equal(joinStars(s,k), true)
  assert.equal(s.progress.coins, 999999)
  const stale = veteran({ met: ['ori'], skies: ['ori'], fieldwork: { spirefall: 3 } })
  assert.equal(stale.skies, undefined)
  assert.equal(nextStar(stale, keeperFor(site('spirefall'))).id, 'spirefall')
})

test('a clue sends you to the current job, including a change of destination', () => {
  const s = reload({places: ids})
  assert.equal(stepSite(s,sunpost), village)
  s.mail = { phase: 'carrying' }
  assert.equal(stepSite(s,sunpost), sunpost)
  assert.match(stepHint(s,sunpost), /翼形信箱/)
  s.harvest = 'delivery'
  assert.equal(stepSite(s,orchard), village)
  assert.match(stepHint(s,orchard), /杜松|市集/)
  s.harvest = 'shared'
  assert.ok(lit(s,orchard))
  s.fen = 'heard'
  assert.match(stepHint(s,mistfen), /鶴羽/)
  s.chart = 'called'
  assert.match(stepHint(s,moonsail), /露瑪/)
  s.sluices = 3
  assert.match(stepHint(s,aqueduct), /2\/3.*翡翠/)
  s.wings = 3
  assert.match(stepHint(s,site('frostveil')), /蝶印/)
  for (const home of sites.filter(p => p.species)) {
    const hints = new Set()
    for (let i = 0; i <= 3; i++) {
      s.fieldwork = { [home.id]: i }
      hints.add(stepHint(s,home))
      assert.ok(!lit(s,home))
    }
    assert.equal(hints.size, 4)
  }
})

test('a keeper has a continuous working and quiet circuit, including overnight shifts', () => {
  const street = streetLife(), camera = marketCamera()
  assert.equal(new Set(street.walkers.map(a => a.id)).size, 21)
  for (const keeper of keepers) {
    const home = keeper.home
    const p = { x: home.x, y: home.y, z: home.z + 21, onGround: true, yaw: 0 }
    const actions = new Set(), shifts = new Set()
    let prev, actor
    for (let i = 0; i <= 24 * 240; i++) {
      const hour = (i / 240) % 24
      street.update(hour,p,0.25)
      assert.equal(street.present.length,1)
      const a = street.present[0]
      actor ??= a
      assert.equal(a, actor)
      assert.equal(a.keeper,keeper)
      assert.equal(a.offDuty,!awakeAt(keeper,hour))
      assert.notEqual(a.activity,'sleep')
      assert.ok(activityName(a,true) && activityName(a,false))
      assert.ok(Math.abs(surface(a.x,a.z) - home.y) < 0.08, a.id)
      assert.ok(Math.abs(a.y - home.y) < 0.08)
      if (a.id === 'nori') assert.ok(Math.abs(a.x - home.x) <= 1.01)
      if (prev) assert.ok(Math.hypot(prev.x-a.x, prev.z-a.z) < 0.43, a.id + ' at ' + hour)
      prev = { x:a.x, z:a.z }
      actions.add(a.activity)
      shifts.add(a.offDuty)
    }
    assert.deepEqual(actions, new Set(['work','look','walk','rest']))
    assert.equal(shifts.size,2)
    const facing = { x:actor.x, z:actor.z+2, y:home.y, yaw:0, onGround:true }
    assert.equal(street.nearby(facing),actor)
    assert.equal(street.nearby({ ...facing, flying:true }),undefined)
    actor.eyeLevel = keeper.eyes
    for (const aspect of [0.46,1,1.78]) {
      const view = camera(actor,aspect)
      const gaze = Math.atan2(view.eye.x-actor.x,view.eye.z-actor.z)
      assert.ok(Math.abs(gaze - actor.facing*Math.PI/2) < 0.001)
    }
    street.update(12,{ ...p,court:true })
    assert.equal(street.present.length,0)
  }
})

test('every riddle has a retry path, returns to the same chart and pays only on a correct reply', () => {
  for (const k of keepers) for (const zh of [true,false]) {
    const s = veteran({zh}), tale = riddles[k.id], answers = []
    meet(s,k.id)
    let called, button, hint, paid = 0
    const ui = {
      tr: (a,b) => zh ? b : a,
      line(words) {hint=words[+zh];answers.length=0;button=null},
      mark() {}, back() {},
      action(label,fn) {assert.ok(label);button=fn},
      choice(kind,label,fn) {assert.ok(label);answers.push(fn)},
      paid() {paid++;return true},
      openStars(site) {called=site},
      lookUp(site) {called=site},
    }
    const actor = {keeper:k}
    roadTalk(actor,s,ui)
    button()
    assert.equal(hint,tale.question[+zh])
    assert.equal(answers.length,3)
    answers[(tale.correct + 1)%3]()
    assert.equal(hint,tale.clue[+zh])
    assert.equal(s.progress.coins,33)
    button()
    answers[tale.correct]()
    assert.equal(hint,tale.after[+zh])
    assert.equal(paid,1)
    answers[0]()
    assert.equal(called,k.home)
    called=null
    roadTalk(actor,s,ui)
    button()
    assert.equal(called,k.home)
    assert.equal(s.progress.coins,33+reward(k))
    assert.equal(paid,1)
  }
})
