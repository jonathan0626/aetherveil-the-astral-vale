import { keeperFor } from './constellations.js'
import { lit, stepSite } from './star-trails.js'
import { sites, seals } from './valley.js'
import { echoes, canTravel } from './journey.js'
import { habitats, studyBed, fieldStage } from './habitat-data.js'
import { fieldNotes } from './field-notes.js'
import { frostveil, wingMarks } from './signals.js'
import { moonMint } from './mint-site.js'
import { windBells } from './windweave.js'
import { nextSluice, sluices } from './prism-springs.js'
import { pressStage, pressStops } from './orchard-life.js'
import { prisms } from './star-watch.js'

// Static endpoints are shared. A resident remains a reference to the real
// walker, so the light follows their work route rather than their last stop.
const mark = (home, x, z, en, zh) => ({
  x: home.x + x, z: home.z + z, y: home.y, hue: home.hue, type: 'path', en, zh,
})
const centres = new Map(sites.map(site => [site, mark(site, 0, 0, site.en, site.zh)]))
const wings = wingMarks.map(z => mark(frostveil, 0, z, 'Wing inlay', '發光翼印'))
const beds = new Map(habitats.map(({ home, beds }) => {
  const [x, z] = beds[studyBed(home.id)]
  return [home, mark(home, x, z, ...fieldNotes[home.id].plant)]
}))
const bridge = echoes.find(v => v.id === 'bridge')
const street = echoes.find(v => v.id === 'lantern')

// Physical controls stay on the local plan. Use the same points that drive
// interaction and guidance, including the shifted press and west prism.
const facilities = {
  home: [bridge], village: [street], falls: [moonMint],
  frostveil: wings, orchard: pressStops, aqueduct: sluices.map(v => v.point),
  cloudloom: windBells,
  moonsail: [prisms.west, prisms.east],
}
const pins = new Map(sites.map(s => [s, facilities[s.id] ?? (beds.has(s) ? [beds.get(s)] : [])]))
export const localControls = site => pins.get(site)

function localPoint(s, site, p, people) {
  const centre = centres.get(site)
  if (site.species) {
    const stage = fieldStage(s, site.id)
    if (stage === 1) return beds.get(site)
    if (stage === 2) return centre
    for (const a of people) if (a.home === site && !a.offDuty) return a
    for (const a of people) if (a.home === site) return a
    return centre
  }
  let speaker
  switch (site.id) {
    case 'home': return bridge
    case 'village': return street
    case 'falls': return moonMint
    case 'mistfen':
      if (s.fen !== 'heard') return centre
      speaker = 'reed'
      break
    case 'sunpost':
      if (s.mail) return centre
      speaker = 'pip'
      break
    case 'orchard': {
      const stop = pressStops[pressStage(s)]
      if (stop) return stop
      speaker = s.harvest === 'delivery' ? 'juniper' : 'bram'
      break
    }
    case 'moonsail':
      if (s.chart === 'ready') return centre
      if (s.chart === 'west') return prisms.east
      if (s.chart === 'east' || s.chart === 'chart') return prisms.west
      speaker = 'luma'
      break
    case 'frostveil': return s.wings === 3 ? centre : wings[s.wings === 1 ? 1 : 0]
    case 'aqueduct': return nextSluice(s, p)?.point ?? centre
    default: return centre
  }
  for (const a of people) if (a.id === speaker) return a
}

// Resolve once on map open. The outer landings can be 24 m south of
// the landmark, while flying high over one should not change the page.
export function localLandmark(p) {
  let best = 28 ** 2, here
  for (const site of sites) {
    const d = (site.x-p.x)**2 + (site.y-p.y)**2 + (site.z-p.z)**2
    if (d < best) {
      best = d
      here = site
    }
  }
  return here
}

// Only an explicit journal selection owns the last leg. No per-frame search
// of the world. Hand back to the road network for a delivery in another town,
// on leaving the local area, or if the player has yet to visit the pad.
export function starRoute(s, life) {
  const route = { site: null, place: null, point: null, asleep: null, start, update, stop, pageFor }
  // A letter changes the waypoint to the market, but the journal must still
  // offer the letter and its cancel action, not the local lantern challenge.
  function pageFor(place) {
    return route.site && route.place === place ? route.site : place
  }
  function stop() {
    route.site = route.place = route.point = route.asleep = null
  }
  function start(site) {
    if (!keeperFor(site) || lit(s, site) || s.departure) return false
    stop()
    route.site = site
    route.place = stepSite(s, site)
    return true
  }
  function update(p) {
    const { site } = route
    if (!site) return
    if (lit(s, site) || s.departure) return stop()
    const place = route.place = stepSite(s, site)
    route.point = route.asleep = null
    if (p.court || p.landing || p.flying || Math.abs(p.y - place.y) > 3 ||
        (p.x - place.x) ** 2 + (p.z - place.z) ** 2 > 32 ** 2 ||
        (!canTravel(s, place) && !seals.includes(place))) return
    const point = localPoint(s, site, p, life.present)
    if (point?.activity === 'sleep') route.asleep = point
    else route.point = point ?? null
  }
  return route
}
