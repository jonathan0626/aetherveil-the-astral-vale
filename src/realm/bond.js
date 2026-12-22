export const plumage = [
  { id: 'tide', tint: 0x69fbe0, need: 1, en: 'Tide', zh: '潮光' },
  { id: 'sun', tint: 0xffb95c, need: 3, en: 'Ember', zh: '晨金' },
  { id: 'lilac', tint: 0xe4a1ff, need: 6, en: 'Nebula', zh: '星雲' },
]

export const spirits = [
  {
    id: 'lumen',
    zh: '流光',
    en: 'Lumen',
    kind: ['Celestial drake', '星鈴幼龍'],
    elder: ['Astral sovereign', '星冕龍王'],
    spell: ['Starfall', '星落'],
    tint: 0x69fbe0,
  },
  {
    id: 'fox',
    zh: '花梨',
    en: 'Flora',
    kind: ['Wisteria fox', '紫藤花狐'],
    elder: ['Spirit of spring', '千花靈狐'],
    spell: ['Petal storm', '花雨'],
    site: 'grove',
    tint: 0xffa6ec,
  },
  {
    id: 'owl',
    zh: '凜羽',
    en: 'Rime',
    kind: ['Snow owl', '冰晶雪鴞'],
    elder: ['Aurora sentinel', '極光聖鴞'],
    spell: ['Hoarfrost', '霜縛'],
    site: 'rift',
    tint: 0x9cdcff,
  },
  {
    id: 'ray',
    zh: '曦潮',
    en: 'Sol',
    kind: ['Dawn ray', '曦光星魟'],
    elder: ['Solar tide', '日輪天魟'],
    spell: ['Sunshield', '日輪盾'],
    site: 'abbey',
    tint: 0xffbf68,
  },

  {
    id: 'hare',
    en: 'Luna',
    zh: '月白',
    rare: true,
    kind: ['Moonveil hare', '月紗靈兔'],
    elder: ['Keeper of eclipses', '月蝕仙兔'],
    spell: ['Moonskip', '弦月步'],
    tint: 0xe2c0ff,
  },
  {
    id: 'ember',
    en: 'Cinder',
    zh: '燼羽',
    rare: true,
    kind: ['Cinder fledgling', '赤焰雛鳳'],
    elder: ['Phoenix of the dial', '日晷神凰'],
    spell: ['Last light', '殘陽焚心'],
    tint: 0xff7549,
  },
  {
    id: 'hart',
    en: 'Sylvan',
    zh: '森曜',
    rare: true,
    kind: ['Fern fawn', '星蕨幼鹿'],
    elder: ['Crowned forest hart', '翠冠聖鹿'],
    spell: ['Heartwood', '翠心祝福'],
    tint: 0x8fff9b,
  },
]
const catalogue = new Map(spirits.map((s) => [s.id, s]))
export const levels = [0, 25, 55, 95, 145]
export const evolveAt = 4
export const unlocked = (s, id) => catalogue.has(id) && !!s.friends?.has(id)
const preferred = (s, id) =>
  unlocked(s, id) ? id : (spirits.find((d) => unlocked(s, d.id))?.id ?? 'lumen')
export function readBond(raw, count, any = count > 0) {
  const known = plumage.find((d) => d.id === raw?.color && count >= d.need)
  return { color: known?.id ?? 'tide', resting: any && raw?.resting === true }
}
export function readRoster(raw, settings) {
  const xp = {},
    evolved = new Set()
  for (const { id } of spirits) {
    const n = raw?.xp?.[id]
    xp[id] =
      unlocked(settings, id) && Number.isSafeInteger(n)
        ? Math.max(0, Math.min(levels.at(-1), n))
        : 0
    if (xp[id] >= levels[evolveAt - 1] && Array.isArray(raw?.evolved) && raw.evolved.includes(id))
      evolved.add(id)
  }
  return { selected: preferred(settings, raw?.selected), xp, evolved }
}
export const activeId = (s) => s.roster?.selected ?? 'lumen'
export const awake = (s) => !s.drake?.resting && unlocked(s, activeId(s))
export const tintOf = (s, id = activeId(s)) =>
  id === 'lumen'
    ? (plumage.find((d) => d.id === s.drake?.color) ?? plumage[0]).tint
    : catalogue.get(id).tint
export const evolved = (s, id = activeId(s)) => !!s.roster?.evolved.has(id)
export const rankOf = (s, id = activeId(s)) =>
  levels.findLastIndex((n) => (s.roster?.xp[id] ?? 0) >= n) + 1
export function evolve(s, id) {
  if (!unlocked(s, id) || rankOf(s, id) < evolveAt || evolved(s, id)) return false
  s.roster.evolved.add(id)
  return true
}
export function earn(s, amount) {
  if (!s.roster || !awake(s) || !Number.isSafeInteger(amount) || amount <= 0) return
  const id = activeId(s),
    start = rankOf(s),
    prev = s.roster.xp[id]
  const next = Math.min(levels.at(-1), prev + amount)
  if (next === prev) return
  s.roster.xp[id] = next
  const level = rankOf(s)
  return {
    name: catalogue.get(id)[s.zh ? 'zh' : 'en'],
    xp: next - prev,
    level,
    up: level > start,
    ready: level > start && level === evolveAt,
  }
}
// A new friend only takes the active slot if no other friend was equipped.
export function recruit(s, id) {
  if (!catalogue.has(id) || unlocked(s, id)) return
  if (!unlocked(s, activeId(s))) s.roster.selected = id
  s.friends.add(id)
  return catalogue.get(id)
}
export function ability(s, id = activeId(s), ascended = evolved(s, id)) {
  const lv = rankOf(s, id),
    bonus = 2 * (lv - 1) + (ascended ? 6 : 0)
  if (id === 'fox') return { damage: 8 + bonus, splash: 12 + bonus, radius: ascended ? 19 : 14 }
  if (id === 'owl') return { damage: 9 + bonus, freeze: (ascended ? 1.5 : 0.9) + (lv - 1) * 0.2 }
  if (id === 'ray') return { damage: 10 + bonus, shield: (ascended ? 1.1 : 0.7) + (lv - 1) * 0.1 }
  if (id === 'hare') return { damage: 11 + bonus, roll: (ascended ? 1.05 : 0.6) + (lv - 1) * 0.075 }
  if (id === 'ember') return { damage: 10 + bonus, execute: 14 + bonus }
  if (id === 'hart')
    return { damage: 6 + bonus, heal: 6 + lv + (ascended ? 4 : 0), ward: ascended ? 2 : 1 }
  const n = s.chimes.size
  return { damage: 12 + bonus, heal: (n >= 6 ? 8 : n >= 3 ? 4 : 0) + (ascended ? 4 : 0) }
}

export function assist(battle, s) {
  if (!awake(s)) return null
  battle.charge = (battle.charge + 1) % 3
  if (battle.charge) return null
  const skill = ability(s)
  if (skill.heal && battle.hp > 0) battle.hp = Math.min(100, battle.hp + skill.heal)
  if (skill.shield) battle.sunshield = skill.shield
  if (skill.roll) battle.cooldown.roll = Math.max(0, battle.cooldown.roll - skill.roll)
  if (skill.ward) battle.cooldown.ward = Math.max(0, battle.cooldown.ward - skill.ward)
  return skill
}
