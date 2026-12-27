import assert from 'node:assert/strict'
import test from 'node:test'
import { journeys, journeyName, slotInfo } from '../src/realm/journeys.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'

const first = 'magic-park:vale:1'
const second = 'magic-park:vale:2'
const third = 'magic-park:vale:3'
const active = 'magic-park:vale:active'
const preferences = 'magic-park:vale:preferences'

function memory(seed = {}) {
  const data = new Map(Object.entries(seed))
  return {
    setItem: (key, value) => data.set(key, String(value)),
    getItem: (key) => data.get(key) ?? null,
    removeItem: (key) => data.delete(key),
  }
}

test('title options survive a reload without claiming a journey or persisting gameplay', () => {
  const storage = memory()
  const slots = journeys(storage)
  const settings = slots.readSettings('en')
  assert.deepEqual(settings, readJournal(storage, 'en'))
  const options = { zh: true, sound: false, quality: 'low', hour: 21 }
  Object.assign(settings, options)
  settings.opened.add('landing')
  settings.progress.xp = 90
  assert.ok(slots.savePreferences(settings))
  assert.deepEqual(JSON.parse(storage.getItem(preferences)), options)
  assert.equal(storage.getItem(active), null)
  const reopened = journeys(storage)
  assert.ok(reopened.list().every((row) => row.raw === null))
  const fresh = reopened.readSettings('en')
  assert.equal(fresh.night, true)
  assert.equal(fresh.zh, true)
  assert.equal(fresh.sound, false)
  assert.equal(fresh.quality, 'low')
  assert.equal(fresh.opened.size + fresh.progress.xp, 0)
  assert.ok(reopened.select(reopened.list()[1], fresh, 'First flight'))
  assert.equal(storage.getItem(first), null)
  assert.equal(journeys(storage).current, second)
})

test('title defaults cannot inject progress and never replace a legacy save', () => {
  const storage = memory({
    [preferences]: JSON.stringify({
      zh: true,
      sound: false,
      hour: 88,
      quality: 'ultra',
      opened: ['landing'],
      found: ['grove'],
    }),
  })
  const fresh = journeys(storage).readSettings('en')
  assert.equal(fresh.zh, true)
  assert.equal(fresh.quality, 'auto')
  assert.equal(fresh.hour, 9)
  assert.equal(fresh.opened.size + fresh.found.size, 0)
  storage.setItem(first, JSON.stringify({ quality: 'high', found: ['grove'] }))
  const legacy = journeys(storage)
  const state = legacy.readSettings('en')
  assert.equal(state.zh, false)
  assert.equal(state.sound, true)
  assert.equal(state.quality, 'high')
  assert.ok(legacy.savePreferences({ ...state, sound: false }))
  assert.equal(legacy.info.position, undefined)
  assert.deepEqual(JSON.parse(storage.getItem(first)).found, ['grove'])
})

test('a title change after returning home keeps the latest pose and renamed journey', () => {
  const storage = memory({ [second]: JSON.stringify({ position: { x: 1, y: 2, z: 3 } }) })
  const slots = journeys(storage)
  const settings = slots.readSettings('en')
  const pose = { x: -770, y: 87, z: -986, yaw: 0.5, pitch: 0.1 }
  assert.ok(slots.save(settings, pose, 'data:image/jpeg;base64,WA=='))
  assert.ok(slots.rename(slots.list()[1], 'Frostveil'))
  const snapshot = JSON.parse(storage.getItem(second))
  const options = { zh: true, sound: false, quality: 'high', hour: 21, night: true }
  assert.ok(slots.savePreferences({ ...settings, ...options }))
  assert.deepEqual(JSON.parse(storage.getItem(second)), { ...snapshot, ...options })
  assert.deepEqual(journeys(storage).info.position, pose)
  assert.equal(slots.info.name, 'Frostveil')
  assert.equal(storage.getItem(first), null)
  assert.equal(storage.getItem(preferences), null)
})

