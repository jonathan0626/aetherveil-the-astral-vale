import { hosts, echoes } from './journey.js'
import { chartStep } from './star-watch.js'
import { falls, sunpost, mistfen, moonsail } from './valley.js'
import { items } from './treasure.js'
import { wares } from './market-trade.js'
import { itemArt } from './item-art.js'
import { voices } from './market-lines.js'
import { streetStory } from './street-stories.js'
import { replyIcon } from './talk-art.js'
import { finishedPress, pressNote, pressTarget } from './orchard-life.js'
import { pay, received } from './dawn-mail.js'
import { habitats, fieldStage } from './habitat-data.js'
import { fieldNotes } from './field-notes.js'
import { harvests, hasCutting, canBrew, brew, moonMint } from './mint-site.js'
import {
  favors, keepers, favorPhase, completed, takeFavor, claimFavor, canClaim,
} from './market-favors.js'

const $ = (id) => document.getElementById(id)
const lantern = echoes.find((e) => e.id === 'lantern')
const cast = Object.fromEntries(hosts.map((host) => [host.id, host]))

function destination(id, phase) {
  if (phase === 'active' && id !== 'hare') return id === 'fox' ? falls : lantern
  return cast[id]
}

export function marketTalk(s, { lodging, save, voice, follow, next, trade, forge, paid, leave, openStars, lookUp }) {
  const tr = (en, zh) => s.zh ? zh : en
  const replies = $('marketReplies'), words = $('words'), accept = $('accept')
  let speaker, reaction
  function close() {
    if (!speaker) return
    if (speaker.resident) {
      speaker.talking = false
      speaker.yaw = speaker.walkYaw
    }
    speaker = reaction = null
    replies.replaceChildren()
    replies.hidden = true
    accept.onclick = null
    lodging.close()
  }
  function line(text, mood = 'nod') {
    replies.replaceChildren()
    replies.hidden = false
    lodging.close()
    accept.hidden = true
    words.textContent = tr(...text)
    if (mood) {
      voice(speaker.id, mood === 'joy' ? 3 : 1)
      reaction = { mood }
    }
    words.tabIndex = -1
    words.focus({ preventScroll: true })
    $('panel').scrollTop = 0
  }
  function choice(kind, label, click, note) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.reply = kind
    const title = document.createElement('span')
    title.textContent = label
    if (kind !== 'claim' && kind !== 'brew') button.innerHTML = replyIcon(kind)
    button.append(title)
    if (note) {
      const detail = document.createElement('small')
      detail.textContent = note
      button.append(detail)
    }
    button.onclick = () => {
      if (speaker && !replies.hidden && replies.contains(button)) click()
    }
    replies.append(button)
    return button
  }
  function action(label, run) {
    accept.hidden = false
    accept.textContent = label
    accept.onclick = () => {
      if (!speaker || accept.hidden || $('greeting').hidden) return
      accept.onclick = null
      run()
    }
  }
  function back() {
    choice('back', tr('Back to conversation', '繼續交談'), () => menu(true))
  }
  function guide(id) {
    if (id === 'hare') action(tr('Open the forge', '前往強化工坊'), forge)
    else if (id === 'fox') {
      const point = s.places.has(falls.id) && !s.mintBed?.[s.night ? 'flower' : 'leaf'] ? moonMint : falls
      const label = point === moonMint
        ? tr('Find moon mint', '尋找月薄荷')
        : tr('Track Moonveil Falls', '追蹤月瀑洞窟')
      action(label, () => follow(point))
    } else {
      const point = favorPhase(s, id) === 'active' ? lantern : next()
      action(
        !point ? tr('Take leave', '道別') : tr('Track · ', '追蹤 · ') + (s.zh ? point.zh : point.en),
        () => follow(point),
      )
    }
  }
  const tally = () => {
    const n = completed(s)
    return n === keepers.length
      ? tr('Guest rate unlocked · 4 gold', '已解鎖旅店熟客價 · 4 金幣')
      : n + '/' + keepers.length + tr(' · Finish all three for half-price rooms', ' · 三件完成，旅店住宿半價')
  }
  function mark(message) {
    const status = document.createElement('small')
    status.setAttribute('role', 'status')
    status.textContent = message
    replies.append(status)
  }
  function request() {
    const { id } = speaker
    const v = voices[id], job = favors[id], phase = favorPhase(s, id)
    line(phase === 'ready' ? v.thanks : v.request, phase === 'ready' ? 'joy' : 'nod')
    if (phase === 'offer') {
      const proof = job.proof(s)
      choice('take', tr('Accept · ', '接下委託 · ') + tr(...job.title), () => {
        if (!takeFavor(s, id)) return
        const ok = save()
        request()
        if (!ok) mark(tr('Session only', '進度僅保留到本次遊戲結束'))
      }, proof ? tr('Already fulfilled · Choose a gift next', '條件已達成，可直接挑選謝禮') : tr(...v.proof))
      mark(tr('Choose one · ', '謝禮任選一份 · ') + Object.entries(job.gifts)
        .map(([key, qty]) => tr(...items[key]) + ' ×' + qty).join(' / '))
    } else if (phase === 'ready') {
      mark(tr('Choose one gift', '選一份謝禮'))
      for (const [key, qty] of Object.entries(job.gifts)) {
        const label = tr(...items[key]) + ' ×' + qty
        const room = canClaim(s, id, key)
        const button = choice('claim', label, () => {
          if (!claimFavor(s, id, key)) return request()
          const ok = paid(speaker)
          line(v.after, 'joy')
          mark(tr('Received · ', '已收下 · ') + label + (ok ? '' : tr(' · Session only', ' · 僅本次有效')))
          mark(tally())
          back()
        }, !room ? tr('Bag full', '背包空間不足') : tr(...wares.find((w) => w.id === key).description))
        button.disabled = !room
        button.dataset.gift = key
        button.insertAdjacentHTML('afterbegin', itemArt(key))
      }
    } else if (phase === 'active') {
      mark(tr('In your spellbook · ', '已記入魔法書 · ') + tr(...v.proof))
      guide(id)
    }
    back()
  }
  function menu(returning = false) {
    if (speaker.resident)
      return streetStory(speaker, s, { line, mark, back, choice, action, tr, save, follow, leave, paid, openStars, lookUp })
    const id = speaker.id, v = voices[id], phase = favorPhase(s, id)
    const greeting = id === 'fox' && hasCutting(s)
      ? v.harvest
      : phase === 'done' ? v.after : s.night ? v.night : v.day
    line(greeting, returning ? 'quiet' : 'joy')
    if (id === 'fox') {
      for (const cutting of harvests) {
        if (s.mintBed?.[cutting.id] !== 'picked') continue
        const label = tr(...items[cutting.item])
        const room = canBrew(s, cutting)
        const button = choice('brew', tr('Brew · ', '調製 · ') + label, () => {
          if (!brew(s, cutting)) return menu(true)
          const ok = paid(speaker)
          line(cutting.line, 'joy')
          mark(tr('Received · ', '已收下 · ') + label + ' ×1' + (ok ? '' : tr(' · Session only', ' · 僅本次有效')))
          back()
        }, room ? tr(...cutting.name) : tr('Bag full', '背包空間不足'))
        button.disabled = !room
        button.dataset.cutting = cutting.id
        button.insertAdjacentHTML('afterbegin', itemArt(cutting.item))
      }
    }
    if (phase !== 'done') {
      const label = {
        offer: tr('Favor', '委託'),
        active: tr('In progress', '進行中'),
        ready: tr('Collect gift', '領取謝禮'),
      }[phase]
      choice('favor', tr(...favors[id].title), request, label).dataset.stage = phase
    }
    choice('ask', tr(...v.question), () => {
      line(v.answer(s))
      if (id === 'fox') mark(tr(
        'Bring a leaf by day for tea or a night bloom for moon dew. One of each per journey.',
        '帶回白天採的葉子能泡茶，夜裡摘的花能釀月露。每趟旅程各一份。',
      ))
      back()
      guide(id)
    })
    if (id === 'owl') lodging.offer()
    else choice('shop', tr('Back to counter', '回到攤位'), trade)
  }
  function ledger(fromTitle) {
    const book = $('favorBook')
    const ranger = s.fen || s.met?.includes('reed')
    const harvest = s.harvest || s.met?.includes('bram')
    book.hidden = fromTitle || (!s.favors && !s.mail && !ranger && !harvest && !s.chart && !s.fieldwork)
    if (book.hidden) return
    const fields = habitats.filter(({ home }) => fieldStage(s, home.id) === 4).length
    book.querySelector('summary').textContent = s.fieldwork
      ? tr('Field requests ', '棲地委託 ') + fields + '/' + habitats.length +
        tr('  ·  Lamplight ', '  ·  暮燈委託 ') + completed(s) + '/' + keepers.length
      : tr('Lamplight · ', '暮燈委託 · ') + tally()
    const list = book.querySelector('div')
    list.replaceChildren()
    for (const { home } of habitats) {
      const stage = fieldStage(s, home.id)
      if (!stage) continue
      const job = fieldNotes[home.id]
      const row = document.createElement(stage === 4 ? 'div' : 'button')
      row.className = 'field-entry'
      const title = document.createElement('strong')
      title.textContent = tr(...job.title)
      const location = document.createElement('span')
      location.textContent = tr(home.en, home.zh)
      const step = document.createElement('span')
      step.textContent = stage === 4 ? tr('Completed', '已完成') : tr(...job.steps[stage - 1])
      row.append(title, location, step)
      if (stage !== 4) row.onclick = () => follow(home)
      list.append(row)
    }
    if (s.chart) {
      const done = s.chart === 'kept'
      const note = document.createElement(done ? 'div' : 'button')
      const title = document.createElement('strong')
      title.textContent = tr('A sky to follow', '星海歸途')
      note.append(title, chartStep(s))
      if (!done) note.onclick = () => follow(moonsail)
      list.append(note)
    }
    if (harvest) {
      const done = finishedPress(s)
      const note = document.createElement(done ? 'div' : 'button')
      const title = document.createElement('strong')
      title.textContent = tr('First press', '初榨之約')
      note.append(title, pressNote(s))
      if (!done) note.onclick = () => follow(pressTarget(s))
      list.append(note)
    }
    if (ranger) {
      const done = s.fen === 'kept'
      const note = document.createElement(done ? 'div' : 'button')
      const title = document.createElement('strong')
      title.textContent = tr('The reed whistle', '蘆哨與鹿鳴')
      note.append(title, done ? tr('Completed', '已完成') : s.fen === 'heard'
        ? tr('Find Reed · 05:00–22:00', '找鶴羽 · 05:00–22:00')
        : tr('Listen at Mistbell Fen', '到霧鈴澤聽鹿鳴'))
      if (!done) note.onclick = () => follow(mistfen)
      list.append(note)
    }
    if (s.mail) {
      const done = received(s)
      const letter = document.createElement(done ? 'div' : 'button')
      const title = document.createElement('strong')
      title.textContent = tr('A letter home', '一封家書')
      letter.append(title, done ? tr('Delivered', '已投遞') :
        tr('Dawnwing Post · ', '晨翼驛站 · ') + pay(s) + tr(' gold', ' 金幣'))
      if (!done) letter.onclick = () => follow(sunpost)
      list.append(letter)
    }
    if (s.fieldwork) {
      const rate = document.createElement('small')
      rate.className = 'inn-rate'
      rate.textContent = tr('Lamplight · ', '暮燈委託 · ') + tally()
      list.append(rate)
    }
    for (const id of keepers) {
      const phase = favorPhase(s, id)
      const v = voices[id]
      const done = phase === 'done'
      const text = done ? tr('Delivered', '已完成')
        : phase === 'ready' ? tr('Return for a gift', '回去領取謝禮')
        : phase === 'active' ? tr(...v.proof) : tr('Ask about a favor', '打聽委託')
      const row = document.createElement(done ? 'div' : 'button')
      const who = document.createElement('strong')
      who.textContent = tr(...v.name)
      row.append(who, text)
      if (!done) row.onclick = () => follow(destination(id, phase))
      list.append(row)
    }
  }
  return {
    open(host, dialogue) {
      speaker = host
      if (host.resident) {
        host.walkYaw = host.yaw
        host.yaw = host.facing * Math.PI / 2
        host.talking = true
        host.greeting = 0
      }
      $('speakerName').textContent = host.resident ? tr(host.en, host.zh) : tr(...voices[host.id].name)
      $('courtRole').hidden = false
      $('courtRole').textContent = tr(...(host.resident ? host.role : voices[host.id].role))
      accept.onclick = null
      dialogue.start(host.id, menu)
    },
    close, ledger,
    get speaker() { return speaker },
    get reaction() { return reaction },
  }
}
