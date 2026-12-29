import { habitats, fauna, fieldStage, studyBed } from './habitat-data.js'
import { animateAnimal, decide, prepareHelper, separation, wake } from './foraging.js'
import { habitatBudget, sensePeriod } from './frame-budget.js'
import { homeGrid } from './patrol-grid.js'
import { terraceSpacing } from './terrace-spacing.js'

function patch(definition, settings) {
  const { home, refuge } = definition
  const animals = [], families = {}
  const point = ([x, z]) => ({ x: home.x + x, z: home.z + z })
  const beds = definition.beds.map((bed, index) => ({
    ...point(bed), index, food: bed[2], grow: bed[3], ready: 0, feedings: 0, visitor: null,
  }))
  for (const { id, cap, reserve, dens } of definition.groups) {
    const family = { count: cap, cap, reserve, members: [], until: 0 }
    families[id] = family
    for (let i = 0; i < cap; i++) {
      const den = point(dens[i])
      const lift = id === 'kite' ? 3.4 : id === 'sunbird' ? 1.6 : 0
      const index = animals.length
      const a = {
        ...den, den, id, kind: fauna[id], index, side: i % 2, floor: home.y, y: home.y + lift,
        lift, altitude: lift, bank: 0, pace: 0, speed: 0, stride: i * 2, round: i, live: true,
        tx: den.x, tz: den.z, yaw: 0, heading: 0, next: index * 0.03, ready: 4.5,
        bed: null, target: null, pollen: false, activity: 'listen', until: i * 0.65,
        emerging: 0, returnAt: 0, markX: 0, markZ: 0,
      }
      animals.push(a)
      family.members.push(a)
    }
  }
  // No pool expansion in play. A new lair has to fit the same budget.
  if (animals.length > habitatBudget.slots || beds.length > habitatBudget.beds ||
      definition.wardens.length > habitatBudget.workers)
    throw new RangeError('Field population exceeds the terrace budget')
  const b = {
    home, id: home.id, animals, families, beds, refuge, now: 0, turn: 0, hour: 9,
    stage: 0, helper: null, guard: 0, watch: 0, secondVent: 0, grounded: false,
    pilot: null, quiet: false, noise2: 0, event: '', eventUntil: 0, witnessed: false,
    report(event, seconds) {
      b.event = event
      b.eventUntil = b.now + seconds
    },
    witness() {
      if (b.stage !== 2 || fieldStage(settings, b.id) !== 2) return
      settings.fieldwork[b.id] = b.stage = 3
      b.helper = null
      b.secondVent = b.now + 32
      b.witnessed = true
      b.report('success', 6)
    },
  }
  return b
}

// The wards have distinct jobs, with effects at their actual work site,
// not when an unseen NPC passes a clock boundary in a different district.
export function tendHabitat(b, worker) {
  if (!b || worker.home !== b.home || separation(worker, b.beds[worker.bed]) > 3 ** 2) return
  const bed = b.beds[worker.bed]
  if (worker.id === 'niva') {
    b.guard = b.now + 4.2
    bed.ready = b.now
    b.report('watch', 4)
  } else if (worker.id === 'sorrel') {
    bed.ready = b.now
    b.report('plant', 4)
  } else if (worker.id === 'pavo') {
    b.watch = b.now + 8
    b.report('lantern', 5)
  } else if (worker.id === 'flint') {
    b.secondVent = Math.max(b.secondVent, b.now + 8)
    b.report('rake', 5)
  }
}