test('blocked preferences and conflicting tabs cannot clobber another journey', () => {
  for (const storage of [
    undefined,
    { ...memory(), getItem: denied },
    { ...memory(), setItem: denied },
  ]) {
    const slots = journeys(storage)
    const state = slots.readSettings('zh-TW')
    assert.equal(state.zh, true)
    assert.equal(slots.savePreferences(state), false)
  }
  const storage = memory()
  const empty = journeys(storage)
  storage.setItem(first, '{"lesson":1}')
  const occupied = journeys(storage)
  storage.setItem(first, '{"lesson":6}')
  for (const stale of [empty, occupied]) {
    assert.equal(stale.savePreferences(stale.readSettings('en')), false)
  }
  assert.equal(storage.getItem(first), '{"lesson":6}')
})

test('changing title preferences cannot evict the last snapshot when storage is full', () => {
  const raw = JSON.stringify({ name: 'Aurora', preview: 'data:image/jpeg;base64,WA==' })
  const storage = memory({ [first]: raw })
  const set = storage.setItem
  storage.setItem = (key, value) => {
    if (value.length > raw.length && JSON.parse(value).preview) {
      throw new DOMException('Full', 'QuotaExceededError')
    }
    set(key, value)
  }
  const slots = journeys(storage)
  assert.equal(slots.savePreferences({ ...slots.readSettings('en'), zh: true }), false)
  assert.equal(storage.getItem(first), raw)
})

test('three fixed slots honor the selected save, then the first occupied slot, then slot one', () => {
  const storage = memory()
  const blank = journeys(storage)
  assert.equal(blank.current, first)
  assert.deepEqual(blank.list(), [
    { key: first, number: 1, raw: null },
    { key: second, number: 2, raw: null },
    { key: third, number: 3, raw: null },
  ])
  storage.setItem(third, '{"lesson":3}')
  storage.setItem(second, '{"lesson":2}')
  storage.setItem(active, first)
  assert.equal(journeys(storage).current, second)
  storage.setItem(active, third)
  assert.equal(journeys(storage).current, third)
  const foreign = 'magic-park:vale:4'
  storage.setItem(active, foreign)
  storage.setItem(foreign, '{}')
  const slots = journeys(storage)
  assert.equal(slots.current, second)
  const entry = { key: foreign, number: 4, raw: '{}' }
  assert.equal(slots.remove(entry), false)
  assert.equal(storage.getItem(foreign), '{}')
  storage.removeItem(foreign)
  assert.equal(slots.select({ ...entry, raw: null }, readJournal(storage, 'en')), false)
  assert.equal(storage.getItem(foreign), null)
})

test('deleting the active journey falls back to the remaining save or a fresh tutorial', () => {
  const storage = memory({ [active]: second, [first]: '{"lesson":6}', [second]: '{"lesson":3}' })
  const secondRun = journeys(storage)
  assert.ok(secondRun.remove(secondRun.list()[1]))
  assert.equal(secondRun.stale, true)
  const last = journeys(storage)
  assert.equal(last.current, first)
  assert.equal(readJournal(storage, 'zh', last.current).lesson, 6)
  assert.ok(last.remove(last.list()[0]))
  assert.equal(
    journeys(storage)
      .list()
      .every((row) => row.raw === null),
    true,
  )
  assert.equal(readJournal(storage, 'zh', first).lesson, 0)
  assert.equal(last.save(readJournal(storage, 'zh', first)), false)
})

