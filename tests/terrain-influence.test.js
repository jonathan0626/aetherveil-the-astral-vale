import test from 'node:test'
import assert from 'node:assert/strict'
import { districts, halls, heightAt, retreats, ridgeSites } from '../src/realm/valley.js'

test('landmark foundations remain level across neighbouring terrain cells', () => {
  for (const site of [...ridgeSites, ...halls, ...districts, ...retreats]) {
    const radius = (site.clear ?? 35) - 0.01
    for (let i = 0; i < 32; i++) {
      const angle = (Math.PI * i) / 16
      const x = site.x + radius * Math.cos(angle)
      const z = site.z + radius * Math.sin(angle)
      assert.equal(heightAt(x, z), site.y, site.id)
    }
  }
})

test('lake, blended shoulders and rim retain the unindexed terrain profile', () => {
  // Surveyed before bucketing. Include both sides of 48 m cell boundaries,
  // especially west and north where coordinates round down, away from zero.
  const samples = [
    [12, 16, -5],
    [80, 0, 1.875842888],
    [96.39, 0, 1.886037945],
    [96.4, 0, 1.887825095],
    [-96, 144, 18.655578615],
    [-192, -96, 19.41742389],
    [-240, -336, 53.442651816],
    [240, 48, 21.082921649],
    [0, 480, 51.875927243],
    [-384, -384, 58.154032117],
    [-720, -144, 54.744127027],
    [48, -768, 73.09742844],
    [960, 96, 69.896878032],
    [96, 1152, 46.534252275],
    [1208, 0, 67.419042015],
  ]
  for (const [x, z, expected] of samples) {
    for (const dx of [-1e-8, 0, 1e-8])
      for (const dz of [-1e-8, 0, 1e-8])
        assert.ok(Math.abs(heightAt(x + dx, z + dz) - expected) < 1e-6, [x, z].join(', '))
  }
})
