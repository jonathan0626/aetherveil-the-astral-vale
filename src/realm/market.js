import { itemArt } from './item-art.js'
import { huntArt } from './hunt-art.js'
import { village } from './valley.js'
import { meter, price } from './progression.js'
import { stalls } from './market-stalls.js'
import { storefront, tradeSeal } from './market-art.js'
import { wares, quote, purchase, sell, isMaterial } from './market-trade.js'

export { wares, purchase }

export function nearShop(p) {
  return (
    p.onGround !== false &&
    !p.flying &&
    !p.landing &&
    Math.abs(p.y - village.y) < 4 &&
    Math.hypot(p.x - village.x, p.z - village.z) <= 12
  )
}
// All counters face the square. A landing at the central waypoint starts
// at Fennel's stall so the first purchase remains accessible.
export function stallAt(p, trackedId) {
  const dx = p.x - village.x
  const dz = p.z - village.z
  // From the square, favour the shop under the reticle. Keep a dead zone
  // around the middle pillar so resting the camera does not flicker.
  const facing = Math.sin(p.yaw)
  if (dx > -6 && facing < -0.35) {
    for (const stall of stalls) {
      const atCounter = dz - ((stall.x - dx) * Math.cos(p.yaw)) / facing
      if (Math.abs(atCounter - stall.z) < 2.95) return stall
    }
  }
  // On the shared runner both counters are equally plausible. Honour the
  // street pin here, but keep a deliberate aim or a closer booth in charge.
  if (trackedId && dx > -6 && Math.abs(dz) < 1.4) {
    const pinned = stalls.find((stall) => stall.keeper === trackedId)
    if (pinned) return pinned
  }
  let nearest = stalls[0]
  let best = Infinity
  for (const stall of stalls) {
    const d2 = (dx - stall.x) ** 2 + (dz - stall.z) ** 2
    if (d2 < best) {
      nearest = stall
      best = d2
    }
  }
  return nearest
}

export function defeatCost(progress) {
  const coins = Math.ceil(progress.coins / 10)
  const xp = Math.ceil(meter(progress.xp).earned / 20)
  progress.coins -= coins
  progress.xp -= xp
  return { coins, xp }
}

