import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import {
  acceptLetter,
  addSeal,
  postLetter,
  postText,
  received,
  pay,
} from '../src/realm/dawn-mail.js'
import { sunpost } from '../src/realm/valley.js'

const reload = (state) => readJournal({ getItem: () => encodeJournal(state) }, 'zh')
const atBox = { ...sunpost, onGround: true }

test('a letter needs an introduction and real delivery, with either, both or no optional seals', () => {
  const replies = new Set()
  for (const contacts of [[], ['juniper'], ['wick'], ['wick', 'juniper']]) {
    let s = reload({})
    assert.equal(acceptLetter(s), false)
    s.met = ['pip']
    assert.equal(acceptLetter(s), true)
    assert.equal(acceptLetter(s), false)
    assert.equal(addSeal(s, 'juniper'), false)
    assert.equal(addSeal(s, '__proto__'), false)
    for (const id of contacts) {
      s.met.push(id)
      assert.ok(addSeal(s, id))
      assert.equal(addSeal(s, id), false)
    }
    s = reload(s)
    assert.equal(postLetter(s, atBox), undefined)
    s.places.add('sunpost')
    for (const changes of [
      { flying: true },
      { court: true },
      { onGround: false },
      { landing: true },
      { x: sunpost.x + 5 },
      { y: sunpost.y + 2 },
    ])
      assert.equal(postLetter(s, { ...atBox, ...changes }), undefined)
    const reward = 24 + 8 * contacts.length
    assert.equal(pay(s), reward)
    s.progress.coins = 999998
    assert.equal(postLetter(s, atBox), 0)
    assert.ok(!received(s))
    s.progress.coins = 10
    assert.equal(postLetter(s, atBox), reward)
    s = reload(s)
    assert.ok(received(s))
    assert.equal(postLetter(s, atBox), undefined)
    assert.equal(addSeal(s, 'wick'), false)
    assert.equal(s.progress.coins, 10 + reward)
    replies.add(postText(s))
  }
  assert.equal(replies.size, 4)
})

test('old journals and unearned seals cannot award postage', () => {
  assert.equal(reload({}).mail, undefined)
  assert.equal(reload({ mail: { phase: 'sent' }, met: ['pip'] }).mail, undefined)
  assert.equal(reload({ mail: { phase: 'carrying' } }).mail, undefined)
  const sample = { mail: { phase: 'carrying', petal: true, flame: 'yes' }, met: ['pip', 'wick'] }
  assert.deepEqual(reload(sample).mail, { phase: 'carrying' })
})
