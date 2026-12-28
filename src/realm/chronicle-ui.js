import { nextThread, noteProgress, notes, tell, threadStep } from './chronicle.js'
import {
  invitation,
  chapter,
  askTopic,
  topicPrompt,
  technique,
  title,
  names,
} from './bell-scenes.js'

const $ = (id) => document.getElementById(id)
const icons = {
  bell: 'M6 17c1-2 1-4 1-7a5 5 0 0 1 10 0c0 3 0 5 1 7M4 17h16M11 20q1 2 2 0M12 2v3M10 10l2-2 2 2-2 3Z',
  stone: 'M4 17 8 7l7-3 5 11-5 5H8ZM4 17l7-3 9 1M11 14 8 7m3 7 4-10',
  star: 'm12 2 2.3 7.6L22 12l-7.7 2.4L12 22l-2.3-7.6L2 12l7.7-2.4ZM5 5l1 1m12 12 1 1m-14 0 1-1M18 6l1-1',
  rain: 'M12 2C10 7 5.5 10.5 5.5 14a6.5 6.5 0 0 0 13 0C18.5 10.5 14 7 12 2ZM9 14a3 3 0 0 0 3 3',
  quill: 'M3 21 16 8M6 18l1-7 7-7 7-1-1 7-3 3-4 1 1 2-3 2Z',
  strike: 'M5 10a7 7 0 0 1 14 0m3 3a10 10 0 0 1-20 0m10-6 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z',
  ward: 'm12 2 8 4v6q-1 6-8 10-7-4-8-10V6Zm0 5 1 3 3 1-3 1-1 4-1-4-3-1 3-1Z',
  lead: 'M12 2 22 12 12 22 2 12Zm-3 13 2-4 4-2-2 4Z',
}
const icon = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[id] + '"/></svg>'
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text })
const option = (key, label, go) => {
  const node = el('button', label)
  node.type = 'button'
  node.dataset.reply = key
  node.onclick = go
  return node
}

