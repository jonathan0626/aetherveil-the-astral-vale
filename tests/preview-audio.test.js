import assert from 'node:assert/strict'
import test from 'node:test'
import { createAudio } from '../src/audio.js'

const ray = { gate: { id: 'mirror' }, x: 0, y: 0, z: -3 }
const scarab = { ground: true, species: 'scarab', x: 0, y: 0, z: -3 }

function install(t, key, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, key)
  Object.defineProperty(globalThis, key, { value, configurable: true })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, key, previous)
    else delete globalThis[key]
  })
}

function studio(t) {
  const voices = []
  const outputs = new Set()
  const destination = {}
  let instances = 0
  const param = () => ({
    setValueAtTime() {},
    setTargetAtTime(value) {
      this.value = value
    },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  })
  const node = () => ({
    gain: param(),
    frequency: param(),
    Q: param(),
    connect(next) {
      if (next === destination) outputs.add(this)
      this.next = next
      return next
    },
    disconnect() {
      outputs.delete(this)
      this.next = null
    },
    start(at) {
      this.at = at
      if (!this.loop) voices.push(this)
    },
    stop(end) {
      this.end = end
    },
  })
  const ctx = {
    state: 'running',
    currentTime: 7,
    sampleRate: 8000,
    destination,
    createBufferSource: node,
    createGain: node,
    createOscillator: node,
    createBiquadFilter: node,
    createBuffer: () => ({ getChannelData: () => new Float32Array(16) }),
  }
  install(t, 'AudioContext', function () {
    instances++
    return ctx
  })
  return { audio: createAudio(), voices, outputs, ctx, instances: () => instances }
}

test('the fieldbook reuses the context while the world and ambience stay muted', async (t) => {
  const { audio, voices, outputs, instances } = studio(t)
  audio.unlock()
  const [world] = outputs
  const layer = audio.layer(() => () => assert.fail('unexpected ambience'))
  audio.pause(true)
  assert.equal(await audio.previewMonster('aggro', ray), true)
  const [, preview] = outputs
  assert.equal(instances(), 1)
  assert.equal(world.gain.value, 0)
  assert.ok(preview.gain.value > 0)
  assert.equal(voices[0].next.next, preview)
  const count = voices.length
  layer()
  audio.cue('go')
  audio.monster('attack', ray, { x: 0, y: 0, z: 0 })
  assert.equal(voices.length, count)
  for (const v of voices) v.onended()
  assert.deepEqual([...outputs], [world])
  assert.ok(voices.every((v) => !v.next))
  audio.pause(false)
  assert.ok(world.gain.value > 0)
  assert.equal(await audio.previewMonster('aggro', ray), false)
})

test('rapid replay cancels delayed syllables and late callbacks leave the new call intact', async (t) => {
  const { audio, voices, outputs, ctx } = studio(t)
  audio.pause(true)
  assert.equal(await audio.previewMonster('aggro', scarab), true)
  const first = voices.splice(0)
  assert.ok(first.some((v) => v.at > ctx.currentTime))
  assert.equal(await audio.previewMonster('aggro', scarab), true)
  assert.ok(first.every((v) => v.end <= ctx.currentTime + 0.011))
  for (const v of first) v.onended()
  assert.equal(outputs.size, 2)
  audio.stopPreview()
  audio.stopPreview()
  assert.ok(voices.every((v) => v.end <= ctx.currentTime + 0.011))
  for (const v of voices) v.onended()
  assert.equal(outputs.size, 1)
})

test('global mute, a chapter transition or returning to play cuts the sample', async (t) => {
  const { audio, voices, instances, ctx } = studio(t)
  audio.pause(true)
  audio.setEnabled(false)
  assert.equal(await audio.previewMonster('attack', ray), false)
  assert.equal(instances(), 0)
  for (const leave of [
    () => audio.setEnabled(false),
    () => audio.pause(true),
    () => audio.pause(false),
  ]) {
    audio.setEnabled(true)
    assert.ok(await audio.previewMonster('attack', ray))
    leave()
    assert.ok(voices.every((v) => v.end <= ctx.currentTime + 0.011))
    for (const v of voices.splice(0)) v.onended()
  }
})

test('superseding a suspended request cannot play a stale call when audio unlocks', async (t) => {
  const { audio, ctx, voices } = studio(t)
  ctx.state = 'suspended'
  const waiting = Promise.withResolvers()
  ctx.resume = () => waiting.promise
  audio.pause(true)
  const first = audio.previewMonster('aggro', scarab)
  const second = audio.previewMonster('hurt', ray)
  assert.equal(await first, false)
  audio.stopPreview()
  assert.equal(await second, false)
  const last = audio.previewMonster('aggro', ray)
  ctx.state = 'running'
  waiting.resolve()
  assert.equal(await last, true)
  assert.equal(voices.length, 3)
})

test('unknown calls, a blocked device or unavailable Web Audio fail without leaving outputs', async (t) => {
  const { audio, ctx, outputs } = studio(t)
  audio.pause(true)
  assert.equal(await audio.previewMonster('unknown', ray), false)
  assert.equal(outputs.size, 1)
  ctx.state = 'suspended'
  ctx.resume = () => Promise.reject(new Error('blocked'))
  assert.equal(await audio.previewMonster('attack', ray), false)
  ctx.state = 'closed'
  assert.equal(await audio.previewMonster('attack', ray), false)
  assert.equal(outputs.size, 1)
  delete globalThis.AudioContext
  install(t, 'webkitAudioContext', undefined)
  const silent = createAudio()
  silent.pause(true)
  assert.equal(await silent.previewMonster('attack', ray), false)
})
