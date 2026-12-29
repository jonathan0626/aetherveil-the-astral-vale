import assert from 'node:assert/strict'
import test from 'node:test'
import { ShaderLib, Texture } from 'three'
import { silkMill } from '../src/realm/silk-mill.js'

const site = { x: 1530, y: 77, z: 226 }
const eye = dx => ({ ...site, x: site.x + dx })
const piece = (group, name) => group.getObjectByName('Silk Mill · ' + name)

test('mill leaves the south path and collectible accessible while guarding the rotating blades', () => {
  const { group, solids, lintels, update } = silkMill(site, false)
  assert.deepEqual(group.position.toArray(), [site.x,site.y,site.z])
  assert.ok(solids.every(s => s.z + s.r < site.z))
  assert.ok(lintels.every(b => b.z + b.d / 2 < site.z))
  const wheel = piece(group, 'Sails')
  const pos = wheel.geometry.attributes.position
  for (let step = 0; step < 24; step++) {
    update(step * .271, site)
    const angle = wheel.rotation.z
    const s = Math.sin(angle), c = Math.cos(angle)
    for (let i = 0; i < pos.count; i++) {
      const x = site.x + wheel.position.x + c * pos.getX(i) - s * pos.getY(i)
      const y = site.y + wheel.position.y + s * pos.getX(i) + c * pos.getY(i)
      const z = site.z + wheel.position.z + pos.getZ(i)
      assert.ok(lintels.some(b => Math.abs(b.x - x) <= b.w / 2 && Math.abs(b.z - z) <= b.d / 2
        && y >= b.bottom && y <= b.top))
    }
  }
})

for (const low of [true, false]) {
  test('silk mill reuses batches and reflects current save on return · ' + (low ? 'low' : 'high'), () => {
    const texture = new Texture()
    const { group, update } = silkMill(site, low, texture)
    const reel = piece(group, 'Lost spool')
    const motes = piece(group, 'Gold dust')
    const wheel = piece(group, 'Sails')
    const scarves = piece(group, 'Dye line')
    const glass = piece(group, 'Windows')
    const stone = piece(group, 'Tower')
    assert.equal(stone.material.map, texture)
    const shader = { ...ShaderLib.lambert }
    stone.material.onBeforeCompile(shader)
    assert.match(shader.fragmentShader, /grain/)
    assert.match(shader.vertexShader, /vMapUv/)
    const count = () => group.children.filter(m => m.visible).length
    const buffers = group.children.map(m => m.geometry)
    assert.ok(buffers.every(g => Number.isFinite(g.boundingSphere.radius)))
    assert.ok(buffers.reduce((n,g) => n + g.index.count / 3,0) < (low ? 15000 : 19000))
    assert.equal(count(), 7)
    assert.deepEqual(reel.position.toArray(), [0,1.17,1])
    const angle = wheel.rotation.z, swing = scarves.rotation.x, day = glass.material.color.r
    update(1, site, 1, true)
    assert.notEqual(wheel.rotation.z, angle)
    assert.notEqual(scarves.rotation.x, swing)
    assert.ok(glass.material.color.r > day)
    assert.ok(!reel.visible && !motes.visible)
    update(2, eye(350))
    assert.equal(count(), 3)
    update(3, eye(480))
    assert.equal(group.visible, false)
    update(4, eye(440))
    assert.equal(group.visible, false)
    update(5, site, 0, false)
    assert.ok(group.visible && reel.visible && motes.visible)
    assert.equal(count(), 7)
    assert.ok(group.children.every((m,i) => m.geometry === buffers[i]))
  })
}
