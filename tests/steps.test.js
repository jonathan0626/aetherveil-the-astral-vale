import test from 'node:test'
import assert from 'node:assert/strict'
import { accept, advance, denFor, stepFor } from '../src/realm/encounters.js'
import { readJournal } from '../src/realm/journal.js'
import { move, newPilot, obstacles } from '../src/realm/valley.js'

function start(id) {
  const s = readJournal(null, 'en')
  const den = denFor(id)
  assert.ok(accept(s, den, den))
  return { s, den, step: stepFor(s, den) }
}

test('a boosted broom can cross an entire ring in one slow frame', () => {
  const { s, den, step } = start('ray')
  const previous = { x: step.x, y: step.y, z: step.z + 4.5, flying: true }
  const p = { ...newPilot(), ...previous, vz: -65.2 }
  move(p, { forward: 1, fast: true, bloom: true, flightBoost: 1.63 }, 0.14, obstacles([]))
  assert.ok(p.z < step.z - 3.6)
  assert.equal(advance(s, den, previous), false)
  assert.equal(advance(s, den, p), false)
  assert.ok(advance(s, den, p, 'move', undefined, previous))
  assert.equal(stepFor(s, den), den.steps[1])
  assert.equal(advance(s, den, p, 'move', undefined, previous), false)
})

test('ring crossings require flight throughout and a path inside the 3D radius', () => {
  const { s, den, step } = start('ray')
  const from = { x: step.x - 4, y: step.y, z: step.z, flying: true }
  const to = { ...from, x: step.x + 4 }
  const cross = (a, b) => advance(s, den, b, 'move', undefined, a)
  assert.equal(cross({ ...from, flying: false }, to), false)
  assert.equal(cross(from, { ...to, flying: false }), false)
  const high = step.y + 3.61
  assert.equal(cross({ ...from, y: high }, { ...to, y: high }), false)
  assert.equal(cross(from, from), false)
  assert.equal(cross(from, { ...from, x: step.x - 3.7 }), false)
  assert.ok(cross(from, to))
})

test('a mote is collected while crossing on foot, but not at a tangent or during a blink', () => {
  const { s, den, step } = start('fox')
  const from = { x: step.x - 3, z: step.z + 4, y: step.y, flying: false }
  const to = { ...from, x: step.x + 3, z: step.z - 4 }
  const high = step.y + 3
  assert.equal(advance(s, den, { ...to, y: high }, 'move', undefined, { ...from, y: high }), false)
  assert.equal(advance(s, den, to, 'blink', undefined, from), false)
  assert.ok(advance(s, den, to, 'move', undefined, from))
  const bloom = stepFor(s, den)
  assert.equal(bloom.type, 'bloom')
  assert.equal(advance(s, den, { ...bloom, x: bloom.x + 6 }, 'bloom', undefined, bloom), false)
})
