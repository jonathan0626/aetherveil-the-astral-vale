import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sites, gates, village, orchard, moonsail, sunpost, mistfen, aqueduct, cloudloom } from '../src/realm/valley.js'
import { starRoute, localLandmark } from '../src/realm/star-route.js'
import { streetLife } from '../src/realm/street-life.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { farmAction, harvest } from '../src/realm/orchard-life.js'
import { instrument, lightPrism } from '../src/realm/star-watch.js'
import { frostveil, traceWing } from '../src/realm/signals.js'
import { openSluice } from '../src/realm/prism-springs.js'
import { habitats, studyBed } from '../src/realm/habitat-data.js'
import { acceptStudy, collectStudy } from '../src/realm/field-notes.js'

test('each landing selects its local page without capturing high flyovers', () => {
  for (const site of sites) {
    assert.equal(localLandmark(site), site)
    assert.equal(localLandmark({ ...site, z:site.z + (site.entry ?? 0) }), site)
    assert.equal(localLandmark({ ...site, y:site.y + 30 }), undefined)
  }
})

function fixture() {
  const life = streetLife()
  const s = readJournal({ getItem: () => null }, 'en')
  const route = starRoute(s, life)
  for (const place of sites) s.places.add(place.id)
  function at(home, hour = 18.1) {
    const p = { x: home.x, z: home.z, y: home.y, onGround: true, yaw: 0 }
    life.update(hour, p, 0)
    route.update(p)
    return route.point
  }
  return { s, route, at, life }
}
const stand = target => ({ x: target.x, y: target.y, z: target.z, onGround: true })

test('local guidance respects arrival, ongoing lessons and flight, and never writes to the journal', () => {
  const { s, route, at } = fixture()
  s.departure = 'doors'
  assert.equal(route.start(orchard), false)
  delete s.departure
  assert.equal(route.start(gates[0]), false)
  assert.equal(route.start({ ...orchard }), false)
  s.places.delete(orchard.id)
  assert.ok(route.start(orchard))
  assert.equal(at(orchard), null)
  s.places.add(orchard.id)
  const before = encodeJournal(s)
  assert.equal(route.start(cloudloom), false, 'the bonus court has no constellation page')
  for (const site of sites) {
    if (site === cloudloom) continue
    assert.ok(route.start(site), site.id)
    const destination = route.place
    const target = at(destination)
    assert.ok(target && target.en && target.zh && [target.x,target.y,target.z].every(Number.isFinite), site.id)
    assert.ok(Math.hypot(target.x-destination.x, target.z-destination.z) < 32)
    for (const away of [{court:true}, {flying:true}, {landing:true}, {x: destination.x + 42}]) {
      route.update({ ...stand(destination), ...away })
      assert.equal(route.point, null)
    }
    route.stop()
    assert.equal(route.site, null)
  }
  assert.equal(encodeJournal(s), before)
})

test('from apples to the actual press and trough, then follow the farmer and hand over in town', () => {
  const { s, route, at } = fixture()
  assert.ok(route.start(orchard))
  for (const stage of ['basket', 'pressed', 'fed']) {
    const p = stand(at(orchard))
    assert.equal(farmAction(s, p), route.point.en)
    assert.ok(harvest(s, p, () => true))
    assert.equal(s.harvest, stage)
  }
  assert.equal(at(orchard).id, 'bram')
  assert.equal(at(orchard, 23), null)
  assert.equal(route.asleep.id, 'bram')
  s.harvest = 'delivery'
  assert.equal(at(orchard), null)
  assert.equal(route.place, village)
  assert.equal(route.pageFor(village), orchard)
  assert.equal(route.pageFor(moonsail), moonsail)
  assert.equal(at(village).id, 'juniper')
  s.harvest = 'shared'
  assert.equal(at(village), null)
  assert.equal(route.site, null)
  assert.equal(route.start(orchard), false)
})

test('the letter starts in town, a whistled answer leads to Reed, a nighttime chart starts with Luma', () => {
  const { s, route, at } = fixture()
  route.start(sunpost)
  assert.equal(route.place, village)
  assert.equal(route.pageFor(village), sunpost)
  assert.equal(at(village).id, 'pip')
  s.mail = { phase: 'carrying' }
  assert.equal(at(village), null)
  assert.equal(route.place, sunpost)
  assert.equal(route.pageFor(village), village)
  assert.equal(at(sunpost).x, sunpost.x)
  s.mail.phase = 'sent'
  assert.equal(at(sunpost), null)
  assert.equal(route.site, null)
  route.start(mistfen)
  assert.equal(at(mistfen).x, mistfen.x)
  s.fen = 'heard'
  assert.equal(at(mistfen).id, 'reed')
  route.start(moonsail)
  assert.equal(at(moonsail, 11), null)
  assert.equal(route.asleep.id, 'luma')
  assert.equal(at(moonsail).id, 'luma')
})

test('reversed prisms, wings and water wheels route to unfinished controls, with no phantom progress', () => {
  const { s, route, at } = fixture()
  s.met = ['luma']
  route.start(moonsail)
  for (const first of ['west', 'east']) {
    s.chart = first
    const p = stand(at(moonsail))
    assert.equal(instrument(s, p), first === 'west' ? 'east' : 'west')
    assert.ok(lightPrism(s, p))
    assert.equal(instrument(s, stand(at(moonsail))), 'focus')
  }
  route.start(frostveil)
  for (const first of [1,2]) {
    s.wings = first
    assert.equal(traceWing(s, stand(at(frostveil))), 3-first)
    assert.equal(at(frostveil).z, frostveil.z)
  }
  route.start(aqueduct)
  for (let i=0; i<3; i++) assert.ok(openSluice(s, stand(at(aqueduct))))
  assert.equal(s.sluices, 7)
  assert.equal(at(aqueduct), null)
  assert.equal(route.site, null)
})

test('field study points to the active keeper, the right bed and a safe observation point', () => {
  const { s, route, at } = fixture()
  for (const { home, beds, wardens } of habitats) {
    assert.ok(route.start(home))
    assert.equal(at(home, 10).id, wardens[0])
    assert.ok(acceptStudy(s, home.id))
    const plot = at(home)
    const [x,z] = beds[studyBed(home.id)]
    assert.equal(plot.x, home.x+x)
    assert.equal(plot.z, home.z+z)
    s.fieldwork[home.id] = 2
    const wait = at(home)
    assert.ok(beds.every(([dx,dz]) => Math.hypot(wait.x-home.x-dx,wait.z-home.z-dz) >= 3.2))
    s.fieldwork[home.id] = 3
    assert.equal(at(home, 23.1).id, wardens.at(-1))
    assert.ok(collectStudy(s, home.id))
    assert.equal(at(home), null)
  }
})
