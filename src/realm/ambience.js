import { clamp, ease, falls, prng, seals, village } from './valley.js'

const tau = 2 * Math.PI
const { sin, exp } = Math

// Render short mono samples once on unlock. Playback needs no looping voices,
// timers or live filters. The low-passed noise provides weight under the grit.
function samples(ctx) {
  const rate = 24000
  const random = prng(1686)
  function sound(duration, shape) {
    const buffer = ctx.createBuffer(1, Math.ceil(duration * rate), rate)
    const data = buffer.getChannelData(0)
    let low = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        noise = 2 * random() - 1
      low += (noise - low) * 0.16
      const fade = Math.min(1, t * 500, (duration - t) * 50)
      data[i] = shape(t, low, noise) * fade
    }
    return buffer
  }
  const heel = (t) => sin(tau * (94 * t + 0.29 * (1 - exp(-70 * t)))) * exp(-28 * t)
  const stone = sound(
    0.17,
    (t, low, grit) =>
      0.52 * heel(t) +
      (0.56 * low + 0.24 * grit) * exp(-68 * t) +
      0.18 * sin(tau * 723 * t) * exp(-85 * t),
  )
  const grass = sound(
    0.24,
    (t, low, grit) =>
      0.28 * heel(t) + (0.5 * low + 0.14 * grit) * exp(-16 * t) * (0.74 + 0.26 * sin(137 * t)),
  )
  const splash = sound(
    0.35,
    (t, low, grit) =>
      (0.78 * low + 0.13 * grit) * exp(-11 * t) +
      0.06 * sin(tau * (470 + 1650 * t) * t) * exp(-30 * Math.abs(t - 0.076)),
  )
  const lap = sound(
    1.94,
    (t, low, grit) =>
      (low + 0.056 * grit) * sin((Math.PI * t) / 1.94) ** 2 * (0.72 + 0.28 * sin(t * 8)),
  )
  const chime = sound(1.65, (t) => {
    const phase = tau * 880 * t
    return 0.54 * sin(phase) * exp(-3 * t) + 0.18 * sin(phase * 2.63) * exp(-8 * t)
  })
  return { stone, grass, splash, lap, chime }
}

function footing(p, bank) {
  if (p.y <= 0.13) return bank.splash
  const bridge = Math.abs(p.x) <= 4.58 && p.z >= -60 && p.z <= 100
  const court = Math.abs(p.x) < 51 && Math.abs(p.z + 96) < 36
  const town = Math.abs(p.x - village.x) < 18 && Math.abs(p.z - village.z) < 20
  if (Math.hypot((p.x - falls.x) / 13.6, (p.z - falls.z + 1.4) / 9.25) < 1)
    return Math.abs(p.x - falls.x) < 1.15 ? bank.stone : bank.splash
  return bridge || court || town ? bank.stone : bank.grass
}

function bearing(p, x, z) {
  return (0.72 * (x * Math.cos(p.yaw) + z * sin(p.yaw))) / Math.max(1, Math.hypot(x, z))
}

export function ambience(ctx, bus) {
  const bank = samples(ctx)
  const random = prng(2688)
  function play(buffer, level, pan, rate) {
    if (level < 0.001) return
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    gain.gain.value = level
    source.connect(gain)
    const stereo = ctx.createStereoPanner?.()
    if (stereo) {
      stereo.pan.value = pan
      gain.connect(stereo).connect(bus)
    } else gain.connect(bus)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      stereo?.disconnect()
    }
    source.start()
  }

  let previousStep,
    fall = 0,
    nextSurge = 0,
    nextLap = 1.8,
    nextChime = 3
  return (p, time, dusk = 0) => {
    // Each foot strikes at the low point of the camera's sin(2 * stride) bob.
    const step = Math.floor(p.stride / Math.PI + 0.25)
    const landed = fall < -2 && p.onGround
    if (!p.flying && p.onGround && (landed || step === previousStep + 1)) {
      const level = landed ? 0.19 : 0.086 + 0.073 * clamp(Math.hypot(p.vx, p.vz) / 9, 0, 1)
      play(footing(p, bank), level, step % 2 ? -0.12 : 0.12, 0.87 + random() * 0.22)
    }
    previousStep = step
    fall = p.flying || p.onGround ? 0 : p.vy

    if (time >= nextSurge) {
      const x = falls.x - p.x,
        z = falls.z - 6.35 - p.z
      const level = 1 - ease(2, 39, Math.hypot(x, falls.y + 3 - p.y, z))
      nextSurge = time + 0.83
      if (level > 0) {
        const pan = bearing(p, x, z)
        play(bank.lap, 0.185 * level, pan, 0.72 + random() * 0.14)
        play(bank.lap, 0.087 * level, pan * 0.72, 1.2 + random() * 0.17)
      }
    }
    if (time >= nextLap) {
      nextLap = time + 2.2 + random() * 2.1
      const lake = Math.hypot(p.x / 70, p.z / 46)
      const distance = Math.hypot(Math.max(0, lake - 0.92) * 50, p.y)
      const level = 0.076 * (1 - ease(1, 19, distance))
      play(bank.lap, level, bearing(p, -p.x, -p.z) * 0.6, 0.8 + 0.34 * random())
    }

    if (time >= nextChime) {
      nextChime = time + 2
      for (const [i, seal] of seals.entries()) {
        const x = seal.x - p.x,
          z = seal.z - p.z
        const range = Math.hypot(x, seal.y + 2 - p.y, z)
        if (range > 21) continue
        const level = (0.032 + dusk * 0.008) * (1 - ease(3, 21, range))
        play(bank.chime, level, bearing(p, x, z), [1, 1.12, 0.84, 1.33, 0.75][i])
        nextChime = time + 8 + random() * 7
        break
      }
    }
  }
}
