import { greetings, meet } from './first-light.js'
import { dialogueInput, lineFadeMs } from './dialogue-input.js'
import { talkHistory } from './talk-history.js'

const $ = (id) => document.getElementById(id)

// One owner for dialogue controls, including the two speakers in Lamplight.
// Only the last explicit response commits a meeting to the current journey.
export function conversation(settings, actions) {
  const root = $('story'),
    exchange = $('exchange'),
    next = $('nextLine')
  // Reject duplicate delivery before the transcript records the reply.
  const clearInput = dialogueInput(root)
  const history = talkHistory(settings)
  const sound = $('dialogueSound'),
    words = $('words')
  const tr = (en, zh) => (settings.zh ? zh : en)
  let actor, lines, step, reveal, reaction

  function soundLabel() {
    sound.setAttribute('aria-pressed', String(settings.sound))
    sound.title = settings.sound
      ? tr('Mute game', '關閉遊戲音效')
      : tr('Enable game sound', '開啟遊戲音效')
    sound.setAttribute('aria-label', sound.title)
  }
  sound.onclick = () => {
    actions.toggleSound()
    soundLabel()
    if (settings.sound) actions.voice(actor, step)
  }
  function showLine() {
    words.textContent = lines[step][+settings.zh]
    const last = step + 1 === lines.length
    $('lineMarks').replaceChildren(
      ...lines.map((_, i) => {
        const bead = document.createElement('i')
        if (i <= step) bead.className = 'lit'
        return bead
      }),
    )
    next.firstElementChild.textContent = last
      ? actor === 'guide'
        ? tr('Tell me more', '我想聽聽看')
        : tr('I see', '我明白了')
      : tr('Continue', '繼續對話')
    next.setAttribute('aria-label', next.textContent + ' · ' + (step + 1) + ' / ' + lines.length)
    reaction = { mood: last ? 'joy' : step ? 'nod' : 'quiet' }
    actions.voice(actor, step)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      words.getAnimations().forEach((a) => a.cancel())
      words.animate(
        [
          { opacity: 0.35, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: lineFadeMs },
      )
    }
    next.focus({ preventScroll: true })
  }
  function finish() {
    exchange.hidden = true
    reaction = null
    $('accept').hidden = false
    reveal()
    words.tabIndex = -1
    words.focus({ preventScroll: true })
  }
  next.onclick = () => {
    if (!actor || exchange.hidden) return
    if (++step < lines.length) return showLine()
    meet(settings, actor)
    actions.save()
    finish()
  }
  root.addEventListener('keydown', (e) => {
    if (history.keys(e)) return
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    if (exchange.hidden) {
      if (
        actor &&
        (e.target === words || e.target === $('accept')) &&
        !$('greeting').hidden &&
        !$('accept').hidden &&
        (e.code === 'KeyE' || e.key === 'Enter' || e.code === 'Space')
      ) {
        e.preventDefault()
        // The action can resume play during this keydown. Do not let the
        // same E/Space event interact again or jump in the newly active world.
        e.stopPropagation()
        if (!e.repeat) $('accept').click()
      }
      return
    }
    if (e.code !== 'KeyE' && e.key !== 'Enter' && e.code !== 'Space') return
    if (e.target === sound && e.code !== 'KeyE') return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat) next.click()
  })
  function start(id, done) {
    if (actor != null) return
    actor = id
    reveal = done
    step = 0
    lines = greetings[id]
    root.dataset.actor = id
    history.start(id, !!lines)
    $('speakerSeal').toggleAttribute('hidden', !lines)
    sound.hidden = !lines
    if (!lines) return reveal()
    soundLabel()
    if (settings.met?.includes(id)) return finish()
    $('accept').hidden = $('askTale').hidden = $('hallOptions').hidden = true
    exchange.hidden = false
    showLine()
  }
  function clear() {
    clearInput()
    history.clear()
    actor = lines = reaction = reveal = null
    delete root.dataset.actor
    $('speakerSeal').setAttribute('hidden', '')
    exchange.hidden = sound.hidden = true
    $('words').removeAttribute('tabindex')
    $('accept').hidden = false
  }
  return {
    start,
    clear,
    closeHistory: history.close,
    get reaction() {
      return reaction
    },
  }
}
