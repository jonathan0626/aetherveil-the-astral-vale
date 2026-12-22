// Chimes are the source of truth, including in saves from before Lumen.
export const plumage = [
  { id: 'tide', tint: 0x69fbe0, need: 1, en: 'Tide', zh: '潮光' },
  { id: 'sun', tint: 0xffb95c, need: 3, en: 'Ember', zh: '晨金' },
  { id: 'lilac', tint: 0xe4a1ff, need: 6, en: 'Nebula', zh: '星雲' },
]
export function readBond(raw, count) {
  const known = plumage.find((d) => d.id === raw?.color && count >= d.need)
  return { color: known?.id ?? 'tide', resting: count > 0 && raw?.resting === true }
}

export const awake = (settings) => !!settings.chimes?.size && !settings.drake?.resting
export const tintOf = (settings) =>
  (plumage.find((d) => d.id === settings.drake?.color) ?? plumage[0]).tint

export function assist(battle, settings) {
  if (!awake(settings)) return 0
  battle.charge = (battle.charge + 1) % 3
  if (battle.charge !== 0) return 0
  const n = settings.chimes.size
  const heal = n >= 6 ? 8 : n >= 3 ? 4 : 0
  if (heal && battle.hp > 0) battle.hp = Math.min(100, battle.hp + heal)
  return 12
}
