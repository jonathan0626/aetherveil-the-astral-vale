import { test } from 'node:test'
import assert from 'node:assert/strict'
import { castInput, spellLead } from '../src/realm/cast-input.js'
import { battleSpells, combat, delays } from '../src/realm/combat.js'
import { readJournal } from '../src/realm/journal.js'
import { newPilot, obstacles } from '../src/realm/valley.js'

function setup(touch = false) {
  const pilot = { ...newPilot(), flying: true, onGround: false, y: 95 }
  const casts = []
  const state = combat(obstacles([]), readJournal(null, 'en'), (kind) => {
    if (kind === 'bolt' || Object.hasOwn(battleSpells, kind)) casts.push({ kind, time: state.time })
  })
  const input = {
    touch,
    aiming: () => false,
    fireHeld: () => input.down,
    down: false,
  }
  const casting = castInput(state, pilot)
  function step(dt, blocked = false) {
    if (state.roll) state.steer(pilot, {}, dt)
    casting.update(dt, input, blocked)
  }
  function press(kind) {
    if (kind === 'bolt') input.down = true
    casting.attack(kind, input)
  }
  return { state, input, casting, casts, press, step, pilot }
}

test('held wand stays on cadence at different frame rates with no bursts', () => {
  for (const fps of [8, 15, 30, 60, 144]) {
    const { casts, press, step } = setup()
    press('bolt')
    for (let i = 0; i < fps * 7; i++) step(1 / fps)
    assert.equal(casts.length, 1 + Math.floor(7 / delays.bolt))
    casts.forEach(({ time }, i) => {
      const lag = time - i * delays.bolt
      assert.ok(lag >= -1e-8 && lag <= 1 / fps + 1e-8, `${fps} FPS, shot ${i}, lag ${lag}`)
      if (i) assert.ok(time > casts[i - 1].time)
    })
  }
})

test('early taps buffer one spell, never cast early or carry over to a second cooldown', () => {
  for (const touch of [true, false]) {
    for (const kind of Object.keys(battleSpells)) {
      const { state, casts, press, step } = setup(touch)
      state.cooldown[kind] = spellLead + 0.01
      press(kind)
      step(0.14)
      assert.equal(casts.length, 0)
      state.cooldown[kind] = spellLead
      press(kind)
      press(kind)
      step(0.08)
      assert.equal(casts.length, 0)
      step(0.09)
      assert.equal(casts.length, 1)
      assert.equal(casts[0].kind, kind)
      assert.equal(state.cooldown[kind], delays[kind])
      step(delays[kind])
      assert.equal(casts.length, 1)
    }
  }
})

test('last skill wins, including at the end of a roll, and auto fire waits its turn', () => {
  const { state, casts, press, step, pilot } = setup()
  state.dodge(pilot)
  press('ward')
  step(0.32)
  assert.deepEqual(casts, [])
  state.cooldown.bolt = 0.04
  state.cooldown.frost = 0.08
  press('bolt')
  press('arc')
  press('frost')
  step(0.12)
  assert.deepEqual(
    casts.map((e) => e.kind),
    ['frost'],
  )
  step(0.02)
  assert.deepEqual(
    casts.map((e) => e.kind),
    ['frost', 'bolt'],
  )
})

test('an unavailable slot cannot replace a buffered cast and a fresh dodge cancels it', () => {
  const { state, casts, press, step, pilot } = setup()
  state.cooldown.frost = 0.06
  state.cooldown.arc = 2
  press('frost')
  press('arc')
  step(0.09)
  assert.deepEqual(
    casts.map((e) => e.kind),
    ['frost'],
  )
  state.cooldown.ward = 0.03
  press('ward')
  state.dodge(pilot)
  step(0.08)
  step(0.35)
  assert.deepEqual(
    casts.map((e) => e.kind),
    ['frost'],
  )
})

test('a spell, wand and stalled frame cannot trigger several automatic casts together', () => {
  const { state, casts, press, step } = setup()
  state.cooldown.bolt = 0.05
  press('bolt')
  press('ward')
  step(0.14)
  assert.deepEqual(
    casts.map((e) => e.kind),
    ['ward'],
  )
  step(0.02)
  assert.deepEqual(
    casts.map((e) => e.kind),
    ['ward', 'bolt'],
  )
  step(1.5)
  assert.equal(casts.length, 3)
  assert.ok(state.cooldown.bolt >= delays.bolt / 2)
  step(0.01)
  assert.equal(casts.length, 3)
})

test('releasing before ready never leaves a stray shot, including a new tap during cooldown', () => {
  for (const touch of [true, false]) {
    const { casts, input, press, step } = setup(touch)
    press('bolt')
    step(0.13)
    step(0.13)
    input.down = false
    press('bolt')
    input.down = false
    step(0.1)
    assert.equal(casts.length, 1)
    press('bolt')
    assert.equal(casts.length, 2)
  }
})

test('cancel, defeat or blocked fire clear the queue and require a fresh wand press', () => {
  for (const reason of ['cancel', 'defeat', 'blocked']) {
    const { state, casting, casts, press, step } = setup()
    state.cooldown.bolt = 0.04
    state.cooldown.ward = 0.07
    press('bolt')
    press('ward')
    if (reason === 'cancel') casting.cancel()
    if (reason === 'defeat') state.hp = 0
    step(0.12, reason === 'blocked')
    state.hp = 100
    step(0.14)
    assert.deepEqual(casts, [])
    press('bolt')
    assert.equal(casts.length, 1)
  }
})
