import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { atFlute, claimFen, rangerCall, watchPair } from '../src/realm/fen-watch.js'
import { streetLife } from '../src/realm/street-life.js'
import { meet } from '../src/realm/first-light.js'
import { readJournal, saveJournal } from '../src/realm/journal.js'
import { mistfen as makeHide } from '../src/realm/mistfen.js'
import { mistfen, newPilot, obstacles, skyline, surface, travel } from '../src/realm/valley.js'
import { advanceBeast, createWildlife } from '../src/realm/wildlife.js'

const { solids, lintels } = makeHide(mistfen, true, new Texture(), new Texture())
const bank = obstacles(solids, lintels)
const pond = (e) => e.home.habitat === 'pond'
const load = (data) => readJournal({ getItem: () => JSON.stringify(data) }, 'en')
const visitor = () => load({ places: [mistfen.id], hour: 8 })
function reload(s) {
  const data = new Map()
  assert.ok(saveJournal({ setItem: data.set.bind(data) }, s))
  return readJournal({ getItem: data.get.bind(data) }, 'en')
}
function until(watch, phase) {
  for (let i = 0; i < 320 && watch.state.phase !== phase; i++) watch.tick(0.05)
  assert.equal(watch.state.phase, phase)
}

function patrol(herd, e, player, tick, hour, sound) {
  advanceBeast(
    e,
    bank,
    player,
    player,
    tick * 0.05,
    0.05,
    false,
    () => false,
    undefined,
    undefined,
    sound,
    hour,
    herd[e.neighbour],
  )
}

test('The reed whistle is reachable from the centre aisle only after discovering the fen on foot', () => {
  const p = newPilot()
  travel(p, mistfen)
  const s = visitor()
  assert.equal(atFlute(s, p), false)
  assert.equal(atFlute(s, p, 32), true)
  p.z = mistfen.z
  assert.equal(bank.blocked(p.x, p.y, p.z), false)
  assert.equal(atFlute(s, p), true)
  for (const patch of [
    { court: true },
    { flying: true },
    { landing: true },
    { onGround: false },
    { y: p.y + 2 },
    { x: p.x + 3 },
  ]) {
    assert.equal(atFlute(s, { ...p, ...patch }), false)
  }
  s.places.clear()
  assert.equal(atFlute(s, p), false)
})

test('Both stags visit the water and take turns on watch without attacking the hide', () => {
  const herd = createWildlife(),
    pair = herd.filter(pond)
  const drinkers = new Set()
  assert.equal(pair.length, 2)
  let stoodGuard = false
  for (let i = 0; i < 600; i++) {
    for (const e of pair) {
      patrol(herd, e, mistfen, i, 9)
      assert.ok(!e.hunting && !bank.blocked(e.x, e.floor, e.z))
      if (e.activity === 'drink') {
        assert.ok(e.x < e.home.x)
        drinkers.add(e)
      }
    }
    if (pair.some((e) => e.activity === 'drink')) {
      assert.ok(!pair.every((e) => e.activity === 'drink'))
      if (pair.some((e) => e.activity === 'watch')) stoodGuard = true
    }
  }
  assert.ok(stoodGuard)
  assert.equal(drinkers.size, 2)
})

test('Reed calls once from each side of the porch and a different stag answers each time', () => {
  const life = streetLife()
  const herd = createWildlife()
  const pair = herd.filter(pond)
  const p = { ...mistfen, z: mistfen.z + 8 }
  const replies = []
  const whistles = []
  const audio = { cue: (_, side) => whistles.push(side) }
  const hear = (cue, e) => {
    if (cue === 'call') replies.push(e)
  }
  for (const start of [11, 91]) {
    for (let tick = 0; tick < 80; tick++) {
      const hour = 8 + (start + tick * 0.05) / 60
      life.update(hour, p, 0.05, bank)
      if (life.caller) {
        assert.equal(life.caller.whistle, 1)
        rangerCall(life.caller, herd, audio)
      }
      for (const e of pair) patrol(herd, e, p, tick, hour, hear)
    }
  }
  assert.deepEqual(whistles, [0, 1])
  assert.deepEqual(replies, pair)
  assert.ok(pair.every((e) => !e.ranger && !e.response && !e.hunting))
})