test('a new journey preserves a pre-slot journal and carries only the player preferences', () => {
  const storage = memory()
  const original = readJournal(storage, 'zh')
  original.opened.add('landing')
  original.friends.add('lumen')
  original.lesson = 8
  original.progress.xp = 130
  original.sound = false
  original.quality = 'low'
  assert.ok(saveJournal(storage, original))
  const raw = storage.getItem(first)
  const slots = journeys(storage)
  assert.equal(slots.list()[0].raw, raw)
  assert.equal(slots.select(slots.list()[1], original), true)
  const next = journeys(storage)
  assert.equal(next.current, second)
  assert.equal(storage.getItem(first), raw)
  const fresh = readJournal(storage, 'en', next.current)
  assert.equal(fresh.lesson, 0)
  assert.equal(fresh.progress.xp, 0)
  assert.equal(fresh.opened.size + fresh.friends.size, 0)
  assert.equal(fresh.zh, true)
  assert.equal(fresh.sound, false)
  assert.equal(fresh.quality, 'low')
  fresh.lesson = 2
  assert.equal(next.save(fresh), true)
  assert.equal(next.select(next.list()[0], fresh), true)
  assert.equal(journeys(storage).current, first)
  assert.equal(storage.getItem(first), raw)
  assert.equal(readJournal(storage, 'zh', first).progress.xp, 130)
  assert.equal(readJournal(storage, 'zh', second).lesson, 2)
})

test('consecutive autosaves keep gameplay, timestamp in milliseconds and target the same slot', () => {
  const storage = memory()
  const slots = journeys(storage)
  const settings = readJournal(storage, 'en')
  assert.equal(slots.save(settings), true)
  settings.progress.xp = 145
  settings.opened.add('landing')
  settings.gear.broom = 'reed'
  const start = Date.now()
  assert.equal(slots.save(settings), true)
  const { savedAt } = JSON.parse(storage.getItem(first))
  assert.ok(Number.isInteger(savedAt) && savedAt >= start && savedAt <= Date.now())
  assert.deepEqual(readJournal(storage, 'zh', first), settings)
  assert.equal(storage.getItem(second), null)
  assert.equal(storage.getItem(third), null)
})

test('another tab cannot overwrite or delete a changed save even after refreshing its list', () => {
  const storage = memory({ [first]: '{"lesson":1}' })
  const stale = journeys(storage)
  const [before] = stale.list()
  assert.equal(stale.stale, false)
  const settings = readJournal(storage, 'en')
  settings.lesson = 4
  assert.equal(journeys(storage).save(settings), true)
  const updated = storage.getItem(first)
  assert.notEqual(updated, before.raw)
  assert.equal(stale.list()[0].raw, updated)
  assert.equal(stale.stale, true)
  assert.equal(stale.select(before, settings), false)
  assert.equal(stale.remove(before), false)
  assert.equal(stale.save(readJournal(undefined, 'en')), false)
  assert.equal(storage.getItem(first), updated)
})

test('a stale empty slot cannot replace a new save and a deleted slot stays deleted', () => {
  const storage = memory({ [first]: '{"lesson":1}' })
  const slots = journeys(storage)
  const empty = slots.list()[2]
  const settings = readJournal(storage, 'en')
  assert.equal(journeys(storage).select(empty, settings), true)
  const playing = journeys(storage)
  assert.equal(playing.current, third)
  assert.equal(playing.save(settings), true)
  const entry = playing.list()[2]
  assert.equal(slots.select(empty, settings), false)
  assert.equal(storage.getItem(third), entry.raw)
  assert.equal(journeys(storage).remove(entry), true)
  assert.equal(playing.stale, true)
  assert.equal(playing.save(settings), false)
  assert.equal(storage.getItem(third), null)
  assert.equal(journeys(storage).current, first)
  assert.equal(storage.getItem(first), '{"lesson":1}')
})

function denied() {
  throw new Error('Storage unavailable')
}

test('missing or unreadable storage does not masquerade as three empty slots', () => {
  const settings = readJournal(undefined, 'en')
  for (const storage of [undefined, { ...memory(), getItem: denied }]) {
    const slots = journeys(storage)
    assert.equal(slots.current, first)
    assert.equal(slots.list(), null)
    assert.equal(slots.save(settings), false)
    assert.equal(slots.select({ key: first, number: 1, raw: null }, settings), false)
    assert.equal(slots.remove({ key: first, number: 1, raw: '{}' }), false)
  }
})

