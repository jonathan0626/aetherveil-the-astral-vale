import { skyline } from './valley.js'
const actions = {
  lotusmere: ['Release the wish lanterns', '放飛祈願燈'],
  sunfall: ['Awaken the sun wheel', '喚醒日輪'],
  skyport: ['Light the mooring beacons', '點亮繫船燈'],
  tidebell: ['Ring the tide bell', '敲響潮音鐘'],
  moonroot: ['Wake the lantern tree', '喚醒月華古樹'],
  carillon: ['Sound the abbey bell', '敲響修院之鐘'],
  starbay: ['Call the starwhale', '呼喚星鯨'],
}
// The abbey, bay, falls and pavilion are independent stops. Original saves keep the three
// signal circuit, including its single core, in any order of discovery.
const circuit = ['skyport', 'tidebell', 'moonroot']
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
