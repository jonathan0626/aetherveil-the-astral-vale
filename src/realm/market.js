import { itemArt } from './item-art.js'
import { huntArt } from './hunt-art.js'
import { village } from './valley.js'
import { meter } from './progression.js'
import { stalls } from './market-stalls.js'
import { storefront, tradeSeal } from './market-art.js'

export const wares = [
  {
    id: 'tonic',
    cost: 10,
    label: ['Healing tonic', '生命藥水'],
    description: ['Restore 50 HP', '回復 50 點生命'],
  },
  {
    id: 'elixir',
    cost: 22,
    label: ['Ember elixir', '熾焰藥水'],
    description: ['+25% damage for 25 s', '25 秒內傷害增加 25%'],
  },
  {
    id: 'shard',
    cost: 32,
    label: ['Star shard', '星砂'],
    description: ['Upgrade gear at the forge', '裝備強化的基礎素材'],
  },
  {
    id: 'core',
    cost: 115,
    label: ['Astral core', '晶核'],
    description: ['High-rank upgrades', '用於高階裝備強化'],
  },
]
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
export function stallAt(p) {
  const dx = p.x - village.x
  const dz = p.z - village.z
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

const isPotion = (id) => id === 'tonic' || id === 'elixir'
const inventory = (s, id) => (isPotion(id) ? s.stock : s.progress)
function check(s, item) {
  const stock = inventory(s, item.id)?.[item.id]
  if (!Number.isSafeInteger(stock) || stock < 0 || stock >= (isPotion(item.id) ? 99 : 9999))
    return 'full'
  if (!Number.isSafeInteger(s.progress?.coins)) return 'short'
  return s.progress.coins < item.cost ? 'short' : 'ok'
}
export function purchase(s, id, stallId) {
  if (
    stallId !== undefined &&
    !stalls.some((stall) => stall.id === stallId && stall.goods.includes(id))
  )
    return false
  const item = wares.find((w) => w.id === id)
  if (!item || check(s, item) !== 'ok') return false
  s.progress.coins -= item.cost
  inventory(s, id)[id]++
  return true
}
export function defeatCost(progress) {
  const coins = Math.ceil(progress.coins / 10)
  const xp = Math.ceil(meter(progress.xp).earned / 20)
  progress.coins -= coins
  progress.xp -= xp
  return { coins, xp }
}

export function market(settings, onPurchase) {
  const $ = (id) => document.getElementById(id)
  const say = (en, zh) => (settings.zh ? zh : en)
  const gold = (n) => n + say(' gold', ' 金幣')
  const shop = $('shop')
  const sign = document.createElement('div')
  sign.className = 'marketSign'
  sign.setAttribute('aria-hidden', 'true')
  shop.querySelector('header').prepend(sign)
  const counter = document.createElement('div')
  counter.setAttribute('role', 'group')
  counter.id = 'stalls'
  $('wares').before(counter)
  const switches = stalls.map((stall) => {
    const button = document.createElement('button')
    button.dataset.stall = stall.id
    button.setAttribute('aria-controls', 'wares')
    button.innerHTML = tradeSeal(stall.id) + '<span></span>'
    button.onclick = () => visit(stall)
    counter.append(button)
    return button
  })

  function visit(stall) {
    shop.dataset.vendor = stall.id
    shop.setAttribute('aria-labelledby', 'marketTitle')
    $('marketName').textContent = say('LAMPLIGHT MARKET', '暮燈市集')
    $('marketTitle').textContent = say(...stall.name)
    sign.innerHTML = storefront(stall.id)
    counter.setAttribute('aria-label', say('Market stalls', '選擇攤位'))
    switches.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(stalls[i] === stall))
      button.lastElementChild.textContent = say(...stalls[i].label)
    })
    offer(stall)
  }

  // Transactions replace just the item rows. Keep the illustration, tab
  // focus and scroll position intact while the player buys several items.
  function offer(stall, message = '') {
    $('purse').textContent = gold(settings.progress.coins)
    shop.classList.toggle('purchased', !!message)
    $('tradeStatus').textContent = message || say(...stall.tip)
    $('wares').replaceChildren(
      ...stall.goods.map((id) => {
        const item = wares.find((w) => w.id === id)
        const { label, cost } = item
        const row = document.createElement('div')
        const have = inventory(settings, id)[id]
        row.innerHTML =
          (isPotion(id) ? itemArt(id) : huntArt(id)) +
          '<span><strong>' +
          say(...label) +
          '</strong><small>' +
          say(...item.description) +
          '</small></span><small></small>'
        row.lastElementChild.textContent = say('Owned ', '持有 ') + have
        const buy = document.createElement('button')
        const result = check(settings, item)
        buy.dataset.buy = id
        buy.disabled = result !== 'ok'
        buy.textContent = result === 'full' ? say('Full', '已滿') : gold(cost)
        buy.setAttribute(
          'aria-label',
          say('Buy ', '購買') + say(...label) + ' · ' + buy.textContent,
        )
        if (result === 'short') {
          const gap = say('Need ', '還差 ') + gold(cost - settings.progress.coins)
          buy.title = gap
          const short = document.createElement('small')
          short.textContent = gap
          buy.append(short)
        }
        buy.onclick = () => {
          if (shop.hidden || !row.isConnected || !purchase(settings, id, stall.id)) return
          const ok = onPurchase()
          offer(
            stall,
            say('Bought ', '已購買') +
              say(...label) +
              '  ·  −' +
              gold(cost) +
              (ok ? '' : say(' · Session only', ' · 僅本次有效')),
          )
          const next = $('wares').querySelector('[data-buy="' + id + '"]')
          const focus = next.disabled ? counter.querySelector('[aria-pressed=true]') : next
          focus.focus({ preventScroll: true })
        }
        row.append(buy)
        return row
      }),
    )
  }

  return {
    prompt: (p) => say(...stallAt(p).name),
    open: (p) => visit(stallAt(p)),
  }
}
