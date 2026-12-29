import { monsterId } from './achievements.js'

// Each call has a fundamental, a resonant breath band and a second contour.
// Distinct rhythms matter at distance, where the low end gets lost.
function call(voice, pitch, band, overtone, length, spacing = 0) {
  return { voice, pitch, band, overtone, length, spacing }
}

export const calls = {
  'warden:mirror': call('tide', 366, 1380, 1.51, 0.54),
  'boss:mirror': call('tide', 173, 830, 2.02, 0.84, 0.18),
  'warden:briar': call('horn', 222, 1150, 1.99, 0.49),
  'boss:briar': call('horn', 116, 680, 2.97, 0.82, 0.11),
  'warden:ember': call('roar', 139, 1820, 1.44, 0.55),
  'boss:ember': call('roar', 82, 1050, 1.08, 0.92, 0.09),
  'warden:frost': call('howl', 341, 2620, 2.02, 0.64),
  'boss:frost': call('howl', 185, 1750, 1.49, 0.94, 0.085),
  'warden:crown': call('veil', 312, 2420, 1.053, 0.6),
  'boss:crown': call('veil', 148, 1040, 1.414, 0.95, 0.13),
  'warden:storm': call('cry', 779, 3920, 1.52, 0.33, 0.085),
  'boss:storm': call('cry', 421, 2350, 2.12, 0.56, 0.125),
  'warden:gale': call('cry', 632, 3320, 2.38, 0.41, 0.065),
  'boss:gale': call('cry', 287, 1970, 3.18, 0.73, 0.135),
  'ground:plume': call('cry', 897, 3720, 1.77, 0.22, 0.045),
  'ground:pangolin': call('click', 143, 1750, 2.88, 0.38, 0.08),
  'ground:briar': call('horn', 173, 910, 2.45, 0.36, 0.055),
  'ground:ember': call('roar', 109, 1410, 1.27, 0.32, 0.082),
  'ground:frost': call('howl', 247, 1940, 1.96, 0.49),
  'ground:storm': call('rock', 126, 740, 2.63, 0.42, 0.065),
  'ground:crown': call('cry', 514, 2840, 1.27, 0.35),
  'ground:colossus': call('rock', 72, 470, 3.52, 0.87, 0.13),
  'ground:scarab': call('click', 461, 3210, 2.72, 0.17, 0.065),
  'ground:scorpion': call('click', 254, 4370, 1.82, 0.24, 0.11),
}

const interval = {
  aggro: 0.28,
  windup: 0.075,
  attack: 0.055,
  hurt: 0.14,
  death: 0.09,
  enrage: 0.3,
  call: 0.7,
  clash: 1.1,
}

export function monsterMix(enemy, listener) {
  const dx = enemy.x - listener.x
  const dz = enemy.z - listener.z
  const distance = Math.hypot(dx, enemy.y - listener.y, dz)
  const range = enemy.boss ? 65 : 49
  if (!Number.isFinite(distance) || distance >= range) return
  const bearing = Math.atan2(dx, -dz) - (listener.yaw || 0)
  const pan = Math.sin(bearing) * Math.min(0.86, Math.hypot(dx, dz) / 4)
  const level = (1 - (distance / range) ** 2) ** 2 / (1 + distance * 0.028)
  return { pan, level }
}