test('A stag listens once per approach, then combat overrides its listening pose', () => {
  const herd = createWildlife()
  const stag = herd.find(pond)
  let tick = 0
  function visit(distance, frames = 1) {
    for (let i = 0; i < frames; i++) {
      const p = { x: stag.x - distance, y: stag.floor, z: stag.z }
      patrol(herd, stag, p, tick++, 9)
    }
  }
  visit(20)
  assert.equal(stag.activity, 'listen')
  visit(20, 40)
  assert.notEqual(stag.activity, 'listen')
  visit(32)
  visit(20)
  assert.equal(stag.activity, 'listen')
  visit(12, 5)
  assert.ok(stag.hunting)
  assert.equal(stag.activity, null)
  assert.equal(stag.attention, 0)
})

test('The ridge wolves answer each other once per call and still groom on their night patrol', () => {
  const herd = createWildlife()
  const p = skyline.find((site) => site.id === 'frostveil')
  const pair = herd.filter((e) => e.species === 'frost' && Math.hypot(e.x - p.x, e.z - p.z) < 40)
  assert.equal(pair.length, 2)
  const voices = []
  const listen = (cue, actor) => {
    if (cue === 'call') voices.push(actor)
  }
  let groom = false
  for (let i = 0; i < 620; i++) {
    for (const e of pair) {
      patrol(herd, e, p, i, 21, listen)
      if (e.activity === 'groom') groom = true
    }
    if (pair.some((e) => e.activity === 'call'))
      assert.ok(pair.some((e) => e.activity === 'listen'))
  }
  assert.ok(groom)
  assert.deepEqual(voices, pair)
})

test('The whistle brings the real pair to their banks, repeats the same voices and releases them after a reply', () => {
  const s = visitor(),
    herd = createWildlife(),
    calls = []
  const [left, right] = herd.filter(pond)
  left.hp -= 17
  const watch = watchPair(s, [right, left], bank, (side, e) => {
    assert.equal(e, side === 0 ? left : right)
    calls.push(side)
  })
  assert.ok(watch.pair.every((e) => e.inspected))
  assert.equal(watch.answer(0), false)
  watch.replay()
  assert.equal(watch.state.phase, 'approach')
  until(watch, 'prompt')
  for (const e of watch.pair) {
    const { x, z, dx, dz } = e.home
    assert.ok(Math.hypot(e.x - (x - dx), e.z - (z - dz)) < 0.4)
    assert.equal(e.floor, surface(e.x, e.z))
    assert.ok(e.stride > 0 && !bank.blocked(e.x, e.floor, e.z))
  }
  until(watch, 'calling')
  watch.tick(0.1)
  assert.equal(watch.pair[calls[0]].activity, 'call')
  assert.ok(watch.state.strength > 0)
  until(watch, 'reply')
  const pattern = calls.slice()
  assert.equal(pattern.length, 3)
  assert.equal(new Set(pattern).size, 2)
  assert.equal(watch.answer('0'), false)
  assert.ok(watch.answer(pattern[0]))
  assert.equal(watch.answer(1 - pattern[1]), false)
  assert.ok(watch.state.wrong)
  assert.equal(watch.state.index, 0)
  assert.equal(s.fen, undefined)
  s.hour += 0.25
  watch.replay()
  assert.equal(watch.state.wrong, false)
  until(watch, 'reply')
  assert.deepEqual(calls.slice(3), pattern)
  for (const note of pattern) assert.ok(watch.answer(note))
  assert.equal(watch.state.phase, 'complete')
  assert.equal(s.fen, 'heard')
  assert.equal(s.progress.shard, 0)
  assert.equal(watch.answer(pattern[0]), false)
  for (let i = 0; i < 20; i++) watch.tick(0.05)
  assert.ok(watch.pair.every((e) => e.activity === 'drink' && e.lower > 0.9))
  watch.close()
  assert.ok(watch.pair.every((e) => !e.inspected && !e.activity && e.lower === 0 && e.speed === 0))
  assert.equal(left.hp, left.maxHp - 17)
  assert.ok(herd.every((e) => !e.inspected))
})

