// A postcard carries only the melody. It must never confer a visit, a
// fast-travel destination or any inventory on the recipient.
export const refrain = '23132'
export const validSong = (value) => typeof value === 'string' && /^[123]{5}$/.test(value)

export function postcardURL(base, zh, song) {
  const url = new URL('starwhale.html', base)
  url.searchParams.set('lang', zh ? 'zh' : 'en')
  if (validSong(song)) url.searchParams.set('song', song)
  return url.href
}

// A friend must be able to open an invitation even from an offline copy of the game.
const publicHome = 'https://jonathan0626.github.io/aetherveil-the-astral-vale/'
export async function sharePostcard(device, zh, song, nativeShare) {
  const url = postcardURL(publicHome, zh, song)
  if (nativeShare && typeof device.share === 'function') {
    try {
      await device.share({ title: zh ? '星鯨灣 · AETHERVEIL' : 'Starwhale Bay · AETHERVEIL', url })
      return { status: 'shared' }
    } catch (error) {
      // Dismissing the share sheet must never replace the player's clipboard.
      if (error?.name === 'AbortError') return { status: 'cancelled' }
    }
  }
  try {
    await device.clipboard.writeText(url)
    return { status: 'copied' }
  } catch {
    return { status: 'manual', url }
  }
}

export function starSong(received, unlocked = false) {
  const custom = validSong(received)
  const rounds = custom ? [received] : ['123', refrain]
  let round = unlocked ? rounds.length - 1 : 0
  let phase = unlocked ? 'heard' : 'echo'
  let score = unlocked ? rounds[round] : '',
    missed = false
  let done = unlocked
  const goal = () => rounds[round]
  function play(note) {
    if (![1, 2, 3].includes(note) || phase === 'heard') return
    if (phase === 'compose') {
      score += note
      if (score.length < 5) return 'write'
      phase = 'heard'
      return 'saved'
    }
    if (String(note) !== goal()[score.length]) {
      score = ''
      missed = true
      return 'miss'
    }
    missed = false
    score += note
    if (score.length !== goal().length) return 'note'
    if (round + 1 < rounds.length) {
      score = ''
      round++
      return 'round'
    }
    phase = 'heard'
    done = true
    return 'call'
  }
  return {
    play,
    compose() {
      if (phase !== 'heard') return
      phase = 'compose'
      missed = false
      score = ''
    },
    undo() {
      if (phase === 'compose') score = score.slice(0, -1)
    },
    get song() {
      return phase === 'echo' ? goal() : score
    },
    get count() {
      return score.length
    },
    get missed() {
      return missed
    },
    get phase() {
      return phase
    },
    get arrived() {
      return done
    },
    get custom() {
      return custom
    },
    get round() {
      return round
    },
  }
}

// Same framing for the standalone invitation and the in-game encounter.
export function lookout(aspect, t, motion = true) {
  const portrait = aspect < 0.94,
    veryWide = aspect > 2
  const wave = motion ? Math.sin(t * 0.17) : 0
  return {
    x: wave * 0.42,
    y: 1.6,
    z: portrait ? 10 : 4.9,
    pitch: portrait ? 0.14 : veryWide ? 0.13 : 0.067,
    yaw: -wave * 0.012,
    fov: portrait
      ? Math.max(77, Math.min(95, 89 - 0.6 * (aspect - 0.48) * 35))
      : veryWide
        ? 62
        : 64,
  }
}
