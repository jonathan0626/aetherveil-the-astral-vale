import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudio } from '../src/audio.js'
import { keepers } from '../src/realm/constellations.js'
import { calls, monsterMix } from '../src/realm/foe-sound.js'
import { gates } from '../src/realm/valley.js'
import { species } from '../src/realm/wildlife.js'
import { monsterId } from '../src/realm/achievements.js'

const origin = { x: 0, y: 0, z: 0, yaw: 0 }
const enemies = [
  ...gates.flatMap((gate) => [false, true].map((boss) => ({ ...origin, x: 4, gate, boss }))),
  ...Object.keys(species).map((id) => ({
    ...origin,
    x: 3,
    ground: true,
    species: id,
    kind: species[id],
  })),
]

function room(t) {
  const sources = []
  const knob = () => ({
    setValueAtTime() {},
    setTargetAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime(value, time) {
      assert.ok(value > 0 && Number.isFinite(value) && Number.isFinite(time))
    },
  })
  const node = () => ({
    connect(next) {
      return next
    },
    disconnect() {
      this.disconnected = true
    },
    frequency: knob(),
    Q: knob(),
    gain: knob(),
    pan: knob(),
    start(at) {
      this.at = at
      sources.push(this)
    },
    stop(at) {
      this.end = at
    },
  })
  const ctx = {
    currentTime: 0,
    state: 'running',
    sampleRate: 8000,
    destination: node(),
    createGain: node,
    createBufferSource: node,
    createBiquadFilter: node,
    createOscillator: node,
    createStereoPanner: node,
    createBuffer: () => ({ getChannelData: () => new Float32Array(16000) }),
  }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'AudioContext', old)
    else delete globalThis.AudioContext
  })
  globalThis.AudioContext = function () {
    return ctx
  }
  const audio = createAudio()
  audio.unlock()
  assert.equal(sources.shift().loop, true)
  return { audio, ctx, sources }
}

test('all workshops sound distinct, release their sources and respect pause and mute', t => {
  const {audio,sources} = room(t), responses = new Set()
  for (const k of keepers) {
    const start = sources.length
    audio.cue('workshop',k.id)
    const parts = sources.slice(start)
    assert.ok(parts.length >= 2 && parts.length <= 4)
    assert.ok(parts.every(voice => voice.end > voice.at && voice.end < 1.25))
    responses.add(parts.map(v => v.at + '/' + v.end).join(','))
    for (const voice of parts) voice.onended()
    assert.ok(parts.every(v => v.disconnected))
  }
  assert.equal(responses.size,keepers.length)
  const n = sources.length
  audio.cue('workshop','missing')
  audio.pause(true)
  audio.cue('workshop','brine')
  audio.pause(false)
  audio.setEnabled(false)
  audio.cue('workshop','fern')
  assert.equal(sources.length,n)
})

test('the south door latch precedes the hinges and pausing cancels the final knocks', (t) => {
  const { audio, sources } = room(t)
  audio.cue('southDoors')
  assert.equal(sources.length, 6)
  assert.equal(sources[0].at, 0)
  assert.ok(sources[2].at < sources[4].at && sources[5].at > 0.8)
  audio.pause(true)
  assert.ok(sources.every((source) => source.end <= 0.026))
})

test('dialogue stays separate from the world, stops pending syllables and obeys mute', (t) => {
  const { audio, sources } = room(t)
  audio.dialogue('guide')
  assert.equal(sources.length, 0)
  audio.pause(true)
  const voices = ['healer', 'guide', 'archivist', 'owl', 'fox', 'hare']
  const cadences = new Set()
  for (const id of voices) {
    const start = sources.length
    audio.dialogue(id, 0)
    assert.equal(sources.length, start + 10)
    assert.ok(sources.slice(0, start).every((note) => note.end <= 0.011))
    assert.ok(sources.slice(start).every((note) => note.end < 1 && note.end > note.at))
    cadences.add(sources[start + 3].at)
  }
  assert.equal(cadences.size, voices.length)
  audio.setEnabled(false)
  assert.ok(sources.every((note) => note.end <= 0.011))
  audio.dialogue('fox')
  assert.equal(sources.length, voices.length * 10)
  audio.setEnabled(true)
  audio.dialogue('guide', 1)
  audio.pause(false)
  assert.ok(sources.every((note) => note.end <= 0.011))
})

test('every bestiary entry has a distinct call and a bounded, releasable voice for each event', (t) => {
  const { audio, ctx, sources } = room(t)
  assert.deepEqual(Object.keys(calls).sort(), enemies.map(monsterId).sort())
  assert.equal(new Set(Object.values(calls).map((c) => JSON.stringify(c))).size, enemies.length)
  for (const enemy of enemies)
    for (const event of ['aggro', 'windup', 'attack', 'hurt', 'death', 'enrage']) {
      ctx.currentTime += 2
      audio.monster(event, enemy, origin)
      assert.ok(sources.length >= 2 && sources.length <= 4)
      for (const v of sources.splice(0)) {
        assert.ok(v.at >= ctx.currentTime && v.end > v.at && v.end < ctx.currentTime + 1.5)
        v.onended()
        assert.ok(v.disconnected)
      }
    }
})

test('direction follows camera yaw, distance fades and distant monsters make no nodes', (t) => {
  const { audio, ctx, sources } = room(t)
  const foe = enemies[0]
  const near = monsterMix(foe, origin)
  assert.ok(near.pan > 0)
  assert.ok(monsterMix(foe, { ...origin, yaw: Math.PI }).pan < 0)
  assert.ok(monsterMix(foe, { ...origin, z: 35 }).level < near.level)
  audio.monster('attack', foe, { ...origin, y: 70 })
  assert.equal(sources.length, 0)
  delete ctx.createStereoPanner
  audio.monster('attack', foe, origin)
  assert.ok(sources.length > 0)
})

test('rapid encounters reserve telegraph headroom and both pause and mute cancel pending sounds', (t) => {
  const { audio, ctx, sources } = room(t)
  const foe = enemies[0]
  audio.monster('aggro', foe, origin)
  const size = sources.length
  for (let i = 0; i < 15; i++) audio.monster('aggro', foe, origin)
  assert.equal(sources.length, size)
  for (let i = 0; i < 40; i++) {
    ctx.currentTime += 0.16
    audio.monster('hurt', foe, origin)
  }
  assert.ok(sources.length <= 18)
  const normal = sources.length
  audio.monster('windup', foe, origin)
  assert.ok(sources.length > normal)
  for (let i = 0; i < 40; i++) audio.cue('bolt')
  assert.equal(sources.length, 32)
  audio.pause(true)
  assert.ok(sources.every((v) => v.end <= ctx.currentTime + 0.026))
  sources.length = 0
  audio.monster('attack', foe, origin)
  assert.equal(sources.length, 0)
  audio.pause(false)
  audio.monster('attack', foe, origin)
  assert.ok(sources.length > 0)
  audio.setEnabled(false)
  assert.ok(sources.every((v) => v.end <= ctx.currentTime + 0.026))
  sources.length = 0
  audio.monster('death', foe, origin)
  assert.equal(sources.length, 0)
})
