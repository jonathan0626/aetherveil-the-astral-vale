import { orchard, village } from './valley.js'

// One harvest per journey. Keep the temporary animal behaviour out of
// the save. The pressed fruit can wait in the basket across a reload.
const stages = ['basket', 'pressed', 'fed', 'delivery', 'bottled', 'shared']
export const pressStops = [
  [9, 0, 'Pick wind apples', '採集風蘋果'],
  [0, -1.4, 'Work the press', '轉動榨汁機'],
  [-12, 0, 'Fill the trough', '放入蘋果渣'],
].map(([x, z, en, zh]) => ({
  x: orchard.x + x, y: orchard.y, z: orchard.z + z, type: 'path', hue: orchard.hue, en, zh,
}))
const tasks = [
  ['Pick the apples beneath the copper tree on the east side.', '去東側銅紅色的果樹下採風蘋果。'],
  ['Bring the full basket to the press under the mill roof.', '把果籃帶到水車屋簷下的榨汁機。'],
  ['Take the apple pulp to the stone trough west of the press.', '把蘋果渣帶到榨汁機西側的石槽。'],
  ['Find Bram in the orchard · 06:00–20:00', '找果農伯朗 · 06:00–20:00'],
  ['Bring the juice to Juniper in Lamplight · 06:00–20:00', '送果汁給暮燈市集的杜松 · 06:00–20:00'],
]
export const finishedPress = (s) => s.harvest === 'bottled' || s.harvest === 'shared'
export const pressStage = (s) => Math.min(4, stages.indexOf(s.harvest) + 1)
export function readHarvest(s, value) {
  if (!s.places.has(orchard.id) || !stages.includes(value)) return
  if (stages.indexOf(value) >= 3 && !s.met?.includes('bram')) return
  if (value === 'shared' && !s.met.includes('juniper')) return
  s.harvest = value
}
function onFarm(p) {
  return (
    !p.court &&
    p.onGround &&
    !p.flying &&
    !p.landing &&
    Math.abs(p.y - orchard.y) < 1.45 &&
    (p.x - orchard.x) ** 2 + (p.z - orchard.z) ** 2 < 32 ** 2
  )
}
export function farmHint(s, p) {
  if (finishedPress(s)) return
  if (
    s.harvest === 'delivery' &&
    !p.court &&
    (p.x - village.x) ** 2 + (p.z - village.z) ** 2 < 32 ** 2
  )
    return tasks[4][+s.zh]
  if (onFarm(p)) return tasks[pressStage(s)][+s.zh]
}
export function farmAction(s, p) {
  if (!onFarm(p) || !s.places.has(orchard.id)) return
  const next = pressStops[pressStage(s)]
  if (next && (p.x - next.x) ** 2 + (p.z - next.z) ** 2 <= 3.25 ** 2)
    return s.zh ? next.zh : next.en
}
export function harvest(s, p, offer) {
  if (!farmAction(s, p)) return
  const index = pressStage(s)
  if (index === 2 && !offer()) return false
  s.harvest = stages[index]
  return true
}
export function settlePress(s, choice) {
  if (!s.places.has(orchard.id) || !s.met?.includes('bram')) return false
  if (s.harvest === 'fed') {
    if (choice === 'bottled') {
      const count = s.stock?.elixir
      if (!Number.isSafeInteger(count) || count < 0 || count > 97) return false
      s.stock.elixir += 2
    } else if (choice !== 'delivery') return false
  } else if (s.harvest === 'delivery' && choice === 'shared' && s.met.includes('juniper')) {
    const coins = s.progress?.coins
    if (!Number.isSafeInteger(coins) || coins < 0 || coins > 999964) return false
    s.progress.coins += 35
  } else return false
  s.harvest = choice
  return true
}
export function pressNote(s) {
  return finishedPress(s) ? (s.zh ? '已完成' : 'Complete') : tasks[pressStage(s)][+s.zh]
}
export const pressTarget = (s) => (s.harvest === 'delivery' ? village : orchard)
