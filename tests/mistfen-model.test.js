import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { mistfen } from '../src/realm/mistfen.js'
import { mistfen as site, obstacles, surface, newPilot, travel } from '../src/realm/valley.js'

const build = (low) => mistfen(site, low, new Texture(), new Texture())

for (const low of [true, false]) {
  const tier = low ? 'mobile' : 'high'
  test(tier + ' Mistbell keeps the ranger walk, deer trails and scope clear', () => {
    const { solids, lintels, group } = build(low)
    const world = obstacles(solids, lintels)
    const pilot = newPilot()
    travel(pilot, site)
    assert.equal(pilot.z, site.z + 21)
    const blocked = (x, z, h = 0) =>
      world.blocked(site.x + x, surface(site.x + x, site.z + z) + h, site.z + z)
    for (let x = -4; x <= 4; x += 0.25)
      for (let z = 0; z <= 30; z += 0.25) assert.ok(!blocked(x, z), 'approach at ' + x + ',' + z)
    for (let x = 23; x <= 32; x += 0.5)
      for (let z = -6; z <= 6; z += 0.5) assert.ok(!blocked(x, z), 'deer trail at ' + x + ',' + z)
    assert.ok(blocked(0, -1.4), 'flute stand')
    assert.ok(blocked(0, -5.84), 'windbreak')
    assert.ok(blocked(-10.8, -4), 'willow root')
    assert.ok(!blocked(0, 0, 2))
    assert.ok(blocked(0, 0, 4.2), 'roof')
    for (const side of [-1, 1]) {
      assert.ok(blocked(side * 5.68, 3.66), 'porch column')
      assert.ok(blocked(side * 5.24, 8.37), 'lamp')
      assert.ok(!blocked(side * 4.3, -5.84), 'side door')
    }
    // Test the plants and rocks themselves, not just their colliders.
    for (const mesh of group.children.filter((m) => m.isMesh)) {
      const p = mesh.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        if (x >= 9 && Math.abs(z) <= 4.5)
          assert.ok(y < 0.85 || y > 2.3, mesh.name + ' obscures the scope')
      }
    }
  })
  test(
    tier + ' Mistbell reuses static batches, limits distance draws and culls with hysteresis',
    () => {
      const { group, update } = build(low)
      const shapes = group.children.map((m) => m.geometry)
      for (const g of shapes) {
        for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
        if (g.index) assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
      }
      const budget = (draws, tris) => {
        const shown = group.children.filter((m) => m.visible)
        assert.equal(shown.length, draws)
        assert.ok(
          shown.filter((m) => m.isMesh).reduce((n, m) => n + m.geometry.index.count / 3, 0) < tris,
        )
      }
      const at = (d) => update(d, { x: site.x + d, z: site.z }, 1, 1)
      at(12)
      budget(7, low ? 22000 : 29000)
      at(97)
      budget(6, low ? 22000 : 29000)
      at(201)
      budget(3, low ? 7000 : 10500)
      at(472)
      assert.ok(group.visible)
      at(481)
      assert.equal(group.visible, false)
      at(472)
      assert.equal(group.visible, false)
      at(3)
      assert.ok(group.visible)
      for (const [i, mesh] of group.children.entries()) assert.equal(mesh.geometry, shapes[i])
    },
  )
}

test('Mistbell collisions do not move when quality changes', () => {
  const mobile = build(true),
    full = build(false)
  assert.deepEqual(mobile.solids, full.solids)
  assert.deepEqual(mobile.lintels, full.lintels)
})

test('The reed call lights the fen even with reduced motion', () => {
  const old = globalThis.matchMedia
  try {
    for (const reduce of [true, false]) {
      globalThis.matchMedia = () => ({ matches: reduce })
      const { group, update } = build(true)
      const chimes = group.getObjectByName('Mistbell · chimes')
      const shaders = ['willow', 'pool', 'lantern flies'].map((name) => {
        const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
        group.getObjectByName('Mistbell · ' + name).material.onBeforeCompile(shader)
        return shader.uniforms
      })
      update(1, site, 1, 0)
      const resting = chimes.material.color.r
      update(2, site, 1, 0.8)
      assert.ok(chimes.material.color.r > resting)
      for (const { song, clock } of shaders) {
        assert.equal(song.value, 0.8)
        assert.equal(clock.value, reduce ? 0 : 2)
      }
      update(3, site, 1, 0)
      assert.equal(chimes.material.color.r, resting)
      for (const { song } of shaders) assert.equal(song.value, 0)
    }
  } finally {
    if (old === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = old
  }
})
