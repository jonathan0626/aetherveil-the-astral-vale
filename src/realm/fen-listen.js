import { mistfen } from './valley.js'
import { watchPair } from './fen-watch.js'

// Keep the camera on the near bank, out of the patrol lanes. In a narrow
// viewport widen the vertical lens so both antlers stay in the shot.
export function fenLens(aspect) {
  return Math.min(102, Math.max(26, (360 / Math.PI) * Math.atan(0.485 / aspect)))
}

export function listenAtFen(s, duel, world, audio, touch, save, exit) {
  const tr = (en, zh) => (s.zh ? zh : en)
  const eye = { x: mistfen.x + 11.8, y: mistfen.y + 2.05, z: mistfen.z, yaw: Math.PI / 2 }
  const watch = watchPair(s, duel.state.wildlife, world, (_, e) => audio.monster('call', e, eye))
  if (!watch) return
  const { state } = watch
  const root = document.getElementById('fenWatch')
  const text = root.querySelector('p')
  const leave = root.querySelector('.fenExit')
  const sides = [...root.querySelectorAll('[data-bank]')]
  const replay = root.querySelector('.fenAgain')
  const steps = [...root.querySelectorAll('ol li')]
  const labels = [tr('Left', '左岸'), tr('Right', '右岸')]
  const buttons = () =>
    sides.forEach((button, i) => {
      button.querySelector('span').textContent = labels[i]
      button.querySelector('kbd').hidden = touch
      button.onclick = () => answer(i)
    })
  let saved = true,
    lastPhase = '',
    lastIndex = -1,
    lastVoice = -2
  function redraw() {
    const { phase, index, voice, wrong } = state
    const complete = phase === 'complete'
    const reply = phase === 'reply'
    const idle = phase === 'approach'
    const listening = phase === 'calling'
    if (phase !== lastPhase && phase === 'prompt') audio.cue('reedCall', 0)
    if (phase !== lastPhase && reply) audio.cue('choose')
    root.dataset.phase = phase
    if (voice === -1) delete root.dataset.voice
    else root.dataset.voice = String(voice)
    for (let i = 0; i < 2; i++) {
      sides[i].disabled = !reply
      sides[i].classList.toggle('singing', i === voice)
    }
    for (let i = 0; i < steps.length; i++) {
      steps[i].classList.toggle('done', complete || i < index)
      steps[i].classList.toggle('singing', listening && i === index && voice !== -1)
    }
    replay.hidden = !reply
    text.textContent = idle
      ? tr('Keep still. The stags are coming to drink.', '別出聲。鹿群正走向水邊。')
      : phase === 'blocked'
        ? tr(
            'The herd lost the trail. Return to the hide and try again.',
            '鹿群繞了遠路，請回亭裡再試一次。',
          )
        : complete
          ? !saved
            ? tr('The stags answered. This session only.', '鹿群回應了。進度僅限本次有效。')
            : s.fen === 'kept'
              ? tr('The pair recognise your call.', '牠們還記得你的哨聲。')
              : tr(
                  'The stags answered. Find Reed at the hide, 05:00–22:00.',
                  '鹿群回應了。05:00–22:00 回亭裡找鶴羽。',
                )
          : reply
            ? wrong
              ? tr(
                  'A different echo. Start again or listen once more.',
                  '回聲不同。從第一聲再試，或重聽一次。',
                )
              : tr('Answer in the same order.', '按剛才的順序回應鹿鳴。')
            : tr('Remember which side calls each time.', '記住三聲鹿鳴分別來自哪一側。')
    lastPhase = phase
    lastIndex = index
    lastVoice = voice
    if (complete || phase === 'blocked') leave.focus({ preventScroll: true })
  }
  function answer(i) {
    if (state.phase !== 'reply') return
    const ok = watch.answer(i)
    audio.cue(ok ? 'reedCall' : 'blocked', i)
    if (state.phase === 'complete') saved = save()
    redraw()
  }
  function repeat() {
    watch.replay()
    redraw()
  }
  function key(code) {
    if (code === 'Escape' || code === 'KeyE') return exit()
    if (code === 'KeyR' && state.phase === 'reply') return repeat()
    if (code === 'ArrowLeft' || code === 'KeyA' || code === 'Digit1') answer(0)
    if (code === 'ArrowRight' || code === 'KeyD' || code === 'Digit2') answer(1)
  }
  root.querySelector('h2').textContent = tr('The reed whistle', '蘆哨與鹿鳴')
  root.querySelector('small').textContent = tr('Mistbell Fen', '霧鈴澤')
  buttons()
  leave.querySelector('span').textContent = tr('Leave', '離開')
  replay.querySelector('span').textContent = tr('Listen again', '重聽')
  replay.onclick = repeat
  leave.onclick = exit
  root.hidden = false
  root.focus({ preventScroll: true })
  redraw()
  return {
    key,
    update(dt, player) {
      watch.tick(dt)
      if (state.phase !== lastPhase || lastIndex !== state.index || state.voice !== lastVoice)
        redraw()
      duel.watch(dt, eye)
      player.watchFen(dt, eye, fenLens(innerWidth / innerHeight))
      return state.strength
    },
    destroy() {
      watch.close()
      for (const button of sides) button.onclick = null
      leave.onclick = replay.onclick = null
      root.hidden = true
    },
  }
}
