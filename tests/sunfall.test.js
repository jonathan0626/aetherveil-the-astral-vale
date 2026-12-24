import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture, RepeatWrapping } from 'three'
import { skylineTrails } from '../src/realm/high-road.js'
import { encodeJournal, readJournal } from '../src/realm/journal.js'
import { ringSignal, signalName, trailCount } from '../src/realm/signals.js'
import { sunfall } from '../src/realm/sunfall.js'
import { forestFloor } from '../src/realm/terrain-surface.js'
import { radius, skyline, obstacles, surface } from '../src/realm/valley.js'

const site = skyline.find((s) => s.id === 'sunfall')

test('three distinct forks from the old loop lead to Sunfall outside the former boundary', () => {
  assert.ok(site.x > 966 && site.x + 40 < radius)
  const [loop, ...paths] = skylineTrails
  // Walk the trail graph backwards from the disc. Stop at the old loop.
  const key = (point) => point.join(',')
  const reached = new Set([key([site.x, site.z, site.y])])
  const forks = new Set()
  let length = 0
  for (let k = 0; k < paths.length; k++) {
    for (const line of paths) {
      if (!reached.has(key(line.at(-1))) || reached.has(key(line[0]))) continue
      for (let i = 0; i < line.length - 1; i++) {
        const [x, z] = line[i],
          [u, v] = line[i + 1]
        reached.add(key(line[i]))
        length += Math.hypot(x - u, z - v)
      }
      if (loop.some((p) => key(p) === key(line[0]))) forks.add(key(line[0]))
    }
  }
  assert.equal(forks.size, 3)
  assert.ok(length > 1290)
})
test('visiting the falls neither requires a free pouch nor consumes the original circuit reward', () => {
  const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
  const p = { ...site, onGround: true }
  const s = reload({
    places: ['skyport', 'moonroot'],
    signals: ['skyport', 'moonroot'],
    progress: { shard: 9999, core: 9999 },
  })
  assert.equal(signalName(s, site), 'Awaken the sun wheel')
  assert.equal(signalName({ zh: true }, site), '喚醒日輪')
  assert.equal(ringSignal(s, p), undefined)
  s.places.add(site.id)
  assert.equal(ringSignal(s, { ...p, flying: true }), undefined)
  assert.deepEqual(ringSignal(s, p), { site, count: 2 })
  const saved = reload(s)
  assert.ok(saved.signals.has(site.id))
  assert.equal(trailCount(saved), 2)
  assert.equal(saved.progress.shard, 9999)
  assert.equal(saved.progress.core, 9999)
  assert.equal(ringSignal(saved, p), undefined)
  saved.progress.shard = saved.progress.core = 0
  saved.places.add('tidebell')
  assert.equal(
    ringSignal(saved, { ...skyline.find((s) => s.id === 'tidebell'), onGround: true }).complete,
    true,
  )
  assert.equal(saved.progress.core, 1)
})
for (const low of [true, false]) {
  const tier = low ? 'mobile' : 'high'
  test(
    tier + ' ground cover is repeatable, mipmapped and has both open ground and leaf litter',
    () => {
      const tile = forestFloor(low)
      assert.deepEqual(tile.image.data, forestFloor(low).image.data)
      assert.equal(tile.image.width, low ? 256 : 512)
      assert.equal(tile.wrapS, RepeatWrapping)
      assert.equal(tile.wrapT, RepeatWrapping)
      assert.equal(tile.generateMipmaps, true)
      let leaf = 0,
        cracks = 0
      for (let i = 0; i < tile.image.data.length; i += 4) {
        if (tile.image.data[i]) leaf++
        if (tile.image.data[i + 3] < 90) cracks++
      }
      const area = tile.image.width ** 2
      assert.ok(leaf > area * 0.05 && leaf < area * 0.38)
      assert.ok(cracks > area * 0.05 && cracks < area * 0.5)
    },
  )
  test(
    tier + ' terrace leaves a walkable aisle, lifts its dial and culls the spring at range',
    () => {
      const model = sunfall(site, low, new Texture(), new Texture())
      const collision = obstacles(model.solids, model.lintels)
      for (const dx of [-1, 0, 1])
        for (let dz = -8; dz <= 29; dz += 0.25) {
          const x = site.x + dx,
            z = site.z + dz
          assert.ok(!collision.blocked(x, surface(x, z), z), 'blocked at ' + dx + ',' + dz)
        }
      assert.ok(collision.blocked(site.x, site.y, site.z - 16))
      const { group, update } = model
      const count = () =>
        group.children.reduce(
          (n, m) => n + (m.visible && m.geometry.index ? m.geometry.index.count / 3 : 0),
          0,
        )
      assert.ok(group.children.length <= 9)
      assert.ok(count() < (low ? 18000 : 43000))
      for (const m of group.children)
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
      const wheel = group.getObjectByName('Sunfall · wheel')
      update(1, site, 1, false)
      const before = wheel.position.y
      update(2, site, 1, true)
      update(4, site, 1, true)
      assert.ok(wheel.position.y > before + 1)
      update(5, { x: site.x, z: site.z - 7.78 }, 0, true)
      assert.ok(wheel.position.y - 5 > 2)
      update(6, { x: site.x - 260, z: site.z }, 0, true)
      assert.ok(group.visible && count() < (low ? 6000 : 12300))
      update(7, { x: 0, z: 0 }, 0, true)
      assert.equal(group.visible, false)
      const restored = sunfall(site, low, new Texture(), new Texture())
      restored.update(0, site, 0, true)
      assert.ok(restored.group.getObjectByName(wheel.name).position.y > before + 1)
    },
  )
}