export function market(settings, { traded, inspect, talk }) {
  const $ = (id) => document.getElementById(id)
  const say = (en, zh) => (settings.zh ? zh : en)
  const gold = (n) => n.toLocaleString('en-US') + say(' gold', ' 金幣')
  const shop = $('shop')
  const counter = $('stalls')
  const modes = $('tradeModes')
  const list = $('wares')
  const keeper = $('meetFennel')
  const bag = $('marketBag')
  let current, mode, pending, planned, returnTo
  const switches = stalls.map((stall) => {
    const button = document.createElement('button')
    button.dataset.stall = stall.id
    button.setAttribute('aria-controls', 'wares')
    button.innerHTML = tradeSeal(stall.id) + '<span></span>'
    button.onclick = () => {
      if (stall !== current) visit(stall)
    }
    counter.append(button)
    return button
  })
  for (const button of modes.children) {
    button.onclick = () => {
      if (mode === button.dataset.mode) return
      mode = button.dataset.mode
      offer()
      list.scrollTop = 0
    }
  }
  keeper.onclick = () => {
    if (shop.hidden) return
    returnTo = keeper
    talk(current.keeper)
  }
  $('cancelTrade').onclick = () => {
    if (shop.hidden || !pending) return
    const { id } = pending
    offer()
    focusRow(id)
  }

  function focusRow(id) {
    const next = list.querySelector('[data-' + mode + '="' + id + '"]')
    const focus = next.disabled ? modes.querySelector('[aria-pressed=true]') : next
    focus.focus({ preventScroll: true })
    if (focus === next) next.scrollIntoView({ block: 'nearest' })
  }

  // A gem can be a consumable or a forge material. Put the relevant tab
  // within reach after the purchase, without opening another menu for them.
  function shortcut(forge) {
    bag.firstElementChild.textContent = forge
      ? say('Open forge', '強化工坊')
      : say('Open bag', '打開背包')
    bag.onclick = () => {
      if (shop.hidden) return
      returnTo = bag
      inspect(forge)
    }
  }

  function visit(stall) {
    current = stall
    shop.dataset.vendor = stall.id
    $('marketName').textContent = say('Lamplight Market', '暮燈市集')
    $('marketTitle').textContent = say(...stall.name)
    shop.querySelector('.marketSign').innerHTML = storefront(stall.id)
    counter.setAttribute('aria-label', say('Market stalls', '選擇攤位'))
    switches.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(stalls[i] === stall))
      button.lastElementChild.textContent = say(...stalls[i].label)
    })
    modes.setAttribute('aria-label', say('Trade', '交易方式'))
    modes.firstElementChild.textContent = say('Buy', '購買')
    modes.lastElementChild.textContent = say('Sell', '出售')
    keeper.lastElementChild.textContent = say(...stall.talk)
    planned = 'wand'
    offer()
    list.scrollTop = 0
  }

  function status(text, type = '') {
    $('tradeMessage').textContent = text
    $('cancelTrade').hidden = type !== 'confirm'
    $('cancelTrade').textContent = say('Cancel', '取消')
    $('tradeStatus').dataset.state = type
  }

  // Use the workshop's live price table even when a sale just changed the stock.
  function plan() {
    const link = $('forgePlan')
    link.hidden = current.id !== 'gem'
    if (link.hidden) return
    const slots = [
      ['wand', say('Wand', '魔杖')],
      ['armor', say('Armor', '護甲')],
      ['broom', say('Broom', '掃帚')],
    ].filter(([slot]) => settings.gear[slot])
    const index = Math.max(
      0,
      slots.findIndex(([slot]) => slot === planned),
    )
    const [slot, label] = slots[index]
    const progress = settings.progress
    const rank = progress.ranks[slot]
    const cost = price(rank)
    const material = (id, name) => name + ' ' + progress[id] + '/' + cost[id]
    const details = !cost
      ? say('Max level', '已滿級')
      : material('shard', say('Shards', '星砂')) +
        (cost.core ? ' · ' + material('core', say('Cores', '晶核')) : '')
    link.firstElementChild.textContent = label + ' +' + (cost ? rank + 1 : rank)
    link.lastElementChild.textContent = details
    link.disabled = slots.length < 2
    link.title = say('Owned / required · Switch equipment', '持有／需求 · 切換裝備')
    link.onclick = () => {
      planned = slots[(index + 1) % slots.length][0]
      plan()
    }
  }

  function offer(message, saved, forge = current.id === 'gem') {
    pending = null
    $('purse').textContent = gold(settings.progress.coins)
    shop.dataset.trade = mode
    for (const button of modes.children)
      button.setAttribute('aria-pressed', String(mode === button.dataset.mode))
    const tip =
      mode === 'buy'
        ? say(...current.tip)
        : say(
            'Merchants pay half the list price, rounded down.',
            '店家以原價的一半收購，單價無條件捨去。',
          )
    if (message && !saved) status(message + say(' · Session only', ' · 僅本次有效'), 'warning')
    else status(message || tip, message ? 'success' : '')
    list.replaceChildren(...current.goods.map(rowFor))
    shortcut(forge)
    plan()
  }

  // Updating a quote leaves both the quantity control and its focus intact.
  function rowFor(id) {
    const item = wares.find((w) => w.id === id)
    const label = say(...item.label)
    const buying = mode === 'buy'
    const verb = buying ? say('Buy', '購買') : say('Sell', '出售')
    const row = $('marketRow').content.firstElementChild.cloneNode(true)
    const part = (key) => row.querySelector('.' + key)
    const action = part('tradeAction')
    const less = part('less')
    const more = part('more')
    const max = part('maximum')
    row.dataset.good = id
    part('tradeArt').innerHTML = isMaterial(id) ? huntArt(id) : itemArt(id)
    part('tradeName').textContent = label
    part('tradeEffect').textContent = say(...item.description)
    less.setAttribute('aria-label', say('Remove one ', '減少一件') + label)
    more.setAttribute('aria-label', say('Add one ', '增加一件') + label)
    max.textContent = say('Max', '最大')
    max.setAttribute('aria-label', say('Maximum quantity of ', '最大數量 · ') + label)
    action.dataset[mode] = id
    let count = 1

    function refresh() {
      const q = quote(settings, id, current.id, mode, count)
      less.disabled = count <= 1
      more.disabled = max.disabled = count >= q.max
      part('quantity').textContent = count
      part('owned').textContent = say('Owned ', '持有 ') + q.owned
      part('unit').textContent = say(q.unit + ' gold each', '單價 ' + q.unit + ' 金幣')
      action.disabled = !q.ok
      const confirm = pending?.refresh === refresh
      action.classList.toggle('confirm', confirm)
      action.firstElementChild.textContent = confirm ? say('Confirm', '確認') : verb
      part('tradeTotal').textContent = q.total.toLocaleString('en-US')
      let problem = ''
      if (!q.ok) {
        problem =
          {
            short: say('Need ', '還差 ') + gold(q.total - settings.progress.coins),
            full: say('Bag full', '已滿'),
            purse: say('Purse full', '錢袋已滿'),
            stock: say('None owned', '未持有'),
          }[q.reason] || say('Unavailable', '無法交易')
        action.firstElementChild.textContent = problem
      }
      action.setAttribute(
        'aria-label',
        (confirm ? say('Confirm ', '確認') : '') +
          verb +
          ' ' +
          label +
          ' × ' +
          count +
          ' · ' +
          gold(q.total) +
          (problem ? ' · ' + problem : ''),
      )
      return q
    }
    function preview() {
      const q = refresh()
      status(
        label +
          ' × ' +
          count +
          '   ' +
          (buying ? '−' : '+') +
          gold(q.total) +
          say(' · Balance ', ' · 交易後餘額 ') +
          gold(q.balance),
        pending ? 'confirm' : 'preview',
      )
    }
    function cancelPending() {
      const previous = pending
      pending = null
      previous?.refresh()
    }
    function adjust(delta) {
      if (shop.hidden || !row.isConnected) return
      cancelPending()
      const limit = quote(settings, id, current.id, mode).max
      count = Math.max(1, Math.min(limit, count + delta))
      preview()
    }
    less.onclick = () => adjust(-1)
    more.onclick = () => adjust(1)
    max.onclick = () => adjust(Infinity)
    action.onclick = () => {
      if (shop.hidden || !row.isConnected) return
      const q = refresh()
      if (!q.ok) return offer()
      if (pending?.refresh !== refresh && (!buying || count > 1)) {
        cancelPending()
        pending = { id, refresh }
        preview()
        return
      }
      const commit = buying ? purchase : sell
      if (!commit(settings, id, current.id, count)) return offer()
      const ok = traded(mode)
      offer(
        (buying ? say('Bought ', '已購入 ') : say('Sold ', '已售出 ')) +
          label +
          ' × ' +
          count +
          ' · ' +
          (buying ? '−' : '+') +
          gold(q.total),
        ok,
        buying ? isMaterial(id) : current.id === 'gem',
      )
      focusRow(id)
    }
    refresh()
    return row
  }

  return {
    prompt: (p, trackedId) => say(...stallAt(p, trackedId).name),
    open(p, keeperId, inConversation = false) {
      mode = 'buy'
      returnTo = null
      visit(inConversation ? stalls.find((stall) => stall.keeper === keeperId) : stallAt(p, keeperId))
    },
    resume() {
      offer()
      returnTo?.focus({ preventScroll: true })
    },
  }
}
