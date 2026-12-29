import { readProgress } from '../src/realm/progression.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readJournal, saveJournal } from '../src/realm/journal.js'

const key = 'magic-park:vale:1'
const defaults = {
  bestiary: {},
  claimed: new Set(),
  progress: readProgress(),
  gear: { armor: 'none', wand: 'oak', broom: null },
  stock: { tonic: 0, elixir: 0 },
  opened: new Set(),
  legacyAegis: false,
  victories: new Set(),
  friends: new Set(),
  tasks: {},
  trail: null,
  lesson: 0,
  found: new Set(),
  places: new Set(),
  chimes: new Set(),
  roster: {
    selected: 'lumen',
    xp: { lumen: 0, fox: 0, owl: 0, ray: 0, hare: 0, ember: 0, hart: 0, silkmoth: 0 },
    evolved: new Set(),
    exalted: new Set(),
  },
  drake: { color: 'tide', resting: false },
  zh: false,
  sound: true,
  night: false,
  quality: 'auto',
}

function memory(data = {}) {
  return {
    getItem: (k) => data[k] ?? null,
    setItem: (k, value) => {
      data[k] = String(value)
    },
  }
}

test('saving snapshots the discovered seals and restores explicit preferences over locale', () => {
  const storage = memory()
  for (const quality of ['high', 'low']) {
    const settings = {
      ...defaults,
      victories: new Set(['ember']),
      found: new Set(['grove', 'spire']),
      chimes: new Set(['summit']),
      places: new Set(['falls']),
      zh: false,
      sound: false,
      night: true,
      quality,
    }
    assert.equal(saveJournal(storage, settings), true)
    const restored = readJournal(storage, 'zh-TW')
    assert.deepEqual(restored, settings)
    restored.found.clear()
    assert.deepEqual(readJournal(storage, 'zh-TW'), settings)
  }
})

test('invalid values fall back independently and unknown or repeated seals are ignored', () => {
  const data = {
    found: ['rift', 'home', null, 'rift', 'unknown', 1],
    zh: 0,
    sound: 'false',
    night: 1,
    quality: 'ultra',
  }
  const storage = memory({ [key]: JSON.stringify(data) })
  assert.deepEqual(readJournal(storage, 'zh-Hant'), {
    ...defaults,
    zh: true,
    lesson: 10,
    friends: new Set(['owl']),
    found: new Set(['rift']),
    roster: { ...defaults.roster, selected: 'owl' },
  })
  for (const raw of ['{', 'null', '{"found":"spire"}']) {
    storage.setItem(key, raw)
    assert.deepEqual(readJournal(storage, 'en'), defaults)
  }
})

test('missing or inaccessible storage permits play and reports failed saves', () => {
  const denied = () => {
    throw new Error('Storage denied')
  }
  for (const storage of [undefined, { getItem: denied, setItem: denied }]) {
    assert.deepEqual(readJournal(storage, 'en-US'), defaults)
    assert.equal(saveJournal(storage, defaults), false)
  }
})

test('the valley journal neither reads nor overwrites legacy race and hunt progress', () => {
  const legacy = { 'magic-park:pilot:1': '{"zh":true}', 'magic-park:hunt:1': '{"found":["spire"]}' }
  const data = { ...legacy }
  const reads = []
  const storage = {
    ...memory(data),
    getItem(k) {
      reads.push(k)
      return data[k] ?? null
    },
  }
  assert.deepEqual(readJournal(storage, 'en'), defaults)
  assert.deepEqual(reads, [key])
  assert.equal(saveJournal(storage, defaults), true)
  const { [key]: journal, ...unchanged } = data
  assert.deepEqual(unchanged, legacy)
  assert.deepEqual(JSON.parse(journal), {
    ...defaults,
    claimed: [],
    lessonPlan: 2,
    roster: { ...defaults.roster, evolved: [], exalted: [] },
    friends: [],
    found: [],
    places: [],
    chimes: [],
    victories: [],
    opened: [],
  })
})
