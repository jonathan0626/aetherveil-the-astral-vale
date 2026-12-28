import test from 'node:test'
import assert from 'node:assert/strict'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import {
  moonMint,
  pickMint,
  ripeMint,
  canBrew,
  brew,
  harvests,
  hasCutting,
} from '../src/realm/mint-site.js'
import { favorPhase, takeFavor, claimFavor } from '../src/realm/market-favors.js'
import { streetStatus } from '../src/realm/market-atlas.js'
import {
  fennel,
  streetFocus,
  afterVisit,
  speakingDistance,
  streetStep,
  streetArrival,
  talkPrompt,
} from '../src/realm/lamplight.js'
import { guidingLight } from '../src/realm/guide.js'
import { Group } from 'three'
import { village, falls } from '../src/realm/valley.js'
import { hosts, echoes, canTravel } from '../src/realm/journey.js'

const [leaf, flower] = harvests
const [rowan, , mica] = hosts
const lamp = echoes.find((e) => e.id === 'lantern')
const at = (site, dx = 0, dz = 0) => ({ ...site, x: site.x + dx, z: site.z + dz, onGround: true })
const load = (data) => readJournal({ getItem: () => encodeJournal(data) }, 'en')

test('two different harvests per journey, in either order and across a reload', () => {
  for (const first of [true, false]) {
    let s = load({ places: ['falls'] })
    const p = at(falls, 0, 4)
    for (const night of [first, !first]) {
      s.night = night
      const picked = pickMint(s, p)
      assert.equal(picked, night ? flower : leaf)
      assert.equal(pickMint(s, p), undefined)
      assert.ok(hasCutting(s))
      assert.equal(canBrew(s, picked), false)
      s = load(s)
    }
    s.met = ['fox']
    assert.equal(streetFocus(s, rowan), fennel)
    assert.equal(streetStatus(s, fennel)[1], '帶回花葉調製補給')
    s.stock.dew = 99
    assert.equal(brew(s, flower), false)
    assert.equal(s.mintBed.flower, 'picked')
    assert.equal(brew(s, leaf), true)
    assert.equal(brew(s, leaf), false)
    assert.equal(brew(s, { ...flower, item: 'core' }), false)
    s.stock.dew = 98
    assert.equal(brew(s, flower), true)
    s = load(s)
    assert.equal(s.stock.mint, 1)
    assert.equal(s.stock.dew, 99)
    assert.equal(hasCutting(s), false)
    assert.equal(brew(s, flower), false)
    for (const night of [true, false]) {
      s.night = night
      assert.equal(ripeMint(s, p), undefined)
    }
    assert.equal(favorPhase(s, 'fox'), 'offer')
  }
})

test('cuttings require a visit and a grounded player within reach of the bank', () => {
  const p = at(moonMint)
  const s = load({ mintBed: { leaf: 'picked' } })
  assert.equal(s.mintBed, undefined)
  assert.equal(pickMint(s, p), undefined)
  s.places.add('falls')
  for (const change of [
    { court: true },
    { flying: true },
    { landing: true },
    { onGround: false },
    { x: p.x + 3.2 },
    { y: p.y + 2 },
    { z: p.z - 3.5 },
  ]) {
    assert.equal(pickMint(s, { ...p, ...change }), undefined)
  }
  assert.equal(s.mintBed, undefined)
  const bad = load({
    places: ['falls'],
    mintBed: { leaf: 'brewed', flower: 'bogus', free: 'picked' },
  })
  assert.equal(bad.mintBed, undefined)
})

test('return pins follow only the chosen favor without changing travel permissions', () => {
  const s = load({ met: ['fox', 'owl'] })
  takeFavor(s, 'fox')
  takeFavor(s, 'owl')
  s.places.add('falls')
  assert.equal(afterVisit(s, falls, falls), moonMint)
  assert.equal(afterVisit(s, mica, falls), mica)
  assert.equal(afterVisit(s, lamp, lamp), null)
  s.chimes.add(lamp.id)
  assert.equal(afterVisit(s, lamp, lamp), rowan)
  assert.equal(streetArrival(s, village, mica), mica)
  assert.equal(streetArrival(s, falls, moonMint), moonMint)
  assert.equal(streetArrival(s, falls, mica), null)
  assert.equal(canTravel(s, village), false)
  s.places.add('village')
  for (const point of [...hosts, moonMint]) assert.equal(canTravel(s, point), false)
  assert.ok(claimFavor(s, 'fox', 'mint'), 'The old visit alone still earns a gift')
  assert.equal(streetFocus(s, village), rowan)
  assert.equal(streetFocus(s, village, mica), mica)
})

test('follow the street past the inn threshold and speak at the correct counter', () => {
  assert.equal(talkPrompt(mica, true), '和雲母交談')
  assert.equal(talkPrompt(rowan, false), 'Talk to Rowan')
  assert.equal(speakingDistance(at(mica, 0, 3.4), mica), undefined)
  assert.equal(streetStep(at(village, 0, 14), mica).x, village.x)
  assert.equal(streetStep(at(village, 12), fennel).x, village.x + 7.2)
  assert.equal(streetStep(at(village, 0, 0), rowan).x, village.x + 7.2)
  assert.equal(streetStep(at(village, 7, 0), rowan), rowan)
  assert.equal(streetStep(at(village, -7, 2), lamp).z, village.z)
  assert.equal(streetStep(at(village), mica), mica)
  assert.equal(speakingDistance(at(rowan, -2), fennel), rowan)
  for (const host of [mica, fennel]) {
    assert.equal(speakingDistance(at(host, 1.8), host), host)
    assert.equal(speakingDistance(at(host, 1.8)), undefined)
    assert.equal(speakingDistance(at(host, -1), host), undefined)
    assert.equal(speakingDistance({ ...at(host, 1.8), flying: true }, host), undefined)
  }
})

test('an immediate conversation clears the travelling pin and its sparks until the next cast', () => {
  const scene = new Group()
  const guide = guidingLight(scene, null)
  const visitor = { ...at(fennel, 2), yaw: -Math.PI / 2 }
  guide.cast(visitor, fennel, false)
  guide.update(0.1)
  assert.ok(scene.children.every((item) => item.visible))
  guide.dismiss()
  assert.ok(scene.children.every((item) => !item.visible))
  guide.update(0.1)
  assert.ok(scene.children.every((item) => !item.visible))
  guide.cast(visitor, mica, false)
  guide.update(0.1)
  assert.ok(scene.children.every((item) => item.visible))
})
