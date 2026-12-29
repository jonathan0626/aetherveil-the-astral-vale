import { habitats } from './habitat-data.js'
import { tendHabitat } from './habitats.js'
import { homeGrid } from './patrol-grid.js'
import { roadResidents } from './road-residents.js'
import { loomResidents } from './loom-crew.js'
import { loomMeal } from './wildlife.js'

// One closed circuit per game hour. Both shifts meet at the same shelter
// so a change of guard never snaps the character to another street.
const north = Math.PI, east = Math.PI / 2, west = -east
export const workers = {
  niva: {
    en: 'Niva', zh: '雪芮', role: ['Kite warden', '雪原巡守員'], hue: 0x80d6ff,
    start: 5, end: 20, bed: 0, duty: ['Scouting the ridge', '巡視雪脊'],
    path: [
      [0, -3.1, 2.7, 'rest', east], [5, -3.1, 2.7],
      [11, -2.9, -2.95, 'work', north], [20, -2.9, -2.95],
      [26, 2.9, -2.7, 'look', north], [34, 2.9, -2.7],
      [40, 3.3, 2.3, 'look', west], [47, 3.3, 2.3], [51, 0.2, 1.2],
      [55, -3.1, 2.7, 'rest', east], [60, -3.1, 2.7],
    ],
  },
  sorrel: {
    en: 'Sorrel', zh: '栗芽', role: ['Seed collector', '採種師'], hue: 0xf6c361,
    start: 6, end: 19, bed: 0, duty: ['Collecting seed', '採集花種'],
    path: [
      [0, -3.3, 2.5, 'rest', east], [7, -3.3, 2.5],
      [13, -2.95, -2.95, 'work', north], [26, -2.95, -2.95],
      [30, -1.05, -1.8, 'chat', east], [41, -1.05, -1.8],
      [45, -3.55, -0.3, 'look', north], [53, -3.55, -0.3], [60, -3.3, 2.5],
    ],
  },
  pavo: {
    en: 'Pavo', zh: '靛羽', role: ['Lantern keeper', '夜燈師'], hue: 0xb3a3ff,
    start: 17, end: 8, bed: 1, duty: ['Lighting the orchids', '為蘭花點燈'],
    path: [
      [0, 3.23, 2.5], [7, 3, -3.2, 'work', north], [21, 3, -3.2],
      [25, 1.05, -1.8, 'chat', west], [41, 1.05, -1.8],
      [45, 3, -2.8, 'look', north], [52, 3, -2.8], [60, 3.23, 2.5],
    ],
  },
  flint: {
    en: 'Flint', zh: '烏炭', role: ['Vent smith', '地火鍛匠'], hue: 0xff9e59,
    start: 8, end: 23, bed: 1, duty: ['Raking the coals', '疏通火口'],
    path: [
      [0, 3.3, 0.78, 'rest', west], [9, 3.3, 0.78],
      [16, 2.9, -3.05, 'work', north], [30, 2.9, -3.05],
      [36, -2.85, -2.8, 'look', north], [45, -2.85, -2.8],
      [49, -1, -1], [55, 3.3, 0.78, 'rest', west], [60, 3.3, 0.78],
    ],
  },
}

function shelter(spec, stops, home) {
  const [, x, z] = spec.path[0]
  const facing = x < 0 ? east : west
  return stops([
    [0, x, z, 'rest', facing], [26, x, z], [30, x * 0.62, z - 1, 'look', north],
    [44, x * 0.62, z - 1], [48, x, z, 'rest', facing], [60, x, z],
  ], home)
}

function watch(a, target) {
  if (a.lookX != null || !target) return
  a.lookX = target.x
  a.lookY = target.resident ? target.y + (target.eyeLevel ?? 1.23) : target.y ?? a.y + 0.4
  a.lookZ = target.z
}

export function fieldCrew(stops, resident, move) {
  const all = []
  const regions = habitats.map(({ home, wardens }) => {
    const team = wardens.map((id) => {
      const spec = workers[id]
      const actor = resident({
        id, ...spec, field: true, legs: stops(spec.path, home), camp: shelter(spec, stops, home),
        tended: false, event: '', offDuty: false, handoff: 0,
      }, home)
      all.push(actor)
      return actor
    })
    return { home, team }
  })
  for (const outpost of [...roadResidents(stops, resident), loomResidents(stops, resident)]) {
    regions.push(outpost)
    all.push(...outpost.team)
  }
  const query = homeGrid(regions, 128)
  let district, candidate
  const origin = { x: Infinity, z: Infinity }
  const choose = (region) => {
    if ((region.home.x - origin.x) ** 2 + (region.home.z - origin.z) ** 2 < 96 ** 2)
      candidate = region
  }
  function update(hour, p, dt, world, jump, local) {
    if (!p || p.court) {
      district = null
      return
    }
    if ((p.x - origin.x) ** 2 + (p.z - origin.z) ** 2 >= 10 ** 2) {
      origin.x = p.x
      origin.z = p.z
      candidate = null
      query(p, 96, choose)
    }
    const previous = district
    district = candidate &&
      (p.x - candidate.home.x) ** 2 + (p.z - candidate.home.z) ** 2 < 85 ** 2 ? candidate : null
    if (!district) return
    const { team, home } = district
    const b = local?.home === home ? local : null
    const snap = jump || district !== previous
    for (const a of team) {
      move(a, hour, dt, p, world, snap)
      if (a.loom) {
        a.feeding = a.activity === 'work' && loomMeal(a.id, hour)
        if (a.feeding && a.lookX == null) {
          const bird = a.id === 'iri'
          a.lookX = home.x + (bird ? -8.1 : 8)
          a.lookY = home.y + (bird ? 0.85 : 0.6)
          a.lookZ = home.z + (bird ? 5.8 : 4.7)
        } else if (a.activity === 'look' && a.lookX == null) {
          a.lookX = home.x
          a.lookY = home.y + 8
          a.lookZ = home.z - 4
        }
        continue
      }
      if (a.keeper) continue
      a.event = b?.event || ''
      a.signal = 0
      a.handoff = 0
      if (!b) continue
      const tending = a.activity === 'work'
      if (tending && !a.tended && !snap && dt > 0) tendHabitat(b, a)
      a.tended = tending
      if (a.event === 'hunt' || a.event === 'duel' || a.event === 'alarm') {
        a.signal = a.offDuty || a.lookX != null ? 0 : 1
        watch(a, b.animals[b.animals.length - 1])
      } else if (a.activity === 'look' || tending) {
        watch(a, b.beds[a.bed].visitor ?? b.beds[a.bed])
      }
    }
    // The seed trade is a hand-off: the lantern keeper can spot an ambush
    // for the next patrol. The two only meet during overlapping shifts.
    if (team.length === 2) {
      const [grower, keeper] = team
      for (const a of team) {
        if (a.activity !== 'chat') continue
        const neighbour = a === grower ? keeper : grower
        if (neighbour.activity !== 'chat') a.activity = 'look'
        else watch(a, neighbour)
      }
      if (b && grower.activity === 'chat' && keeper.activity === 'chat') {
        b.watch = b.now + 4
        grower.event = keeper.event = 'exchange'
        // One pass of the seed basket and a lamp raised in return. The
        // hands settle before either character steps onto the next path.
        const minute = (hour * 60) % 60 - 30
        grower.handoff = Math.sin(Math.min(1, minute / 5.5) * Math.PI) ** 2
        keeper.handoff = Math.sin(Math.max(0, minute / 5.5 - 1) * Math.PI) ** 2
      }
    }
    return team
  }
  return { all, update }
}
