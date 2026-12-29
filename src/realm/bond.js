export const plumage = [
  { id: 'tide', tint: 0x69fbe0, need: 1, en: 'Tide', zh: '潮光' },
  { id: 'sun', tint: 0xffb95c, need: 3, en: 'Ember', zh: '晨金' },
  { id: 'lilac', tint: 0xe4a1ff, need: 6, en: 'Nebula', zh: '星雲' },
]

export const spirits = [
  {
    id: 'lumen',
    final: ['Constellation wyrm', '萬星聖龍'],
    zh: '流光',
    en: 'Lumen',
    kind: ['Celestial drake', '星鈴幼龍'],
    elder: ['Astral sovereign', '星冕龍王'],
    spell: ['Starfall', '星落'],
    tint: 0x69fbe0,
  },
  {
    id: 'fox',
    final: ['Bloom empress', '萬華天狐'],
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
    final: ['Queen of the aurora', '霜天神鴞'],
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
    final: ['Solar archon', '熾日神魟'],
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
    final: ['Lunar oracle', '望月神兔'],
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
    final: ['Eternal sunbird', '不滅天凰'],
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
    final: ['Heart of the wild', '森羅神鹿'],
    en: 'Sylvan',
    zh: '森曜',
    rare: true,
    kind: ['Fern fawn', '星蕨幼鹿'],
    elder: ['Crowned forest hart', '翠冠聖鹿'],
    spell: ['Heartwood', '翠心祝福'],
    tint: 0x8fff9b,
  },
  {
    id: 'silkmoth',
    final: ['Weaver of the moon', '望舒天織蛾'],
    en: 'Moonsilk Moth',
    zh: '月綃蛾',
    rare: true,
    kind: ['Silkwind moth', '風綃幼蛾'],
    elder: ['Lunar spinner', '織月靈蛾'],
    spell: ['Silken snare', '縛月絲'],
    tint: 0x90f7f4,
  },
]
const catalogue = new Map(spirits.map((s) => [s.id, s]))
export const levels = [0, 25, 55, 95, 145, 205, 275, 355, 445]
export const evolveAt = 6
export const exaltAt = 9
export const trials = 3
const legacyLevel = 4
export const unlocked = (s, id) => catalogue.has(id) && !!s.friends?.has(id)
const preferred = (s, id) =>
  unlocked(s, id) ? id : (spirits.find((d) => unlocked(s, d.id))?.id ?? 'lumen')
export function readBond(raw, count, any = count > 0) {
  const known = plumage.find((d) => d.id === raw?.color && count >= d.need)
  return { color: known?.id ?? 'tide', resting: any && raw?.resting === true }
}
export function readRoster(raw, settings) {
  const xp = {},
    evolved = new Set(),
    exalted = new Set()
  for (const { id } of spirits) {
    const n = raw?.xp?.[id]
    xp[id] =
      unlocked(settings, id) && Number.isSafeInteger(n)
        ? Math.max(0, Math.min(levels.at(-1), n))
        : 0
    // Journals from the original two-form system could evolve at Lv. 4.
    // Preserve those upgrades without granting them to new companions.
    if (
      xp[id] >= levels[legacyLevel - 1] &&
      Array.isArray(raw?.evolved) &&
      raw.evolved.includes(id)
    ) {
      evolved.add(id)
      if (
        xp[id] >= levels[exaltAt - 1] &&
        settings.victories?.size >= trials &&
        Array.isArray(raw?.exalted) &&
        raw.exalted.includes(id)
      )
        exalted.add(id)
    }
  }
  return { selected: preferred(settings, raw?.selected), xp, evolved, exalted }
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
export function formOf(s, id = activeId(s)) {
  return s.roster?.exalted?.has(id) ? 3 : evolved(s, id) ? 2 : 1
}
export function formName(d, form) {
  return form === 3 ? d.final : form === 2 ? d.elder : d.kind
}
export function canEvolve(s, id = activeId(s)) {
  if (!unlocked(s, id)) return false
  const form = formOf(s, id)
  if (form === 1) return rankOf(s, id) >= evolveAt
  return form === 2 && rankOf(s, id) >= exaltAt && s.victories?.size >= trials
}
export function evolve(s, id) {
  if (!canEvolve(s, id)) return false
  const next = evolved(s, id) ? s.roster.exalted : s.roster.evolved
  next.add(id)
  return true
}
export function earn(s, amount) {
  if (!s.roster || !awake(s) || !Number.isSafeInteger(amount) || amount <= 0) return
  const id = activeId(s),
    start = rankOf(s),
    prev = s.roster.xp[id]
  const wasReady = canEvolve(s, id)
  const next = Math.min(levels.at(-1), prev + amount)
  if (next === prev) return
  s.roster.xp[id] = next
  const level = rankOf(s)
  return {
    name: catalogue.get(id)[s.zh ? 'zh' : 'en'],
    xp: next - prev,
    level,
    up: level > start,
    ready: !wasReady && canEvolve(s, id),
  }
}
// A new friend only takes the active slot if no other friend was equipped.
export function recruit(s, id) {
  if (!catalogue.has(id) || unlocked(s, id)) return
  if (!unlocked(s, activeId(s))) s.roster.selected = id
  s.friends.add(id)
  return catalogue.get(id)
}
export function ability(s, id = activeId(s), form = formOf(s, id)) {
  const lv = rankOf(s, id),
    ascended = form >= 2,
    final = form === 3,
    bonus = 2 * (Math.min(lv, 5) - 1) + Math.max(0, lv - 5) + (final ? 10 : ascended ? 6 : 0)
  if (id === 'fox')
    return { damage: 8 + bonus, splash: 12 + bonus, radius: final ? 24 : ascended ? 19 : 14 }
  if (id === 'owl')
    return {
      damage: 9 + bonus,
      freeze: (final ? 1.95 : ascended ? 1.5 : 0.9) + Math.min(lv - 1, 4) * 0.2,
    }
  if (id === 'ray')
    return {
      damage: 10 + bonus,
      shield: (final ? 1.35 : ascended ? 1.1 : 0.7) + Math.min(lv - 1, 4) * 0.1,
    }
  if (id === 'hare')
    return {
      damage: 11 + bonus,
      roll: (final ? 1.32 : ascended ? 1.05 : 0.6) + Math.min(lv - 1, 4) * 0.075,
    }
  if (id === 'ember') return { damage: 10 + bonus, execute: (final ? 21 : 14) + bonus }
  if (id === 'hart')
    return {
      damage: 6 + bonus,
      heal: 6 + Math.min(lv, 5) + (final ? 7 : ascended ? 4 : 0),
      ward: final ? 2.4 : ascended ? 2 : 1,
    }
  if (id === 'silkmoth')
    return {
      damage: 6 + bonus,
      freeze: (final ? 1.2 : ascended ? 0.9 : 0.6) + Math.min(lv - 1, 4) * 0.1,
      roll: final ? 0.75 : ascended ? 0.55 : 0.35,
    }
  const n = s.chimes.size
  return {
    damage: 12 + bonus,
    heal: (n >= 6 ? 8 : n >= 3 ? 4 : 0) + (final ? 7 : ascended ? 4 : 0),
  }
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
