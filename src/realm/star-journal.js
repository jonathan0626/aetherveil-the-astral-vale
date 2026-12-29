import { keepers, keeperFor } from './constellations.js'
import { landmarks, nextStar, stepSite, stepHint, lit, reward } from './star-trails.js'
import { tint, badge, plate } from './star-plates.js'
import { sigils } from './place-sigils.js'

const $ = id => document.getElementById(id)
const text = (node, value) => { node.textContent = value }
const press = (button, active) => button.setAttribute('aria-pressed', String(active))
const fraction = (k, on) => on.filter(Boolean).length + '/' + k.stops.length
const pick = (s, k) => k.stops.map(site => lit(s, site))

// A page inside the existing atlas. The dialog, input ownership, time freeze
// and native Escape behaviour all stay with that dialog.
export function starJournal(s, { showSite, lookUp, nearby, meet, expedition, guide }) {
  const root = $('starJournal'), trigger = $('openStars'), groups = $('starGroups'), steps = $('starSteps')
  const tr = (en, zh) => s.zh ? zh : en
  const name = site => tr(site.en, site.zh)
  let current

  function hide() {
    if (root.hidden) return
    root.hidden = true
    $('atlas').classList.remove('readingStars')
    trigger.setAttribute('aria-expanded', 'false')
  }
  function back() {
    if (root.hidden) return false
    hide()
    trigger.focus({ preventScroll: true })
    return true
  }
  function label(site) {
    const k = keeperFor(site)
    trigger.hidden = !k
    if (!k) return
    const progress = pick(s, k)
    trigger.style.setProperty('--tint', tint(k))
    trigger.classList.toggle('ready', !s.skies?.has(k.id) && progress.every(Boolean))
    text(trigger.querySelector('b'), tr('Star trails', '星路手札'))
    text(trigger.querySelector('span'), k.sign[+s.zh])
    text(trigger.querySelector('small'), s.skies?.has(k.id) ? '✦' : fraction(k, progress))
  }
  function pin(site) {
    showSite(site)
    $('openStars').focus({ preventScroll: true })
  }
  function read(site) {
    const spot = landmarks[site.id], destination = stepSite(s, site)
    const finished = lit(s, site)
    for (const button of steps.children) press(button, button.dataset.stop === site.id)
    const box = $('reading')
    text(box.querySelector('h4'), spot.title[+s.zh])
    text(box.querySelector('p'), stepHint(s, site))
    const target = finished ? site : destination
    const guiding = expedition.site === site
    const trace = $('starGuide')
    trace.hidden = finished || !!s.departure
    text(trace, guiding ? tr('Stop trail', '停止引路') : tr('Follow trail', '星光引路'))
    trace.onclick = () => guide(site)
    const title = tr('Show on map', '地圖定位') + ' · ' + name(target)
    text($('starPin'), target !== site ? tr('Map', '地圖') + ' · ' + name(target) : tr('Show on map', '地圖定位'))
    $('starPin').setAttribute('aria-label', title)
    $('starPin').onclick = () => pin(target)
    const gaze = $('skyLook')
    gaze.hidden = !s.skies?.has(current.id) || !nearby(site)
    text(gaze, tr('Look up', '仰望星空'))
    gaze.onclick = () => lookUp(site)
  }
  function show(k, site) {
    current = k
    const on = pick(s,k), done = s.skies?.has(k.id)
    const complete = on.every(Boolean)
    root.style.setProperty('--tint', tint(k))
    for (const button of groups.children) press(button, button.dataset.sign === k.id)
    $('starArt').innerHTML = plate(k, on)
    text($('signTitle'), k.sign[+s.zh])
    const status = done ? tr('Written in the sky', '已映上天幕') :
      complete ? tr('Riddle ready', '可解星謎') : fraction(k,on) + tr(' stars lit', ' 星已亮')
    const prize = done ? '' : '  ·  ' + reward(k) + tr(' gold', ' 金幣')
    text($('signStatus'), status + prize)
    text($('starHost'), name(k) + ' · ' + k.role[+s.zh])
    const follow = $('starMeet')
    text(follow, tr('Find ', '尋找') + name(k) + '  ·  ' + name(k.home))
    follow.classList.toggle('ready', complete && !done)
    follow.onclick = () => meet(k)
    steps.replaceChildren(...k.stops.map((stop,i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.stop = stop.id
      button.classList.toggle('lit', on[i])
      const pip = document.createElement('i')
      pip.setAttribute('aria-hidden', 'true')
      pip.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + sigils[stop.id] + '"/></svg>'
      const title = document.createElement('span')
      text(title, name(stop))
      button.append(pip, title)
      if (on[i]) {
        const star = document.createElement('b')
        star.setAttribute('aria-hidden', 'true')
        text(star, '✦')
        button.append(star)
      }
      button.setAttribute('aria-label', name(stop) + ' · ' +
        (on[i] ? tr('Lit', '已點亮') : tr('Unlit', '尚未點亮')))
      button.onclick = () => read(stop)
      return button
    }))
    read(site)
  }
  function open(site) {
    const k = keeperFor(site)
    if (!k) return
    root.hidden = false
    $('atlas').classList.add('readingStars')
    trigger.setAttribute('aria-expanded', 'true')
    text($('starBack').querySelector('span'), tr('Map', '地圖'))
    $('starBack').setAttribute('aria-label', tr('Back to map', '回到地圖'))
    text($('starHeading'), tr('Star trails', '星路手札'))
    text($('skyCount'), tr('Skies ', '星座 ') + (s.skies?.size ?? 0) + '/' + keepers.length)
    groups.setAttribute('aria-label', tr('Constellations', '選擇星座'))
    steps.setAttribute('aria-label', tr('Choose a landmark for a clue', '選擇地點查看線索'))
    groups.replaceChildren(...keepers.map((item,index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.sign = item.id
      const on = pick(s,item), done = s.skies?.has(item.id)
      button.style.setProperty('--tint', tint(item))
      button.innerHTML = badge(item)
      const count = document.createElement('small')
      text(count, done ? '✦' : fraction(item,on))
      button.append(count)
      button.title = item.sign[+s.zh] + ' · ' + (done ? tr('Complete', '完成') : fraction(item,on))
      button.setAttribute('aria-label', button.title)
      button.onclick = () => show(item, nextStar(s, item) ?? item.home)
      button.onkeydown = e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        const to = (index + (e.key === 'ArrowRight' ? 1 : -1) + keepers.length) % keepers.length
        const next = groups.children[to]
        next.focus()
        next.click()
      }
      return button
    }))
    show(k,site)
    root.scrollTop = 0
    $('starBack').focus({ preventScroll: true })
  }
  $('starBack').onclick = back
  return { open, hide, back, label }
}
