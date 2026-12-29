import { prismRoad, skylineTrails } from './high-road.js'
import { aqueduct, surface } from './valley.js'

// The arrow follows the first segment of each outbound leg. The same
// anchors drive collision, rendering and the optional map interaction.
export const springPosts = skylineTrails.filter(prismRoad).map(([[a, b], [u, v]]) => {
  const yaw = Math.atan2(u - a, v - b)
  const x = a + 6 * Math.sin(yaw) - 3.34 * Math.cos(yaw)
  const z = b + 6 * Math.cos(yaw) + 3.34 * Math.sin(yaw)
  return { x, z, y: surface(x, z), yaw }
})
export function atSpringPost(p) {
  if (p.x > -750 || p.court || !p.onGround || p.landing || p.flying) return false
  return springPosts.some((s) => Math.abs(p.y - s.y) < 1.35 && rangeSq(p, s) < 4.85 ** 2)
}

// The controls, painted channels and waterfalls all use the same three bits.
// Positions are local to the court. Only open gates persist in the journal.
export const sluices = [
  { bit: 1, x: -9, z: 4, tint: 0xffbc61, en: 'Amber sluice', zh: '琥珀閘' },
  { bit: 2, x: 0, z: -5.5, tint: 0x83dcff, en: 'Sky sluice', zh: '天青閘' },
  { bit: 4, x: 9, z: 4, tint: 0x5bf2c1, en: 'Jade sluice', zh: '翡翠閘' },
].map((s) => ({
  ...s,
  point: { x: aqueduct.x + s.x, z: aqueduct.z + s.z, y: aqueduct.y, en: s.en, zh: s.zh, type: 'path' },
}))
export const springGold = 21
export function flowCount(mask = 0) {
  return (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1)
}
export function readSluices(s, raw) {
  if (s.places.has(aqueduct.id) && Number.isInteger(raw) && raw >= 1 && raw <= 7)
    s.sluices = raw
}
const rangeSq = (p, v) => (p.x - v.x) ** 2 + (p.z - v.z) ** 2
export function nextSluice(s, p, radius = 38) {
  if (Math.abs(p.x - aqueduct.x) > 38 || s.sluices === 7 || p.court || !p.onGround ||
      p.flying || p.landing || Math.abs(p.y - aqueduct.y) > 1.2 ||
      rangeSq(p, aqueduct) > 38 ** 2 || !s.places.has(aqueduct.id)) return
  let choice, best = radius * radius
  for (const valve of sluices) {
    if (s.sluices & valve.bit) continue
    const d = rangeSq(p, valve.point)
    if (d < best) {
      best = d
      choice = valve
    }
  }
  return choice
}
export function springPrompt(s, p) {
  const valve = nextSluice(s, p, 2.9)
  if (valve) return s.zh ? '開啟' + valve.zh : 'Open ' + valve.en
}
export function springHint(s, p) {
  const valve = nextSluice(s, p)
  if (!valve) return
  return (s.zh ? '讓水車恢復運轉 · 開閘 ' : 'Restart the wheel · Sluices ') + flowCount(s.sluices) + '/3'
}
export function openSluice(s, p) {
  const valve = nextSluice(s, p, 2.9)
  if (!valve) return
  const mask = s.sluices | valve.bit
  if (mask === 7) {
    const coins = s.progress.coins
    // If the purse is full leave the last handle available for a retry.
    if (!Number.isSafeInteger(coins) || coins < 0 || coins > 999999 - springGold) return false
    s.progress.coins += springGold
  }
  s.sluices = mask
  return valve
}
