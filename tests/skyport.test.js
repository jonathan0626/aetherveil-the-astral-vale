import assert from 'node:assert/strict'
import test from 'node:test'
import { skyport } from '../src/realm/skyport.js'
import { obstacles } from '../src/realm/valley.js'

const site = { id: 'skyport', x: 491, z: -560, y: 69, en: 'Skyport' }

test('the mooring leaves room for a pilot under the keel and a clear approach', () => {
  const { solids, lintels } = skyport(site, true)
  const high = skyport(site, false)
  assert.deepEqual(high.solids, solids)
  assert.deepEqual(high.lintels, lintels)
  const world = obstacles(solids, lintels)
  for (let z = -20; z <= 24; z += 0.25) {
    for (const x of [-3, 0, 3]) {
      assert.ok(!world.barrier(site.x + x, site.y, site.z + z))
      assert.ok(solids.every((b) => Math.hypot(site.x + x - b.x, site.z + z - b.z) > b.r + 0.35))
    }
  }
  assert.ok(world.barrier(site.x, site.y + 5, site.z - 16))
  assert.ok(world.barrier(site.x, site.y + 11, site.z - 16))
  assert.ok(world.support(site.x, 110, site.z - 16, site.y) > site.y + 16)
})
test('the signal lights and counter-rotating propellers use stable, culled batches', () => {
  for (const low of [true, false]) {
    const { group, update } = skyport(site, low)
    const count = () => {
      let draws = 0,
        triangles = 0
      group.traverseVisible((mesh) => {
        if (!mesh.isMesh) return
        const { geometry } = mesh
        draws++
        triangles += geometry.index.count / 3
        for (const name of ['position', 'normal'])
          assert.ok(geometry.attributes[name].array.every(Number.isFinite))
      })
      return { draws, triangles }
    }
    const rotor = group.getObjectByName('Aft impeller')
    const port = group.getObjectByName('Port impeller')
    const beacon = group.getObjectByName('Docking lights')
    assert.equal(rotor.geometry, port.geometry)
    update(1, site, 0.4, false)
    const near = count()
    assert.ok(near.draws <= 10 && near.triangles < (low ? 15000 : 28000))
    const dim = beacon.material.color.r
    update(1.1, site, 0.4, true)
    assert.ok(rotor.rotation.z > 0.6)
    assert.equal(port.rotation.z, -rotor.rotation.z)
    assert.ok(beacon.material.color.r > dim)
    const spin = rotor.rotation.z
    update(3, { x: site.x + 200, z: site.z })
    assert.ok(count().draws <= 6)
    assert.equal(rotor.rotation.z, spin)
    update(4, { x: site.x + 347, z: site.z })
    assert.equal(count().draws, 0)
    update(5, site)
    assert.deepEqual(near, count())
  }
})
