import { stalls } from './market-stalls.js'
import { bonuses, items } from './treasure.js'

export const wares = [
  {
    id: 'tonic',
    cost: 10,
    label: items.tonic,
    description: [`Restore ${bonuses.tonic} HP`, `回復 ${bonuses.tonic} 點生命`],
  },
  {
    id: 'elixir',
    cost: 22,
    label: items.elixir,
    description: [
      `+${bonuses.elixir}% damage for ${bonuses.duration} s`,
      `${bonuses.duration} 秒內傷害增加 ${bonuses.elixir}%`,
    ],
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

// Match readPack and readProgress so a saved trade survives loading without
// clipping either side of the exchange.
const purseLimit = 999999
const batchLimit = 99
export const isPotion = (id) => id === 'tonic' || id === 'elixir'
const inventory = (s, id) => (isPotion(id) ? s?.stock : s?.progress)
const within = (n, limit) => Number.isSafeInteger(n) && n >= 0 && n <= limit

export function quote(s, id, stallId, mode = 'buy', quantity = 1) {
  const item = wares.find((w) => w.id === id)
  const coins = s?.progress?.coins
  const capacity = isPotion(id) ? 99 : 9999
  const owned = item && inventory(s, id)?.[id]
  if (
    !item ||
    (mode !== 'buy' && mode !== 'sell') ||
    (stallId !== undefined && !stalls.some((v) => v.id === stallId && v.goods.includes(id))) ||
    !within(coins, purseLimit) ||
    !within(owned, capacity)
  ) {
    return { unit: 0, owned: 0, max: 0, total: 0, balance: 0, ok: false, reason: 'invalid' }
  }

  const buying = mode === 'buy'
  // Round each item down so selling a stack or singles always pays the same.
  const unit = buying ? item.cost : Math.floor(item.cost / 2)
  const space = buying ? capacity - owned : owned
  const funds = Math.floor((buying ? coins : purseLimit - coins) / unit)
  const max = Math.min(batchLimit, space, funds)
  let reason = 'ok'
  if (!within(quantity, batchLimit) || quantity === 0) reason = 'quantity'
  else if (quantity > space) reason = buying ? 'full' : 'stock'
  else if (quantity > funds) reason = buying ? 'short' : 'purse'
  const ok = reason === 'ok'
  const total = reason === 'quantity' ? 0 : quantity * unit
  const balance = ok ? coins + (buying ? -total : total) : coins
  return { unit, owned, max, total, balance, ok, reason }
}

// Requote against live inventory. A stale request must never become a partial
// trade if a previous click spent the coins or sold the last item.
function trade(s, id, stallId, mode, quantity) {
  const { ok, owned, balance } = quote(s, id, stallId, mode, quantity)
  if (!ok) return false
  inventory(s, id)[id] = owned + (mode === 'buy' ? quantity : -quantity)
  s.progress.coins = balance
  return true
}

export function purchase(s, id, stallId, quantity = 1) {
  return trade(s, id, stallId, 'buy', quantity)
}

export function sell(s, id, stallId, quantity = 1) {
  return trade(s, id, stallId, 'sell', quantity)
}
