import test from 'node:test'
import assert from 'node:assert/strict'
import { plates } from '../src/realm/bestiary.js'
import { audition, voiceSequence } from '../src/realm/voice-panel.js'

test('all 20 plates audition their own cues, with rage only on bosses', async () => {
  assert.equal(plates.length, 20)
  for (const entry of plates) {
    const events = []
    let pending = null
    const timers = {
      clearTimeout() {
        pending = null
      },
      setTimeout(fn, ms) {
        assert.ok(ms > 0)
        assert.equal(pending, null)
        pending = fn
      },
    }
    const player = audition(
      {
        previewMonster(key, foe) {
          events.push(key)
          assert.equal(foe.boss, entry.tag.startsWith('boss:'))
          assert.equal(foe.enraged, key === 'enrage')
          assert.equal(foe.x, events.length)
          assert.equal(foe.species, entry.id)
          return true
        },
        stopPreview() {},
      },
      () => {},
      timers,
    )
    player.toggle(entry, () => 1 + events.length)
    for (const _ of voiceSequence(entry)) {
      await Promise.resolve()
      assert.ok(pending)
      const fire = pending
      pending = null
      fire()
    }
    assert.equal(pending, null)
    assert.deepEqual(events, [
      'aggro',
      'windup',
      'attack',
      'hurt',
      ...(entry.tag.startsWith('boss:') ? ['enrage'] : []),
      'death',
    ])
  }
})
test('switching a plate cancels the old unlock and a failed audition can be retried', async () => {
  const signals = [],
    callbacks = [],
    paints = []
  const player = audition(
    { previewMonster: () => new Promise((r) => signals.push(r)), stopPreview() {} },
    (...args) => paints.push(args),
    {
      clearTimeout() {
        callbacks.length = 0
      },
      setTimeout(fn) {
        callbacks.push(fn)
      },
    },
  )
  player.toggle(plates[0], () => -5)
  player.stop()
  player.toggle(plates[1], () => 4, 'hurt')
  signals.shift()(true)
  await Promise.resolve()
  assert.equal(callbacks.length, 0)
  signals.shift()(false)
  await Promise.resolve()
  assert.deepEqual(paints.at(-1), ['unavailable'])
  player.toggle(plates[1], () => 4, 'hurt')
  signals.shift()(true)
  await Promise.resolve()
  assert.equal(callbacks.length, 1)
  player.toggle(plates[1], () => 4, 'hurt')
  assert.equal(callbacks.length, 0)
  assert.deepEqual(paints.at(-1), [])
})
