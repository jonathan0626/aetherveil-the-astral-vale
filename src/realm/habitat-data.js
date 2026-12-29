import { frontiers } from './valley.js'

// Field animals are neighbours, never combat targets or sources of loot.
// Homes, foraging beds and work routes share the clear inner terrace of
// each existing frontier. Coordinates below are relative to its travel seal.
export const fauna = {
  hare: {
    en: 'Drift hare', zh: '霜穗兔', gait: 'bound', food: 'clover', flees: 'kite',
    awake: [5, 20], speed: 1.7, escape: 4.6, alarm: 4.6, size: 0.29, cooldown: 36,
  },
  kite: {
    en: 'Aurora kite', zh: '極光隼', gait: 'glide', prey: 'hare', hunt: 'stoop',
    awake: [7, 18], speed: 3.1, range: 5.5, tell: 1.55, recovery: 13, size: 0.46, perch: 0.38,
  },
  sunbird: {
    en: 'Jewelwing', zh: '虹喉蜂鳥', gait: 'hover', food: 'nectar', flees: 'mantis',
    awake: [6, 19], speed: 2.6, escape: 4.4, alarm: 4.2, size: 0.18, cooldown: 30, perch: 0.29,
  },
  mantis: {
    en: 'Veil mantis', zh: '蘭花螳螂', gait: 'stalk', prey: 'sunbird', hunt: 'snare',
    awake: [4, 21], speed: 0.96, range: 2.65, tell: 1.27, recovery: 11, size: 0.32,
  },
  pangolin: {
    en: 'Shale pangolin', zh: '炭甲穿山甲', gait: 'amble', food: 'grubs',
    awake: [16, 10], speed: 0.93, escape: 1.4, alarm: 3.4, size: 0.38,
  },
  newt: {
    en: 'Crown newt', zh: '焰冠蠑螈', gait: 'slither', territory: 'vent',
    awake: [8, 23], speed: 1.43, escape: 3.1, alarm: 2.3, size: 0.28,
  },
}

export const habitats = [
  {
    home: frontiers[0], refuge: 10.8, wardens: ['niva'],
    beds: [[-2.9, -4.9, 'clover', 11], [2.85, -6.1, 'clover', 9]],
    groups: [
      { id: 'hare', cap: 3, reserve: 1, dens: [[-3.6, -8.9], [0, -9.3], [3.4, -8.2]] },
      { id: 'kite', cap: 1, reserve: 1, dens: [[1.2, -9.8]] },
    ],
  },
  {
    home: frontiers[1], refuge: 10.8, wardens: ['sorrel', 'pavo'],
    beds: [[-3, -4.85, 'nectar', 8], [3, -5.35, 'nectar', 9]],
    groups: [
      { id: 'sunbird', cap: 3, reserve: 1, dens: [[-3.6, -8], [0, -9.6], [3.5, -8.5]] },
      { id: 'mantis', cap: 1, reserve: 1, dens: [[-1.5, -7.4]] },
    ],
  },
  {
    home: frontiers[2], refuge: 10.8, wardens: ['flint'],
    beds: [[-2.8, -5, 'grubs', 10], [2.9, -5, 'grubs', 12]],
    groups: [
      { id: 'pangolin', cap: 2, reserve: 2, dens: [[-3.5, -7.1], [3.45, -7.1]] },
      { id: 'newt', cap: 2, reserve: 2, dens: [[-2.2, -9.2], [2.2, -9.2]] },
    ],
  },
]

export const onShift = ([start, end], hour) =>
  start < end ? hour >= start && hour < end : hour >= start || hour < end

export const studyBed = id => id === 'kiln' ? 1 : 0
export const fieldStage = (s, id) => s.fieldwork?.[id] ?? 0

// Journal only the player's decisions and witnessed outcomes. Actors, timers
// and references must never be deserialised from saves. No migration needed.
export function readFieldwork(settings, raw) {
  for (const { home } of habitats) {
    const phase = raw?.[home.id]
    if (Number.isInteger(phase) && phase > 0 && phase <= 4)
      (settings.fieldwork ??= {})[home.id] = phase
  }
}
