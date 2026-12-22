import test from 'node:test'
import assert from 'node:assert/strict'
import { denFor } from '../src/realm/encounters.js'
import { melodyPlayer } from '../src/realm/meeting.js'

const owl = denFor('owl').steps[0].sequence
const phoenix = denFor('ember').steps.at(-1).sequence

test('each trial plays one complete phrase with its matching rune highlights', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const sequence of [owl, phoenix]) {
    const heard = [],
      highlighted = []
    let completed = 0
    const player = melodyPlayer((note) => heard.push(note))
    player.play(
      sequence,
      (i, note) => highlighted.push([i, note]),
      () => completed++,
    )
    for (const [i, note] of sequence.entries()) {
      assert.equal(completed, 0)
      assert.equal(heard.length, i + 1)
      assert.equal(heard[i], note)
      assert.deepEqual(highlighted[i], [i, note])
      t.mock.timers.tick(500)
    }
    assert.equal(completed, 1)
    assert.deepEqual(heard, sequence)
  }
})

test('replaying starts over and stopping cancels all pending sounds and UI updates', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const heard = [],
    highlighted = []
  const player = melodyPlayer((note) => heard.push(note))
  const play = () =>
    player.play(
      owl,
      (i) => highlighted.push(i),
      () => assert.fail('old phrase completed'),
    )
  play()
  t.mock.timers.tick(250)
  play()
  t.mock.timers.tick(250)
  assert.deepEqual(heard, [owl[0], owl[0]])
  t.mock.timers.tick(250)
  player.stop()
  t.mock.timers.tick(5000)
  assert.deepEqual(heard, [owl[0], owl[0], owl[1]])
  assert.deepEqual(highlighted, [0, 0, 1])
})