export function talePanel(s, actions) {
  const root = $('talePanel'),
    toggle = $('askTale'),
    words = $('taleScript'),
    list = $('taleChoices')
  const form = $('taleQuery'),
    input = $('topic'),
    help = $('taleHelp')
  const tr = (en, zh) => (s.zh ? zh : en)
  const t = (pair) => pair[+s.zh]
  let actor, phrase, current, reaction

  function invite(resident) {
    actor = resident
    toggle.hidden = !['guide', 'healer', 'archivist'].includes(actor?.id)
    if (toggle.hidden) return
    toggle.innerHTML = icon('bell')
    toggle.append(el('small', t(title)), el('span', invitation(s, actor.id)))
  }
  function close() {
    root.hidden = true
    $('greeting').hidden = false
    form.hidden = true
    input.value = ''
    help.textContent = ''
    actor = current = reaction = null
    toggle.hidden = true
  }
  function returnToGreeting() {
    if (!actor || root.hidden) return
    const npc = actor
    close()
    invite(npc)
    $('panel').scrollTop = 0
    toggle.focus({ preventScroll: true })
  }
  function save() {
    $('taleWarning').hidden = actions.save()
    $('taleWarning').textContent = tr(
      'Progress is only available in this session.',
      '目前進度只能保留到離開遊戲。',
    )
  }
  function marks() {
    const step = threadStep(s)
    const bar = $('taleMarks')
    bar.replaceChildren()
    for (let i = 1; i <= 5; i++) {
      const bead = el('i', '')
      if (i <= step) bead.className = 'lit'
      bar.append(bead)
    }
    bar.setAttribute('aria-label', tr('Story progress ', '劇情進度 ') + step + '/5')
  }
  function script(line) {
    words.replaceChildren(el('h2', t([actor.en, actor.zh])), el('p', line))
    list.replaceChildren()
    form.hidden = true
    input.value = ''
    help.textContent = ''
    $('panel').scrollTop = 0
    marks()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      words.animate(
        [
          { opacity: 0.65, transform: 'translateY(3px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 185 },
      )
  }
  function respond(which) {
    if (!actor || root.hidden || !current?.rows.some((row) => row.id === which)) return
    const id = actor.id
    if (which === 'lead') return actions.path(nextThread(s))
    if (which === 'leave') return actions.leave()
    if (which === 'puzzle') {
      current = null
      phrase = []
      return play()
    }
    if (['healer', 'archivist', 'listen', 'strike', 'ward', 'study'].includes(which)) {
      if (!tell(s, id, which)) return
      save()
      if (which === 'listen') actions.tone(id === 'archivist' ? 0 : 1)
      else if (s.chronicle.gift) actions.tone(2)
      else actions.tone(0)
      return render(
        which === 'study' ? 'studied' : which === 'strike' || which === 'ward' ? 'reward' : 'start',
      )
    }
    render(which)
  }
  function render(page) {
    current = chapter(s, actor.id, page)
    reaction = {
      mood:
        page === 'reward' || page === 'studied'
          ? 'joy'
          : page === 'memory' || (actor.id === 'guide' && !s.chronicle)
            ? 'quiet'
            : 'nod',
    }
    script(current.line)
    if (page !== 'reward' && page !== 'studied') actions.voice(actor.id, page === 'start' ? 0 : 1)
    if (page === 'reward' || page === 'studied') {
      const kind =
        page === 'reward' ? s.chronicle.ending : actor.id === 'healer' ? 'ward' : 'strike'
      const inset = document.createElement('aside')
      inset.dataset.gift = kind
      inset.innerHTML = icon(kind)
      inset.append(
        el('b', tr('Learned · ', '習得 · ') + technique(s, kind)),
        el(
          'span',
          kind === 'strike'
            ? tr('Combat 3 · A second blast after 0.8 s', '戰鬥 3 · 0.8 秒後原地再次震擊')
            : tr('Shield · A perfect block clears nearby shots', '護盾 · 精準格擋消散周圍魔彈'),
        ),
      )
      words.append(inset)
    }
    for (const row of current.rows) {
      const node = option(row.id, '', () => {
        if (list.contains(node)) respond(row.id)
      })
      node.innerHTML = icon(icons[row.id] ? row.id : row.id === 'puzzle' ? 'bell' : 'quill')
      node.append(el('span', row.label))
      if (row.detail) node.append(el('small', row.detail))
      list.append(node)
    }
    const hint = topicPrompt(s, current.rows)
    if (hint) {
      form.hidden = false
      input.placeholder = hint
      input.setAttribute('aria-label', hint)
      form.querySelector('button').textContent = tr('Ask', '詢問')
    }
    // Avoid committing an ending on repeated Enter from the previous line.
    if (current.rows.some((row) => row.detail)) words.focus({ preventScroll: true })
    else list.querySelector('button')?.focus({ preventScroll: true })
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (root.hidden || form.hidden || !current) return
    const reply = askTopic(current.rows, input.value)
    if (reply) respond(reply)
    else {
      help.textContent = input.placeholder + tr(' or tap a reply.', '，或直接點選回答。')
      input.select()
    }
  }
  function play() {
    const title = tr('Which three notes open the locket?', '試著敲出懷錶的三個音。')
    reaction = { mood: 'quiet' }
    script(title)
    const slots = el('div', '')
    slots.id = 'locket'
    const message = el('small', '')
    message.id = 'noteResult'
    message.setAttribute('role', 'status')
    function update() {
      slots.replaceChildren(
        ...notes.map((_, i) => el('span', phrase[i] ? t(names[phrase[i]]) : '◇')),
      )
    }
    function strike(key) {
      if (!actor || current || root.hidden) return
      reaction = { mood: 'nod' }
      actions.tone(notes.indexOf(key))
      phrase.push(key)
      const progress = noteProgress(phrase)
      message.textContent = ''
      if (progress === 'miss') {
        message.textContent = tr('The hands slipped back. Try again.', '指針又退回原處。再試一次。')
        phrase = []
      } else if (progress === 'heard' && tell(s, actor.id, 'answer', phrase)) {
        save()
        return render('start')
      }
      update()
    }
    update()
    words.append(slots)
    const keys = el('div', '')
    keys.id = 'toneKeys'
    for (const key of notes) {
      const btn = option(key, '', () => strike(key))
      btn.innerHTML = icon(key)
      btn.append(el('span', t(names[key])))
      keys.append(btn)
    }
    const hint = option('hint', tr('Read the two clues', '翻閱兩條線索'), () => {
      message.textContent = tr(
        'Alden · Stone, then Star. Iris · Rain at the end.',
        '奧登記下岩石與星辰，伊芮絲聽到最後一滴雨。',
      )
    })
    list.append(keys, message, hint)
    keys.firstElementChild.focus({ preventScroll: true })
  }
  $('taleBack').onclick = returnToGreeting
  toggle.onclick = () => {
    if (!actor || toggle.hidden || !root.hidden || $('greeting').hidden) return
    $('greeting').hidden = true
    root.hidden = false
    $('taleBack').textContent = t(title)
    $('taleWarning').hidden = true
    render('start')
  }
  return {
    invite,
    close,
    get reaction() {
      return reaction
    },
  }
}
