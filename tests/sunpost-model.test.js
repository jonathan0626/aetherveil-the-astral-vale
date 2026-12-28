import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, Texture, Vector3 } from 'three'
import { sunpost } from '../src/realm/sunpost.js'
import { sunpost as site, obstacles, surface, newPilot, travel } from '../src/realm/valley.js'

const station = (low = true) => sunpost(site, low, new Texture(), new Texture())

for (const low of [true, false]) {
  const tier = low ? 'mobile' : 'high'
  test(tier + ' Dawnwing porch keeps a broad approach and a walkable sorting room', () => {
    const { solids, lintels } = station(low)
    const world = obstacles(solids, lintels)
    const p = newPilot()
    travel(p, site)
    assert.equal(p.z, site.z + site.entry)
    const blocked = (x, z, h = 0) =>
      world.blocked(site.x + x, surface(site.x + x, site.z + z) + h, site.z + z)
    for (let x = -4.2; x <= 4.2; x += 0.2)
      for (let z = -0.5; z <= 28; z += 0.25) assert.ok(!blocked(x, z), 'blocked at ' + x + ',' + z)
    assert.ok(blocked(0, -2), 'mailbox')
    assert.ok(blocked(0, -5), 'rear shelves')
    for (const side of [-1, 1]) {
      assert.ok(blocked(4.94 * side, 4.86), 'porch columns')
      assert.ok(blocked(6.5 * side, 1), 'sorting bays')
      assert.ok(blocked(5.2 * side, 15.9), 'lanterns')
    }
    assert.ok(!blocked(0, 1, 2))
    assert.ok(blocked(0, 1, 4.8), 'ceiling')
    assert.ok(blocked(0, -2, 19), 'beacon')
    assert.ok(!blocked(0, -2, 26))
  })
  test(tier + ' post keeps near detail out of distant frames', () => {
    const { group, update } = station(low)
    const original = group.children.map((m) => m.geometry)
    const maples = group.getObjectByName('Dawnwing · maples')
    const matrix = new Matrix4(),
      point = new Vector3()
    const version = maples.instanceMatrix.version
    for (let i = 0; i < maples.count; i++) {
      maples.getMatrixAt(i, matrix)
      const vertices = maples.geometry.attributes.position
      for (let j = 0; j < vertices.count; j++) {
        point.fromBufferAttribute(vertices, j).applyMatrix4(matrix)
        assert.ok(Math.abs(point.x) > 4.3, 'leaf plates leave room for the courier and wind')
      }
    }
    for (const g of original) {
      const { position } = g.attributes
      assert.ok(position.array.every(Number.isFinite))
      if (g.index) assert.ok(g.index.array.every((i) => i < position.count))
    }
    const visible = () => group.children.filter((m) => m.visible)
    const triangles = () =>
      visible().reduce(
        (n, m) =>
          n +
          ((m.geometry.index?.count ?? m.geometry.attributes.position.count) *
            (m.isInstancedMesh ? m.count : 1)) /
            3,
        0,
      )
    update(1, site, 0, false)
    update(3, site, 1, true)
    update(4, site, 1, true)
    assert.ok(visible().length <= 8)
    assert.ok(triangles() < (low ? 15000 : 23000))
    update(5, { x: site.x + 190, z: site.z }, 1, true)
    assert.equal(maples.visible, false)
    assert.equal(visible().length, 3)
    assert.ok(triangles() < (low ? 6000 : 11000))
    update(7, { x: 0, z: 0 }, 0, true)
    assert.equal(group.visible, false)
    update(8, site, 0, true)
    assert.ok(maples.visible)
    assert.equal(maples.instanceMatrix.version, version)
    assert.ok(group.visible)
    for (const [i, m] of group.children.entries()) assert.equal(m.geometry, original[i])
  })
}

test('only an in-person stamp launches letters, never a reload or reduced motion', () => {
  const { group, update } = station()
  const birds = group.getObjectByName('Dawnwing · letters')
  const glow = group.getObjectByName('Dawnwing · halo')
  update(1, site, 0, true)
  assert.equal(birds.visible, false)
  assert.equal(glow.visible, true)
  update(2, site, 1, false)
  assert.equal(glow.visible, false)
  update(3, site, 1, true)
  update(4, site, 1, true)
  assert.ok(birds.visible && glow.visible)
  const matrix = new Matrix4()
  birds.getMatrixAt(0, matrix)
  assert.ok(Math.abs(matrix.elements[12]) > 1.4)
  assert.ok(matrix.elements[13] < 2.65)
  update(12, site, 1, true)
  assert.ok(!birds.visible && glow.visible)
  const old = globalThis.matchMedia
  try {
    globalThis.matchMedia = () => ({ matches: true })
    const still = station()
    still.update(1, site, 1, false)
    still.update(2, site, 1, true)
    assert.equal(still.group.getObjectByName('Dawnwing · letters').visible, false)
    assert.ok(still.group.getObjectByName('Dawnwing · halo').visible)
  } finally {
    if (old === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = old
  }
})
