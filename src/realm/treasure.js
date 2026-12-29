import { gates, surface } from './valley.js'
import { rarityColor } from './rarity.js'
import { activeId, awake, earn, levels } from './bond.js'

export const slots = {
  armor: ['none', 'vest', 'aegis'],
  wand: ['oak', 'moon'],
  broom: ['reed', 'phoenix'],
}
export const items = {
  none: ['Starweave cloak', '星紋斗篷'],
  vest: ['Padded vest', '軟墊背心'],
  aegis: ['Tideguard', '潮汐護甲'],
  oak: ['Sunlit oak', '日輪木杖'],
  moon: ['Moonshard', '月晶魔杖'],
  reed: ['Reed broom', '蘆葦掃帚'],
  phoenix: ['Phoenix', '鳳凰掃帚'],
  tonic: ['Healing tonic', '生命藥水'],
  elixir: ['Ember elixir', '熾焰藥水'],
  dew: ['Moon dew', '月露'],
  mint: ['Mint tea', '薄荷茶'],
  prism: ['Spell prism', '折光石'],
  pearl: ['Bond pearl', '星伴珍珠'],
}
export const bonuses = {
  vest: 8,
  armor: 25,
  wand: 30,
  broom: 25,
  tonic: 50,
  elixir: 25,
  duration: 25,
}
export const reach = 5.5
export const tonicRecovery = 5
export const prismRecovery = 30
export const pearlXp = 15
export const suppliesInfo = {
  dew: ['Full heal · Shares tonic cooldown', '回滿生命 · 與生命藥水共用冷卻'],
  mint: ['Restore all stamina', '回滿體力'],
  prism: [
    `Refresh attack spells · ${prismRecovery}s cooldown`,
    `重置攻擊法術冷卻 · 每 ${prismRecovery} 秒一次`,
  ],
  pearl: [`Active companion +${pearlXp} XP`, `出戰星伴 +${pearlXp} XP`],
}

// Stock is fixed by tier. Revisiting a save cannot reroll a chest.
const supplies = {
  common: { tonic: 1, elixir: 0 },
  uncommon: { tonic: 2, elixir: 0 },
  rare: { tonic: 1, elixir: 1 },
  epic: { tonic: 2, elixir: 1 },
  legendary: { tonic: 2, elixir: 1 },
}
function cache(id, en, zh, x, z, tier, reward) {
  return {
    id,
    en,
    zh,
    x,
    z,
    y: surface(x, z),
    yaw: 0,
    tier,
    legendary: tier === 'legendary',
    hue: parseInt(rarityColor(tier).slice(1), 16),
    shard: 0,
    core: 0,
    ...supplies[tier],
    ...reward,
  }
}
// Reserve the same spot on the level ground just right of each arrival pad.
// Chest IDs stay distinct from the gates used for victory checks.
function vault(id, en, zh, gate, tier, reward) {
  const { x, z } = gates.find((g) => g.id === gate)
  return cache(id, en, zh, x + 2.4, z - 2, tier, { gate, yaw: -0.55, ...reward })
}
export const chests = [
  cache('landing', 'Bridge', '長橋', -1.17, 72.72, 'common', {
    gear: 'vest',
    broom: 'reed',
    tonic: 0,
  }),
  cache('quay', 'Market', '市集', 68.7, 157, 'common'),
  cache('cascade', 'Waterfall', '月瀑', -168.5, -70, 'rare'),
  cache('wisteria', 'Hollow', '聖林', -121, 16, 'common'),
  cache('coast', 'Cloister', '修院', 113, 103, 'common'),
  cache('palace', 'Court', '王庭', -2.7, -69, 'uncommon'),
  cache('sun', 'Sun Dial', '日晷', -76, 158, 'uncommon'),
  cache('ice', 'Frostfall', '冰谷', 136, -76, 'uncommon'),
  cache('ridge', 'High pass', '山徑', -72, -135, 'rare'),
  vault('glass', 'Glasswater', '鏡湖', 'mirror', 'epic', { gear: 'aegis' }),
  vault('thorn', 'Thornwood', '荊棘', 'briar', 'epic', { shard: 2, core: 1 }),
  vault('plume', 'Emberfield', '原野', 'ember', 'legendary', { gear: 'phoenix' }),
  vault('rime', 'Rimefell', '霜牙', 'frost', 'epic', { shard: 3, core: 1 }),
  vault('lunar', 'Northwatch', '哨塔', 'crown', 'legendary', { gear: 'moon' }),
  vault('thunder', 'Stormrest', '雷鳴', 'storm', 'epic', { shard: 4, core: 2 }),
  vault('windloom', 'Windloom', '織風', 'gale', 'epic', { shard: 5, core: 2 }),
  cache('iceheart', 'Iceheart', '霜心', -60, -317, 'rare'),
  cache('orchid', 'Orchid', '翠蘭', 312, -33, 'rare'),
  cache('slag', 'Foundry', '熔爐', -217, 235, 'rare'),
]
const slotOf = new Map(Object.entries(slots).flatMap(([slot, ids]) => ids.map((id) => [id, slot])))
const sources = new Map(chests.filter((c) => c.gear).map((c) => [c.gear, c]))
sources.set(
  'reed',
  chests.find((c) => c.broom === 'reed'),
)
export const sourceOf = (id) => sources.get(id)
export const locked = (c, settings) => !!c.gate && !settings.victories.has(c.gate)
export function hasGear(settings, id) {
  const slot = slotOf.get(id)
  if (!slot) return false
  if (id === 'reed') return settings.opened.has('landing')
  return (
    id === slots[slot][0] ||
    (id === 'aegis' && settings.legacyAegis === true) ||
    settings.opened.has(sourceOf(id).id)
  )
}
export function readPack(data, victories) {
  const opened = new Set(
    chests
      .filter(
        (c) =>
          Array.isArray(data?.opened) && data.opened.includes(c.id) && !locked(c, { victories }),
      )
      .map((c) => c.id),
  )
  // The old bridge chest granted Tideguard. Preserve previously owned armor
  // even when unequipped, without marking Glasswater as beaten or looted.
  const legacyAegis =
    opened.has('landing') && (!Object.hasOwn(data, 'legacyAegis') || data.legacyAegis === true)
  const gear = {}
  for (const [slot, [basic]] of Object.entries(slots)) {
    const id = data?.gear?.[slot]
    const owned = { opened, legacyAegis }
    gear[slot] =
      slotOf.get(id) === slot && hasGear(owned, id)
        ? id
        : hasGear(owned, basic)
          ? basic
          : slot === 'broom' && hasGear(owned, 'phoenix')
            ? 'phoenix'
            : null
  }
  // Keep the two quick slots in every pack. Other goods only occupy a
  // slot once collected, including in journeys predating the market.
  const stock = { tonic: 0, elixir: 0 }
  for (const id of ['tonic', 'elixir', ...Object.keys(suppliesInfo)]) {
    const count = data?.stock?.[id]
    if (Number.isSafeInteger(count) && count >= 0) stock[id] = Math.min(count, 99)
  }
  return { opened, gear, stock, legacyAegis }
}
export function equip(settings, id) {
  if (!hasGear(settings, id)) return false
  settings.gear[slotOf.get(id)] = id
  return true
}
export function nearbyChest(p, settings) {
  return chests.find(
    (c) =>
      !settings.opened.has(c.id) &&
      (c.x - p.x) ** 2 + (c.z - p.z) ** 2 + (c.y - p.y) ** 2 <= reach ** 2,
  )
}
export function loot(settings, p) {
  const c = nearbyChest(p, settings)
  if (!c || locked(c, settings)) return null
  const firstGear = c.gear && !hasGear(settings, c.gear)
  settings.opened.add(c.id)
  if (c.broom && !settings.gear.broom) equip(settings, c.broom)
  if (firstGear && !(c.gear === 'vest' && settings.gear.armor === 'aegis')) equip(settings, c.gear)
  for (const id of ['tonic', 'elixir'])
    settings.stock[id] = Math.min(99, settings.stock[id] + c[id])
  for (const id of ['shard', 'core'])
    if (c[id]) settings.progress[id] = Math.min(9999, settings.progress[id] + c[id])
  return c
}
// The world has a finite number of chests. Replaying a cleared gate
// replenishes consumables without duplicating the chest or its equipment.
export function restock(settings, gate) {
  const chest = chests.find((c) => c.gate === gate.id)
  if (!settings.stock || !chest || !settings.opened?.has(chest.id)) return false
  for (const id of ['tonic', 'elixir']) settings.stock[id] = Math.min(99, settings.stock[id] + 1)
  return true
}
// Battle time stops in menus. A pause must not shorten the recovery window.
const fighting = (battle) => !battle.won && (battle.active || battle.hunter)
export function tonicDelay(battle) {
  if (!fighting(battle)) return 0
  const left = (battle.tonicReadyAt ?? 0) - (battle.time ?? 0)
  return left > 1e-6 ? left : 0
}
const attackSpells = ['frost', 'arc', 'pulse']

