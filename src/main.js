import { createView } from './view/scene.js'
import { courses, createFlight, medal } from './flight/index.js'
import { controls } from './input.js'
import { createAudio } from './audio.js'
import { pilotData, pilotKey, clock } from './pilot.js'
import { qualities } from './view/pacing.js'
import { messages } from './text.js'
import { huntKey, starCount, starHunt } from './flight/hunt.js'
import { huntMap } from './view/hunt-map.js'

const $ = (id) => document.getElementById(id)
const write = (el, text) => {
  if (el.textContent !== text) el.textContent = text
}
const set = (id, text) => write($(id), text)
function icon(id, symbol) {
  $(id)
    .querySelector('use')
    .setAttribute('href', '#i-' + symbol)
}
function label(el, text) {
  el.title = text
  el.setAttribute('aria-label', text)
}
let storage
try {
  storage = localStorage
} catch {}
const data = pilotData(storage, navigator.language.startsWith('zh') ? 'zh' : 'en')
const hunt = starHunt(storage)
let msg = messages[data.lang],
  view,
  flight,
  round,
  reference,
  choice = 0,
  mode = 'loading',
  started = false,
  tipUntil = 0
const audio = createAudio(),
  modal = $('modal')
const touch = matchMedia('(pointer:coarse)')
const active = () => mode === 'fly'
const input = controls(active, action)
const press = (id, fn) =>
  $(id).addEventListener('click', () => {
    audio.unlock()
    fn()
  })
const speedBar = document.querySelector('#charge>div>div'),
  timer = $('timer').querySelector('span')
