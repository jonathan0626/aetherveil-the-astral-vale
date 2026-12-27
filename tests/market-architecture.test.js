import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, MeshBasicMaterial, Scene, Texture } from 'three'
import { masonry } from '../src/realm/citadel-mesh.js'
import { hamlet } from '../src/realm/hamlet.js'
import { lanternGlass } from '../src/realm/market-glass.js'
import { village, obstacles } from '../src/realm/valley.js'

test('all six lantern facets share the glass batch without sampling the house windows', () => {
  const root = new Group()
  const batch = masonry({ panes: new MeshBasicMaterial({ map: new Texture() }) })
  lanternGlass(batch.panel, 0, 1, 0, 1)
  batch.build(root)
  assert.equal(root.children.length, 1)
  const { position, uv } = root.children[0].geometry.attributes
  assert.equal(position.count, 24)
  for (let i = 0; i < 6; i++) {
    const j = i * 4
    const next = (j + 4) % 24
    for (const axis of ['getX', 'getY', 'getZ']) {
      assert.ok(Math.abs(position[axis](j + 1) - position[axis](next)) < 1e-6)
      assert.ok(Math.abs(position[axis](j + 2) - position[axis](next + 3)) < 1e-6)
    }
    assert.deepEqual(Array.from(uv.array.slice(2 * j, 2 * j + 8)), [0.5, 0, 1, 0, 1, 1, 0.5, 1])
  }
})

test('the moon arch leaves the runner open and blocks flight through the lintel', () => {
  for (const low of [false, true]) {
    const scene = new Scene()
    const town = hamlet(scene, null, village, low)
    const world = obstacles(town.solids, town.lintels)
    for (const z of [-1, 0, 1]) {
      for (let dx = 6; dx <= 12; dx += 0.125)
        assert.ok(
          !world.blocked(village.x + dx, village.y, village.z + z),
          'walk through the inn doorway',
        )
    }
    assert.ok(world.blocked(village.x + 8.5, village.y + 2, village.z))
    for (const side of [-1, 1])
      assert.ok(world.blocked(village.x + 8.5, village.y, village.z + side * 1.76))
    // No additional glass draw, and no per-frame uploads to make the
    // coloured panes sway in phase with the frames.
    const market = scene.getObjectByName('Lantern market')
    const glass = market.getObjectByName('Market · panes')
    const frame = market.getObjectByName('Market · wood')
    const version = glass.geometry.attributes.position.version
    const uniform = (mesh) => {
      const shader = {
        vertexShader: '#include <begin_vertex>',
        fragmentShader: '#include <opaque_fragment>',
        uniforms: {},
      }
      mesh.material.onBeforeCompile(shader)
      return shader.uniforms.marketTime
    }
    const wind = uniform(glass)
    assert.equal(uniform(frame), wind)
    town.update(3.5, 1)
    assert.equal(wind.value, 3.5)
    assert.equal(glass.geometry.attributes.position.version, version)
  }
})
