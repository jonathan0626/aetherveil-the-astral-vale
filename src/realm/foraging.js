import { onShift } from './habitat-data.js'

export const separation = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const flying = (a) => a.id === 'sunbird'
const arrived = (a) => (a.x - a.tx) ** 2 + (a.z - a.tz) ** 2 < 0.035

// Pose and locomotion have separate clocks. Decisions only set waypoints,
// even a distant kite still banks and glides between them on every frame.
function head(a, activity, x, z, lift, speed, until = 0) {
  a.activity = activity
  a.tx = x
  a.tz = z
  a.altitude = lift
  a.pace = speed
  a.until = until
}
function face(a, target) {
  a.heading = Math.atan2(target.x - a.x, target.z - a.z)
}
function hold(a, activity, until, lift = 0) {
  head(a, activity, a.x, a.z, lift, 0, until)
}
function release(a) {
  if (a.bed?.visitor === a) a.bed.visitor = null
  a.bed = null
}

function rest(a, b) {
  release(a)
  const nest = a.den
  const lift = a.kind.perch ?? 0
  if (separation(a, nest) > 0.05) {
    // Approach above the other animals. Descend only over the nest.
    head(a, 'return', nest.x, nest.z, lift ? (flying(a) ? 1.15 : 2.1) : 0, a.kind.speed)
    return
  }
  if (lift && a.lift > lift + 0.055) {
    head(a, 'settle', nest.x, nest.z, lift, a.kind.speed)
    return
  }
  const wake = (b.now + a.index * 3) % 19 < 1.7
  if (wake) face(a, b.beds[a.side])
  hold(a, wake ? 'listen' : 'rest', 0, lift)
}

// A single alarm belongs to the local family. A receiver never rebroadcasts
// the alarm, so a frightened herd can't keep itself panicked indefinitely.
function scatter(a, b) {
  release(a)
  a.pollen = false
  if (a.id === 'pangolin') {
    hold(a, 'curl', b.now + 2.8)
    return
  }
  const x = a.den.x, z = a.den.z
  const close = separation(a, a.den) < 1.6 || separation(b.pilot, a.den) < 3
  head(a, 'flee', close ? b.home.x + (a.x < b.home.x ? 3.7 : -3.7) : x,
    close ? b.home.z - 7.5 : z, flying(a) ? 2.85 : 0, a.kind.escape, b.now + 2.3)
}

function alarm(a, b) {
  const group = b.families[a.id]
  if (group.until > b.now) return
  group.until = b.now + 1.8
  group.x = a.x
  group.z = a.z
  group.trigger = a
  b.report('alarm', 3)
}

function frightened(a, b) {
  const group = b.families[a.id]
  if (a.activity === 'flee' || a.activity === 'curl') {
    if (a.until > b.now) return true
    hold(a, 'listen', b.now + 1, flying(a) ? 2.1 : 0)
    return true
  }
  // Passing overhead is harmless. Running through a bed or casting nearby
  // is more disruptive than waiting at the observation point.
  const close = b.grounded && separation(a, b.pilot) < b.noise2
  if (close && group.until <= b.now) alarm(a, b)
  if (close || (group.until > b.now && separation(group, a) < a.kind.alarm ** 2)) {
    scatter(a, b)
    return true
  }
  return false
}

function browse(a, b) {
  const kind = a.kind
  if (frightened(a, b)) return
  const assist = b.stage === 2 && b.id !== 'kiln' && b.helper === a
  if (!assist && !onShift(kind.awake, b.hour)) return rest(a, b)
  const bird = flying(a)
  const lift = bird ? 1.42 : 0
  if (b.now < a.until) return
  const bed = a.bed
  if (bed) {
    if (a.activity === 'seek') {
      if (!arrived(a)) return
      hold(a, bird ? 'sip' : a.id === 'hare' ? 'graze' : 'dig', b.now + (bird ? 1.5 : 2.25),
        bird ? 1.27 : 0)
      face(a, bed)
      b.report(a.activity, 2.5)
      return
    }
    bed.ready = b.now + bed.grow
    bed.feedings++
    if (a.id === 'pangolin') b.secondVent = b.now + 6.4
    if (assist) {
      if (bird && !a.pollen && bed.index === 0) {
        a.pollen = true
        b.report('pollen', 5)
      } else if (b.quiet && ((!bird && bed.index === 0) || (a.pollen && bed.index === 1))) {
        b.witness()
        a.pollen = false
      } else if (bird && bed.index === 1) {
        // A missed delivery must start at the source flower again.
        a.pollen = false
      }
    }
    release(a)
    a.side = 1 - bed.index
    if (!assist || b.stage !== 2) {
      hold(a, 'listen', b.now + 0.8, lift)
      return
    }
  }
  if (a.activity === 'range' && !arrived(a) && !assist) return
  if (a.activity === 'range' && !assist && a.round % 2) {
    hold(a, 'listen', b.now + 1.1 + a.index * 0.34, lift)
    return
  }
  const priority = assist ? (a.pollen ? 1 : 0) : a.side
  for (let n = 0; n < b.beds.length; n++) {
    const next = b.beds[(priority + n) % b.beds.length]
    if (assist && next.index !== priority) break
    if (next.food !== kind.food || next.visitor || (!assist && (next.ready > b.now ||
        (b.stage === 2 && b.id !== 'kiln')))) continue
    if (assist) next.ready = 0
    a.bed = next
    next.visitor = a
    const sign = next.index ? -1 : 1
    const reach = bird ? 0.57 : a.id === 'pangolin' ? 0.89 : 0.56
    head(a, 'seek', next.x + sign * reach, next.z + 0.13, lift, kind.speed)
    return
  }
  // Forage between blooms, fan out rather than orbiting a shared point.
  a.round++
  const phase = (a.index * 2.35 + a.round * 1.84)
  head(a, 'range', b.home.x + Math.sin(phase) * 3.4,
    b.home.z - 6.5 + Math.cos(phase) * 2.58, bird ? lift + 0.5 : 0, kind.speed * 0.83)
}

