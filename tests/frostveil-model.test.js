import assert from 'node:assert/strict'
import test from 'node:test'
import { ShaderLib, Texture } from 'three'
import { frostveil } from '../src/realm/frostveil.js'
import { obstacles, skyline, surface } from '../src/realm/valley.js'

const site = skyline.find((s) => s.id === 'frostveil')
const build = (low) => frostveil(site, low, new Texture(), new Texture())

for (const low of [true, false]) {
  const tier = low ? 'mobile' : 'high'
  test(tier + ' cloister keeps the central walk open below the glass and arches', () => {
    const { solids, lintels } = build(low)
    const world = obstacles(solids, lintels)
    for (let z = -20; z <= 36; z += 0.5) {
      for (let x = -3; x <= 3; x += 0.5) {
        const u = site.x + x,
          v = site.z + z
        assert.ok(!world.blocked(u, surface(u, v), v), 'blocked at ' + x + ', ' + z)
      }
    }
    for (const sign of [-1, 1]) {
      assert.ok(world.blocked(site.x + sign * 8, site.y + 3, site.z + 6.5))
      assert.ok(world.blocked(site.x + sign * 8, site.y + 8, site.z - 2.5))
      assert.ok(world.blocked(site.x + sign * 4.6, site.y, site.z + 20))
    }
    assert.ok(world.blocked(site.x, site.y + 15, site.z + 11))
    assert.ok(world.blocked(site.x, site.y + 12.5, site.z - 16))
    assert.ok(!world.blocked(site.x, site.y + 6, site.z + 11))
    assert.ok(!world.blocked(site.x, site.y + 6, site.z - 16))
  })

  test(tier + ' wings unfold without changing buffers, and cull beyond the cloister', () => {
    const { group, update } = build(low)
    const wings = group.getObjectByName('Frostveil · wings')
    const dust = group.getObjectByName('Frostveil · dust')
    const shader = { ...ShaderLib.basic, uniforms: {} }
    wings.material.onBeforeCompile(shader)
    const { wake } = shader.uniforms
    const original = wings.geometry.attributes.position
    const version = original.version
    const count = () =>
      group.children.reduce(
        (n, m) => n + (m.visible && m.geometry.index ? m.geometry.index.count / 3 : 0),
        0,
      )
    for (const mesh of group.children) {
      const { position } = mesh.geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
    }
    update(0, site, 1, false)
    assert.equal(wake.value, 0)
    assert.equal(dust.visible, false)
    update(2, site, 1, true)
    update(3, site, 1, true)
    assert.ok(wake.value > 0 && wake.value < 1)
    update(6, site, 1, true)
    assert.equal(wake.value, 1)
    assert.ok(dust.visible && dust.isPoints)
    assert.equal(wings.geometry.attributes.position, original)
    assert.equal(original.version, version)
    assert.ok(group.children.length <= 6)
    assert.ok(count() < (low ? 24000 : 49000))
    update(7, { x: site.x + 250, z: site.z }, 0, true)
    assert.ok(!dust.visible && !wings.visible)
    assert.ok(count() < (low ? 7000 : 11500))
    update(8, { x: 0, z: 0 }, 0, true)
    assert.equal(group.visible, false)
    update(9, site, 0, true)
    assert.ok(group.visible && wings.visible && dust.visible)
  })
}

test('a saved awakening and reduced motion both skip the opening animation', () => {
  const inspect = (model) => {
    const shader = { ...ShaderLib.basic, uniforms: {} }
    model.group.getObjectByName('Frostveil · wings').material.onBeforeCompile(shader)
    return shader.uniforms
  }
  const resumed = build(true)
  resumed.update(0, site, 0, true)
  assert.equal(inspect(resumed).wake.value, 1)
  const original = globalThis.matchMedia
  try {
    globalThis.matchMedia = () => ({ matches: true })
    const still = build(true)
    const { clock, wake } = inspect(still)
    still.update(0, site, 0, false)
    still.update(1, site, 0, true)
    assert.equal(wake.value, 1)
    still.update(60, site, 0, true)
    assert.equal(clock.value, 0)
  } finally {
    if (original === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = original
  }
})
