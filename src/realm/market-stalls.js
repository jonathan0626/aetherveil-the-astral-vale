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
      'Hunt for gold or sell spare supplies.',
      '狩獵或出售多餘的補給品，都能換取金幣。',
    ],
    goods: ['tonic', 'elixir', 'dew', 'mint'],
    keeper: 'fox',
    talk: ['Talk to Fennel', '和茴香交談'],
  },
  {
    id: 'gem',
    x: -9,
    z: 3.3,
    hue: 0x21756f,
    name: ['Starlight Gems', '星光寶石坊'],
    label: ['Crystals', '晶石'],
    tip: [
      'Check your materials below before upgrading.',
      '下方可查看強化所需素材與持有數量。',
    ],
    goods: ['shard', 'core', 'prism', 'pearl'],
    keeper: 'hare',
    talk: ['Talk to Mica', '和雲母交談'],
  },
]
