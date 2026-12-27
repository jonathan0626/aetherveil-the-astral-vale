// The ledger records consent and the chosen gift. Evidence comes from the
// journey itself, so visits and upgrades made before meeting a keeper count.
export const favors = {
  fox: {
    title: ['A sprig in the mist', '霧中的薄荷'],
    proof: (s) => s.places.has('falls'),
    gifts: { dew: 1, mint: 2 },
  },
  hare: {
    title: ['The first facet', '第一道切面'],
    proof: (s) => Object.values(s.progress.ranks).some((rank) => rank > 0),
    gifts: { prism: 1, elixir: 2 },
  },
  owl: {
    title: ['The silent lantern', '無聲的街燈'],
    proof: (s) => s.chimes.has('lantern'),
    gifts: { pearl: 1, dew: 2 },
  },
}
export const keepers = Object.keys(favors)
export function favorPhase(s, id) {
  if (!Object.hasOwn(favors, id) || !s.met?.includes(id)) return 'unknown'
  const record = s.favors?.[id]
  if (Object.hasOwn(favors[id].gifts, record)) return 'done'
  if (record !== 'open') return 'offer'
  return favors[id].proof(s) ? 'ready' : 'active'
}
export function completed(s) {
  return keepers.filter((id) => favorPhase(s, id) === 'done').length
}

export function readFavors(s, raw) {
  for (const id of keepers) {
    const choice = raw?.[id]
    if (!s.met?.includes(id) || typeof choice !== 'string') continue
    if (choice === 'open' || (Object.hasOwn(favors[id].gifts, choice) && favors[id].proof(s))) {
      s.favors ??= {}
      s.favors[id] = choice
    }
  }
}

export function takeFavor(s, id) {
  if (favorPhase(s, id) !== 'offer') return false
  s.favors ??= {}
  s.favors[id] = 'open'
  return true
}

// No partial delivery. A full pouch leaves both choices available for later.
export function canClaim(s, id, gift) {
  if (favorPhase(s, id) !== 'ready' || typeof gift !== 'string') return false
  const rewards = favors[id].gifts
  if (!Object.hasOwn(rewards, gift)) return false
  const count = Object.hasOwn(s.stock, gift) ? s.stock[gift] : 0
  return Number.isSafeInteger(count) && count >= 0 && count + rewards[gift] <= 99
}
export function claimFavor(s, id, gift) {
  if (!canClaim(s, id, gift)) return false
  s.stock[gift] = (s.stock[gift] ?? 0) + favors[id].gifts[gift]
  s.favors[id] = gift
  return true
}