// Reserve one viable lineage even if a succession of hunts succeeds. The
// last survivor evades the strike, and taking a job protects its subject.
function catchPrey(a, b) {
  const target = a.target
  const family = b.families[target.id]
  alarm(target, b)
  const caught = target.live && target !== b.helper && family.count > family.reserve &&
      separation(a, target) < 0.95 ** 2 && target.activity !== 'flee'
  if (caught) {
    release(target)
    target.live = false
    target.returnAt = b.now + target.kind.cooldown
    target.pollen = false
    family.count--
    b.report('caught', 4)
  } else b.report('miss', 3)
  if (target.live) scatter(target, b)
  a.ready = b.now + a.kind.recovery * (caught ? 1.65 : 1)
  a.target = null
}

function hunt(a, b) {
  const kind = a.kind
  const wing = kind.hunt === 'stoop'
  const intruder = b.grounded && separation(a, b.pilot) < b.noise2 * (wing ? 0.58 : 1.2)
  if (a.activity === 'retreat' && b.now < a.until) return
  if (b.guard > b.now || intruder || (b.stage === 2 && b.id !== 'kiln')) {
    a.target = null
    a.ready = b.now + 2.5
    head(a, 'retreat', a.den.x, a.den.z, wing ? 3.85 : 0, kind.speed * 1.7, b.now + 1.2)
    return
  }
  if (!onShift(kind.awake, b.hour)) {
    a.target = null
    return rest(a, b)
  }
  if (a.activity === 'rest' || a.activity === 'return' ||
      a.activity === 'settle' || a.activity === 'listen')
    a.ready = Math.max(a.ready, b.now + 4)
  if (a.activity === 'tell') {
    if (a.until > b.now) return
    // Lock the strike to the last warned position. No homing on prey
    // that moved away while the bird spread its wings or the claws opened.
    head(a, kind.hunt, a.markX, a.markZ, wing ? 0.32 : 0, wing ? 10 : 5.5, b.now + 1.18)
    return
  }
  if (a.activity === kind.hunt) {
    if ((!arrived(a) || (wing && a.lift > 0.7)) && a.until > b.now) return
    catchPrey(a, b)
    head(a, 'retreat', a.den.x, a.den.z, wing ? 3.52 : 0, kind.speed * 1.45, b.now + 2.75)
    return
  }
  if (b.now >= a.ready) {
    const group = b.families[kind.prey]
    let d = kind.range ** 2, chosen
    // Only the declared prey group in this patch, never every actor in the world.
    for (const prey of group.members) {
      if (!prey.live || prey.emerging || prey.kind.flees !== a.id ||
          prey.activity === 'rest' || prey.activity === 'flee') continue
      const gap = separation(a, prey)
      // Wait a few beats for an animal to settle at a bed. After a
      // fruitless watch the predator takes a risk on a moving target.
      if (a.ready + 5.5 > b.now && prey.activity !== 'graze' && prey.activity !== 'sip') continue
      if (gap < d) {
        chosen = prey
        d = gap
      }
    }
    if (chosen) {
      a.target = chosen
      a.markX = chosen.x
      a.markZ = chosen.z
      face(a, chosen)
      hold(a, 'tell', b.now + kind.tell, wing ? 4.35 : 0)
      // Feeding animals are distracted. A lookout or an exposed target
      // can spoil the ambush, alerting the neighbours via one shared cue.
      const lookout = group.members[(chosen.index + 1) % group.cap]
      const spotted = lookout.live && !lookout.emerging && !lookout.bed &&
        separation(lookout, chosen) < chosen.kind.alarm ** 2
      if (chosen.activity === 'listen' || chosen.activity === 'range' || spotted ||
          group.count <= group.reserve || b.watch > b.now) alarm(chosen, b)
      else if (chosen.activity === 'graze' || chosen.activity === 'sip')
        chosen.until = Math.max(chosen.until, a.until + 1.25)
      b.report('hunt', kind.tell + 1)
      return
    }
  }
  if (wing) {
    // Elliptic patrol with a continuous heading. Position is still eased
    // by locomotion; returning from a missed stoop cannot teleport the kite.
    const theta = b.now * 0.73
    head(a, 'circle', b.home.x + 3.95 * Math.cos(theta), b.home.z - 6.5 + 3.2 * Math.sin(theta),
      3.12 + 0.4 * Math.sin(theta * 2), kind.speed)
  } else {
    if (a.activity === 'ambush' && a.until > b.now) return
    if (a.activity === 'stalk') {
      if (!arrived(a)) return
      face(a, b.beds[a.side])
      hold(a, 'ambush', b.now + 6.8)
      return
    }
    a.side = 1 - a.side
    const flower = b.beds[a.side]
    head(a, 'stalk', flower.x * 0.8 + b.home.x * 0.2, flower.z - 1.2, 0, kind.speed)
  }
}

