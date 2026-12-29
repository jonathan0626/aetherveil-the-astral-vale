import { gates } from './valley.js'
import { bonuses } from './treasure.js'

export const maxLevel = 20
export const maxForge = 5
export const luckLimit = 5
export const odds = { crest: 4, bossCrest: 24, shard: 65, core: 55 }
export const regions = [...gates].sort((a, b) => a.rank - b.rank)
export const crests = {
  mirror: { defense: 12 },
  briar: { defense: 8, flight: 10 },
  ember: { attack: 16 },
  frost: { attack: 8, defense: 7 },
  crown: { attack: 10, flight: 10 },
  storm: { flight: 23 },
  gale: { defense: 5, attack: 6, flight: 8 },
}
export const forge = {
  wand: { stat: 'attack', step: 4 },
  armor: { stat: 'defense', step: 2 },
  broom: { stat: 'flight', step: 3 },
}
export function price(rank) {
  return rank >= maxForge ? null : { shard: (rank + 1) * 2, core: Math.max(0, rank - 1) }
}
// Only total experience is saved. Thresholds start at 80 XP, then increase by 20.
const thresholds = Array.from({ length: maxLevel }, (_, i) => 80 * i + 10 * i * (i - 1))
const cap = thresholds.at(-1)
export function levelOf(xp) {
  const upper = thresholds.findIndex((n) => n > xp)
  return upper < 0 ? maxLevel : upper
}
export function meter(xp) {
  const level = levelOf(xp),
    start = thresholds[level - 1]
  return { level, earned: xp - start, needed: level === maxLevel ? 0 : thresholds[level] - start }
}
function integer(n, ceiling) {
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, ceiling) : 0
}
export function readProgress(raw) {
  const owned = regions
    .filter((g) => Array.isArray(raw?.owned) && raw.owned.includes(g.id))
    .map((g) => g.id)
  const misses = {},
    ranks = {}
  for (const g of regions)
    misses[g.id] = owned.includes(g.id) ? 0 : integer(raw?.misses?.[g.id], luckLimit - 1)
  for (const slot of Object.keys(forge)) ranks[slot] = integer(raw?.ranks?.[slot], maxForge)
  return {
    xp: integer(raw?.xp, cap),
    coins: integer(raw?.coins, 999999),
    shard: integer(raw?.shard, 9999),
    core: integer(raw?.core, 9999),
    owned,
    crest: owned.includes(raw?.crest) ? raw.crest : null,
    misses,
    ranks,
  }
}
export function setCrest(progress, id) {
  if (id !== null && !progress.owned.includes(id)) return false
  progress.crest = id
  return true
}
export function enhance(progress, slot) {
  if (!Object.hasOwn(forge, slot)) return false
  const cost = price(progress.ranks[slot])
  if (!cost || progress.shard < cost.shard || progress.core < cost.core) return false
  progress.shard -= cost.shard
  progress.core -= cost.core
  progress.ranks[slot]++
  return true
}
export function stats({ gear, progress }) {
  const earned = progress ? levelOf(progress.xp) - 1 : 0
  const crest = crests[progress?.crest]
  const ranks = progress?.ranks
  return {
    attack:
      (gear?.wand === 'moon' ? bonuses.wand : 0) +
      earned +
      (ranks?.wand || 0) * forge.wand.step +
      (crest?.attack || 0),
    defense:
      (gear?.armor === 'aegis' ? bonuses.armor : gear?.armor === 'vest' ? bonuses.vest : 0) +
      Math.floor(earned / 2) +
      (ranks?.armor || 0) * forge.armor.step +
      (crest?.defense || 0),
    flight:
      (gear?.broom === 'phoenix' ? bonuses.broom : 0) +
      (ranks?.broom || 0) * forge.broom.step +
      (crest?.flight || 0),
  }
}
// Roll materials and equipment independently. An owned crest rolls over
// into a core. Bad-luck protection is tracked per region across sessions.
export function award({ progress: s }, enemy, random = Math.random) {
  const {
    boss,
    gate: { id, rank },
  } = enemy
  const level = levelOf(s.xp)
  const elite = enemy.kind?.elite
  const base = 18 + (rank - 1) * 4
  const xp = Math.min(cap - s.xp, boss ? 52 + (rank - 1) * 14 : elite ? base * 1.5 : base)
  s.xp += xp
  const coins = Math.min(999999 - s.coins, boss ? 52 + rank * 12 : 8 + rank * 3 + (elite ? 10 : 0))
  s.coins += coins
  const won = levelOf(s.xp)
  const shard = Math.min(9999 - s.shard, boss ? 2 : elite ? 1 : Number(random() * 100 < odds.shard))
  let core = Number(boss && random() * 100 < odds.core)
  let crest = null
  const drop = random() * 100 < (boss ? odds.bossCrest : odds.crest)
  if (s.owned.includes(id)) {
    if (drop) core++
  } else if (drop || (boss && ++s.misses[id] >= luckLimit)) {
    s.misses[id] = 0
    s.owned.push(id)
    crest = id
  }
  core = Math.min(9999 - s.core, core)
  s.shard += shard
  s.core += core
  return { xp, coins, level: won, levelUp: won > level, shard, core, crest, boss, id }
}
