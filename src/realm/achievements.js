import { spirits } from './bond.js'
import { echoes } from './journey.js'
import { frontiers, gates, seals } from './valley.js'
import { isLoomWard, species } from './wildlife.js'

// A patrol can share a gate's loot table without sharing its identity.
const monsters = new Set([
  ...gates.flatMap(({ id }) => ['warden:' + id, 'boss:' + id]),
  ...Object.keys(species).map((id) => 'ground:' + id),
])

export function monsterId(enemy) {
  if (enemy.ground && isLoomWard(enemy)) return null
  const id = enemy.ground
    ? 'ground:' + enemy.species
    : (enemy.boss ? 'boss:' : 'warden:') + enemy.gate?.id
  return monsters.has(id) ? id : null
}

// Absence means unknown, zero means sighted. Only the combat death event
// increments the counter, even when several enemies share a species.
export function recordMonster(settings, enemy, killed = false) {
  const id = monsterId(enemy)
  if (!id) return false
  const book = (settings.bestiary ??= {})
  const count = book[id]
  if ((!killed && count !== undefined) || count === Number.MAX_SAFE_INTEGER) return false
  book[id] = (count ?? 0) + Number(killed)
  return true
}

export function readAchievements(data, victories) {
  const bestiary = {}
  if (data && !Object.hasOwn(data, 'bestiary')) {
    // A cleared gate proves one complete encounter. No patrol counts or
    // repeat kills can be inferred from old saves, gear or experience.
    for (const id of victories) {
      bestiary['warden:' + id] = 2
      bestiary['boss:' + id] = 1
    }
  } else {
    for (const id of monsters) {
      const count = data?.bestiary?.[id]
      if (Number.isSafeInteger(count) && count >= 0) bestiary[id] = count
    }
  }
  const claimed = new Set()
  if (Array.isArray(data?.claimed)) {
    for (const { id } of milestones) if (data.claimed.includes(id)) claimed.add(id)
  }
  return { bestiary, claimed }
}

// Measure permanent milestones, never a spendable balance or a transient
// encounter. Older saves can collect rewards for progress they already made.
const milestones = [
  {
    id: 'landing',
    category: 'exploration',
    title: ['First flight', '雛翼初展'],
    description: ['Open the chest at Mirrorlake Bridge.', '打開湖光長橋的寶箱。'],
    measure: (s) => Number(s.opened.has('landing')),
    goal: 1,
    reward: { shard: 1 },
  },
  {
    id: 'lanterns',
    category: 'exploration',
    title: ['Mist and lanterns', '霧中燈火'],
    description: ['Land at Lamplight and Moonveil Falls.', '在暮燈市集與月瀑洞窟落地。'],
    measure: (s) => Number(s.places.has('village')) + Number(s.places.has('falls')),
    goal: 2,
    reward: { coins: 20 },
  },
  {
    id: 'seals',
    category: 'exploration',
    title: ['Northern lights', '極光初現'],
    description: ['Awaken every seal in the valley.', '點亮山谷裡的所有星印。'],
    measure: (s) => s.found.size,
    goal: seals.length,
    reward: { core: 1 },
  },
  {
    id: 'chimes',
    category: 'exploration',
    title: ['A full chorus', '六音合鳴'],
    description: ['Recover every lost chime.', '找回所有遺落的星鈴。'],
    measure: (s) => s.chimes.size,
    goal: echoes.length,
    reward: { shard: 4 },
  },
  {
    id: 'frontiers',
    category: 'exploration',
    title: ['Beyond the ridge', '越過山隘'],
    description: ['Unlock all frontier waypoints.', '開啟所有外域傳送點。'],
    measure: (s) => frontiers.filter((f) => s.places.has(f.id)).length,
    goal: frontiers.length,
    reward: { core: 1, shard: 2 },
  },
  {
    id: 'hunt',
    category: 'battle',
    title: ['First hunt', '初次狩獵'],
    description: ['Defeat a monster.', '擊敗一隻怪獸。'],
    measure: (s) => Number(Object.values(s.bestiary).some((kills) => kills > 0)),
    goal: 1,
    reward: { coins: 10 },
  },
  {
    id: 'gate',
    category: 'battle',
    title: ['A broken siege', '破陣'],
    description: ['Clear a gate by defeating all three foes.', '擊敗首領與兩名守衛，攻下據點。'],
    measure: (s) => s.victories.size,
    goal: 1,
    reward: { shard: 2 },
  },
  {
    id: 'elites',
    category: 'battle',
    title: ['Frontier hunter', '外域獵手'],
    description: ['Defeat each type of frontier elite.', '擊敗三個外域的精英怪獸。'],
    measure: (s) => frontiers.filter((f) => s.bestiary['ground:' + f.species] > 0).length,
    goal: frontiers.length,
    reward: { core: 2 },
  },
  {
    id: 'victory',
    category: 'battle',
    title: ['Warden of the Vale', '六域守望'],
    description: ['Clear six gates in the valley.', '攻下山谷裡的六座據點。'],
    measure: (s) => s.victories.size,
    goal: 6,
    reward: { core: 3, shard: 4 },
  },
  {
    id: 'bestiary',
    category: 'battle',
    title: ['Keeper of lore', '萬獸見聞'],
    description: ['Discover twenty monsters in the bestiary.', '在圖鑑中記錄二十種怪獸。'],
    measure: (s) => Object.keys(s.bestiary).length,
    goal: 20,
    reward: { core: 2, shard: 3 },
  },
  {
    id: 'companion',
    category: 'bonds',
    title: ['A fellow traveler', '旅途有伴'],
    description: ['Befriend a spirit.', '與第一隻星伴結緣。'],
    measure: (s) => s.friends.size,
    goal: 1,
    reward: { coins: 12 },
  },
  {
    id: 'circle',
    category: 'bonds',
    title: ['Circle of friends', '群星相聚'],
    description: ['Befriend three different spirits.', '與三隻不同的星伴結緣。'],
    measure: (s) => s.friends.size,
    goal: 3,
    reward: { shard: 2 },
  },
  {
    id: 'rare',
    category: 'bonds',
    title: ['Hidden in starlight', '星光奇遇'],
    description: ['Befriend a hidden spirit.', '與一隻隱藏星伴結緣。'],
    measure: (s) => Number(spirits.some((d) => d.rare && s.friends.has(d.id))),
    goal: 1,
    reward: { core: 1 },
  },
  {
    id: 'evolution',
    category: 'bonds',
    title: ['A new form', '星芒蛻變'],
    description: ['Evolve a spirit for the first time.', '讓一隻星伴完成首次進化。'],
    measure: (s) => s.roster.evolved.size,
    goal: 1,
    reward: { shard: 3 },
  },
  {
    id: 'ascension',
    category: 'bonds',
    title: ['Written in the stars', '星宿加冕'],
    description: ['Raise a spirit to its final form.', '讓一隻星伴進化至最終形態。'],
    measure: (s) => s.roster.exalted.size,
    goal: 1,
    reward: { core: 2, shard: 2 },
  },
]

