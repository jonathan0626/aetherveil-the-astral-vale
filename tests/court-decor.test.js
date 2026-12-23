import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { buildCourt, courtBlocked } from '../src/realm/court-interior.js'
import { bed, bedBlocked, decorateCourt } from '../src/realm/court-decor.js'

test('a clear route from the entry reaches the foot of the bed without crossing a pillar', () => {
  for (let x = 0; x <= 6; x += 0.1) {
    assert.equal(courtBlocked(x, bed.z, 0.35) || bedBlocked(x, bed.z, 0.35), false)
  }
  assert.equal(bedBlocked(6.3, bed.z, 0.35), true)
  assert.equal(bedBlocked(bed.x, bed.z), true)
  for (const side of [-1, 1]) {
    const z = bed.z + 1.49 * side
    assert.equal(bedBlocked(8.75, z), true)
    assert.equal(bedBlocked(7, z), false)
  }
  for (let p = -14; p < 15; p += 0.25) {
    assert.equal(bedBlocked(p, 0, 0.35), false)
    assert.equal(bedBlocked(0, p, 0.35), false)
  }
})

test('alcove candlelight follows the evening without rebuilding the hall', () => {
  for (const low of [true, false]) {
    const hall = buildCourt(new Texture(), low)
    const n = hall.group.children.length
    const update = decorateCourt(hall, new Texture(), low)
    const alcove = hall.group.getObjectByName('Moonlit alcove')
    assert.equal(alcove.position.x, bed.x)
    assert.equal(alcove.position.z, bed.z)
    const candle = alcove.getObjectByName('Candlelight')
    update(1, bed, false)
    const day = candle.material.color.r
    update(1, bed, true)
    assert.ok(candle.material.color.r > day)
    let draws = 0,
      triangles = 0
    for (const batch of hall.group.children.slice(n)) {
      batch.traverse(({ geometry: g, isMesh }) => {
        if (!g) return
        draws++
        for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
        if (isMesh) triangles += (g.index?.count ?? g.attributes.position.count) / 3
      })
    }
    assert.ok(draws <= 8)
    assert.ok(triangles < (low ? 8500 : 16500))
  }
})
