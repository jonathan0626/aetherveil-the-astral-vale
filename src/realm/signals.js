import { skyline } from './valley.js'
const actions = {
  frostveil: ['Wake the aurora moth', '喚醒極光霜蝶'],
  lotusmere: ['Release the wish lanterns', '放飛祈願燈'],
  sunfall: ['Awaken the sun wheel', '喚醒日輪'],
  skyport: ['Light the mooring beacons', '點亮繫船燈'],
  tidebell: ['Ring the tide bell', '敲響潮音鐘'],
  moonroot: ['Wake the lantern tree', '喚醒月華古樹'],
  carillon: ['Sound the abbey bell', '敲響修院之鐘'],
  starbay: ['Call the starwhale', '呼喚星鯨'],
}
// Only these three signals share the original circuit and its single core.
const circuit = ['skyport', 'tidebell', 'moonroot']
export const frostveil = skyline.find((s) => s.id === 'frostveil')
export const wingMarks = [12, 6]

// Visitors may enter from either end, or leave after the first wing. A bit
// identifies the actual inlay touched, so pacing on one mark never counts twice.
export function traceWing(s, p) {
  if (
    Math.abs(p.x - frostveil.x) > 1.72 ||
    p.court ||
    p.flying ||
    p.landing ||
    !p.onGround ||
    Math.abs(p.y - frostveil.y) >= 1.1 ||
    !s.places.has(frostveil.id) ||
    s.signals?.has(frostveil.id)
  )
    return
  for (const [i, offset] of wingMarks.entries()) {
    const bit = 1 << i
    if (s.wings & bit) continue
    if ((p.x - frostveil.x) ** 2 + (p.z - frostveil.z - offset) ** 2 <= 1.72 ** 2) {
      s.wings = (s.wings ?? 0) | bit
      return bit
    }
  }
}
export function frostHint(s, p) {
  if (s.signals?.has(frostveil.id)) return s.zh ? '極光霜蝶已展翅' : 'The aurora moth has risen'
  const ready = s.wings === 3
  const z = frostveil.z + (ready ? 0 : wingMarks[s.wings === 1 ? 1 : 0])
  const dx = frostveil.x - p.x,
    dz = z - p.z
  const distance = Math.round(Math.hypot(dx, dz))
  const heading = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0
  const direction = (s.zh ? '北東南西' : 'NESW')[heading]
  const tip = ready
    ? s.zh
      ? '前往中央蝶印'
      : 'Reach the moth seal'
    : (s.zh ? '踏上發光翼印' : 'Step on a glowing wing') + (s.wings ? '  1/2' : '  0/2')
  return tip + ' · ' + direction + ' ' + distance + ' m'
}
export function trailCount(s) {
  return circuit.reduce((n, id) => n + (s.signals?.has(id) ? 1 : 0), 0)
}
export function signalName(s, site) {
  return actions[site.id][+s.zh]
}
export function skylineNear(p, reach = 4.2) {
  if (p.court || !p.onGround || p.flying || p.landing || p.x * p.x + p.z * p.z < 640 ** 2) return
  return skyline.find(
    (site) =>
      Math.abs(p.y - site.y) < 1.1 && (p.x - site.x) ** 2 + (p.z - site.z) ** 2 <= reach * reach,
  )
}
// Circuit stops award a shard each and a final core. Story stops only
// record the echo, so they also work with a full pack.
export function ringSignal(s, p) {
  const site = skylineNear(p)
  if (!site || !s.places.has(site.id) || s.signals?.has(site.id)) return
  if (site === frostveil) {
    if (s.wings !== 3 || (p.x - site.x) ** 2 + (p.z - site.z) ** 2 > 2.1 ** 2) return
    delete s.wings
  }
  const count = trailCount(s)
  if (!circuit.includes(site.id)) {
    s.signals ??= new Set()
    s.signals.add(site.id)
    return { site, count }
  }
  const complete = count + 1 === circuit.length
  if (s.progress.shard >= 9999 || (complete && s.progress.core >= 9999)) return { site, full: true }
  s.signals ??= new Set()
  s.signals.add(site.id)
  s.progress.shard++
  if (complete) s.progress.core++
  return { site, complete, count: count + 1 }
}
