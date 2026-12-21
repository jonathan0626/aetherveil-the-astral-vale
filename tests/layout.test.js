import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, Vector3 } from 'three'
import { assembleStatic } from '../src/garden/static-batch.js'
import {
  parkBounds,
  parkGate,
  gardenSites,
  parkBenches,
  parkTrees,
  parkLamps,
  gardenBeds,
  bedOutline,
  canLand,
  clearance,
  landingPoint,
} from '../src/garden/layout.js'

test('flight height clears every landmark and gently rejoins the paths', () => {
  assert.equal(clearance(parkGate.x, parkGate.arrivalZ), 1.26)
  for (const { x, z, top } of gardenSites) {
    assert.ok(clearance(x, z) >= top + 0.45)
    for (let heading = 0; heading < Math.PI * 2; heading += Math.PI / 4) {
      let previous = clearance(x, z)
      for (let d = 0.05; d < 7; d += 0.05) {
        const next = clearance(x + Math.sin(heading) * d, z + Math.cos(heading) * d)
        assert.ok(next >= 1.26 && next <= 8.5)
        assert.ok(Math.abs(next - previous) < 0.15, 'discontinuous clearance over a roof')
        previous = next
      }
    }
  }
})

test('no landing on water, trees, furnishings or the borders of a curved flowerbed', () => {
  const sites = gardenSites.concat(parkBenches).map(({ x, z }) => [x, z])
  const blocked = [[0, 0], ...sites, ...parkTrees, ...parkLamps, ...gardenBeds.flatMap(bedOutline)]
  for (const [x, z] of blocked) assert.equal(canLand(x, z), false)
  assert.equal(canLand(NaN, 0), false)
  assert.equal(canLand(0, Infinity), false)
  assert.ok(canLand(parkGate.x, parkGate.arrivalZ))
})

test('the landing search finds nearby dry ground from every quadrant and the perimeter', () => {
  const { minX, maxX, minZ, maxZ } = parkBounds
  for (let i = 0; i <= 20; i++) {
    for (let j = 0; j <= 20; j++) {
      const x = minX + ((maxX - minX) * i) / 20
      const z = minZ + ((maxZ - minZ) * j) / 20
      const [u, v] = landingPoint(x, z, Math.atan2(x, z))
      assert.ok(canLand(u, v))
      assert.ok(Math.hypot(u - x, v - z) < 6.1, 'fell back to the spawn point')
      if (canLand(x, z)) assert.deepEqual([u, v], [x, z])
    }
  }
})

test('garden batches preserve indices, seams, transforms and original geometry', () => {
  const plane = new PlaneGeometry(2, 2)
  const triangle = new BufferGeometry()
  triangle.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
  triangle.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2))
  triangle.computeVertexNormals()
  const matrix = new Matrix4()
    .makeRotationY(Math.PI / 2)
    .scale(new Vector3(1, 2, 3))
    .setPosition(5, 1, 2)
  const parts = [
    { g: plane, offset: [1, 2, 3] },
    { g: triangle, matrix },
  ]
  const batch = assembleStatic(parts, true)
  assert.deepEqual([...batch.index.array], [...plane.index.array, 4, 5, 6])
  assert.deepEqual(
    [...batch.attributes.uv.array],
    [...plane.attributes.uv.array, ...triangle.attributes.uv.array],
  )
  assert.deepEqual([...batch.attributes.position.array.slice(0, 3)], [0, 3, 3])
  assert.deepEqual([...batch.attributes.position.array.slice(-3)], [5, 3, 2])
  assert.equal(batch.attributes.normal.getX(4), 1)
  assert.equal(plane.attributes.position.getX(0), -1)
  assert.equal(triangle.attributes.normal.getZ(0), 1)
  assert.equal(assembleStatic(parts).attributes.uv, undefined)
  assert.ok(batch.boundingSphere.radius > 0)
})

test('batches with more than 65,535 vertices cannot wrap indices', () => {
  const tile = new PlaneGeometry()
  const batch = assembleStatic(Array.from({ length: 16385 }, () => ({ g: tile })))
  assert.ok(batch.index.array instanceof Uint32Array)
  const finalTile = batch.index.array.slice(-tile.index.count)
  assert.deepEqual(
    [...finalTile],
    [...tile.index.array].map((index) => 65536 + index),
  )
})
