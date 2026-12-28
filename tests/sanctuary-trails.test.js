import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import {
  sanctuaries,
  sanctuaryTrails,
  newPilot,
  travel,
  radius,
  surface,
  obstacles,
  pathDistance,
  tracks,
  prng,
} from '../src/realm/valley.js'
import { framedSubject, recordPhoto } from '../src/realm/field-photos.js'
import { canTravel, journey } from '../src/realm/journey.js'
import { glasshouse } from '../src/realm/glasshouse.js'
import { rookery } from '../src/realm/rookery.js'
import { highlandPaths } from '../src/realm/highland-paths.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'

function load(data) {
  return readJournal({ getItem: () => JSON.stringify(data) }, 'en')
}
test('trail lookup matches the nearest segment at grid boundaries, along curves and outside the park', () => {
  const reference = (x, z) => {
    let best = Infinity
    for (const track of tracks) {
      for (let i = 1; i < track.length; i++) {
        const [a, b] = track[i - 1],
          [x1, z1] = track[i]
        const dx = x1 - a,
          dz = z1 - b
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
        best = Math.min(best, Math.hypot(x - a - dx * t, z - b - dz * t))
      }
    }
    return best
  }
  const random = prng(7319)
  for (let i = 0; i < 1500; i++) {
    const x = i % 2 === 0 ? 48 * ((i % 23) - 11) : random() * 1200 - 600
    const z = i % 3 === 0 ? 48 * ((i % 27) - 13) : random() * 1200 - 600
    assert.ok(Math.abs(reference(x, z) - pathDistance(x, z)) < 1e-8)
  }
  // Probe both sides of every 4×4 block seam, including the outer roads.
  const span = Math.ceil((radius + 32) / 48)
  for (let i = -span; i <= span; i += 4)
    for (let j = -span; j <= span; j += 4)
      for (const delta of [-1e-6, 1e-6]) {
        const x = i * 48 + delta,
          z = j * 48 - delta
        assert.ok(Math.abs(reference(x, z) - pathDistance(x, z)) < 1e-8)
      }
})
test('the photo album migrates old saves and ignores unvisited sites and duplicate records', () => {
  const [one, two] = sanctuaries
  const s = load({ places: ['vesper', 'harps'], voices: ['vesper', 'harps'], friends: ['lumen'] })
  assert.equal(s.photos, undefined)
  assert.equal(recordPhoto(s, one), false)
  for (const site of [two, one]) {
    s.places.add(site.id)
    assert.ok(recordPhoto(s, site))
    assert.ok(!recordPhoto(s, site))
  }
  const restored = load(JSON.parse(encodeJournal(s)))
  assert.deepEqual(restored.photos, s.photos)
  assert.deepEqual(restored.voices, s.voices)
  assert.deepEqual(restored.friends, s.friends)
  assert.deepEqual(
    [...load({ photos: ['bad', one.id, one.id, two.id], places: [one.id] }).photos],
    [one.id],
  )
})
for (const [index, site] of sanctuaries.entries()) {
  for (const low of [true, false]) {
    test(
      site.en + ' approach, landing, travel and framed wildlife ' + (low ? 'mobile' : 'high'),
      () => {
        const scene = site.id === 'rookery' ? rookery(site, low) : glasshouse(site, low)
        const path = highlandPaths(site, low)
        const world = obstacles([...scene.solids, ...path.solids])
        const p = newPilot()
        assert.ok(Math.hypot(site.x, site.z) > 402 && Math.hypot(site.x, site.z) < radius - 25)
        const trail = sanctuaryTrails[index]
        for (let i = 1; i < trail.length; i++) {
          const [x, z] = trail[i - 1],
            [a, b] = trail[i]
          let last = surface(x, z)
          for (let j = 1; j <= 100; j++) {
            const u = x + ((a - x) * j) / 100,
              v = z + ((b - z) * j) / 100,
              h = surface(u, v)
            assert.ok(!world.blocked(u, h, v))
            assert.ok(Math.abs(h - last) < (Math.hypot(a - x, b - z) * 0.45) / 100)
            last = h
          }
        }
        const settings = load({ places: ['falls'] })
        const q = journey(settings)
        travel(p, site)
        assert.ok(!canTravel(settings, site))
        assert.equal(q.tick({ ...p, flying: true }, 0), null)
        assert.equal(q.tick({ ...p, landing: true }, 0), null)
        assert.equal(q.tick(p, 1).site, site)
        assert.ok(canTravel(settings, site))
        const camera = new PerspectiveCamera(61, low ? 390 / 844 : 16 / 9, 0.055, 1260)
        camera.position.set(p.x, p.y + 1.6, p.z)
        camera.rotation.set(p.pitch, 0, 0, 'YXZ')
        camera.updateMatrixWorld()
        const frame = (w = world) =>
          framedSubject(camera, [{ site, object: scene.subject }], settings, w)
        for (let j = 0; j <= 24; j++) {
          scene.update(j * 0.37, camera.position)
          assert.equal(
            frame(),
            site,
            'a clear view from the pad should register at every wing phase',
          )
        }
        assert.equal(frame(obstacles([{ x: site.x, z: site.z, y: 0, r: 2, top: 100 }])), null)
        camera.rotation.y = Math.PI
        camera.updateMatrixWorld()
        assert.equal(frame(), null)
        camera.position.z += 60
        camera.rotation.y = 0
        camera.updateMatrixWorld()
        assert.equal(frame(), null)
      },
    )
  }
}
