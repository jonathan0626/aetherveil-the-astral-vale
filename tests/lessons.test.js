import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readLesson, steps, advanceLesson, prompts } from '../src/realm/lessons.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
test('previous players are left alone and new players can skip, reload and finish', () => {
  assert.equal(readLesson(undefined, true), steps.length)
  assert.equal(readLesson(-1, false), 0)
  assert.equal(readLesson(99, false), 0)
  let data
  const store = {
    getItem() {
      return data
    },
    setItem(k, v) {
      data = v
    },
  }
  const s = readJournal(store, 'zh-TW')
  assert.equal(advanceLesson(s, 'roll'), false)
  assert.equal(advanceLesson(s, 'chest'), true)
  assert.equal(advanceLesson(s, 'skip'), true)
  assert.equal(saveJournal(store, s), true)
  const back = readJournal(store, 'zh-TW')
  assert.equal(steps[back.lesson], 'nova')
  for (const step of steps.slice(2)) {
    assert.equal(prompts[step].length, 6)
    assert.equal(advanceLesson(back, step), true)
  }
  assert.equal(advanceLesson(back, 'skip'), false)
})
test('a player who tames a spirit early need not catch it a second time', () => {
  const s = { friends: new Set(['lumen']), lesson: steps.indexOf('nova') }
  advanceLesson(s, 'nova')
  assert.equal(steps[s.lesson], 'swap')
})