test('write and deletion failures leave the existing journey playable', () => {
  const storage = { ...memory({ [first]: '{}' }), setItem: denied, removeItem: denied }
  const slots = journeys(storage)
  const settings = readJournal(storage, 'en')
  const [occupied, free] = slots.list()
  assert.equal(slots.save(settings), false)
  assert.equal(slots.select(free, settings), false)
  assert.equal(slots.remove(occupied), false)
  assert.equal(journeys(storage).current, first)
  assert.equal(storage.getItem(first), '{}')
  assert.equal(storage.getItem(second), null)
})

test('if the active-slot write fails, roll back only the new snapshot we just created', () => {
  for (const replacement of [null, '{"lesson":5}']) {
    const storage = memory({ [first]: '{}' })
    const write = storage.setItem
    storage.setItem = (key, value) => {
      if (key === active) {
        if (replacement) write(second, replacement)
        denied()
      }
      write(key, value)
    }
    const slots = journeys(storage)
    assert.equal(slots.select(slots.list()[1], readJournal(storage, 'en')), false)
    assert.equal(storage.getItem(second), replacement)
    assert.equal(journeys(storage).current, first)
  }
})

test('custom names are normalized without splitting astral characters or overwriting other journeys', () => {
  assert.equal(journeyName('  🪄  星湖\u202E  遠行  '), '🪄 星湖 遠行')
  assert.equal(journeyName('⭐'.repeat(23) + '🌟a'), '⭐'.repeat(23) + '🌟')
  const old = { savedAt: 42, position: { x: 10 }, unknown: { old: true }, found: ['spire'] }
  const storage = memory({ [first]: JSON.stringify(old) })
  const slots = journeys(storage)
  const initial = slots.list()[0]
  assert.equal(slots.rename(initial, '   '), false)
  assert.ok(slots.rename(initial, '湖畔'))
  assert.equal(slots.rename(initial, 'stale'), false)
  assert.deepEqual(JSON.parse(storage.getItem(first)), { ...old, name: '湖畔' })
  assert.ok(slots.select(slots.list()[1], readJournal(storage, 'zh'), 'Hollow'))
  const next = journeys(storage)
  assert.equal(next.info.name, 'Hollow')
  assert.deepEqual(next.info.position, {
    court: true,
    x: -0.16,
    y: 0,
    z: 12.2,
    yaw: 0,
    pitch: 0.17,
  })
  assert.ok(next.rename(next.list()[0], '初遇'))
  assert.ok(next.save(readJournal(storage, 'en', second)))
  assert.equal(next.info.name, 'Hollow')
  assert.deepEqual(JSON.parse(storage.getItem(first)), { ...old, name: '初遇' })
})
test('preview data stays local and cannot prevent the position and progress from saving', () => {
  for (const preview of [
    'https://example.org/img.jpg',
    'data:image/svg+xml;base64,WA==',
    'data:image/jpeg;base64,' + 'A'.repeat(64001),
  ]) {
    assert.equal(slotInfo(JSON.stringify({ preview })).preview, null)
  }
  const storage = memory()
  const write = storage.setItem
  storage.setItem = (key, value) => {
    if (JSON.parse(value).preview)
      throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' })
    write(key, value)
  }
  const slots = journeys(storage)
  const settings = readJournal(storage, 'en')
  settings.progress.coins = 88
  const pos = { x: 1, y: 5, z: 77 }
  assert.ok(slots.save(settings, pos, 'data:image/jpeg;base64,WA=='))
  assert.deepEqual(journeys(storage).info.position, pos)
  assert.equal(journeys(storage).info.preview, null)
  assert.equal(readJournal(storage, 'en').progress.coins, 88)
})