test('The whistle never recruits a missing, killed, fighting or displaced stag', () => {
  const s = visitor(),
    pair = createWildlife().filter(pond)
  assert.equal(watchPair(s, [pair[0]], bank), undefined)
  for (const patch of [
    { alive: false, hp: 0 },
    { hunting: true },
    { returning: true },
    { frozen: 0.5 },
    { lunge: 0.2 },
    { charge: 0.3 },
    { x: pair[1].x + 9 },
  ]) {
    const other = { ...pair[1], ...patch }
    assert.equal(watchPair(s, [pair[0], other], bank), undefined)
    assert.ok(!pair[0].inspected && !other.inspected)
    assert.deepEqual(other, { ...pair[1], ...patch })
  }
})

test('A blocked bank times out, and cancelling mid-call releases both stags without progress', () => {
  const s = visitor(),
    herd = createWildlife(),
    [e] = herd.filter(pond)
  const wall = {
    x: e.home.x - 2,
    z: e.home.z,
    w: 0.8,
    d: 80,
    bottom: mistfen.y,
    top: mistfen.y + 6,
  }
  const blocked = watchPair(s, herd, obstacles(solids, [...lintels, wall]), () =>
    assert.fail('called through wall'),
  )
  until(blocked, 'blocked')
  assert.ok(e.x > wall.x + wall.w / 2)
  assert.equal(blocked.answer(0), false)
  blocked.close()
  const voices = []
  const again = watchPair(s, herd, bank, (side) => voices.push(side))
  until(again, 'calling')
  again.close()
  again.close()
  again.tick(2)
  again.replay()
  assert.equal(again.answer(voices[0]), false)
  assert.equal(voices.length, 1)
  assert.equal(s.fen, undefined)
  assert.ok(again.pair.every((e) => !e.inspected && e.speed === 0 && e.activity === null))
})

test('Older journals without a clock can complete the call and claim exactly two shards through Reed once', () => {
  const s = load({ places: [mistfen.id] })
  const calls = []
  const first = watchPair(s, createWildlife(), bank, (side) => calls.push(side))
  until(first, 'reply')
  for (const note of calls) assert.ok(first.answer(note))
  first.close()
  const heard = reload(s)
  assert.equal(heard.fen, 'heard')
  assert.equal(claimFen(heard), false)
  meet(heard, 'reed')
  const met = reload(heard)
  assert.ok(met.met?.includes('reed'))
  assert.equal(met.fen, 'heard')
  assert.equal(claimFen(met), true)
  const kept = reload(met)
  assert.equal(kept.fen, 'kept')
  assert.ok(kept.met.includes('reed'))
  const replay = []
  const next = watchPair(kept, createWildlife(), bank, (side) => replay.push(side))
  until(next, 'reply')
  for (const note of replay) assert.ok(next.answer(note))
  next.close()
  assert.equal(kept.fen, 'kept')
  assert.equal(claimFen(kept), false)
  assert.equal(kept.progress.shard, 2)
})

test('Unproven receipts are discarded and a full shard pouch preserves a pending gift', () => {
  for (const data of [
    { fen: 'heard' },
    { fen: 'kept', met: ['reed'] },
    { fen: 'kept', places: [mistfen.id] },
    { fen: 'forged', places: [mistfen.id], met: ['reed'] },
  ]) {
    assert.equal(load(data).fen, undefined)
  }
  const s = load({ places: [mistfen.id], met: ['reed'], fen: 'heard' })
  for (const shard of [9999, 9998, 2.5, -1, NaN]) {
    s.progress.shard = shard
    assert.equal(claimFen(s), false)
    assert.equal(s.progress.shard, shard)
    assert.equal(s.fen, 'heard')
  }
  s.progress.shard = 9997
  assert.ok(claimFen(s))
  assert.equal(reload(s).progress.shard, 9999)
})