function phase(value) {
  mode = value
  document.body.dataset.view = value
  const front = value === 'home' || value === 'help'
  $('home').hidden = $('utils').hidden = !front
  $('play').hidden = front
  if (!active()) input.clear()
}
function select(delta = 0) {
  choice = (choice + delta + courses.length) % courses.length
  const c = courses[choice],
    best = data.best[c.id]
  set(
    'course-info',
    msg.race +
      ' 0' +
      (choice + 1) +
      '  ·  ' +
      msg.levels[choice] +
      '  ·  ' +
      c.rings.length +
      ' ' +
      msg.rings,
  )
  set('course-name', msg[c.id])
  set(
    'best',
    best
      ? msg.best + '  ' + clock(best) + '  ·  ' + msg[medal(c.id, best)]
      : msg.target + '  ' + c.gold + msg.s,
  )
  const found = hunt.read().found.length
  $('free').classList.toggle('checkpoint', !!found)
  set('free-label', found ? msg.huntResume : msg.free)
  set('explored', found ? found + '/' + starCount : data.explored ? '✦' : '')
  if (delta) audio.cue('choose')
}
function language() {
  msg = messages[data.lang]
  document.documentElement.lang = data.lang === 'zh' ? 'zh-Hant' : 'en'
  set('lang', data.lang === 'zh' ? 'EN' : '中')
  document.querySelectorAll('[data-key]').forEach((b) => label(b, msg[b.dataset.key]))
  document.querySelectorAll('[data-t]').forEach((el) => write(el, msg[el.dataset.t]))
  select()
  toggles()
}
function toggles() {
  audio.setEnabled(data.sound)
  icon('sound', data.sound ? 'volume' : 'mute')
  icon('theme', data.night ? 'sun' : 'moon')
  $('sound').setAttribute('aria-pressed', String(data.sound))
  $('theme').setAttribute('aria-pressed', String(data.night))
}
function home() {
  modal.close()
  flight = null
  audio.pause(false)
  audio.update(0, false)
  phase('home')
  select()
  view.reset()
  view.draw(null, 0)
}
function launch(id) {
  modal.close()
  input.clear()
  document.activeElement?.blur()
  data.refresh()
  const progress = id === 'free' ? hunt.read() : null
  round = progress?.round
  flight = createFlight(id, progress?.found)
  // Keep a stable comparison for this entire attempt, even if another tab finishes.
  reference = data.splits[id]
  started = false
  tipUntil = 0
  delete $('tip').dataset.pace
  phase('fly')
  view.reset()
  const race = !!flight.course

  document.querySelector('.stat-icon use').setAttribute('href', race ? '#i-flag' : '#i-star')
  set('route-label', msg[id])
  $('timer').hidden = !race
  set(
    'keys',
    'WASD ' +
      msg.keys +
      '   ·   Q / E ' +
      msg.alt +
      '   ·   Shift ' +
      msg.boostName +
      '   ·   ' +
      msg.space +
      ' ' +
      (race ? msg.rollName : msg.land) +
      '   ·   Esc ' +
      msg.pause,
  )
  last = performance.now()
  audio.pause(false)
  audio.cue('go')
  hud()
  view.draw(flight?.pose(), 0)
}
function tip(text, pace = '') {
  $('tip').dataset.pace = pace
  tipUntil = flight.elapsed + 1.25
  set('tip', text)
}
function hud() {
  const f = flight
  set(
    'progress',
    f.index +
      ' / ' +
      (f.course?.rings.length ?? f.stars.length) +
      ' ' +
      (f.course ? msg.rings : msg.stars),
  )
  if (f.course) write(timer, clock(f.elapsed))
  speedBar.style.transform = 'scaleX(' + f.energy + ')'
  speedBar.style.background = f.exhausted ? '#ff9873' : ''
  const code = f.course ? 'trick' : f.landed ? 'takeoff' : 'land'
  if ($('action').dataset.mode !== code || $('action').title !== msg[code]) {
    $('action').dataset.mode = code
    icon('action', f.course ? 'orbit' : f.landed ? 'up' : 'pin')
    label($('action'), msg[code])
  }
  const disabled = !!((f.course && !started) || f.trickCooldown > 0 || f.transition)
  if ($('action').disabled !== disabled) $('action').disabled = disabled
  if (f.elapsed >= tipUntil) {
    const hint = touch.matches ? msg.drag : msg.gamepad
    set(
      'tip',
      !started
        ? f.course
          ? hint + ' · ' + msg.begin
          : hint + ' · ' + msg.find
        : f.landed && !f.transition
          ? msg.landed
          : '',
    )
  }
}
function action() {
  if (!active()) return
  if (!started && flight.course) return
  const event = flight.action()
  if (!event) return
  started = true
  audio.cue(event)
  if (event === 'trick') {
    view.roll()
    tip(msg.rollHint)
  } else tip(msg[event])
  hud()
}
function qualityControl() {
  const picker = document.createElement('fieldset')
  picker.className = 'quality'
  const title = document.createElement('legend')
  title.textContent = msg.quality
  picker.append(title)
  for (const value of qualities) {
    const button = document.createElement('button')
    button.dataset.quality = value
    button.textContent = msg[value]
    button.setAttribute('aria-pressed', String(data.quality === value))
    button.onclick = () => {
      if (value === data.quality) return
      data.quality = value
      data.save()
      for (const opt of picker.querySelectorAll('button')) {
        opt.setAttribute('aria-pressed', String(opt === button))
      }
      view.setQuality(value)
      view.draw(flight?.pose(), 0)
    }
    picker.append(button)
  }
  return picker
}
function dialog(state, title, symbol, content, items) {
  phase(state)
  icon('badge', symbol)
  set('modal-title', title)
  // Only local translation strings and formatted game statistics enter the dialog.
  $('details').innerHTML = content
  $('buttons').replaceChildren(
    ...items.map(([key, fn], i) => {
      const b = document.createElement('button')
      b.textContent = msg[key]
      b.id = 'dialog-' + key
      b.onclick = () => {
        audio.unlock()
        fn()
      }
      if (!i) b.className = 'primary'
      return b
    }),
  )
  if (state === 'pause') {
    const group = document.createElement('div')
    group.className = 'switches'
    for (const id of ['sound', 'theme']) {
      const b = $(id).cloneNode(true)
      b.removeAttribute('id')
      group.append(b)
      b.onclick = () => {
        audio.unlock()
        if (id === 'sound') changeSound()
        else {
          changeTheme()
          view.draw(flight?.pose(), 0)
        }
        b.querySelector('use').setAttribute('href', $(id).querySelector('use').getAttribute('href'))
        b.setAttribute('aria-pressed', $(id).getAttribute('aria-pressed'))
      }
    }
    $('details').append(qualityControl(), group)
  }
  if (!modal.open) modal.showModal()
  $('buttons').firstChild.focus()
}
function help() {
  dialog(
    'help',
    msg.guide,
    'wind',
    '<p><strong>' +
      msg.story +
      '</strong></p><p>' +
      msg.timing +
      '</p><dl>' +
      [
        [msg.steer, touch.matches ? msg.drag : msg.gamepad],
        [msg.boostName, msg.hold + ' ' + (touch.matches ? 'ϟ' : 'Shift')],
        [msg.alt, touch.matches ? '↑ / ↓' : 'Q / E'],
        [msg.action, touch.matches ? '⟳ / ↧' : msg.space],
        [msg.pause, touch.matches ? 'Ⅱ' : 'Esc'],
      ]
        .map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>')
        .join('') +
      '</dl><p>' +
      msg.goal +
      '</p>',
    [['go', home]],
  )
}
function resume() {
  modal.close()
  phase('fly')
  audio.pause(false)
  document.activeElement?.blur()
  last = performance.now()
}
function pause() {
  if (!active()) return
  audio.pause(true)
  pauseMenu()
}
function showMap() {
  dialog('map', msg.map, 'star', '', [['back', pauseMenu]])
  $('details').append(huntMap(flight, data.lang))
}
function restart() {
  if (flight.course || !flight.index || !flight.target) return launch(flight.id)
  dialog('reset-hunt', msg.resetHunt, 'star', '<p>' + msg.discard + '</p>', [
    ['back', pauseMenu],
    ['repeat', () => {
      hunt.restart(round)
      launch('free')
    }],
  ])
}
function pauseMenu() {
  let description = msg.timing
  const options = [['resume', resume]]
  if (!flight.course) {
    options.push(['map', showMap])
    description = msg.goal
    if (flight.target) {
      if (hunt.read().round !== round) description = msg.changed
      else if (hunt.temporary) description = msg.temporary
      else if (flight.index) description = msg.autosave
    }
  }
  options.push(['repeat', restart], ['return', home])
  dialog(
    'pause',
    msg.paused,
    'pause',
    '<p>' +
      msg[flight.id] +
      (flight.course ? ' · ' + clock(flight.elapsed) : ' · ' + flight.index + ' / ' + starCount) +
      '</p><p>' +
      description +
      '</p>',
    options,
  )
}
function gapText(delta) {
  if (delta === 0) return msg.level
  const time = (Math.abs(delta) / 100).toFixed(2) + msg.s
  return msg.gap(delta < 0, time)
}
function pace(delta) {
  return delta === 0 ? 'even' : delta < 0 ? 'ahead' : 'behind'
}
function ringTimes(times) {
  const details = document.createElement('details')
  details.className = 'splits'
  const summary = document.createElement('summary')
  summary.textContent = reference ? msg.comparison : msg.ringTimes
  const table = document.createElement('table')
  const headings = [msg.ring, msg.elapsed, reference ? msg.vsBest : msg.segment]
  const head = table.createTHead().insertRow()
  for (const label of headings) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.textContent = label
    head.append(th)
  }
  const body = table.createTBody()
  times.forEach((t, i) => {
    const row = body.insertRow()
    row.insertCell().textContent = String(i + 1).padStart(2, '0')
    row.insertCell().textContent = clock(t / 100)
    const change = row.insertCell()
    if (reference) {
      const delta = t - reference[i]
      change.dataset.pace = pace(delta)
      change.textContent =
        (delta < 0 ? '−' : delta > 0 ? '+' : '') + (Math.abs(delta) / 100).toFixed(2) + msg.s
    } else {
      change.textContent = ((t - (times[i - 1] ?? 0)) / 100).toFixed(2) + msg.s
    }
  })
  details.append(summary, table)
  $('details').append(details)
}
function finish() {
  const { id, elapsed, course } = flight
  audio.update(0, false)
  audio.cue('finish')
  if (!course) {
    data.explored = true
    data.save()
    dialog('found', msg.all, 'star', '<p>' + starCount + ' / ' + starCount + ' · ' + msg.free + '</p>', [
      ['done', resume],
      ['return', home],
    ])
    return
  }
  const record = data.record(id, elapsed, flight.splits)
  const body =
    '<strong>' +
    msg[id] +
    ' · ' +
    msg[medal(id, elapsed)] +
    '</strong><div class="result">' +
    clock(elapsed) +
    '</div><p>' +
    (record ? msg.record : msg.best + ' · ' + clock(data.best[id])) +
    '</p><p>' +
    msg.gold +
    ' ≤ ' +
    course.gold +
    msg.s +
    '　' +
    msg.silver +
    ' ≤ ' +
    course.silver +
    msg.s +
    '</p>'
  const actions = [
    ['retry', () => launch(id)],
    ['return', home],
  ]
  if (choice + 1 < courses.length) actions.unshift(['continue', () => launch(courses[++choice].id)])
  dialog('finish', msg.finished, 'trophy', body, actions)
  ringTimes(flight.splits)
}
function changeSound() {
  data.sound = !data.sound
  toggles()
  audio.cue('choose')
  data.save()
}
function changeTheme() {
  data.night = !data.night
  view.lightMode(data.night)
  toggles()
  audio.cue('choose')
  data.save()
}
press('prev', () => select(-1))
press('next', () => select(1))
press('sound', changeSound)
press('theme', changeTheme)
press('lang', () => {
  data.lang = data.lang === 'zh' ? 'en' : 'zh'
  language()
  data.save()
})
press('help', help)
press('start', () => launch(courses[choice].id))
press('free', () => launch('free'))
press('pause', pause)
press('action', () => {
  action()
  $('action').blur()
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (mode === 'map' || mode === 'reset-hunt') pauseMenu()
  else if (mode === 'pause' || mode === 'found') resume()
  else home()
})
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.altKey || e.ctrlKey || modal.open) return
  if (mode === 'home') {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      select(e.key === 'ArrowLeft' ? -1 : 1)
    }
    if (e.key === 'Enter' && !document.activeElement?.matches('button')) {
      $('start').click()
    }
  } else if (active() && (e.key === 'Escape' || e.code === 'KeyP')) {
    e.preventDefault()
    pause()
  }
})
window.addEventListener('storage', (event) => {
  if (event.key !== pilotKey && event.key !== huntKey && event.key !== null) return
  data.refresh()
  if (mode === 'home') select()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('blur', pause)

let last = 0
function draw(now) {
  const dt = Math.max(0, (now - last) / 1000)
  if ((mode === 'home' && dt < 1 / 32) || document.hidden) {
    requestAnimationFrame(draw)
    return
  }
  last = now
  if (active()) {
    const keys = input.axes()
    if (Math.abs(keys.x) + Math.abs(keys.z) + Math.abs(keys.vertical) > 0.04) started = true
    const events = started ? flight.step(dt, keys) : []
    // One checkpoint per pickup frame, even if several ticks ran together.
    if (events.includes('star')) {
      const merged = hunt.collect(round, flight.stars)
      if (merged && merged.length > flight.index) flight.includeStars(merged)
    }
    for (const event of events) {
      if (event === 'ring' || event === 'star') {
        audio.cue(event, flight.index)
        view.burst(flight)
        if (event === 'ring' && reference && !flight.done) {
          const delta = flight.splits.at(-1) - reference[flight.index - 1]
          tip(msg.gate(flight.index) + ' · ' + gapText(delta), pace(delta))
        }
      }
    }
    hud()
    audio.update(flight.speed, flight.boosting)
    view.draw(flight.pose(), dt)
    if (flight.done || (events.includes('star') && !flight.target)) finish()
  } else if (mode === 'home') view.draw(null, Math.min(dt, 0.08))
  requestAnimationFrame(draw)
}
function error() {
  modal.close()
  phase('loading')
  $('play').hidden = true
  $('loading').hidden = false
  set('status', msg.error)
  $('reload').hidden = false
  set('reload', msg.reset)
  $('reload').onclick = () => location.reload()
}
language()
try {
  view = createView($('scene'), data.night, data.quality)
  // WebGL resizes clear the drawing buffer. Redraw even when simulation is suspended.
  window.addEventListener('resize', () => {
    if (['pause', 'map', 'reset-hunt', 'finish', 'found', 'help'].includes(mode)) {
      view.draw(flight?.pose(), 0)
    }
  })
  $('scene').addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    audio.pause(true)
    error()
  })
  home()
  $('loading').hidden = true
  requestAnimationFrame(draw)
} catch (err) {
  console.error(err)
  error()
}
