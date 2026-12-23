import test from 'node:test'
import assert from 'node:assert/strict'
import { starSong, postcardURL, lookout, validSong } from '../src/realm/bay-score.js'

const play = (song, notes) => [...notes].map((n) => song.play(Number(n))).at(-1)
test('the whale answers only after both phrases and a miss repeats just the current one', () => {
  const s = starSong()
  s.compose()
  assert.equal(s.phase, 'echo')
  assert.equal(s.play(0), undefined)
  assert.equal(play(s, '123'), 'round')
  assert.equal(s.arrived, false)
  assert.equal(play(s, '233'), 'miss')
  assert.ok(s.missed)
  assert.equal(s.count, 0)
  assert.equal(s.song, '23132')
  assert.equal(play(s, '23132'), 'call')
  assert.ok(s.arrived)
  assert.equal(s.phase, 'heard')
  assert.equal(s.play(1), undefined)
})
test('a returning visitor can write, correct and send a five-note reply', () => {
  const s = starSong(undefined, true)
  assert.equal(s.phase, 'heard')
  s.compose()
  s.undo()
  play(s, '322')
  s.undo()
  assert.equal(s.count, 2)
  assert.equal(play(s, '131'), 'saved')
  assert.equal(s.song, '32131')
  s.undo()
  assert.equal(s.song, '32131')
  const guest = starSong(s.song)
  assert.ok(guest.custom)
  assert.equal(guest.arrived, false)
  assert.equal(play(guest, '32131'), 'call')
})
test('links preserve only the intended language and five playable notes', () => {
  const base = 'https://example.org/vale/?save=secret&name=traveler#map'
  for (const value of [
    '02313',
    '123',
    '231321',
    '21211\n',
    '13<=>',
    null,
    12321,
    '１２３１２',
    [],
  ]) {
    assert.equal(validSong(value), false)
    assert.equal(starSong(value).song, '123')
    assert.equal(postcardURL(base, true, value), 'https://example.org/vale/starwhale.html?lang=zh')
  }
  const link = postcardURL(base, false, '11111')
  assert.equal(link, 'https://example.org/vale/starwhale.html?lang=en&song=11111')
  assert.equal(
    postcardURL(link, true, '23232'),
    'https://example.org/vale/starwhale.html?lang=zh&song=23232',
  )
})
test('motion preference holds the camera still at each supported aspect ratio', () => {
  for (const aspect of [0.45, 1, 1.85, 2.25]) {
    const v = lookout(aspect, 1, false)
    assert.deepEqual(v, lookout(aspect, 9, false))
    assert.ok(v.fov >= 50 && v.fov < 100)
  }
})
