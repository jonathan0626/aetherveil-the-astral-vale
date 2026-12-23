import test from 'node:test'
import assert from 'node:assert/strict'
import {
  hallQuests,
  stopAt,
  readHalls,
  hallAction,
  hallHint,
  dome,
  organ,
  furnace,
  scope,
  blossom,
  score,
} from '../src/realm/hall-quests.js'
import { readJournal, encodeJournal } from '../src/realm/journal.js'
import { newPilot } from '../src/realm/valley.js'

const pose = (site, overrides = {}) => ({
  ...newPilot(),
  x: site.x,
  y: site.y,
  z: site.z + 1,
  pitch: 0.22,
  ...overrides,
})
const load = (data) => readJournal({ getItem: () => encodeJournal(data) }, 'en')
test('The dome requires a grounded pilot, correct heading, altitude and a dark sky', () => {
  const s = load({}),
    q = hallQuests(s)
  for (const p of [
    pose(dome, { flying: true }),
    pose(dome, { landing: true }),
    pose(dome, { onGround: false }),
    pose(dome, { y: dome.y + 6 }),
    pose(dome, { x: dome.x + 5 }),
  ])
    assert.equal(q.activate(p), null)
  assert.equal(s.halls, undefined)
  assert.ok(q.activate(pose(dome)).changed)
  assert.ok(!q.activate(pose(dome)).won)
  s.night = true
  for (const [poseDelta, hint] of [
    [{ pitch: -0.6 }, 'Raise'],
    [{ yaw: 1.2 }, 'left'],
    [{ yaw: -1.2 }, 'right'],
    [{ pitch: 0.91 }, 'Lower'],
  ]) {
    const p = pose(dome, poseDelta)
    assert.ok(!q.activate(p).won)
    assert.ok(hallHint(s, p, dome, false, false).includes(hint))
  }
  assert.ok(q.activate(pose(dome, { yaw: Math.PI * 4 })).won)
  assert.equal(q.activate(pose(dome)), null)
  assert.equal(s.progress.shard, 2)
})

test('The organ accepts a whole phrase, and releases inputs on departure, cancellation and a wrong note', () => {
  const s = load({}),
    q = hallQuests(s),
    p = pose(organ)
  assert.equal(q.play(p, 3), null)
  assert.ok(q.activate(p).playing)
  assert.equal(q.play(p, 1).miss, true)
  assert.equal(q.cursor, 0)
  q.play(p, 3)
  assert.equal(q.cursor, 1)
  assert.equal(q.play(pose(furnace), 1), null)
  assert.equal(q.cursor, -1)
  q.activate(p)
  q.cancel()
  assert.equal(q.play(p, 3), null)
  assert.equal(q.activate(p).playing, true)
  assert.equal(q.activate(p).playing, false)
  const reloaded = hallQuests(load(s))
  assert.equal(reloaded.cursor, -1)
  assert.equal(reloaded.play(p, 3), null)
  q.activate(p)
  for (const k of score) q.play(p, k)
  assert.equal(q.cursor, -1)
  assert.equal(s.halls.songhall, 2)
  assert.equal(s.progress.shard, 2)
  assert.equal(q.activate(p), null)
})
test('An ember survives reloading. No collectible or reward is lost to a full Forge inventory', () => {
  const init = load({ progress: { shard: 9998 } }),
    q = hallQuests(init)
  assert.equal(q.bloom(pose(blossom)), null)
  q.activate(pose(furnace))
  assert.equal(q.bloom(pose(furnace)), null)
  assert.equal(q.bloom(pose(blossom, { onGround: false })), null)
  assert.ok(q.bloom(pose(blossom)).changed)
  assert.equal(q.bloom(pose(blossom)), null)
  const s = load(init),
    r = hallQuests(s)
  assert.ok(s.ember)
  assert.ok(r.activate(pose(furnace)).error)
  assert.ok(s.ember)
  s.progress.shard = 9997
  assert.ok(r.activate(pose(furnace)).won)
  assert.equal(s.progress.shard, 9999)
  assert.equal(s.ember, undefined)
  assert.equal(hallQuests(load(s)).activate(pose(furnace)), null)
})
test('A complete set reveals a one-time secret at the telescope only after nightfall', () => {
  assert.deepEqual(
    readHalls({
      halls: { skyhouse: '2', glassworks: 3, songhall: false, other: 2 },
      ember: true,
      constellation: true,
    }),
    {},
  )
  const s = load({ halls: { skyhouse: 2, glassworks: 2, songhall: 1 }, progress: { core: 9999 } })
  const q = hallQuests(s),
    p = pose(scope)
  assert.equal(q.activate(p), null)
  q.activate(pose(organ))
  for (const k of score) q.play(pose(organ), k)
  assert.equal(stopAt(s, p), scope)
  assert.ok(!q.activate(p).won)
  s.night = true
  assert.ok(q.activate(p).error)
  s.progress.core = 2
  assert.ok(q.activate(p).won)
  assert.equal(s.progress.core, 3)
  assert.ok(load(s).constellation)
  assert.equal(hallQuests(load(s)).activate(p), null)
})
test('Room cues have localized prompts; flying over a hall cannot give a reward', () => {
  const s = load({ zh: true })
  for (const site of [dome, furnace, organ]) {
    assert.match(hallAction(s, site, false), /[\u4e00-\u9fff]/)
    assert.equal(stopAt(s, pose(site, { onGround: false })), undefined)
    assert.match(hallHint(s, pose(site), site, true, false), /[\u4e00-\u9fff]/)
  }
})
