import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { moonroot } from '../src/realm/moonroot.js'
import { obstacles, skyline } from '../src/realm/valley.js'

const site = skyline.find((s) => s.id === 'moonroot')

test('Moonroot keeps a clear ritual space and southern path at both presets', () => {
  const low = moonroot(site, true)
  const full = moonroot(site, false)
  assert.deepEqual(low.solids, full.solids)
  const world = obstacles(low.solids)
  for (let dz = -2.9; dz <= 24; dz += 0.2)
    for (let dx = -2.9; dx <= 2.9; dx += 0.2)
      assert.equal(world.blocked(site.x + dx, site.y, site.z + dz), false)
  assert.ok(world.blocked(site.x, site.y, site.z - 9))
})

test('moonroot blossoms and firelight respond together, with a bounded petal batch and distant cutoff', () => {
  for (const low of [false, true]) {
    const { group, update } = moonroot(site, low, null, new Texture())
    const petals = group.getObjectByName('Falling petals')
    const glow = group.getObjectByName('Amber heart')
    update(1, site, 0, false)
    const v = petals.instanceMatrix.version
    const ambient = glow.material.color.r
    update(1, site, 0, true)
    assert.ok(glow.material.color.r > ambient)
    assert.equal(petals.instanceMatrix.version, v)
    let draws = 0,
      triangles = 0
    group.traverseVisible((mesh) => {
      if (!mesh.geometry) return
      draws++
      for (const attr of Object.values(mesh.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite))
      if (mesh.isMesh) triangles += (mesh.geometry.index.count / 3) * (mesh.count ?? 1)
    })
    assert.ok(triangles < (low ? 15500 : 25000))
    assert.ok(draws <= 8)
    update(2, { ...site, x: site.x + 235 })
    assert.equal(petals.instanceMatrix.version, v)
    assert.equal(group.children.filter((m) => m.visible).length, 2)
    update(3, { ...site, x: site.x + 360 })
    assert.equal(group.visible, false)
    update(4, site)
    assert.equal(petals.instanceMatrix.version, v + 1)
  }
})