const margin = 12
export function createHabitats(settings) {
  const space = terraceSpacing()
  const patches = habitats.map((h) => patch(h, settings))
  const query = homeGrid(patches, 144)
  const centre = { x: Infinity, z: Infinity }
  let candidate, now = 0, startled = 0
  const state = {
    activeCount: 0, local: null, pressure: 0, safe: false, decisions: 0,
    update, disturb, use, objective,
  }
  function select(b) {
    if (separation(centre, b.home) < (habitatBudget.radius + margin) ** 2) candidate = b
  }
  function locate(p) {
    if (p.court) return null
    if (separation(p, centre) >= margin ** 2) {
      centre.x = p.x
      centre.z = p.z
      candidate = null
      // The three terraces are separated by more than twice the wake radius.
      query(p, habitatBudget.radius + margin, select)
    }
    return candidate && separation(p, candidate.home) < habitatBudget.radius ** 2 ? candidate : null
  }
  function disturb(p) {
    const b = state.local
    if (b && !p.court && Math.abs(p.y - b.home.y) < 5 && separation(p, b.home) < 20 ** 2)
      startled = now + 1.3
  }
  function objective(p) {
    const b = state.local
    if (!b || fieldStage(settings, b.id) !== 1 || !p.onGround || p.flying || p.court ||
        p.landing || Math.abs(p.y - b.home.y) > 1.35) return
    const bed = b.beds[studyBed(b.id)]
    const d = separation(p, bed)
    if (d > 2.65 ** 2) return
    if (d > 0.58 && (bed.x - p.x) * Math.sin(p.yaw) - (bed.z - p.z) * Math.cos(p.yaw)
      < 0.45 * Math.sqrt(d)) return
    return bed
  }
  function use(p) {
    if (!objective(p)) return false
    const b = state.local
    settings.fieldwork[b.id] = 2
    b.beds[studyBed(b.id)].ready = 0
    b.report('ready', 3)
    return true
  }

  function update(p, dt) {
    now += dt
    const b = locate(p)
    const entering = state.local !== b
    state.local = b
    state.activeCount = state.decisions = 0
    state.safe = false
    if (!b) return
    const d2 = separation(p, b.home)
    b.grounded = Math.abs(p.y - b.home.y) < 3.2
    state.safe = b.grounded && d2 < b.refuge ** 2
    b.now = now
    b.pilot = p
    b.hour = Number.isFinite(settings.hour) ? settings.hour : settings.night ? 21 : 9
    if (now >= b.eventUntil) b.event = ''
    const running = p.vx * p.vx + p.vz * p.vz > 6.75 ** 2
    b.noise2 = startled > now ? 7.6 ** 2 : running ? 4.6 ** 2 : 1.7 ** 2
    b.quiet = state.safe && p.onGround && !p.landing && !running && !p.flying &&
      p.z > b.home.z - 2.3 && startled <= now &&
      separation(p, b.beds[0]) >= 3.2 ** 2 && separation(p, b.beds[1]) >= 3.2 ** 2
    const stage = fieldStage(settings, b.id)
    if (stage !== b.stage) {
      b.helper = null
      b.stage = stage
      if (stage === 2) {
        b.settled = now + 2.25
        prepareHelper(b)
      }
    }
    const period = sensePeriod(d2, state.pressure)
    for (const a of b.animals) {
      if (!a.live) {
        // Only an expired, vacant slot can recover. Re-enter through the
        // den, never appear on top of the player or next to a feeding bed.
        if (now < a.returnAt || (b.grounded && separation(p, a.den) < 3.2 ** 2)) continue
        const group = b.families[a.id]
        if (group.count >= group.cap) continue
        wake(a, now)
        group.count++
      }
      if (entering && !a.emerging) {
        a.next = now + period * a.index / b.animals.length
        if (a.kind.hunt) {
          // Cancel an unseen strike rather than resuming at contact.
          a.target = null
          a.activity = 'listen'
          a.ready = Math.max(a.ready, now + 4)
        }
      }
      if (dt <= 0) continue
      if (now >= a.next && !a.emerging) {
        decide(a, b)
        // Stagger on actor id even after a slow frame or a tier change.
        const nextPeriod = a.activity === 'tell' || a.activity === a.kind.hunt ? Math.min(period, 0.12) : period
        a.next = now + nextPeriod * (1 + a.index * 0.022)
        state.decisions++
      }
      animateAnimal(a, dt)
    }
    // A predator can catch a member processed earlier in this same tick.
    for (const id in b.families) state.activeCount += b.families[id].count
    if (dt > 0) space(b)
  }
  return state
}