export function achievements(settings) {
  const lang = Number(settings.zh)
  return milestones.map(({ id, category, title, description, measure, goal, reward }) => {
    const value = Math.min(goal, measure(settings))
    const claimed = settings.claimed.has(id)
    return {
      id,
      category,
      title: title[lang],
      description: description[lang],
      value,
      goal,
      reward: { ...reward },
      claimed,
      ready: value === goal && !claimed,
    }
  })
}

const eligible = (s, m) => !s.claimed.has(m.id) && m.measure(s) >= m.goal
export const achievementCount = (s) => milestones.filter((m) => eligible(s, m)).length

const names = { coins: ['gold', '金幣'], shard: ['shard', '星砂'], core: ['core', '晶核'] }
export function rewardText(reward, zh) {
  return Object.entries(reward)
    .map(([key, n]) => {
      const name = names[key][Number(zh)]
      return n + ' ' + name + (!zh && n > 1 && key !== 'coins' ? 's' : '')
    })
    .join(' · ')
}

// Never silently truncate a reward. Leave it claimable after spending.
const limits = { coins: 999999, shard: 9999, core: 9999 }
function payout(settings, id) {
  const m = milestones.find((m) => m.id === id)
  if (!m || !eligible(settings, m)) return null
  const entries = Object.entries(m.reward)
  for (const [key, amount] of entries) {
    if (settings.progress[key] + amount > limits[key]) return null
  }
  return entries
}
export const canClaimAchievement = (s, id) => !!payout(s, id)

export function claimAchievement(settings, id, save) {
  const entries = payout(settings, id)
  if (!entries) return false
  // The receipt and the resources must be part of the very same slot write.
  settings.claimed.add(id)
  for (const [key, amount] of entries) settings.progress[key] += amount
  try {
    if (save() === true) return true
  } catch {
    // Storage may have become inaccessible since the last autosave.
  }
  settings.claimed.delete(id)
  for (const [key, amount] of entries) settings.progress[key] -= amount
  return false
}
