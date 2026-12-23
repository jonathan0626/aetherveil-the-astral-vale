// Coordinates are relative to the Lamplight waypoint. The rendered booths,
// interaction prompt and inventory all use these two records.
export const stalls = [
  {
    id: 'herb',
    x: -9,
    z: -3.3,
    hue: 0xa53b3d,
    name: ['Fennel’s Remedies', '茴香藥鋪'],
    label: ['Potions', '藥水'],
    tip: [
      'Earn gold from hunts. Drink potions from your bag.',
      '狩獵可賺取金幣，買到的藥水可在背包使用。',
    ],
    goods: ['tonic', 'elixir'],
  },
  {
    id: 'gem',
    x: -9,
    z: 3.3,
    hue: 0x21756f,
    name: ['Starlight Gems', '星光寶石坊'],
    label: ['Crystals', '晶石'],
    tip: [
      'Open the Forge in your bag to upgrade equipment.',
      '打開背包的「強化工坊」，用星砂和晶核升級裝備。',
    ],
    goods: ['shard', 'core'],
  },
]
