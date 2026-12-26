import test from 'node:test'
import assert from 'node:assert/strict'
import { spirits } from '../src/realm/bond.js'
import { encounters, matchSpirit, questions } from '../src/spirits/story.js'

test('the three decisions and all seven encounters have English and Traditional Chinese copy', () => {
  function checkCopy(pair) {
    assert.equal(pair.length, 2)
    assert.match(pair[0], /[a-z]/i)
    assert.match(pair[1], /\p{Script=Han}/u)
  }
  assert.equal(questions.length, 3)
  for (const { prompt, choices } of questions) {
    checkCopy(prompt)
    assert.equal(choices.length, 3)
    choices.forEach(checkCopy)
  }
  assert.deepEqual(Object.keys(encounters).sort(), spirits.map(({ id }) => id).sort())
  for (const { id, en, zh } of spirits) {
    const { story, hint } = encounters[id]
    checkCopy(story)
    checkCopy(hint)
    assert.ok(story[0].includes(en) && story[1].includes(zh))
  }
})

test('all 27 crossings are deterministic, with three or four paths to each spirit', () => {
  const counts = new Map(spirits.map(({ id }) => [id, 0]))
  for (const shore of questions[0].choices.keys()) {
    for (const gift of questions[1].choices.keys()) {
      for (const farewell of questions[2].choices.keys()) {
        const path = Object.freeze([shore, gift, farewell])
        const id = matchSpirit(path)
        assert.ok(counts.has(id))
        assert.equal(matchSpirit([...path]), id)
        counts.set(id, counts.get(id) + 1)
        if (id === 'owl') assert.equal(farewell, 0, 'Rime answers a whistle')
        if (id === 'fox') assert.equal(shore, 1, 'Flora brushes the wisteria')
      }
    }
  }
  assert.deepEqual([...counts.values()].sort(), [3, 4, 4, 4, 4, 4, 4])
})

test('partial, out-of-range and malformed decisions give no encounter', () => {
  for (const input of [undefined, null, '012', {}, [], [1, 2], [0, 1, 2, 0], Array(3)]) {
    assert.equal(matchSpirit(input), null)
  }
  for (const invalid of [-1, 3, 1.5, NaN, Infinity, '1', null, true, undefined]) {
    for (const i of questions.keys()) {
      const answers = [0, 1, 2]
      answers[i] = invalid
      assert.equal(matchSpirit(answers), null)
    }
  }
})
