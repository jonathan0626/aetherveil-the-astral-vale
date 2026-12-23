import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { obstacles, skyline, surface } from '../src/realm/valley.js'
import { starbay } from '../src/realm/starbay.js'

const site = skyline.find((s) => s.id === 'starbay')
const { x, y, z } = site

test('a clear chime stage, a south approach and open bays under the sailcloth', () => {
  const { solids, lintels } = starbay(site, true)
  const world = obstacles(solids, lintels)
  function clear(dx, dz) {
    const h = surface(x + dx, z + dz)
    assert.equal(world.blocked(x + dx, h, z + dz), false, dx + ', ' + dz)
  }
  for (let j = 0; j < 72; j++) {
    const angle = (j * Math.PI) / 36
    for (let r = 0; r <= 4.2; r += 0.2) clear(Math.sin(angle) * r, Math.cos(angle) * r)
  }
  for (let dz = 0; dz <= 32; dz += 0.2) for (let dx = -2; dx <= 2; dx += 0.4) clear(dx, dz)
  for (const s of [-1, 1]) {
    clear(s * 8, -4)
    assert.ok(world.blocked(x + 8 * s, y + 5, z - 4))
    assert.ok(!world.blocked(x + 8 * s, y + 16, z - 4))
    assert.ok(world.blocked(x + 10.52 * s, y + 8, z - 1.4))
    assert.ok(world.blocked(x + 3.37 * s, y + 0.2, z - 5.82))
    assert.ok(world.blocked(x + 3.31 * s, y, z + 12.78))
  }
  assert.ok(world.blocked(x, y + 0.2, z - 6.47))
})

test('each key lifts its chime independently and the response rolls left to right', () => {
  const { group, update } = starbay(site, true)
  const notes = ['Violet', 'Aqua', 'Amber'].map((name) => group.getObjectByName(name + ' chime'))
  for (let i = 0; i < 3; i++) {
    const t = i * 4
    update(t, site, 0.5, false, i + 1)
    update(t + 0.12, site, 0.5, false, i + 1)
    for (const [j, node] of notes.entries()) {
      assert.equal(node.material.emissiveIntensity > 1, i === j)
      assert.equal(node.scale.x > 1, i === j)
    }
    update(t + 0.54, site, 0.5, false)
    assert.ok(notes.every((n) => n.material.emissiveIntensity < 1))
  }
  update(14, site, 0.5, true)
  update(14.12, site, 0.5, true)
  assert.ok(notes[0].scale.x > notes[1].scale.x)
  assert.equal(notes[1].scale.x, notes[2].scale.x)
  update(18, site, 0.5, true)
  assert.ok(notes.every((n) => n.scale.x < 1))
})

test('reduced motion keeps the light cue without drifting the stage', () => {
  const previous = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: true })
  try {
    const { group, update } = starbay(site, true)
    const gem = group.getObjectByName('Violet chime')
    const initial = gem.position.clone()
    update(1, site, 1, false, 1)
    update(1.13, site, 1, false, 1)
    assert.deepEqual(gem.position, initial)
    assert.ok(gem.material.emissiveIntensity > 1)
    assert.equal(group.getObjectByName('Sea of clouds').material.uniforms.time.value, 0)
  } finally {
    if (previous) globalThis.matchMedia = previous
    else delete globalThis.matchMedia
  }
})

test('the harbor keeps static buffers and sheds small fittings and fog with distance', () => {
  for (const low of [true, false]) {
    const { group, update } = starbay(site, low, new Texture(), new Texture())
    const geometry = new Map()
    let triangles = 0
    for (const child of group.children) {
      if (!child.isMesh) continue
      for (const attribute of Object.values(child.geometry.attributes))
        assert.ok(attribute.array.every(Number.isFinite))
      geometry.set(child, child.geometry)
      triangles += (child.geometry.index?.count ?? child.geometry.attributes.position.count) / 3
    }
    assert.ok(triangles <= (low ? 18000 : 27000), triangles)
    assert.ok(geometry.size <= 10)
    update(1, site, 0.9, true)
    const trim = group.getObjectByName('Bell cages and embroidery')
    const clouds = group.getObjectByName('Sea of clouds')
    const gem = group.getObjectByName('Aqua chime')
    assert.ok(trim.visible && gem.visible && clouds.visible)
    update(2, { ...site, x: x + 130 }, 0.5, true)
    assert.ok(!trim.visible && clouds.visible)
    update(3, { ...site, z: z - 220 }, 0.4, true)
    assert.ok(group.visible && !clouds.visible && !gem.visible)
    update(4, { ...site, x: x + 391 }, 0.3, true)
    assert.equal(group.visible, false)
    update(5, site, 0.2, true)
    assert.ok(group.visible && trim.visible)
    for (const [child, g] of geometry) assert.equal(child.geometry, g)
  }
})