// Event-driven only. No emitters on dormant monsters and no work in the frame loop.
// The shared play() owns voice lifetime, disconnection and master mute.
export function monsterChorus(ctx, noise, play, voices) {
  const next = new Map()
  return function monster(event, enemy, listener) {
    const spec = calls[monsterId(enemy)]
    const now = ctx.currentTime
    const urgent = event === 'attack' || event === 'windup' || event === 'enrage'
    // Keep headroom for telegraphs, spell impacts and reward notes.
    if (!spec || !Object.hasOwn(interval, event) || voices.size > (urgent ? 24 : 16)) return
    const mix = monsterMix(enemy, listener)
    if (!mix) return
    const key = (enemy.boss ? 'boss:' : '') + event
    if (now < (next.get(key) ?? 0)) return
    next.set(key, now + interval[event])

    const { voice, pitch, band, overtone, length, spacing } = spec
    const power = mix.level * (enemy.boss ? 1.14 : 1)
    const fundamental = pitch * (enemy.enraged ? 1.15 : 1) * (1 + 0.035 * Math.sin(now * 29))
    const rough = voice === 'roar' || voice === 'rock'
    const airy = voice === 'tide' || voice === 'veil' || voice === 'howl'
    const wave = airy ? 'sine' : rough ? 'sawtooth' : 'triangle'

    function sweep(source, start, seconds, a, b, c) {
      source.setValueAtTime(a, start)
      source.exponentialRampToValueAtTime(b, start + seconds * 0.32)
      source.exponentialRampToValueAtTime(c, start + seconds)
    }
    function sing(a, b, c, duration, volume, delay = 0, type = wave) {
      const osc = ctx.createOscillator()
      const start = now + delay
      osc.type = type
      sweep(osc.frequency, start, duration, a * fundamental, b * fundamental, c * fundamental)
      let throat
      if (type === 'sawtooth') {
        throat = ctx.createBiquadFilter()
        throat.type = 'lowpass'
        throat.Q.value = 3
        sweep(throat.frequency, start, duration, band * 0.43, band, band * 0.2)
      }
      play(osc, start, duration, volume * power, throat, mix.pan, Math.min(duration * 0.18, 0.067))
    }
    function breath(from, to, duration, volume, delay = 0, rise = 0.012) {
      const src = ctx.createBufferSource()
      src.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = rough ? 0.84 : 2.7
      const start = now + delay
      filter.frequency.setValueAtTime(from * band, start)
      filter.frequency.exponentialRampToValueAtTime(to * band, start + duration)
      play(src, start, duration, volume * power, filter, mix.pan, rise)
    }

    if (event === 'clash') {
      // A hollow crack, with a short second knock as the horns separate.
      breath(3.4, 0.67, 0.092, 0.24, 0, 0.004)
      sing(2.18, 0.86, 0.71, 0.143, 0.146, 0, 'triangle')
      sing(3.91, 2.84, 1.72, 0.093, 0.069, 0.075, 'sine')
    } else if (event === 'call' && enemy.species === 'storm') {
      // A nasal bleat. The far side of the fold answers in a higher register.
      const accent = enemy.home?.dz > 0 ? 1.18 : 0.96
      sing(1.1, 1.48 * accent, 1, 0.57, 0.106, 0, 'sawtooth')
      sing(2.2, 2.96 * accent, 2.1, 0.49, 0.061, 0.065, 'triangle')
      breath(0.86, 0.46, 0.47, 0.078, 0.1, 0.066)
    } else if (event === 'call') {
      const duration = voice === 'howl' ? 1.21 : 0.72
      sing(0.84, 1.48, 1.14, duration, 0.103, 0, 'sine')
      sing(1.54, 2.94, 2.22, duration * 0.84, 0.04, 0.045, 'triangle')
      breath(0.52, 0.9, duration * 0.8, 0.071, 0, 0.075)
    } else if (event === 'hurt') {
      sing(1.7, 1.1, 0.74, 0.155, 0.064)
      breath(1.4, 0.5, 0.13, 0.14)
    } else if (event === 'windup') {
      // A rising inhalation leads the visual windup. Keep the release short
      // so a freeze or a defeated attacker never sounds like a fired shot.
      const time = Math.min(0.46, (enemy.kind?.tell || 0.68) * 0.55)
      breath(0.42, 2.08, time, 0.26, 0, time * 0.66)
      sing(0.61, 1.02, 1.78, time, 0.086, 0, 'triangle')
    } else if (event === 'attack') {
      breath(1.75, 0.2, rough ? 0.46 : 0.28, 0.34)
      sing(1.48, 0.72, 0.31, 0.25, 0.13)
      if (voice === 'click' || voice === 'cry') {
        breath(0.7, 1.8, 0.11, 0.28, spacing || 0.07)
      } else if (voice === 'tide' || voice === 'veil') {
        sing(1.97, 1.13, 0.71, 0.36, 0.07, spacing || 0.065)
      } else if (rough) {
        sing(1.2, 0.68, 0.46, 0.38, 0.128, 0.04, 'sine')
      }
    } else if (event === 'death') {
      sing(1.17, 0.73, 0.28, length + 0.15, 0.11)
      breath(1.14, 0.2, length + 0.12, 0.24, 0.04)
      if (enemy.boss) sing(overtone, 0.81, 0.34, 0.99, 0.088, 0.17, 'triangle')
    } else if (event === 'enrage') {
      sing(0.72, 1.68, 0.77, 0.82, 0.14)
      sing(0.51, 0.88, 0.62, 0.95, 0.145, 0.058, 'triangle')
      breath(0.36, 1.56, 0.66, 0.31, 0, 0.16)
      breath(1.35, 0.4, 0.44, 0.27, 0.28)
    } else if (voice === 'click') {
      for (let i = 0; i < 3; i++) breath(1, 0.39, 0.082, 0.32, i * spacing)
      sing(overtone, 1.2, 0.48, length, 0.082, spacing)
    } else {
      const peak = voice === 'howl' ? 1.47 : voice === 'cry' ? 1.75 : rough ? 0.93 : 1.2
      const tail = voice === 'tide' ? 1.64 : airy ? 1.03 : 0.6
      sing(0.74, peak, tail, length, 0.116)
      sing(overtone, peak * overtone, tail * 0.93, length * 0.86, 0.059, spacing || 0.034)
      breath(0.8, rough ? 0.28 : 1.62, length, rough ? 0.34 : 0.18, 0, 0.045)
    }
  }
}