function defend(a, b) {
  if (frightened(a, b)) return
  if (!onShift(a.kind.awake, b.hour) && b.stage !== 2) return rest(a, b)
  const rival = b.families[a.id].members[1 - a.side]
  const peaceful = b.stage === 2 || b.secondVent > b.now
  const bed = b.beds[peaceful ? a.side : 0]
  const step = a.side === 0 ? 1 : -1
  if (!peaceful && a.activity === 'yield' && b.now < a.until) return
  if (!peaceful && a.activity === 'display') {
    if (a.until > b.now) return
    if (rival.activity === 'display') {
      const loser = b.turn === 0 ? rival : a, winner = loser === a ? rival : a
      head(loser, 'yield', loser.den.x, loser.den.z, 0, 2.65, b.now + 8.1)
      hold(winner, 'bask', b.now + 5)
      b.turn = 1 - b.turn
      b.report('yield', 5)
      return
    }
  }
  // Leave space for both extended muzzles as the pair fans its gills.
  const x = bed.x + (peaceful ? step * 0.86 : 0.78 + a.side * 1.6)
  const z = bed.z - 1.08
  if ((a.x - x) ** 2 + (a.z - z) ** 2 > (peaceful ? 0.06 : 0.008)) {
    head(a, 'scent', x, z, 0, a.kind.speed)
    return
  }
  if (!peaceful && rival.activity === 'bask' && separation(a, rival) < 1.85 ** 2) {
    hold(a, 'display', b.now + 2.15)
    hold(rival, 'display', a.until)
    face(a, rival)
    face(rival, a)
    b.report('duel', 2.2)
    return
  }
  face(a, bed)
  hold(a, 'bask', b.now + 2)
  if (b.stage === 2 && b.quiet && b.now >= b.settled && rival.activity === 'bask' &&
      separation(rival, b.beds[rival.side]) < 2.5) b.witness()
}

export function decide(a, b) {
  if (a.kind.hunt) hunt(a, b)
  else if (a.kind.territory) defend(a, b)
  else browse(a, b)
}

export function animateAnimal(a, dt) {
  const dx = a.tx - a.x, dz = a.tz - a.z
  const d2 = dx * dx + dz * dz
  if (a.pace && d2 > 0.0001) {
    const distance = Math.sqrt(d2)
    const step = Math.min(distance, a.pace * dt)
    a.x += dx * step / distance
    a.z += dz * step / distance
    a.stride += step * (a.id === 'hare' ? 5.4 : 8)
    a.heading = Math.atan2(dx, dz)
    a.speed = a.pace
  } else a.speed = 0
  const angle = a.heading - a.yaw
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
  a.yaw += turn * Math.min(1, dt * 8.5)
  const bank = a.id === 'kite' && a.speed ? Math.min(0.62, Math.max(-0.62, turn * 1.66)) : 0
  a.bank += (bank - a.bank) * Math.min(1, dt * 5)
  a.lift += (a.altitude - a.lift) * Math.min(1, dt * (a.activity === 'stoop' ? 6.5 : 3.2))
  a.emerging = Math.max(0, a.emerging - dt / 1.35)
  a.y = a.floor + a.lift
}

export function wake(a, now) {
  const { x, z } = a.den
  a.x = x
  a.z = z
  a.live = true
  a.emerging = 1
  a.lift = 0
  a.next = now + 1.35
  head(a, 'emerge', x, z + 0.92, flying(a) ? 0.95 : 0, 0.61)
}

export function prepareHelper(b) {
  // Free both visiting spots once, even across a night-time reload. The
  // witness can then use a real, living animal rather than a quest clone.
  for (const a of b.animals) {
    if (a.bed) {
      release(a)
      a.activity = 'listen'
      a.until = 0
    }
    a.pollen = false
    if (!a.kind.hunt && a.live && !b.helper) b.helper = a
  }
  if (b.id === 'kiln') b.helper = null
}
