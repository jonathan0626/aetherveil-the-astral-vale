import { monsterChorus } from './realm/foe-sound.js'

// A D-major pentatonic palette lets closely spaced pickups overlap in tune.
const scale = [62, 64, 66, 69, 71, 74, 76, 78]
const phrases = {
  block: [76, 83],
  ward: [64, 71, 78],
  arc: [63, 78],
  frost: [86, 90],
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

function windNoise(ctx) {
  const wave = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = wave.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  return wave
}

function breeze(ctx, bus, wave) {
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
  let ctx, bus, wind, noise, chorus, preview
  let enabled = true,
    paused = false
  const voices = new Set()

  function sync() {
    if (!bus) return
    const audible = enabled && !paused
    const now = ctx.currentTime
    bus.gain.setTargetAtTime(audible ? 0.68 : 0, now, 0.006)
    if (!audible) {
      chorus = undefined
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
        noise = windNoise(ctx)
        wind = breeze(ctx, bus, noise)
        bus.connect(ctx.destination)
        sync()
      }
      if (ctx.state !== 'running' && ctx.state !== 'closed') return ctx.resume().catch(() => {})
    } catch {
      // Disabled audio devices must never block a flight.
      bus = wind = undefined
    }
  }

  // Combat and the fieldbook share synthesis and the same wind sample.
  // The fieldbook has its own output so the paused world's gain stays down.
  const play = schedule.bind(null, null)
  function schedule(
    audition,
    voice,
    start,
    duration,
    level,
    filter,
    pan,
    rise = Math.min(0.008, duration * 0.05),
  ) {
    const active = audition?.voices ?? voices
    const output = audition?.output ?? bus
    if (active.size >= 32) return
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + rise)
    // Creature calls need a sustained vowel after the initial consonant.
    if (pan !== undefined) {
      const body = rise + (duration - rise) * 0.48
      gain.gain.exponentialRampToValueAtTime(level * 0.42, start + body)
    }
    gain.gain.exponentialRampToValueAtTime(Math.min(level, 0.0001), start + duration)
    const source = filter ? voice.connect(filter) : voice
    const panner = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null
    if (panner) {
      panner.pan.value = pan
      source.connect(gain).connect(panner).connect(output)
    } else source.connect(gain).connect(output)
    voice.onended = () => {
      active.delete(voice)
      gain.disconnect()
      filter?.disconnect()
      panner?.disconnect()
      voice.disconnect()
      if (audition && !active.size) {
        output.disconnect()
        if (preview === audition) preview = undefined
      }
    }
    voice.start(start)
    active.add(voice)
    voice.stop(start + duration + 0.01)
  }

  function stopPreview() {
    const current = preview
    if (!current) return
    preview = undefined
    current.cancel?.()
    if (!current.output) return
    if (!current.voices.size || ctx.state !== 'running') current.output.disconnect()
    // De-click the cut, including syllables scheduled to start in the future.
    const now = ctx.currentTime
    current.output.gain.setTargetAtTime(0, now, 0.002)
    for (const voice of current.voices) voice.stop(now + 0.01)
  }

  // An intimate three-part music-box tone. Reuse the single audition bus
  // while the dialogue is open and let pause() clear it on dismissal.
  // Paused dialogue has an exclusive voice. A soft vowel and a breathy
  // answer are shaped by each speaker's pitch, formants and cadence.
  function dialogue(actor, line = 0) {
    if (!enabled || !paused || !bus || ctx.state !== 'running') return
    const profile = {
      guide: [246, 610, 1680, 0.18],
      healer: [196, 460, 1240, 0.23],
      archivist: [127, 370, 930, 0.27],
      fox: [213, 660, 1460, 0.16],
      owl: [142, 410, 850, 0.26],
      hare: [285, 735, 1940, 0.135],
      pip: [234, 675, 1490, 0.147],
      juniper: [275, 510, 1790, 0.213],
      wick: [154, 390, 980, 0.241],
      lark: [224, 525, 1290, 0.212],
      reed: [188, 479, 1120, 0.278],
      luma: [223, 485, 1560, 0.349],
      iri: [247, 636, 1510, 0.29],
      kestrel: [174, 598, 1430, 0.176],
      niva: [203, 478, 1370, 0.27],
      sorrel: [284, 676, 1760, 0.224],
      pavo: [242, 529, 1130, 0.37],
      flint: [149, 434, 984, 0.309],
      bram: [127, 395, 925, 0.298],
      marlow: [142, 510, 1120, 0.244],
      fia: [259, 618, 1740, 0.202],
      ori: [181, 447, 1220, 0.33],
      fern: [302, 702, 1810, 0.174],
      tavi: [166, 548, 1060, 0.156],
      nori: [235, 451, 1430, 0.313],
      brine: [119, 326, 882, 0.38],
      rivet: [214, 537, 1270, 0.188],
    }[actor]
    if (!profile) return
    stopPreview()
    try {
      const channel = { voices: new Set(), output: ctx.createGain() }
      preview = channel
      channel.output.gain.value = 0.52
      channel.output.connect(ctx.destination)
      const [base, open, bright, length] = profile
      const contour = [
        [1, 1.19, 0.98],
        [0.94, 1.09],
        [1.08, 1.18, 1.03],
        [1.12, 0.89],
      ][line % 4]
      const now = ctx.currentTime
      for (let i = 0; i < contour.length; i++) {
        const start = now + i * length * 0.91
        const pitch = base * contour[i]
        const duration = length * (i === contour.length - 1 ? 1.7 : 1.08)
        for (const [formant, level] of [
          [0, 0.074],
          [open, 0.19],
          [bright, 0.079],
        ]) {
          const source = ctx.createOscillator()
          source.type = formant ? 'sawtooth' : 'sine'
          source.frequency.setValueAtTime(pitch * 0.91, start)
          source.frequency.exponentialRampToValueAtTime(pitch, start + 0.042)
          source.frequency.exponentialRampToValueAtTime(pitch * (i ? 0.85 : 1.07), start + duration)
          const filter = formant ? ctx.createBiquadFilter() : undefined
          if (filter) {
            filter.type = 'bandpass'
            filter.Q.value = 3.2
            filter.frequency.setValueAtTime(formant * (i % 2 ? 1.24 : 0.86), start)
            filter.frequency.exponentialRampToValueAtTime(formant, start + duration * 0.5)
          }
          schedule(channel, source, start, duration, level, filter, 0, 0.031)
        }
      }
      const glass = ctx.createOscillator()
      glass.frequency.value = base * 5.02
      schedule(channel, glass, now, 0.36, 0.032)
    } catch {
      stopPreview()
    }
  }
  function locket(index) {
    if (!enabled || !paused || !bus || ctx.state !== 'running') return
    const pitch = [293.66, 440, 587.33][index]
    if (!pitch) return
    stopPreview()
    try {
      const channel = { voices: new Set(), output: ctx.createGain() }
      preview = channel
      channel.output.gain.value = 0.48
      channel.output.connect(ctx.destination)
      for (const [ratio, gain, duration] of [
        [1, 0.21, 1.55],
        [2.01, 0.06, 0.83],
        [3.97, 0.025, 0.37],
      ]) {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = pitch * ratio
        schedule(channel, osc, ctx.currentTime, duration, gain)
      }
    } catch {
      stopPreview()
    }
  }
  // Three soft harmonics trace the same rising breath, followed by its
  // descending reply. Reuse the paused-world bus and cancellation rules.
  function whale() {
    if (!enabled || !paused || !bus || ctx.state !== 'running') return
    stopPreview()
    try {
      const channel = { voices: new Set(), output: ctx.createGain() }
      preview = channel
      channel.output.gain.value = 0.42
      channel.output.connect(ctx.destination)
      for (const [offset, pitch] of [
        [0, 110],
        [1.19, 82.41],
      ]) {
        const at = ctx.currentTime + offset
        for (const [ratio, gain] of [
          [1, 0.28],
          [2.005, 0.11],
          [3, 0.047],
        ]) {
          const osc = ctx.createOscillator()
          osc.frequency.setValueAtTime(pitch * ratio * 0.76, at)
          osc.frequency.exponentialRampToValueAtTime(pitch * ratio * 1.42, at + 0.51)
          osc.frequency.exponentialRampToValueAtTime(pitch * ratio, at + 1.21)
          osc.frequency.exponentialRampToValueAtTime(pitch * ratio * 0.81, at + 2)
          schedule(channel, osc, at, 2.16, gain, null, offset ? 0.16 : -0.16, 0.38)
        }
      }
    } catch {
      stopPreview()
    }
  }
  async function previewMonster(event, enemy) {
    stopPreview()
    if (!enabled || !paused || !enemy) return false
    const current = { voices: new Set() }
    preview = current
    try {
      const ready = unlock()
      // A suspended device may leave resume pending until another gesture.
      // Switching plates must immediately release the old request.
      if (ready) {
        const cancelled = new Promise((resolve) => {
          current.cancel = resolve
        })
        await Promise.race([ready, cancelled])
        if (preview !== current) return false
        current.cancel = undefined
      }
      if (bus && ctx.state === 'running') {
        current.output = ctx.createGain()
        current.output.gain.value = 0.68
        current.output.connect(ctx.destination)
        const playHere = schedule.bind(null, current)
        const sing = monsterChorus(ctx, noise, playHere, current.voices)
        sing(event, enemy, { x: 0, y: 0, z: 0, yaw: 0 })
        if (current.voices.size) return true
      }
    } catch {
      // An unavailable output must never block the rest of the fieldbook.
    }
    stopPreview()
    return false
  }

  function swish(hi, lo, length, volume) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 1.8
    filter.frequency.setValueAtTime(hi, ctx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(lo, ctx.currentTime + length)
    play(source, ctx.currentTime, length, volume, filter)
  }
  function partial(pitch, start, level, duration) {
    const voice = ctx.createOscillator()
    voice.frequency.value = pitch
    play(voice, start, duration, level)
  }

  // A single material response per tool. These effects share the game's
  // voice limit and are cut short on pause, just like the door hinges.
  function workshop(id) {
    const now = ctx.currentTime
    switch (id) {
      case 'marlow':
        swish(3800, 860, .067, .13)
        partial(247, now, .089, 1.23)
        partial(496, now, .061, .73)
        partial(742, now, .028, .39)
        break
      case 'fia':
        partial(833, now, .079, .77)
        partial(839, now, .058, .86)
        partial(1910, now, .022, .3)
        break
      case 'ori':
        swish(730, 2300, .18, .13)
        partial(372, now, .11, .071)
        partial(623, now+.158, .095, .102)
        break
      case 'fern':
        swish(3620, 950, .25, .125)
        partial(252, now, .12, .083)
        partial(293, now+.23, .13, .086)
        partial(551, now+.254, .05, .073)
        break
      case 'tavi':
        swish(1220, 6180, .37, .084)
        partial(1042, now+.1, .075, .51)
        partial(2168, now+.1, .039, .24)
        break
      case 'nori':
        swish(5650, 1830, .43, .105)
        partial(427, now+.21, .063, .43)
        partial(864, now+.22, .026, .29)
        break
      case 'brine':
        swish(840, 390, .56, .094)
        for (const ratio of [1, 2.014]) {
          const breath = ctx.createOscillator()
          breath.frequency.setValueAtTime(142*ratio, now)
          breath.frequency.exponentialRampToValueAtTime(199*ratio, now+.295)
          breath.frequency.exponentialRampToValueAtTime(166*ratio, now+.75)
          play(breath, now, .86, .116/ratio, undefined, 0, .14)
        }
        break
      case 'rivet':
        swish(1600, 580, .52, .19)
        for (let i=0;i<3;i++) partial(388-i*22, now+i*.124, .099, .081)
    }
  }

  function cue(name, number = 0) {
    if (!bus || !enabled || paused || ctx.state === 'closed' || voices.size >= 32) return
    if (name === 'workshop') return workshop(number)
    if (name === 'reedCall') {
      // Breath through the carved reed followed by a short, bending overtone.
      const air = ctx.createOscillator()
      const now = ctx.currentTime
      const f = number ? 526 : 394
      air.frequency.setValueAtTime(f * 0.87, now)
      air.frequency.exponentialRampToValueAtTime(f, now + 0.13)
      air.frequency.exponentialRampToValueAtTime(f * 0.96, now + 0.46)
      swish(1830, 770, 0.36, 0.08)
      play(air, now, 0.5, 0.081, undefined, number ? .62 : -.62, 0.07)
      return
    }
    if (name === 'southDoors') {
      // Latch, two offset hinge creaks and the dead weight of the stops.
      // Schedule against the audio clock, so a slow frame can't stack them.
      const now = ctx.currentTime
      swish(2600, 570, 0.18, 0.36)
      partial(216, now, 0.095, 0.2)
      for (const side of [-1, 1]) {
        const start = now + 0.1 + 0.035 * side
        const timber = ctx.createOscillator()
        timber.type = 'triangle'
        timber.frequency.setValueAtTime(93 + side * 7, start)
        timber.frequency.exponentialRampToValueAtTime(139 + side * 6, start + 0.21)
        timber.frequency.exponentialRampToValueAtTime(62, start + 0.74)
        play(timber, start, 0.77, 0.09, undefined, side * 0.47, 0.13)
        partial(61 + side * 6, start + 0.74, 0.12, 0.44)
      }
      return
    }
    if (name === 'bolt') {
      swish(1560, 6200, 0.185, 0.29)
      partial(1174.66, ctx.currentTime + 0.019, 0.036, 0.24)
    } else if (name === 'impact') swish(3600, 340, 0.12, 0.38)
    else if (name === 'frost') swish(8100, 1750, 0.52, 0.3)
    else if (name === 'arc') swish(7300, 460, 0.3, 0.44)
    else if (name === 'pulse') {
      swish(450, 4600, 0.36, 0.38)
      partial(98, ctx.currentTime, 0.16, 0.5)
      partial(294, ctx.currentTime + 0.055, 0.068, 0.42)
      return
    } else if (name === 'ward') swish(760, 3600, 0.32, 0.27)
    const sweep = {
      bolt: [475, 113, 0.16],
      impact: [184, 72, 0.105],
      hurt: [145, 48, 0.25],
      roll: [204, 80, 0.18],
    }[name]
    if (sweep) {
      const [hi, lo, length] = sweep
      const tone = ctx.createOscillator(),
        start = ctx.currentTime
      tone.type = 'triangle'
      tone.frequency.setValueAtTime(hi, start)
      tone.frequency.exponentialRampToValueAtTime(lo, start + length)
      play(tone, start, length, name === 'bolt' ? 0.124 : 0.18)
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
    previewMonster,
    dialogue,
    locket,
    whale,
    stopPreview,
    monster(event, enemy, listener) {
      if (!bus || !enabled || paused || ctx.state !== 'running') return
      chorus ??= monsterChorus(ctx, noise, play, voices)
      chorus(event, enemy, listener)
    },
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
      if (!enabled) stopPreview()
      sync()
    },
    pause(value) {
      stopPreview()
      paused = Boolean(value)
      sync()
    },
    update(speed = 0, boosting = false) {
      if (wind && enabled && !paused) wind(speed, boosting)
    },
  }
}
