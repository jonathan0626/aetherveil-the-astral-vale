import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { hamlet } from '../src/realm/hamlet.js'
import { stalls } from '../src/realm/market-stalls.js'
import { obstacles, village } from '../src/realm/valley.js'

test('the guild dial stays clear for landings and the rugs lead to both counters', () => {
  for (const low of [true, false]) {
    const town = hamlet(new Scene(), null, village, low)
    const world = obstacles(town.solids, town.lintels)
    for (let y = 0; y <= 24; y++) {
      assert.equal(world.blocked(village.x, village.y + y, village.z), false)
    }
    for (const { x, z } of stalls) {
      for (let i = 0; i <= 32; i++) {
        const t = i / 32
        // Leave room to approach beside the centre line of each runner.
        for (const offset of [-0.65, 0, 0.65]) {
          const px = village.x + (x + 2.4) * t
          const pz = village.z + z * t + offset
          assert.equal(world.blocked(px, village.y, pz), false)
        }
      }
    }
  }
})

test('street ornament stays batched and lantern halos need no per-frame uploads', () => {
  for (const low of [true, false]) {
    const scene = new Scene()
    const town = hamlet(scene, null, village, low)
    const batches = scene.children[0].children
    const triangles = batches.reduce((n, b) => n + (b.geometry.index?.count ?? 0) / 3, 0)
    assert.ok(batches.length <= 12)
    assert.ok(triangles <= (low ? 48000 : 52000))
    const halos = batches.find((b) => b.isPoints).geometry.attributes.position
    const version = halos.version
    town.update(0.25, 0)
    town.update(1.5, 1)
    assert.equal(halos.version, version)
  }
})
