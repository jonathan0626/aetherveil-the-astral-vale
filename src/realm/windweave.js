import { cloudloom, silkFord } from './valley.js'

// The mill can be visited before the spire. Store permanent milestones in
// the journal, and keep the unfinished phrase local to this play session.
const tuned = new WeakMap()
const flights = 1, found = 2, returned = 4
export const windBells = [
  { dx: -5, dz: 0, en: 'West bell', zh: '西鈴', hue: 0xffbb66 },
  { dx: 5, dz: 0, en: 'East bell', zh: '東鈴', hue: 0x7ce1fa },
  { dx: 0, dz: -2, en: 'Crown bell', zh: '中鈴', hue: 0xf4a2b2 },
].map((bell, i) => ({
  ...bell, order: i + 1, x: cloudloom.x + bell.dx, y: cloudloom.y, z: cloudloom.z + bell.dz,
}))
const spool = { ...silkFord, z: silkFord.z + 1, en: 'Scarlet spool', zh: '緋紅線軸' }
export function readWeave(s, raw) {
  if (!Number.isInteger(raw) || raw < 1 || raw > 7 || ((raw & returned) && !(raw & found))) return
  const mask = s.places.has(cloudloom.id) ? raw : raw & found
  if (mask) s.windweave = mask
}
function award(s, amount, flag) {
  const coins = s.progress.coins
  if (!Number.isSafeInteger(coins) || coins < 0 || coins > 999999 - amount) return false
  s.progress.coins += amount
  s.windweave |= flag
  return amount
}
export function returnSpool(s) {
  if ((s.windweave & found) && !(s.windweave & returned)) return award(s, 16, returned)
}
export function notesLit(s) {
  return s?.windweave & flights ? 3 : tuned.get(s) || 0
}
const close = (p, target) => Math.abs(p.y - target.y) < 1.25 &&
  (p.x - target.x) ** 2 + (p.z - target.z) ** 2 < 2.65 ** 2
function focus(s, p) {
  if (p.x < silkFord.x - 3 || p.court || p.flying || p.landing || !p.onGround) return
  if (!(s.windweave & found) && close(p, spool)) return spool
  if (Math.abs(p.x - cloudloom.x) > 8 || s.windweave & flights || !s.places.has(cloudloom.id)) return
  for (const bell of windBells) if (close(p, bell)) return bell
}
export function windPrompt(s, p) {
  const target = focus(s, p)
  if (target === spool) return s.zh ? '拾起緋紅線軸' : 'Take the scarlet spool'
  if (target) return s.zh ? '敲響' + target.zh : 'Ring the ' + target.en
}
export function windHint(s, p) {
  if (p.x < silkFord.x - 26 || p.court || !p.onGround || p.flying || p.landing) return
  if (!(s.windweave & found) && (p.x - spool.x) ** 2 + (p.z - spool.z) ** 2 < 22 ** 2)
    return s.zh ? '風磨下，有一縷緋色在閃動…' : 'A glint of scarlet under the mill…'
  if (Math.abs(p.x - cloudloom.x) > 32 || (p.x - cloudloom.x) ** 2 + (p.z - cloudloom.z) ** 2 > 32 ** 2) return
  if (!(s.windweave & flights)) return (s.zh ? '依鈴上星數，由少至多 · ' : 'Ring by star count, fewest first · ') + notesLit(s) + '/3'
  if ((s.windweave & found) && !(s.windweave & returned)) return s.zh ? '將線軸交給風隼' : 'Bring the spool to Kestrel'
}
export function weave(s, p) {
  const target = focus(s, p)
  if (!target) return
  if (target === spool) {
    s.windweave |= found
    return { target, message: s.zh ? '線軸上刻著「雲織天塔 · 風隼」' : 'Inscribed on the rim · Kestrel, Cloudloom Spire' }
  }
  const last = notesLit(s)
  if (target.order === last) return { target, message: windHint(s, p) }
  if (target.order !== last + 1) {
    tuned.delete(s)
    if (target.order === 1) tuned.set(s, 1)
    return { target, missed: true, message: windHint(s, p) }
  }
  if (target.order === 3) {
    if (!award(s, 24, flights)) return false
    tuned.delete(s)
    return { target, done: true, message: s.zh ? '雙魟乘風而起 · +24 金幣' : 'The twin kites take flight · +24 gold' }
  }
  tuned.set(s, target.order)
  return { target, message: windHint(s, p) }
}
