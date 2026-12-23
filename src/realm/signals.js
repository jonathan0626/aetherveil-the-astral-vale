import { skyline } from './valley.js'
const actions = {
  skyport: ['Light the mooring beacons', '點亮繫船燈'],
  tidebell: ['Ring the tide bell', '敲響潮音鐘'],
  moonroot: ['Wake the lantern tree', '喚醒月華古樹'],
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
// A first interaction at each site gives one shard. Completing the loop
// adds an Astral core. Don't consume a visit if either reward would overflow.
export function ringSignal(s, p) {
  const site = skylineNear(p)
  if (!site || !s.places.has(site.id) || s.signals?.has(site.id)) return
  const complete = skyline.every((other) => other === site || s.signals?.has(other.id))
  if (s.progress.shard >= 9999 || (complete && s.progress.core >= 9999)) return { site, full: true }
  s.signals ??= new Set()
  s.signals.add(site.id)
  s.progress.shard++
  if (complete) s.progress.core++
  return { site, complete, count: s.signals.size }
}
