import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { canTravel, journey, padRadius } from '../src/realm/journey.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { gates, home, landmarks, newPilot, seals, travel } from '../src/realm/valley.js'
import { waystones } from '../src/realm/waystones.js'
import { sigils } from '../src/realm/place-sigils.js'

const read = (raw = {}) => readJournal({ getItem: () => JSON.stringify(raw) }, 'en')
const reload = (s) => read(JSON.parse(encodeJournal(s)))

test('only the bridge starts lit and proximity does not substitute for activating a seal', () => {
  const s = read()
  const quest = journey(s)
  assert.ok(canTravel(s, home))
  for (const site of [...landmarks, ...gates, ...seals]) assert.equal(canTravel(s, site), false)
  for (const site of seals) {
    assert.equal(quest.tick({ ...newPilot(), ...site }, 1), null)
    assert.equal(canTravel(s, site), false)
    s.found.add(site.id)
    assert.equal(canTravel(s, site), true)
    assert.equal(canTravel(s, { ...site, x: 0 }), false)
  }
  assert.equal(canTravel(s, null), false)
})

test('each gate or landmark needs its own landed visit, independent of victories', () => {
  const s = read()
  const quest = journey(s)
  for (const site of [...landmarks, ...gates]) {
    const p = newPilot()
    travel(p, site)
    const outside = gates.includes(site) ? padRadius + 0.01 : 14.01
    for (const invalid of [
      { x: site.x + outside },
      { y: p.y + 2 },
      { flying: true },
      { landing: true },
      { onGround: false },
    ]) {
      assert.equal(quest.tick({ ...p, ...invalid }, 1), null)
      assert.equal(canTravel(s, site), false)
    }
    assert.deepEqual(quest.tick(p, 2), { site })
    assert.equal(quest.tick(p, 3), null)
    assert.ok(s.places.has(site.id))
    assert.ok(canTravel(s, site))
    assert.ok(canTravel(reload(s), site))
    assert.equal(s.victories.size, 0)
  }
  assert.equal(s.places.size, landmarks.length + gates.length)
  assert.equal(s.found.size, 0)
})

test('old cleared arenas retain access, but a new ranged win never bypasses a visit', () => {
  const [gate, remote] = gates
  const legacy = { places: ['falls', 'unknown', 'spire'], victories: [gate.id, 'unknown'] }
  const s = read(legacy)
  assert.deepEqual(s.places, new Set(['falls', gate.id]))
  assert.ok(canTravel(s, gate))
  assert.equal(canTravel(s, seals[0]), false)
  // A slot rename is a raw metadata edit, not a new gameplay save.
  assert.ok(canTravel(reload({ ...legacy, name: 'Night ride' }), gate))
  s.victories.add(remote.id)
  assert.equal(canTravel(s, remote), false)
  const resumed = reload(s)
  assert.ok(canTravel(resumed, gate))
  assert.equal(canTravel(resumed, remote), false)
  assert.deepEqual(journey(resumed).tick({ ...newPilot(), ...remote }, 2), { site: remote })
  assert.ok(canTravel(reload(resumed), remote))
})

test('portal lights respond to discovery, never proximity of a camera or a boss clear', () => {
  const original = globalThis.document
  const context = {
    translate() {},
    beginPath() {},
    arc() {},
    stroke() {},
    rotate() {},
    fillRect() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
  }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  try {
    const s = read()
    const scene = new Scene()
    const tick = waystones(scene, s)
    const covers = [home, ...seals, ...landmarks, ...gates].map(place => sigils[place.id])
    assert.ok(covers.every(path => typeof path === 'string' && path.length > 16))
    assert.equal(new Set(covers).size, covers.length)
    const runes = new Set()
    const page = scene.children[0].material.map
    assert.equal(page.image.width, 1024)
    const meshes = scene.children.slice()
    for (const [i, site] of [...gates, ...landmarks].entries()) {
      const p = newPilot()
      travel(p, site)
      const pad = scene.children[i]
      assert.equal(pad.material.map, page)
      assert.equal(pad.geometry.index.count, 12)
      assert.equal(pad.material.forceSinglePass, true)
      const uv = pad.geometry.getAttribute('uv')
      const u = uv.getX(4), v = uv.getY(4)
      assert.ok(u >= 0 && v <= 1 && u + 0.125 <= 1 && v - 0.125 >= 0)
      assert.ok(u >= 0.5 || v <= 0.5)
      runes.add(u + ',' + v)
      assert.ok(pad.position.distanceTo(p) < 0.1)
      tick(1, p)
      assert.ok(pad.visible && pad.material.opacity < 0.3)
      assert.equal(pad.rotation.z, 0)
      s.places.add(site.id)
      tick(2, p)
      assert.ok(pad.material.opacity > 0.6 && pad.rotation.z > 0)
    }
    assert.equal(runes.size, meshes.length)
    const pos = newPilot()
    travel(pos, gates[0])
    const base = scene.children[0].material.color.getHex()
    s.victories.add(gates[0].id)
    tick(3, pos)
    assert.notEqual(scene.children[0].material.color.getHex(), base)
    s.victories.clear()
    tick(4, pos)
    assert.equal(scene.children[0].material.color.getHex(), base)
    assert.ok(scene.children.every((child, i) => child === meshes[i]))
    tick(5, { x: 900, y: 0, z: 900 })
    assert.ok(scene.children.every((pad) => !pad.visible))
  } finally {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  }
})
