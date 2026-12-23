import test from 'node:test'
import assert from 'node:assert/strict'
import { bed } from '../src/realm/court-decor.js'
import { courtNear, courtSolid } from '../src/realm/court.js'
import { courtResidents } from '../src/realm/court-people.js'
import { courtRoute } from '../src/realm/court-route.js'

const targets = [bed, { id: 'door' }, ...courtResidents.filter((spot) => spot.id !== 'guide')]

test('all hall routes lead to an approachable station without clipping a fixture', () => {
  // Include the narrow pocket behind the bed and the backs of both stalls.
  const starts = [
    [0, 5],
    [0, 14.45],
    [-17, -4],
    [18, 3],
    [0, -15.8],
    [-8, -12],
    [7.52, 12.9],
    [8.76, 12.35001],
    [7.02, 13.116],
  ]
  for (let x = -18.5; x < 19; x += 2.5)
    for (let z = -16; z <= 16; z += 2) if (!courtSolid(x, z)) starts.push([x, z])
  for (const [x, z] of starts)
    for (const spot of targets) {
      const player = Object.freeze({ x, z, court: true })
      const path = courtRoute(player, spot)
      const label = [x, z, spot.id].join(' / ')
      assert.ok(path.length >= 2 && path.length <= 10, label)
      assert.deepEqual(path[0], { x, z })
      assert.notEqual(path[0], player)
      assert.equal(courtNear(path.at(-1))?.id, spot.id, label)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i]
        const samples = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.025)
        for (let j = 1; j <= samples; j++)
          assert.ok(
            !courtSolid(a.x + ((b.x - a.x) * j) / samples, a.z + ((b.z - a.z) * j) / samples),
            label,
          )
      }
    }
})

test('straight routes have no extra bends and returned points are safe to animate', () => {
  const p = { x: 0, z: 4.9 }
  const points = courtRoute(p, 'door')
  assert.deepEqual(points, [p, { x: 0, z: 15.6 }])
  points[0].x = 1
  points[1].z = 0
  assert.deepEqual(courtRoute(p, 'door'), [
    { x: 0, z: 4.9 },
    { x: 0, z: 15.6 },
  ])
})

test('invalid targets, obstructed starts and outdoor visitors leave no trail', () => {
  const p = { x: 0, z: 1 }
  for (const start of [null, {}, { x: NaN, z: 0 }, bed, { ...p, court: false }, { x: 22, z: 1 }])
    assert.deepEqual(courtRoute(start, 'door'), [])
  for (const target of ['missing', 'guide', undefined, null, {}])
    assert.deepEqual(courtRoute(p, target), [])
})
