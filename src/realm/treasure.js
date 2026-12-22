import { gates, surface } from './valley.js'
import { gearTier } from './rarity.js'

export const slots = {
  armor: ['none', 'aegis'],
  wand: ['oak', 'moon'],
  broom: ['reed', 'phoenix'],
}
export const items = {
  none: ['Starweave cloak', '星紋斗篷'],
  aegis: ['Tideguard', '潮汐護甲'],
  oak: ['Sunlit oak', '日輪木杖'],
  moon: ['Moonshard', '月晶魔杖'],
  reed: ['Reed broom', '蘆葦掃帚'],
  phoenix: ['Phoenix', '鳳凰掃帚'],
  tonic: ['Healing tonic', '生命藥水'],
  elixir: ['Ember elixir', '熾焰藥水'],
}
export const bonuses = { armor: 25, wand: 30, broom: 25, tonic: 50, elixir: 25, duration: 25 }
export const reach = 5.5

// Fixed rewards give every save one copy of each relic. Chest ids are stable
// journal keys and deliberately distinct from seal and gate ids.
function cache(id, en, zh, x, z, tonic, elixir, gear, gate, yaw = 0) {
  const legendary = gearTier(gear) === 'legendary'
  return {
    id,
    en,
    zh,
    x,
    z,
    y: surface(x, z),
    yaw,
    tonic,
    elixir,
    gear,
    gate,
    legendary,
    hue: legendary ? 0xd3a4ff : 0xffcf62,
  }
}
export const chests = [
  cache('landing', 'Bridge', '長橋', -1.17, 72.72, 2, 1, 'aegis'),
  cache('quay', 'Market', '市集', 68.7, 157, 2, 0),
  cache('cascade', 'Waterfall', '月瀑', -168.5, -70, 1, 2),
  cache('wisteria', 'Hollow', '聖林', -121, 16, 1, 1),
  cache('coast', 'Cloister', '修院', 113, 103, 2, 0),
  cache('palace', 'Court', '王庭', -2.7, -69, 1, 2),
  cache('sun', 'Sun Dial', '日晷', -76, 158, 2, 1),
  cache('ice', 'Frostfall', '冰谷', 136, -76, 1, 2),
  cache('ridge', 'High pass', '山徑', -72, -135, 1, 2),
  cache('glass', 'Glasswater', '鏡湖', -31.6, 12, 3, 2, null, 'mirror', -0.55),
  cache('plume', 'Emberfield', '原野', -29.6, 158, 1, 1, 'phoenix', 'ember', -0.55),
  cache('lunar', 'Northwatch', '哨塔', 59.4, -152, 1, 1, 'moon', 'crown', -0.55),
]
export const sourceOf = (id) => chests.find((c) => c.gear === id)
export const locked = (c, settings) => !!c.gate && !settings.victories.has(c.gate)
export function readPack(data, victories) {
  const opened = new Set(
    chests
      .filter(
        (c) =>
          Array.isArray(data?.opened) && data.opened.includes(c.id) && !locked(c, { victories }),
      )
      .map((c) => c.id),
  )
  const gear = {}
  for (const [slot, [basic, rare]] of Object.entries(slots)) {
    gear[slot] = data?.gear?.[slot] === rare && opened.has(sourceOf(rare).id) ? rare : basic
  }
  const stock = {}
  for (const id of ['tonic', 'elixir']) {
    const count = data?.stock?.[id]
    stock[id] = Number.isSafeInteger(count) && count > 0 ? Math.min(count, 99) : 0
  }
  return { opened, gear, stock }
}
export function equip(settings, id) {
  for (const [slot, [basic, rare]] of Object.entries(slots)) {
    if (id === basic || (id === rare && settings.opened.has(sourceOf(id).id))) {
      settings.gear[slot] = id
      return true
    }
  }
  return false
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
  settings.opened.add(c.id)
  if (c.gear) equip(settings, c.gear)
  for (const id of ['tonic', 'elixir'])
    settings.stock[id] = Math.min(99, settings.stock[id] + c[id])
  return c
}
// The world has a finite number of chests. Replaying a cleared gate
// replenishes consumables without duplicating the chest or its equipment.
export function restock(settings, gate) {
  const chest = chests.find((c) => c.gate === gate.id)
  if (
    !settings.stock ||
    (chest ? !settings.opened?.has(chest.id) : !settings.victories.has(gate.id))
  )
    return false
  for (const id of ['tonic', 'elixir']) settings.stock[id] = Math.min(99, settings.stock[id] + 1)
  return true
}
export function drink(settings, battle, id) {
  if (!battle.hp || !settings.stock[id]) return false
  if (id === 'tonic' && battle.hp < 100) battle.hp = Math.min(100, battle.hp + bonuses.tonic)
  else if (id === 'elixir' && !battle.power) battle.power = bonuses.duration
  else return false
  settings.stock[id]--
  return true
}
export const powerBonus = (gear, power) =>
  (gear?.wand === 'moon' ? bonuses.wand : 0) + (power > 0 ? bonuses.elixir : 0)
export const gateFor = (c) => gates.find((g) => g.id === c.gate)
