// A D-major pentatonic palette lets closely spaced pickups overlap in tune.
const scale = [62, 64, 66, 69, 71, 74, 76, 78]
const phrases = {
  engage: [50, 57],
  block: [76, 83],
  ward: [64, 71, 78],
  arc: [63, 78],
  frost: [86, 90],
  break: [74, 81],
  defeat: [56, 48],
  choose: [76, 81],
  go: [62, 69, 74],
  finish: [62, 66, 69, 74, 81],
  trick: [69, 76, 81, 78],
  land: [69, 62],
  takeoff: [57, 64, 69],
  blocked: [55, 52],
  pause: [74, 69],
}

function breeze(ctx, bus) {
  const wave = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = wave.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = wave
  noise.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 0.68
  const volume = ctx.createGain()
  volume.gain.value = 0
  noise.connect(filter).connect(volume).connect(bus)
  noise.start()
  let previous = -1
  return (speed, boost) => {
    const strength = Math.min(1, Math.max(0, speed / 7))
    const air = strength * (boost ? 1 : 0.72)
    if (Math.abs(air - previous) < 0.01 && (air || !previous)) return
    previous = air
    filter.frequency.setTargetAtTime(215 + air * 670, ctx.currentTime, 0.16)
    volume.gain.setTargetAtTime(0.15 * air, ctx.currentTime, 0.09)
  }
}

export function createAudio() {
  let ctx, bus, wind
  let enabled = true,
    paused = false
  const voices = new Set()

  function sync() {
    if (!bus) return
    const audible = enabled && !paused
    const now = ctx.currentTime
    bus.gain.setTargetAtTime(audible ? 0.68 : 0, now, 0.006)
    if (!audible) {
      wind(0, false)
      // Drop upcoming notes as well as sustaining voices. A quick resume
      // must not replay the end of an old fanfare.
      for (const voice of voices) voice.stop(now + 0.025)
      voices.clear()
    }
  }

  function unlock() {
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
    if (!Audio) return
    try {
      if (!ctx) {
        ctx = new Audio()
        bus = ctx.createGain()
        bus.gain.value = 0
        wind = breeze(ctx, bus)
        bus.connect(ctx.destination)
        sync()
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
    } catch {
      // Disabled audio devices must never block a flight.
      bus = wind = undefined
    }
  }

  function partial(pitch, start, level, duration) {
    const voice = ctx.createOscillator()
    const gain = ctx.createGain()
    voice.frequency.value = pitch
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    voice.connect(gain).connect(bus)
    voice.onended = () => {
      voices.delete(voice)
      gain.disconnect()
      voice.disconnect()
    }
    voices.add(voice)
    voice.start(start)
    voice.stop(start + duration + 0.01)
  }

  function cue(name, number = 0) {
    if (!bus || !enabled || paused || ctx.state === 'closed' || voices.size >= 32) return
    const sweep = {
      bolt: [600, 145, 0.14],
      launch: [245, 123, 0.32],
      hurt: [145, 48, 0.25],
      roll: [204, 80, 0.18],
    }[name]
    if (sweep) {
      const [hi, lo, length] = sweep
      const tone = ctx.createOscillator(),
        gain = ctx.createGain(),
        start = ctx.currentTime
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(hi, start)
      tone.frequency.exponentialRampToValueAtTime(lo, start + length)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.18, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
      tone.connect(gain).connect(bus)
      voices.add(tone)
      tone.onended = () => {
        voices.delete(tone)
        tone.disconnect()
        gain.disconnect()
      }
      tone.start(start)
      tone.stop(start + length)
      return
    }
    let notes = phrases[name]
    const pickup = scale[Math.max(0, number - 1) % scale.length]
    if (name === 'ring') notes = [pickup, pickup + 7]
    if (name === 'star') notes = [pickup + 12, pickup + 19]
    if (!Array.isArray(notes)) return
    const fanfare = name === 'finish'
    const transient = name === 'choose' || name === 'blocked' || name === 'pause'
    const time = ctx.currentTime
    notes.forEach((midi, i) => {
      const hz = 440 * 2 ** ((midi - 69) / 12)
      const start = time + i * (fanfare ? 0.105 : 0.063)
      const duration = fanfare ? 1.45 : transient ? 0.29 : 0.73
      const volume = transient ? 0.064 : 0.118
      partial(hz, start, volume, duration)
      // A short, slightly sharp upper partial makes a glassy attack.
      partial(hz * 2.012, start, volume * 0.23, duration * 0.42)
    })
  }
  return {
    unlock,
    cue,
    layer(make) {
      if (!bus || !enabled || paused || ctx.state !== 'running') return
      // Share the unlocked master bus. A failed optional sound layer must
      // neither interrupt the game nor retry unavailable effects every frame.
      let play
      try {
        play = make(ctx, bus)
      } catch {
        return () => {}
      }
      return (...args) => {
        if (!play || !enabled || paused || ctx.state !== 'running') return
        try {
          play(...args)
        } catch {
          play = null
        }
      }
    },
    setEnabled(value) {
      enabled = Boolean(value)
      sync()
    },
    pause(value) {
      paused = Boolean(value)
      sync()
    },
    update(speed = 0, boosting = false) {
      if (wind && enabled && !paused) wind(speed, boosting)
    },
  }
}
