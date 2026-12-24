import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { lotusmere } from '../src/realm/lotusmere.js'
import {
  skyline,
  radius,
  surface,
  marshRadius,
  obstacles,
  travel,
  newPilot,
} from '../src/realm/valley.js'
import { skylineTrails } from '../src/realm/high-road.js'
import { signalName, ringSignal, trailCount } from '../src/realm/signals.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'

const site = skyline.find((s) => s.id === 'lotusmere')
const reload = (s) => readJournal({ getItem: () => encodeJournal(s) }, 'en')
const model = (low) => lotusmere(site, low, new Texture(), new Texture())
const east = skyline.find((s) => s.id === 'sunfall')

test('the three old-loop departures rejoin across the pavilion, with clear headroom through each gate', () => {
  const [loop, ...roads] = skylineTrails
  const links = roads.filter((line) => line.at(-1)[0] === site.x && line.at(-1)[1] === site.z)
  assert.equal(links.length, 2)
  const stem = links.find((r) => r[0][1] > site.z)
  const direct = links.find((r) => r !== stem)
  const paths = roads.filter((line) => line.at(-1) === stem[0] || line === direct)
  assert.equal(paths.length, 3)
  assert.equal(new Set(paths.map((r) => r[0][0])).size, 3)
  assert.ok(site.z > 1084 && site.z + 70 < radius)
  for (const [start] of paths) assert.ok(loop.some((p) => p.every((v, i) => v === start[i])))
  const { solids, lintels } = model(true)
  const world = obstacles(solids, lintels)
  let length = 0
  for (const road of [...paths, stem])
    for (let i = 1; i < road.length; i++) {
      const [x, z] = road[i - 1],
        [u, v] = road[i]
      const d = Math.hypot(u - x, v - z)
      length += d
      for (let k = 0; k <= d; k += 0.4) {
        const a = x + ((u - x) * k) / d,
          b = z + ((v - z) * k) / d
        assert.ok(!world.blocked(a, surface(a, b), b), 'obstacle on path at ' + a + ',' + b)
      }
    }
  assert.ok(length > 1850)
  assert.ok(world.blocked(site.x + 4.48, site.y, site.z - 0.52))
  assert.ok(world.blocked(site.x, site.y + 5, site.z - 5))
  const p = newPilot()
  travel(p, site)
  assert.equal(p.y, site.y)
  assert.ok(!world.blocked(p.x, p.y, p.z))
})

test('the marsh has both islands and shallow channels, and the water sheet ends underground', () => {
  const water =
    model(true).group.getObjectByName('Lotusmere · shallows').geometry.attributes.position
  for (let k = 1; k < water.count; k++) {
    const x = site.x + water.getX(k),
      z = site.z + water.getZ(k)
    assert.ok(marshRadius(x, z) > 1.12)
    assert.ok(surface(x, z) > site.y + water.getY(k))
  }
  let wet = 0,
    dry = 0
  for (let x = -115; x < 239; x += 3)
    for (let z = 910; z < 1150; z += 3) {
      if (marshRadius(x, z) > 0.9) continue
      const h = surface(x, z)
      if (h > site.y + 0.05) dry++
      else wet++
      assert.ok(h > site.y - 0.57)
    }
  assert.ok(dry > 300 && wet > 300)
})

test('wish lanterns persist independently of Sunfall and the original skyline circuit', () => {
  const s = reload({
    places: [east.id, site.id, 'skyport'],
    signals: [east.id, 'skyport'],
    progress: { shard: 9999, core: 9999 },
  })
  const p = { ...site, onGround: true }
  assert.equal(signalName(s, site), 'Release the wish lanterns')
  assert.equal(signalName({ zh: true }, site), '放飛祈願燈')
  assert.equal(ringSignal(s, { ...p, flying: true }), undefined)
  assert.equal(ringSignal(s, p).count, 1)
  const copy = reload(s)
  assert.ok(copy.signals.has(site.id) && copy.signals.has(east.id))
  assert.equal(ringSignal(copy, p), undefined)
  assert.equal(trailCount(copy), 1)
  assert.equal(copy.progress.core, 9999)
  assert.equal(copy.progress.shard, 9999)
})

for (const low of [true, false]) {
  test(
    (low ? 'mobile' : 'high') + ' pavilion shares batches and stops drawing detail at range',
    () => {
      const { group, update } = model(low)
      const sky = group.getObjectByName('Lotusmere · lanterns')
      assert.equal(sky.visible, false)
      assert.ok(sky.isInstancedMesh)
      const version = sky.instanceMatrix.version
      const counts = () =>
        group.children.reduce(
          (n, m) =>
            n +
            (m.visible && m.geometry.index
              ? (m.geometry.index.count / 3) * (m.isInstancedMesh ? m.count : 1)
              : 0),
          0,
        )
      update(1, site, 1, false)
      update(2, site, 1, true)
      update(8, site, 1, true)
      assert.ok(sky.visible)
      assert.equal(sky.instanceMatrix.version, version)
      assert.ok(group.children.length <= 8)
      assert.ok(counts() < (low ? 22000 : 49000))
      for (const mesh of group.children)
        assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      update(9, { x: site.x, z: site.z - 260 }, 1, true)
      assert.ok(!sky.visible && counts() < 9700)
      update(10, { x: 0, z: 0 }, 1, true)
      assert.equal(group.visible, false)
      update(11, site, 0, true)
      assert.ok(group.visible && sky.visible)
    },
  )
}
