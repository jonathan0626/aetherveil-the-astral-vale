import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { frameBudget, terrainFocus } from '../src/realm/frame-budget.js'

test('a slow burst sheds distant work before changing the render target, and sustained headroom restores it', () => {
  const samples = [],
    engine = { setBudget: (...pair) => samples.push(pair) }
  const sample = frameBudget()
  const frames = (ms, n) => {
    for (let i = 0; i < n; i++) sample(ms, engine)
  }
  frames(700, 8)
  frames(55, 12)
  sample.reset()
  frames(55, 1)
  frames(16, 15)
  assert.equal(samples.length, 0)
  frames(40, 48)
  assert.deepEqual(samples, [
    [1, 1],
    [1, 2],
    [0.91, 2],
  ])
  frames(33, 160)
  frames(16, 79)
  assert.equal(samples.length, 3)
  frames(16, 161)
  assert.deepEqual(samples.slice(3), [
    [1, 2],
    [1, 1],
    [1, 0],
  ])
  frames(80, 320)
  assert.deepEqual(samples.at(-1), [0.58, 2])
})

test('aim and photo zoom retain more terrain and tree detail without promoting the whole horizon', () => {
  const c = new PerspectiveCamera(61, 1.7, 0.1, 1200)
  assert.ok(Math.abs(terrainFocus(c) - 1) < 1e-8)
  c.fov = 42
  c.updateProjectionMatrix()
  assert.ok(terrainFocus(c) > 1.4)
  c.zoom = 3
  c.updateProjectionMatrix()
  assert.equal(terrainFocus(c), 1.45)
  c.fov = 78
  c.zoom = 1
  c.updateProjectionMatrix()
  assert.equal(terrainFocus(c), 1)
})
