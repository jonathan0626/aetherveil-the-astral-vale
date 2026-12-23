import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudio } from '../src/audio.js'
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
