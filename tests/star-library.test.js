import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, Texture } from 'three'
import { starLibrary } from '../src/realm/star-library.js'
import { obstacles } from '../src/realm/valley.js'

// Place the fixture above the surrounding mountain to check the architecture
// independently of the terrain height and its collision field.
const site = { id: 'library', en: 'Starfall Library', x: 94, y: 96, z: -505 }

test('both presets preserve the nave, side passages and opening under the rose', () => {
  const high = starLibrary(site, false),
    low = starLibrary(site, true)
  assert.deepEqual(high.solids, low.solids)
  assert.deepEqual(high.lintels, low.lintels)
  const world = obstacles(high.solids, high.lintels)
  const blocked = (x, z, h = 0) => world.blocked(site.x + x, site.y + h, site.z + z)
  for (let z = -7; z <= 32; z += 0.25)
    for (let x = -3; x <= 3; x += 0.5) assert.equal(blocked(x, z), false)
  for (let z = -22; z <= -7; z += 0.25) assert.equal(blocked(0, z), false)
  for (const s of [-1, 1]) {
    assert.equal(blocked(7.6 * s, -3.5), false)
    assert.equal(blocked(7.6 * s, -8), true)
    assert.equal(blocked(10.48 * s, -3.45), true)
    assert.equal(blocked(4.22 * s, -16), true)
  }
  assert.equal(blocked(0, -17, 11.25), true)
  assert.equal(blocked(0, -17, 25), false)
})

test('awakened pages rise from the book and distant readers only see the silhouette', () => {
  for (const low of [true, false]) {
    const { group, update } = starLibrary(site, low, new Texture(), new Texture())
    const folios = group.getObjectByName('Unbound folios')
    const pages = group.getObjectByName('Light script')
    const rose = group.getObjectByName('Rose of the First Star')
    const height = () => {
      const m = new Matrix4()
      folios.getMatrixAt(0, m)
      return m.elements[13]
    }
    const stats = () => {
      let calls = 0,
        faces = 0
      group.traverseVisible((c) => {
        if (!c.isMesh && !c.isSprite) return
        calls++
        faces += (c.geometry.index.count / 3) * (c.count ?? 1)
      })
      return { calls, faces }
    }
    update(0, site, false)
    const rest = height(),
      light = rose.material.color.r
    assert.equal(pages.visible, false)
    for (let i = 1; i <= 20; i++) update(i / 10, site, true)
    assert.ok(height() > rest + 0.96)
    assert.ok(rose.material.color.r > light + 0.82)
    assert.equal(pages.visible, true)
    const { calls, faces } = stats()
    assert.ok(calls <= 9)
    assert.ok(faces < (low ? 19000 : 30500), String(faces))
    const version = folios.instanceMatrix.version
    update(2, site, true)
    update(3, { ...site, z: site.z + 180 }, true)
    assert.equal(stats().calls, 2)
    assert.equal(folios.instanceMatrix.version, version)
    update(4, { ...site, z: site.z + 420 }, true)
    assert.equal(stats().calls, 0)
  }
})
