import { landscape } from './talk-art.js'
import { keepers } from './constellations.js'
import { habitats } from './habitat-data.js'
import { dial, readHour } from './daylight.js'
import { village, mistfen, orchard, moonsail, sunpost, cloudloom } from './valley.js'

const $ = (id) => document.getElementById(id)
const rows =
  '#marketReplies button, #hallOptions button, #askTale, #taleChoices button, #innRest, #accept'
const choices = '#marketReplies button, #hallRoutes button, #taleChoices button, #askTale'
const numbered = '#marketReplies button, #taleChoices button[data-reply]'
const districts = {
  luma: moonsail, reed: mistfen, bram: orchard, lark: sunpost, iri: cloudloom, kestrel: cloudloom,
}
for (const { home, wardens } of habitats) for (const id of wardens) districts[id] = home
for (const keeper of keepers) districts[keeper.id] = keeper.home

// Keep a short in-memory transcript of this visit only. Observe the two
// dialogue text nodes while open. Never store free-form text from #topic.
export function talkHistory(settings) {
  const root = $('story'),
    recall = $('recall'),
    log = $('talkHistory'),
    list = log.querySelector('ol')
  const tr = (en, zh) => (settings.zh ? zh : en)
  let prior, shown, scroll
  function append(who, text) {
    if (
      !text ||
      (list.lastElementChild?.lastElementChild.textContent === text &&
        list.lastElementChild.dataset.who === who)
    )
      return
    const item = document.createElement('li')
    item.dataset.who = who
    const title = document.createElement('small'),
      message = document.createElement('span')
    title.textContent = who === 'you' ? tr('You', '你') : $('speakerName').textContent
    message.textContent = text
    item.append(title, message)
    list.append(item)
    if (list.childElementCount > 36) list.firstChild.remove()
  }
  function record() {
    const text = $('talePanel').hidden ? $('words') : $('taleScript').querySelector('p')
    if (text && !text.hidden) append('speaker', text.textContent)
  }
  const observer = new MutationObserver(record)
  // Assign shortcuts once as a menu changes. The disabled rows keep
  // their place so collecting a reward cannot renumber its neighbour.
  const shortcuts = new MutationObserver(() => {
    for (const box of [$('marketReplies'), $('taleChoices')]) {
      let n = 1
      for (const b of box.querySelectorAll('button[data-reply]')) {
        if (n > 9) break
        b.dataset.shortcut = String(n)
        b.setAttribute('aria-keyshortcuts', String(n++))
      }
    }
  })
  root.addEventListener(
    'click',
    (e) => {
      if (recall.hidden || !log.hidden) return
      const button = e.target.closest(choices)
      if (!button || button.disabled || button.dataset.reply === 'back') return
      append('you', (button.querySelector('span') || button).textContent)
    },
    true,
  )
  function open() {
    if (recall.hidden || !log.hidden) return
    shown = $('greeting').hidden ? $('talePanel') : $('greeting')
    scroll = $('panel').scrollTop
    prior = shown.contains(document.activeElement) ? document.activeElement : null
    shown.hidden = true
    log.hidden = false
    recall.setAttribute('aria-expanded', 'true')
    $('panel').scrollTop = 0
    list.scrollTop = list.scrollHeight
    $('historyBack').focus({ preventScroll: true })
  }
  function close() {
    if (log.hidden) return false
    log.hidden = true
    recall.setAttribute('aria-expanded', 'false')
    shown.hidden = false
    $('panel').scrollTop = scroll
    const target =
      prior || (shown === $('greeting') && !$('exchange').hidden ? $('nextLine') : recall)
    target.focus({ preventScroll: true })
    prior = shown = null
    return true
  }
  $('historyBack').onclick = close
  recall.onclick = () => (log.hidden ? open() : close())
  function keys(e) {
    if (
      e.target.matches('input, textarea, select') ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.isComposing
    )
      return true
    if (e.code === 'KeyH' && !recall.hidden) {
      e.preventDefault()
      if (!e.repeat) recall.click()
      return true
    }
    if (!log.hidden) return true
    if (/^(Digit|Numpad)[1-9]$/.test(e.code) && !e.shiftKey && $('exchange').hidden) {
      const number = e.code.at(-1)
      const button = [...root.querySelectorAll(numbered)].find(
        (b) => b.dataset.shortcut === number && !b.disabled && b.getClientRects().length,
      )
      if (button) {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) button.click()
        return true
      }
    }
    if (e.target.closest('#talkTools') && (e.code === 'Space' || e.key === 'Enter')) return true
    if (!['ArrowUp', 'ArrowDown'].includes(e.code) || !$('exchange').hidden) return false
    const buttons = [...root.querySelectorAll(rows)].filter(
      (b) => !b.disabled && b.getClientRects().length,
    )
    if (!buttons.length) return false
    e.preventDefault()
    const index = buttons.indexOf(e.target)
    const i =
      e.code === 'ArrowDown'
        ? (index + 1) % buttons.length
        : (index <= 0 ? buttons.length : index) - 1
    buttons[i].focus({ preventScroll: true })
    buttons[i].scrollIntoView({ block: 'nearest' })
    return true
  }
  return {
    close,
    keys,
    start(id, person) {
      const sky = $('talkSky')
      sky.innerHTML = landscape(id, settings.night)
      sky.classList.toggle('night', !!settings.night)
      recall.hidden = !person
      const place = $('talkPlace')
      place.hidden = !person
      if (!person) return
      const site = districts[id] || village
      place.querySelector('span').textContent = ['guide', 'healer', 'archivist'].includes(id)
        ? tr('Starclock Hall', '星鐘大殿')
        : tr(site.en, site.zh)
      place.querySelector('time').textContent = dial(readHour(settings))
      for (const el of [$('marketReplies'), $('taleChoices')])
        shortcuts.observe(el, { childList: true })
      recall.title = $('historyTitle').textContent = tr('Conversation log', '對話回顧')
      recall.setAttribute('aria-label', recall.title)
      $('historyBack').textContent = tr('Resume conversation', '回到對話')
      for (const el of [$('words'), $('taleScript')])
        observer.observe(el, { childList: true, subtree: true, characterData: true })
    },
    clear() {
      observer.disconnect()
      shortcuts.disconnect()
      list.replaceChildren()
      log.hidden = recall.hidden = true
      recall.setAttribute('aria-expanded', 'false')
      $('greeting').hidden = false
      prior = shown = null
    },
  }
}
