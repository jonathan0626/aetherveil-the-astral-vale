import assert from 'node:assert/strict'
import test from 'node:test'
import { Texture } from 'three'
import { silverBasin } from '../src/realm/silver-basin.js'
import { districts, newPilot, obstacles, travel } from '../src/realm/valley.js'
import { blink } from '../src/realm/journey.js'

const site = districts.find((s) => s.id === 'basin')

test('both basin presets leave the approach open and allow passage beneath the aqueduct', () => {
  const { solids, lintels } = silverBasin(site, false)
  const mobile = silverBasin(site, true)
  assert.deepEqual(mobile.solids, solids)
  assert.deepEqual(mobile.lintels, lintels)
  const world = obstacles(solids, lintels)
  const p = newPilot()
  travel(p, site)
  assert.equal(p.y, site.y)
  const start = p.z
  assert.ok(blink(p, world))
  assert.ok(start - p.z > 11.99)
  const blocked = (x, y, z) => world.blocked(site.x + x, site.y + y, site.z + z)
  for (let x = -3; x <= 3; x += 0.5)
    for (let z = -7; z <= 32; z += 0.25) assert.equal(blocked(x, 0, z), false)
  assert.equal(blocked(0, 0, -14.9), true)
  assert.equal(blocked(0, 5, -14.9), false)
  for (const side of [-1, 1]) {
    assert.equal(blocked(side * 9.5, 0, -18.3), false)
    assert.equal(blocked(side * 9.5, 10, -18.3), true)
    assert.equal(blocked(side * 5, 4, -18.3), true)
    assert.equal(blocked(side * 4.51, 1, 8), true)
  }
})

test('awakening ramps in once, and cold views skip spray and small detail', () => {
  for (const low of [true, false]) {
    const { group, update } = silverBasin(site, low, new Texture())
    const spray = group.getObjectByName('Silver spray')
    const pool = group.getObjectByName('Mirror pool')
    const { dawn, tide } = pool.material.uniforms
    assert.equal(group.getObjectByName('Cascades').material.uniforms.dawn, dawn)
    const draw = (distance, time, awake) => {
      update(time, { ...site, x: site.x + distance }, awake)
      let calls = 0,
        triangles = 0
      group.traverseVisible((o) => {
        if (!o.geometry) return
        calls++
        if (o.isMesh) triangles += o.geometry.index.count / 3
      })
      return { calls, triangles }
    }
    const near = draw(7, 0, false)
    assert.equal(dawn.value, 0)
    assert.ok(near.calls <= 8)
    assert.ok(near.triangles < (low ? 22000 : 36000))
    assert.ok(spray.visible)
    draw(7, 0.5, true)
    assert.equal(dawn.value, 0.5)
    draw(7, 0.5, true)
    assert.equal(dawn.value, 0.5)
    draw(7, 2, true)
    assert.equal(dawn.value, 1)
    assert.equal(draw(230, 3, true).calls, 3)
    assert.equal(spray.visible, false)
    assert.equal(draw(350, 4, true).calls, 0)
    assert.equal(draw(330, 5, true).calls, 0)
    assert.equal(tide.value, 3)
    assert.deepEqual(draw(9, 6, false), near)
    assert.equal(dawn.value, 0)
  }
})