// The bag and the commit step use the same checks. A number is the
// remaining cooldown in seconds, based on simulation time, never wall time.
export function supplyBlock(settings, battle, id, stamina) {
  const count = settings.stock?.[id]
  if (!Number.isSafeInteger(count) || count <= 0 || count > 99) return 'empty'
  if (!(battle.hp > 0)) return 'defeated'
  switch (id) {
    case 'tonic':
    case 'dew':
      return tonicDelay(battle) || (battle.hp >= 100 ? 'health' : null)
    case 'elixir':
      return battle.power || null
    case 'mint':
      return stamina?.value < 100 ? null : 'stamina'
    case 'prism': {
      const delay = (battle.prismReadyAt ?? 0) - (battle.time ?? 0)
      if (delay > 1e-6) return delay
      return attackSpells.some((spell) => battle.cooldown?.[spell] > 0) ? null : 'ready'
    }
    case 'pearl':
      if (!settings.roster || !awake(settings)) return 'asleep'
      return settings.roster.xp[activeId(settings)] < levels.at(-1) ? null : 'max'
    default:
      return 'unknown'
  }
}

export function useSupply(settings, battle, id, stamina) {
  if (supplyBlock(settings, battle, id, stamina)) return false
  if (id === 'tonic' || id === 'dew') {
    battle.hp = id === 'dew' ? 100 : Math.min(100, battle.hp + bonuses.tonic)
    if (fighting(battle)) battle.tonicReadyAt = (battle.time ?? 0) + tonicRecovery
  } else if (id === 'elixir') battle.power = bonuses.duration
  else if (id === 'mint') stamina.reset()
  else if (id === 'prism') {
    for (const spell of attackSpells) battle.cooldown[spell] = 0
    battle.prismReadyAt = (battle.time ?? 0) + prismRecovery
  } else if (id === 'pearl' && !earn(settings, pearlXp)) return false
  settings.stock[id]--
  return true
}
export { useSupply as drink }
export const powerBonus = (gear, power) =>
  (gear?.wand === 'moon' ? bonuses.wand : 0) + (power > 0 ? bonuses.elixir : 0)
export const gateFor = (c) => gates.find((g) => g.id === c.gate)
