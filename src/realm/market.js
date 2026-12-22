import { itemArt } from './item-art.js'
import { huntArt } from './hunt-art.js'
import { village } from './valley.js'
import { meter } from './progression.js'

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
const isPotion = (id) => id === 'tonic' || id === 'elixir'
const inventory = (s, id) => (isPotion(id) ? s.stock : s.progress)
function check(s, item) {
  if (inventory(s, item.id)[item.id] >= (isPotion(item.id) ? 99 : 9999)) return 'full'
  return s.progress.coins < item.cost ? 'short' : 'ok'
}
export function purchase(s, id) {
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
  function render(message = '') {
    $('marketName').textContent = say('LAMPLIGHT MARKET', '暮燈市集')
    $('marketTitle').textContent = say('Wayfarer Supplies', '旅人補給所')
    $('purse').textContent = '✦ ' + gold(settings.progress.coins)
    $('tradeStatus').textContent =
      message ||
      say(
        'Defeat roaming beasts and guardians to earn gold.',
        '擊敗巡邏野獸與據點守衛就能獲得金幣。',
      )
    $('wares').replaceChildren(
      ...wares.map((item) => {
        const { id, label, cost } = item
        const row = document.createElement('div')
        const have = inventory(settings, id)[id]
        row.innerHTML =
          (isPotion(id) ? itemArt(id) : huntArt(id)) +
          '<span><strong>' +
          say(...label) +
          '</strong><small>' +
          say(...item.description) +
          '</small></span><small>' +
          say('Owned ', '持有 ') +
          have +
          '</small>'
        const buy = document.createElement('button')
        const result = check(settings, item)
        buy.dataset.buy = id
        buy.disabled = result !== 'ok'
        buy.textContent = result === 'full' ? say('Full', '已滿') : gold(cost)
        buy.setAttribute(
          'aria-label',
          say('Buy ', '購買') + say(...label) + ' · ' + buy.textContent,
        )
        buy.onclick = () => {
          if (!row.isConnected || !purchase(settings, id)) return
          const ok = onPurchase()
          render(
            say('Bought ', '已購買') +
              say(...label) +
              '  ·  −' +
              gold(cost) +
              (ok ? '' : say(' · Session only', ' · 僅本次有效')),
          )
          $('wares')
            .querySelector('[data-buy="' + id + '"]')
            .focus({ preventScroll: true })
        }
        row.append(buy)
        return row
      }),
    )
  }
  return { render }
}
