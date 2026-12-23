import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import {
  newPilot,
  obstacles,
  pathDistance,
  sanctuaries,
  surface,
  travel,
} from '../src/realm/valley.js'
import { rookery } from '../src/realm/rookery.js'

const site = sanctuaries.find((s) => s.id === 'rookery')
const eye = (x) => ({ x: site.x + x, z: site.z })

test('the Cloudspire trail is clear and the shrine has the same landing surfaces on both presets', () => {
  const { solids } = rookery(site, false)
  assert.deepEqual(rookery(site, true).solids, solids)
  assert.ok(solids.every((s) => pathDistance(s.x, s.z) - s.r >= 7.4))
  const world = obstacles(solids)
  const p = newPilot()
  travel(p, site)
  assert.ok(!world.blocked(p.x, p.y, p.z))
  for (let dx = -3; dx <= 3; dx += 0.5) {
    for (let dz = -4; dz <= 23; dz += 0.25) {
      const x = site.x + dx,
        z = site.z + dz,
        y = surface(x, z)
      assert.ok(!world.blocked(x, y, z))
    }
  }
  const steps = solids.filter((s) => s.x === site.x)
  assert.equal(steps.length, 8)
  for (const [i, step] of steps.entries()) {
    const x = site.x + (step.r + (steps[i + 1]?.r || 0)) / 2
    const y = surface(x, step.z)
    assert.ok(world.blocked(x, y, step.z))
    assert.equal(world.support(x, step.top, step.z, y), step.top)
  }
})

function budget(group) {
  let calls = 0,
    faces = 0
  group.traverseVisible((o) => {
    if (o.isMesh || o.isPoints) calls++
    if (o.isMesh) faces += Math.min(o.geometry.drawRange.count, o.geometry.index.count) / 3
  })
  return { calls, faces }
}

for (const low of [true, false])
  test(
    'the phoenix reuses feather buffers and culls distant detail on ' + (low ? 'mobile' : 'high'),
    () => {
      const { group, update, subject } = rookery(site, low, new Texture(), new Texture())
      const bird = group.getObjectByName('Dawn phoenix')
      assert.equal(subject, bird)
      const [left, right] = bird.children
      const sparks = group.children.find((o) => o.isPoints).geometry.attributes.position
      assert.equal(left.geometry, right.geometry)
      assert.equal(left.children[0].geometry, right.children[0].geometry)
      group.traverse((o) => {
        if (o.isMesh) {
          const g = o.geometry
          assert.ok(g.attributes.normal.array.every(Number.isFinite))
          assert.ok(g.attributes.position.array.every(Number.isFinite))
          assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
        }
      })
      const near = budget(group)
      assert.ok(near.calls <= 9 && near.faces < (low ? 17000 : 28000))
      const wrist = left.children[0]
      const angle = wrist.rotation.z
      const positions = wrist.geometry.attributes.position
      const version = positions.version
      update(1, site)
      assert.equal(left.rotation.z, -right.rotation.z)
      assert.notEqual(wrist.rotation.z, angle)
      const frame = sparks.version
      update(1, site)
      assert.equal(sparks.version, frame)
      update(2, eye(180))
      const far = budget(group)
      assert.ok(far.calls <= 7 && far.faces < near.faces * 0.4)
      assert.equal(sparks.version, frame)
      update(3, eye(345))
      assert.deepEqual(budget(group), { calls: 0, faces: 0 })
      update(4, eye(320))
      assert.equal(group.visible, false)
      update(5, site)
      assert.deepEqual(budget(group), near)
      assert.equal(wrist.geometry.attributes.position, positions)
      assert.equal(positions.version, version)
      assert.equal(sparks.version, frame + 1)
    },
  )
