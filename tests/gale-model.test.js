import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { beast } from '../src/realm/beast-forms.js'
import { wardens } from '../src/realm/battle-wardens.js'
import { eyrie } from '../src/realm/valley.js'

test('both presets preserve the swept falcon, high phoenix fan and distinct silk trains', () => {
  for (const low of [false, true]) {
    for (const boss of [false, true]) {
      const geometry = beast('gale', boss, low)
      const { panel, position } = geometry.attributes
      let base = 0, tips = 0, wingHeight = -Infinity
      for (let i = 0; i < panel.count; i++) {
        const joint = panel.getX(i)
        if (joint === 1) wingHeight = Math.max(wingHeight, position.getY(i))
        if (joint !== 12) continue
        assert.equal(panel.getY(i), 15)
        // Each pennant needs one centre thread pinned into the back and
        // one free end. The shader uses this coordinate as its bend weight.
        if (panel.getZ(i) !== 128) continue
        if (panel.getW(i) === 0) {
          assert.ok(Math.abs(position.getX(i)) < 0.22 && position.getZ(i) > -1.1)
          base++
        }
        if (panel.getW(i) === 255) {
          assert.ok(Math.abs(position.getX(i)) > 0.8 && position.getZ(i) < -2.6)
          tips++
        }
      }
      assert.equal(base, boss ? 6 : 4)
      assert.equal(tips, base)
      assert.ok(boss ? wingHeight > 2.5 : wingHeight > 0.6 && wingHeight < 1.3)
      geometry.dispose()
    }
  }
})

test('reduced motion keeps the Windloom wind-up active after roost without replacing the rig', () => {
  const scene = new Group()
  const draw = wardens(scene, true, true, false)
  const bird = {
    gate: eyrie, boss: true, alive: true, x: 0, y: 6, z: 11,
    charge: 0, frozen: 0, hit: 0, idleYaw: 0, roost: true,
  }
  const frame = (time) => draw(time, { enemies: [bird] }, { x: 0, y: 0, z: 0 })
  frame(1)
  const batch = scene.getObjectByName('gale boss')
  assert.ok(batch.visible)
  const { state, rage, position } = batch.geometry.attributes
  const clock = state.getW(0)
  assert.equal(rage.getY(0), 1)
  bird.charge = 1
  frame(1.1)
  assert.equal(rage.getY(0), 0)
  assert.equal(state.getX(0), 1)
  assert.equal(state.getW(0), clock)
  assert.equal(batch.geometry.attributes.position, position)
})
