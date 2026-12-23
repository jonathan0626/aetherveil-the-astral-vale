import test from 'node:test'
import assert from 'node:assert/strict'
import { chapter, askTopic, invitation, objective } from '../src/realm/bell-scenes.js'
import {
  nextThread,
  threadStep,
  tell,
  readChronicle,
  melody,
  noteProgress,
} from '../src/realm/chronicle.js'
import { saveJournal, readJournal } from '../src/realm/journal.js'
import { learned } from '../src/realm/bell-techniques.js'
import { skyline } from '../src/realm/valley.js'
import { ringSignal } from '../src/realm/signals.js'

const abbey = skyline.find((site) => site.id === 'carillon')
const storage = () => {
  const data = new Map()
  return { getItem: (key) => data.get(key), setItem: (k, v) => data.set(k, v) }
}
function ring(s) {
  s.places.add(abbey.id)
  assert.equal(ringSignal(s, { ...abbey, onGround: true })?.site, abbey)
}
for (const [ending, lead, early, teacher] of [
  ['strike', 'archivist', false, 'healer'],
  ['ward', 'healer', true, 'archivist'],
]) {
  test('The Missing Hour: ' + ending + ' path, reload, second lesson and isolated saves', () => {
    const db = storage()
    let s = readJournal(db, 'zh')
    const resume = () => {
      assert.ok(saveJournal(db, s))
      const next = readJournal(db, 'en')
      assert.deepEqual(next.chronicle, s.chronicle)
      assert.equal(readJournal(db, 'en', 'magic-park:vale:2').chronicle, undefined)
      s = next
    }
    assert.equal(nextThread(s), 'guide')
    assert.equal(tell(s, 'healer', 'listen'), false)
    if (early) ring(s)
    assert.ok(tell(s, 'guide', lead))
    assert.equal(nextThread(s), lead)
    resume()
    assert.equal(threadStep(s), 1)
    assert.equal(tell(s, 'guide', ending), false)
    for (const person of [lead, teacher]) {
      assert.ok(tell(s, person, 'listen'))
      assert.equal(tell(s, person, 'listen'), false)
      resume()
    }
    if (!early) {
      assert.equal(nextThread(s), 'carillon')
      assert.equal(tell(s, 'guide', 'answer', melody), false)
      ring(s)
    }
    resume()
    assert.equal(nextThread(s), 'guide')
    assert.equal(tell(s, 'guide', 'answer', ['rain', 'rain', 'rain']), false)
    assert.equal(tell(s, 'healer', 'answer', melody), false)
    assert.equal(tell(s, 'guide', 'answer', melody), true)
    resume()
    assert.equal(tell(s, 'guide', ending), true)
    assert.equal(tell(s, 'guide', ending === 'ward' ? 'strike' : 'ward'), false)
    assert.ok(learned(s, ending))
    assert.equal(learned(s, ending === 'ward' ? 'strike' : 'ward'), false)
    resume()
    assert.equal(nextThread(s), teacher)
    assert.equal(tell(s, lead, 'study'), false)
    assert.ok(tell(s, teacher, 'study'))
    assert.equal(tell(s, teacher, 'study'), false)
    resume()
    assert.ok(learned(s, 'ward') && learned(s, 'strike'))
    assert.equal(s.chronicle.ending, ending)
    assert.equal(nextThread(s), null)
    assert.equal(threadStep(s), 5)
  })
}
test('a corrupt locket cannot grant a skill or bypass a missing witness', () => {
  const raw = {
    lead: 'healer',
    healer: true,
    archivist: true,
    answered: true,
    ending: 'ward',
    gift: 'both',
  }
  const markers = new Set(['carillon'])
  assert.deepEqual(readChronicle({ ...raw, lead: 'constructor' }, markers), {})
  assert.equal(readChronicle(raw, new Set()).chronicle.answered, undefined)
  assert.equal(readChronicle({ ...raw, healer: 1 }, markers).chronicle.gift, undefined)
  assert.equal(readChronicle({ ...raw, ending: 'other' }, markers).chronicle.gift, undefined)
  assert.equal(readChronicle({ ...raw, gift: 'strike' }, markers).chronicle.gift, 'ward')
  const data = storage()
  data.setItem('magic-park:vale:1', JSON.stringify({ signals: ['carillon'], chronicle: raw }))
  assert.equal(readJournal(data, 'en').chronicle.gift, undefined)
  for (const bad of ['stone', null, ['rain'], [...melody, 'ice']])
    assert.equal(noteProgress(bad), 'miss')
  assert.equal(noteProgress(melody.slice(0, 2)), 'next')
})
test('typed topics stay on the visible branch and cannot commit a decision', () => {
  for (const zh of [true, false]) {
    const s = { zh }
    const here = (id, key) => chapter(s, id, key).rows
    assert.ok(invitation(s, 'guide'))
    assert.equal(askTopic(here('guide'), zh ? '妳在等誰？' : 'Who is your brother?'), 'brother')
    assert.equal(askTopic(here('guide'), zh ? '懷錶呢' : 'the locket'), 'locket')
    assert.equal(askTopic(here('guide', 'brother'), zh ? '去西翼' : 'Iris'), 'healer')
    assert.equal(askTopic(here('guide'), '<script>something</script>'), undefined)
    tell(s, 'guide', 'healer')
    assert.equal(
      askTopic(here('healer'), zh ? '泉水聽到什麼' : 'What did the spring hear?'),
      'listen',
    )
    assert.equal(askTopic(here('archivist'), zh ? '守鐘簿' : 'the ledger'), 'listen')
    assert.ok(objective(s))
    s.chronicle = { ...s.chronicle, answered: true, healer: true, archivist: true }
    s.signals = new Set(['carillon'])
    assert.equal(askTopic(here('guide'), 'strike ward 魔法'), undefined)
    assert.equal(s.chronicle.gift, undefined)
  }
})
