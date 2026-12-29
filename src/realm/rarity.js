// Rarity belongs to the item, independent of the slot's forge rank.
const tiers = {
  common: ['Common', '普通', '#c3d1e6'],
  uncommon: ['Uncommon', '精良', '#8be5bb'],
  rare: ['Rare', '稀有', '#86caff'],
  epic: ['Epic', '史詩', '#d6acff'],
  legendary: ['Legendary', '傳說', '#ffd181'],
}

const gear = {
  none: 'common',
  oak: 'common',
  reed: 'common',
  vest: 'common',
  aegis: 'epic',
  moon: 'legendary',
  phoenix: 'legendary',
  mirror: 'uncommon',
  briar: 'uncommon',
  ember: 'rare',
  frost: 'rare',
  crown: 'epic',
  storm: 'epic',
  gale: 'legendary',
}

export const gearTier = (id) => (Object.hasOwn(gear, id) ? gear[id] : undefined)
export const rarityName = (tier, zh) => tiers[tier][zh ? 1 : 0]
export const rarityColor = (tier) => tiers[tier][2]

export function markGear(element, id, zh) {
  const tier = gearTier(id)
  element.style.setProperty('--rarity', rarityColor(tier))
  return rarityName(tier, zh)
}
