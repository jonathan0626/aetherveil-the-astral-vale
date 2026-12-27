import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundBeast } from '../src/realm/ground-beast.js'

test('Rime wolf keeps its ice vanes at range and flexes the four claws with each paw', () => {
  for (const low of [true, false]) {
    const wolf = groundBeast('frost', low)
    const { rig, position } = wolf.attributes
    const { coarse } = wolf.userData
    const far = new Set(wolf.index.array.subarray(0, coarse))
    const vanes = new Set()
    const paws = Array.from({ length: 4 }, () => [])
    for (let i = 0; i < position.count; i++) {
      const joint = rig.getX(i)
      if (rig.getY(i) === 8) {
        assert.equal(joint, 1, 'ice should move with the head')
        if (far.has(i)) vanes.add(Math.sign(position.getX(i)))
      }
      if (joint < 4 || rig.getY(i) !== 1) continue
      assert.ok(!far.has(i), 'omit small claws in the distant mesh')
      if (position.getY(i) < 0.024) paws[joint - 4].push([position.getX(i), position.getZ(i)])
    }
    assert.deepEqual(vanes, new Set([-1, 1]))
    for (const paw of paws) {
      assert.equal(paw.length, 4)
      paw.sort(([a], [b]) => a - b)
      assert.ok(Math.min(paw[1][1], paw[2][1]) > Math.max(paw[0][1], paw[3][1]))
    }
    wolf.dispose()
  }
})
