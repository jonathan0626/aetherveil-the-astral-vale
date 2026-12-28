import { mistfen } from './valley.js'
import { readHour } from './daylight.js'
import { approachBank, resetAfterWatch } from './wildlife.js'

// This is the same pair seen through the hide. Only a whistle event
// needs to look them up. Any combat transition cancels the response.
export function rangerCall(ranger, herd, audio) {
  const right = ranger.x > mistfen.x
  audio.cue('reedCall', Number(right))
  for (const e of herd) {
    if (e.home.habitat !== 'pond' || !e.alive || e.hunting || e.returning || e.frozen > 0) continue
    e.ranger = ranger
    e.reply = e.home.z > mistfen.z === right
    e.response = 2.4
  }
}

export function atFlute(s, p, radius = 2.85) {
  return (
    s.places.has(mistfen.id) &&
    !p.court &&
    !p.flying &&
    !p.landing &&
    p.onGround &&
    Math.abs(p.y - mistfen.y) < 1.4 &&
    (p.x - mistfen.x) ** 2 + (p.z - mistfen.z) ** 2 < radius * radius
  )
}
export function rememberFen(s, value) {
  if (!s.places.has(mistfen.id)) return
  if (value === 'heard' || (value === 'kept' && s.met?.includes('reed'))) s.fen = value
}
export function claimFen(s) {
  if (s.fen !== 'heard' || !s.met?.includes('reed') || !s.places.has(mistfen.id)) return false
  if (!Number.isSafeInteger(s.progress?.shard) || s.progress.shard < 0 || s.progress.shard > 9997)
    return false
  s.progress.shard += 2
  s.fen = 'kept'
  return true
}

// A call can repeat, but every exchange includes both voices. The pattern
// stays fixed through mistakes and replays, even across a change of hour.
const calls = [
  [0, 1, 1],
  [1, 0, 0],
  [0, 0, 1],
  [1, 1, 0],
  [0, 1, 0],
  [1, 0, 1],
]
export function watchPair(s, herd, world, notify) {
  const pair = herd.filter((e) => e.home.habitat === 'pond').sort((a, b) => a.home.z - b.home.z)
  if (
    pair.length !== 2 ||
    pair.some(
      (e) =>
        !e.alive ||
        e.hunting ||
        e.returning ||
        e.frozen > 0 ||
        e.lunge > 0 ||
        e.charge > 0 ||
        (e.x - e.home.x) ** 2 + (e.z - e.home.z) ** 2 > 8 ** 2,
    )
  )
    return
  const pattern = calls[Math.floor(readHour(s) * 4) % calls.length]
  const state = { phase: 'approach', index: 0, voice: -1, strength: 0, wrong: false }
  let timer = 0,
    closed = false
  for (const e of pair) e.inspected = true
  function sing() {
    state.voice = pattern[state.index]
    state.strength = 1
    notify?.(state.voice, pair[state.voice])
  }
  function replay() {
    if (closed || state.phase !== 'reply') return
    state.phase = 'prompt'
    state.index = 0
    state.wrong = false
    timer = 0
  }
  function answer(side) {
    if (closed || state.phase !== 'reply' || (side !== 0 && side !== 1)) return false
    if (side !== pattern[state.index]) {
      state.wrong = true
      state.index = 0
      return false
    }
    state.wrong = false
    state.index++
    if (state.index === pattern.length) {
      state.phase = 'complete'
      state.strength = 1
      if (!s.fen) s.fen = 'heard'
    }
    return true
  }
  function tick(dt) {
    if (closed || dt <= 0) return
    timer += dt
    state.strength = Math.max(0, state.strength - dt * 0.89)
    let ready = true
    for (let i = 0; i < 2; i++) {
      if (!approachBank(pair[i], world, dt, state.voice === i, state.phase === 'complete'))
        ready = false
    }
    if (state.phase === 'approach') {
      if (ready) {
        state.phase = 'prompt'
        timer = 0
      } else if (timer > 10) state.phase = 'blocked'
    } else if (state.phase === 'prompt' && timer >= 1.05) {
      state.phase = 'calling'
      timer = 0
      sing()
    } else if (state.phase === 'calling') {
      if (timer >= 0.87) state.voice = -1
      if (timer >= 1.46) {
        timer = 0
        if (++state.index === pattern.length) {
          state.index = 0
          state.phase = 'reply'
        } else sing()
      }
    }
  }
  function close() {
    if (closed) return
    closed = true
    for (const e of pair) resetAfterWatch(e)
  }
  return { state, pair, tick, replay, answer, close }
}
