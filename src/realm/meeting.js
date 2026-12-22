import { spirits } from './bond.js'
import { crests } from './crests.js'

const runes = [
  [
    'Moon',
    '月',
    '#94ceff',
    'M21 15A10 10 0 0 1 9 3a9.4 9.4 0 1 0 12 12ZM17 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z',
  ],
  [
    'Sun',
    '日',
    '#ffd181',
    'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10Z',
  ],
  ['Leaf', '葉', '#81efd0', 'M6 18C1 8 12 6 21 3c-1 9-3 19-15 15ZM3 21l13-12m-6 5v-3m0 3 4 0'],
]
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`

// The same crest appears here and on the corresponding spellbook tab.
function medallion(id) {
  const crest = crests[spirits.findIndex((s) => s.id === id)]
  return `<svg id="meetSeal" viewBox="-130 -46 260 92" aria-hidden="true">
    <g stroke-width=".8" opacity=".68">
      <path d="M-127 0H-43M43 0H127M-95-4l7 4-7 4-7-4ZM95-4l7 4-7 4-7-4Z"/>
      <circle r="36" stroke-dasharray="1 5.28"/>
      <circle r="31"/>
      <path d="M-29-26Q0-51 29-26M-29 26Q0 51 29 26M-44 0l6-4 2 4-2 4Zm88 0-6-4-2 4 2 4Z"/>
    </g>
    <path fill="currentColor" stroke="none"
      d="M0-46l3 7-3 6-3-6ZM0 46l3-7-3-6-3 6ZM-68-7l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM68-7l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
    <path transform="translate(-22 -22) scale(1.375)" class="meet-mark" d="${crest}"/>
  </svg>`
}

// Queue just the next note so a reply or a replay can interrupt the phrase.
export function melodyPlayer(sound) {
  let timer
  function stop() {
    clearTimeout(timer)
    timer = undefined
  }
  function play(sequence, highlight, finish) {
    stop()
    let index = 0
    function next() {
      if (index === sequence.length) return finish()
      const note = sequence[index]
      sound(note)
      highlight(index, note)
      index++
      timer = setTimeout(next, 500)
    }
    next()
  }
  return { play, stop }
}

export function meeting(settings, sound) {
  const box = document.getElementById('meeting')
  const panel = box.closest('dialog')
  const $ = (id) => box.querySelector('#meet' + id)
  const text = (en, zh) => (settings.zh ? zh : en)
  const preview = melodyPlayer(sound)
  let keys = []
  function cancel() {
    preview.stop()
    keys = []
  }
  // Keep Escape and normal button navigation with the native dialog.
  panel.addEventListener('keydown', (e) => {
    if (box.hidden || !keys.length || e.altKey || e.ctrlKey || e.metaKey) return
    const digit = /^(?:Digit|Numpad)([123])$/.exec(e.code)
    const key = e.code === 'KeyR' ? $('Replay') : keys[Number(digit?.[1] ?? e.key) - 1]
    if (!key) return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat) key.click()
  })
  function melody(sequence, onNote) {
    const local = (i) => text(runes[i][0], runes[i][1])
    const track = $('Track')
    const status = $('Status')
    const played = []
    let misses = 0
    const slots = sequence.map((note) => {
      const slot = document.createElement('span')
      slot.style.setProperty('--rune', runes[note][2])
      slot.innerHTML = icon(runes[note][3])
      track.append(slot)
      return slot
    })
    function highlight(index, note) {
      slots.forEach((slot, i) => slot.classList.toggle('next', i === index))
      keys.forEach((key, i) => key.classList.toggle('suggested', i === note))
    }
    function show(error = false) {
      const guided = misses >= 2
      const reveal = !played.length || guided
      slots.forEach((slot, i) => {
        slot.classList.toggle('heard', i < played.length)
        slot.classList.toggle('veiled', !reveal && i >= played.length)
      })
      const score = played.length + ' / ' + sequence.length
      const next = sequence[played.length]
      highlight(played.length, guided ? next : null)
      track.setAttribute('aria-label', (reveal ? sequence : played).map(local).join(' · '))
      status.textContent = guided
        ? text('Next', '下一個音') + ' · ' + (next + 1) + '  ' + local(next)
        : error
          ? text('Try again from the first note', '再試一次，從第一個音符開始')
          : played.length
            ? text('Keep going', '繼續演奏') + '  ·  ' + score
            : text('Play these notes from memory.', '記住音符，再依序奏出旋律。')
    }
    function tap(note) {
      preview.stop()
      sound(note)
      if (sequence[played.length] !== note) {
        misses++
        played.length = 0
        show(true)
        return
      }
      played.push(note)
      if (played.length < sequence.length) return show()
      keys = []
      onNote(played.slice())
    }
    keys = runes.map(([, , color, path], i) => {
      const button = document.createElement('button')
      button.dataset.note = i
      button.style.setProperty('--rune', color)
      button.innerHTML = icon(path) + '<span>' + (i + 1) + '</span>'
      button.setAttribute('aria-label', i + 1 + ' · ' + local(i))
      button.onclick = () => tap(i)
      $('Keys').append(button)
      return button
    })
    const replay = $('Replay')
    replay.innerHTML = icon('M3 4v6h6M3 10a9 9 0 1 1 2 8')
    replay.append(text('Replay', '重播旋律'))
    function listen() {
      played.length = 0
      for (const slot of slots) slot.classList.remove('heard', 'veiled')
      track.setAttribute('aria-label', sequence.map(local).join(' · '))
      status.textContent = text('Listen or start playing.', '聆聽旋律，隨時可開始演奏。')
      preview.play(sequence, highlight, show)
    }
    replay.onclick = listen
    listen()
    track.focus({ preventScroll: true })
  }
  function render(den, phase, onConfirm, onNote) {
    cancel()
    const offer = phase === 'offer'
    const ready = phase === 'ready'
    const step = offer ? 1 : settings.tasks[den.id] || 1
    const goal = den.steps[step - 1]
    const tune = phase === 'active' && goal.type === 'tune'
    const name = text(den.en, den.zh)
    panel.style.setProperty('--visit', '#' + den.hue.toString(16).padStart(6, '0'))
    box.dataset.phase = phase
    box.innerHTML = `
      <header>${medallion(den.id)}<h2 id="meetName"></h2><p id="meetStory"></p></header>
      <div id="meetQuest"><div id="meetStep"></div><p id="meetGoal"></p>
      ${
        tune
          ? `
        <div id="meetTrack" role="img" tabindex="-1" aria-describedby="meetStatus"></div>
        <div id="meetStatus" role="status"></div>
        <div id="meetKeys"></div>
        <button id="meetReplay"></button>`
          : '<button id="meetAccept" class="primary"></button>'
      }
      </div>`
    $('Name').textContent = name
    $('Story').hidden = !offer
    if (offer) $('Story').textContent = text(...den.story)
    $('Step').textContent = ready
      ? text('Trial complete', '試煉完成')
      : text('Trial ', '試煉 ') + step + ' / ' + den.steps.length
    $('Goal').textContent = ready
      ? text(name + ' wants to journey with you.', name + '願意陪你一起踏上旅程。')
      : text(goal.en, goal.zh)
    panel.scrollTop = 0
    if (tune) return melody(goal.sequence, onNote)
    const button = $('Accept')
    button.textContent = offer
      ? text('Begin', '開始試煉')
      : ready
        ? text('Invite companion', '邀請同行')
        : text('Continue', '繼續')
    button.onclick = () => onConfirm()
    button.focus({ preventScroll: true })
  }
  render.cancel = cancel
  return render
}
