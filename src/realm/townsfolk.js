import * as T from 'three'
import { townAtelier } from './town-art-atelier.js'
import { outfit } from './town-art-outfits.js'
import { clamp, orchard } from './valley.js'
import { keepers, keeperById } from './constellations.js'
import { loomCrew } from './loom-crew.js'

export const townsfolkEyes = {
  pip: 1.26, juniper: 1.34, wick: 1.4, lark: 1.41, reed: 1.45, bram: 1.37, luma: 1.39,
  niva: 1.4, sorrel: 1.25, pavo: 1.38, flint: 1.42,
  ...Object.fromEntries([...keepers, ...Object.values(loomCrew)].map(k => [k.id, k.eyes])),
}
const { sin, cos, PI, atan2, acos, hypot } = Math

function bone(parent, name, x, y, z) {
  const joint = new T.Bone()
  joint.name = name
  joint.position.set(x, y, z)
  parent.add(joint)
  return joint
}

const legLength = 0.468,
  hipY = 0.546

// Three normally walks the entire bone hierarchy even for hidden groups.
// No collisions depend on the visual rig. Rebuild it on the next visible frame.
class ResidentRig extends T.Group {
  updateMatrixWorld(force) {
    if (this.visible) super.updateMatrixWorld(force)
  }
}

function character(id, tools, shadow) {
  const root = new ResidentRig()
  root.name = id
  const pelvis = bone(root, 'Hips', 0, hipY, 0)
  const body = bone(pelvis, 'Chest', 0, 0, 0)
  const head = bone(body, 'Face', 0, 1.26 - hipY, 0)
  const wave = bone(body, 'Greeting', -0.257, 0.863 - hipY, 0)
  const carry = bone(body, 'Carry', 0.257, 0.863 - hipY, 0)
  const legs = [-1, 1].map((side) => {
    const hip = bone(pelvis, 'Hip', side * 0.114, 0, 0)
    const knee = bone(hip, 'Knee', 0, -legLength / 2, 0)
    return { side, hip, knee, ankle: bone(knee, 'Ankle', 0, -legLength / 2, 0) }
  })
  const b = {
    root,
    pelvis,
    body,
    head,
    legs,
    wave,
    carry,
    eyes: bone(head, 'Eyes', 0, 0, 0),
    tail: bone(body, 'Tail', 0, 0, -0.227),
    elbow: bone(wave, 'Elbow', -0.047, -0.155, 0.045),
    wrist: bone(carry, 'Delivery', 0.113, -0.177, 0.267),
  }
  outfit(id, tools, b)
  tools.build(root)
  body.position.y = hipY - 0.505
  const spot = shadow.clone()
  spot.rotation.x = -PI / 2
  spot.position.y = 0.006
  root.add(spot)
  root.visible = false
  root.scale.setScalar(townsfolkEyes[id] / 1.26)
  return b
}

// The sole stays fixed to the paving for the planted half of every step.
// Distance drives phase so waiting, chatting or a slower caravan cannot
// make the character run in place. Knees bend forward on the return arc.
function step(leg, phase, weight, height) {
  const u = (phase + (leg.side > 0 ? 0.5 : 0)) % 1
  const swing = Math.max(0, (u - 0.5) * 2)
  const lift = sin(PI * swing) ** 2 * weight
  const z = 0.195 * weight * (u < 0.5 ? 1 - 4 * u : -cos(PI * swing))
  const y = height - 0.078 - 0.093 * lift
  const angle = acos(clamp(hypot(y, z) / legLength, 0, 1))
  const tilt = atan2(z, y)
  leg.hip.rotation.x = -tilt - angle
  leg.knee.rotation.x = 2 * angle
  leg.ankle.rotation.x = tilt - angle + 0.24 * lift * cos(PI * swing)
}

function pose(b, actor, time, camera, motion, response) {
  const { root, head, body, pelvis } = b
  const { x, y, z, id, yaw = 0, activity, talking } = actor
  const t = motion ? time + (id === 'pip' ? 0 : id === 'juniper' ? 1.86 : 3.22) : 0
  const weight = motion && !talking && actor.speed > 0 ? 1 : 0
  const dt = time - b.time
  b.time = time
  const smooth = motion && !talking && dt > 0 && dt < 0.25
  const walk = (b.walk = smooth ? weight + (b.walk - weight) * Math.exp(-dt * 21) : weight)
  const phase = ((actor.stride || 0) / (0.78 * root.scale.x)) % 1
  const swing = cos(phase * PI * 2) * walk
  const bob = 0.505 - 0.017 * swing * swing
  pelvis.position.y = bob
  step(b.legs[0], phase, walk, bob)
  step(b.legs[1], phase, walk, bob)
  body.rotation.set(
    0.062 * walk + 0.017 * sin(t * 2.3),
    -0.103 * swing,
    0.023 * sin(t * 1.7) + 0.037 * swing,
  )
  const greeting = motion ? actor.greeting || 0 : 0
  const ranger = id === 'reed'
  const grower = id === 'bram'
  // Give the reed pipe a sustained note. Lower it to greet a passer-by.
  let job = 0
  if (motion && activity === 'work' && !talking) {
    if (grower) {
      if (!Number.isFinite(actor.lookX) && !greeting)
        job = x < orchard.x - 5 ? actor.pour ?? 0 : (0.5 + 0.5 * sin(t * 2.04)) ** 2
    } else if (!ranger) job = (0.5 + 0.5 * sin(t * 2.04)) ** 2
    else if (!Number.isFinite(actor.lookX)) job = actor.whistle ?? 0
  }
  const work = (b.work = smooth ? job + (b.work - job) * Math.exp(-dt * 12) : job)
  // Residents answer once per spoken line, rather than bobbing in a
  // perpetual loop. Hold items upright as the free hand opens.
  const beat = motion && talking && response?.reply
    ? sin(PI * Math.min(1, response.replyAge / 1.16)) ** 2 : 0
  const lively = response?.reply === 'joy'
  const reply = motion && activity === 'chat' && !talking
    ? sin(t * 4.5) * 0.068
    : beat * (lively ? -0.12 : response?.reply === 'quiet' ? 0.055 : 0.135)
  body.rotation.y += beat * 0.1
  b.wave.rotation.set(-0.44 * swing - 0.76 * greeting - 0.083 * work, 0, -0.114 - 1.13 * greeting)
  b.elbow.rotation.set(
    -0.124 - (1.04 + 0.11 * sin(t * 10)) * greeting,
    -0.046,
    greeting * (-1.36 + 0.31 * cos(t * 9)),
  )
  const bobArm = 0.036 * sin(t * 2.3) + 0.098 * swing - 0.075 * greeting
  if (actor.loom && actor.feeding) {
    // Cup the feed in the left hand, scatter with the free wrist.
    body.rotation.x += 0.22 * work
    b.carry.rotation.set(bobArm - 0.55 * work, -0.33 * work, 0.09)
    b.wrist.rotation.set(0.58 * work, 0.76 * work, -0.1)
    b.wave.rotation.x -= 0.86 * work
    b.elbow.rotation.x -= 0.64 * work
    b.elbow.rotation.y -= 0.87 * (1 - work)
  } else if (actor.loom) {
    const weaving = id === 'iri'
    const angle = bobArm - (weaving ? 0.25 : 1.18) * work - 0.1 * beat
    b.carry.rotation.set(angle, (weaving ? -0.38 : 0.34) * work, 0.09)
    b.wrist.rotation.set(-angle, (weaving ? 2.15 : -0.42) * work, -0.09)
    b.wave.rotation.x -= (weaving ? 1.19 : 0.36) * work
    b.elbow.rotation.x -= (weaving ? 0.35 : 0.54) * work
    b.elbow.rotation.y -= (weaving ? 1.26 : 0.18) * work
    body.rotation.x += (weaving ? 0.09 : -0.11) * work
  } else if (actor.keeper) {
    const sight = id === 'ori' || id === 'brine'
    const craft = id === 'fern' || id === 'nori' || id === 'tavi'
    const lift = sight ? 1.36 : craft ? 0.29 : id === 'rivet' ? 0.43 : 0.66
    const angle = bobArm - lift * work - 0.15 * beat
    const twist = id === 'rivet' ? -0.82 : id === 'fia' ? 0.62 : 0.08
    b.carry.rotation.set(angle, (sight ? -0.66 : -0.24) * work, 0.06 + 0.04 * greeting)
    b.wrist.rotation.set(-angle, twist * work, -0.06 + (id === 'marlow' ? 0.35 : 0.06) * work)
    b.wave.rotation.x -= (craft ? 1.12 : 0.35) * work
    b.elbow.rotation.x -= (craft ? 0.58 : 0.8) * work
    b.elbow.rotation.y -= (craft ? 1.34 : 0.1) * work
    body.rotation.x += (sight ? -0.11 : craft ? 0.18 : 0.06) * work
  } else if (actor.field) {
    const warn = motion && !talking ? actor.signal ?? 0 : 0
    const trade = motion && !talking ? actor.handoff ?? 0 : 0
    const lift = id === 'niva' ? work * 1.28 : id === 'pavo' ? work * 0.74
      : id === 'flint' ? work * -0.32 : work * 0.24
    const angle = bobArm - lift - beat * 0.16 - trade * 0.82
    b.carry.rotation.set(angle, id === 'niva' ? -0.57 * work : 0, 0.11 + warn * 0.18)
    b.wrist.rotation.set(-angle + (id === 'flint' ? 0.84 * work : 0), 0, -0.08 - warn * 0.18)
    const reach = id === 'sorrel' || id === 'flint'
    b.wave.rotation.x -= warn + (reach ? 0.91 : 0.35) * work
    b.elbow.rotation.x -= (id === 'niva' ? 1.18 : 0.47) * work
    b.body.rotation.x += (reach ? 0.32 : -0.08) * work + trade * 0.12
  } else if (id === 'luma') {
    const signal = motion && !talking ? actor.signal || 0 : 0
    const lift = bobArm - 0.53 * work - 1.06 * signal - 0.18 * beat
    b.carry.rotation.set(lift, -0.23 * work, 0.06 + 0.27 * signal)
    b.wrist.rotation.set(-lift, 0.34 * sin(t * 1.8), -0.05 - 0.23 * signal)
    b.wave.rotation.x -= 0.8 * work
    b.elbow.rotation.x -= 0.73 * work
    body.rotation.x -= signal * 0.105
  } else if (grower) {
    // The handle pivots inside the paw. Keep the basket upright on the
    // trail, then swing it clear of the apron before tipping at the trough.
    const feed = x < orchard.x - 5 ? work : 0
    const pick = x > orchard.x + 5 ? work : 0
    const press = work - feed - pick
    const lift = bobArm - 0.39 * feed - 0.18 * pick - 0.07 * press
    b.carry.rotation.set(lift, 0.27 * feed, 0.06 + 0.19 * feed)
    b.wrist.rotation.set(-lift + 1.37 * feed, -1.13 * feed, -0.045 - 0.04 * swing, 'YXZ')
    b.wave.rotation.x -= 1.63 * pick + 0.94 * press + 0.37 * feed
    b.elbow.rotation.x -= 0.78 * pick + 0.49 * press + 0.34 * feed
    b.wave.rotation.z -= 0.26 * pick
    body.rotation.x += 0.136 * feed + 0.11 * press
    body.rotation.y += 0.15 * pick - 0.18 * press + 0.69 * feed
  } else if (ranger) {
    // The shoulder lifts the wing while the wrist turns the mouthpiece
    // inwards. At full extension the pipe meets the tip of the bill.
    const lift = bobArm * (1 - work) - 1.05 * work
    b.carry.rotation.set(lift, -0.402 * work, 0.03 - 0.27 * work)
    b.wrist.rotation.set(-lift + 0.945 * work, 0, 0.1 + 0.2 * work)
  } else {
    const raise =
      id === 'lark'
        ? 0.51 * work - 0.17 * job ** 6
        : (id === 'pip' ? 0.53 : id === 'juniper' ? 0.58 : 0.86) * work
    const sway = bobArm - raise
    b.carry.rotation.set(sway, id === 'wick' ? 0.36 * work : -0.31 * work, 0.03 + 0.15 * work)
    b.wrist.rotation.x =
      id === 'pip' ? 0.35 * work : id === 'lark' ? -sway : -sway + 0.096 * sin(t * 2.27)
  }
  if (beat > 0) {
    b.elbow.rotation.x -= beat * (lively ? 1.42 : 0.87)
    b.wave.rotation.z -= beat * (lively ? 0.52 : 0.23)
    b.wave.rotation.x -= 0.35 * beat
    b.elbow.rotation.z -= 0.26 * beat
  }
  b.tail.rotation.set(0.11 * swing, 0.22 * sin(t * 2.23) + 0.19 * swing, 0)

  const gazeX = talking ? camera.x : actor.lookX
  const gazeZ = talking ? camera.z : actor.lookZ
  let pan = 0,
    tilt = 0
  if (Number.isFinite(gazeX) && Number.isFinite(gazeZ)) {
    const dx = gazeX - x,
      dz = gazeZ - z
    const turn = atan2(dx, dz) - yaw
    // Ease back to a forward gaze as a passer-by crosses behind the head.
    const angle = atan2(sin(turn), cos(turn))
    const focus = clamp(3.1 - Math.abs(angle), 0, 1)
    pan = clamp(angle, -0.94, 0.94) * focus
    const target = talking ? camera.y : (actor.lookY ?? y + 1.54)
    tilt = clamp(atan2(y + townsfolkEyes[id] - target, hypot(dx, dz)), -0.31, 0.29) * focus
  } else if (motion) {
    pan = 0.17 * sin(t * 0.92) + (id === 'wick' ? 0.48 : 0.29) * work
    tilt = (id === 'wick' ? -0.19 : 0.21) * work
    if (id === 'kestrel') tilt = -0.21 * work
    if (actor.keeper && (activity === 'look' || id === 'ori' || id === 'brine'))
      tilt = activity === 'look' ? -0.18 + 0.06 * sin(t) : -0.11 * work
    if (grower && x > orchard.x + 5) {
      pan -= 0.7 * work
      tilt -= 0.52 * work
    }
    if (grower && x < orchard.x - 5) pan -= 0.71 * work
  }
  b.pan = smooth ? pan + (b.pan - pan) * Math.exp(-dt * 10) : pan
  b.tilt = smooth ? tilt + (b.tilt - tilt) * Math.exp(-dt * 10) : tilt
  const free = ranger ? 1 - work : 1
  head.rotation.set(
    (b.tilt + reply + 0.044 * sin(t * 2.9)) * free,
    (b.pan + 0.054 * swing) * free,
    (0.075 * beat - 0.098 * greeting + 0.041 * sin(t * 1.9)) * free,
    'YXZ',
  )
  const blink = Math.abs(((t + 0.14 * sin(t * 1.3)) % 3.43) - 1.36)
  b.eyes.scale.y = Math.min(1, 0.062 + blink * 11)
}

export function townsfolk(scene, texture, low = false, stage = false) {
  const tools = townAtelier(low)
  const shade = new T.Mesh(
    new T.PlaneGeometry(1.32, 1.03),
    new T.MeshBasicMaterial({
      map: texture,
      color: 0x140b2b,
      opacity: 0.81,
      transparent: true,
      depthWrite: false,
    }),
  )
  const list = []
  const byId = Object.create(null)
  function add(id) {
    const person = character(id, tools, shade)
    scene.add(person.root)
    list.push(person)
    byId[id] = person
  }
  const ids = Object.keys(townsfolkEyes)
  for (const id of ids) if (!stage || !(keeperById[id] || loomCrew[id])) add(id)
  const range = low ? 32 : 45
  let frame = 0
  return {
    *prepare() {
      for (const id of ids) {
        if (byId[id]) continue
        add(id)
        yield list.length / ids.length
      }
    },
    update(actors, time, camera, motion = true, speaker = null, response = null) {
      ++frame
      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i],
          b = byId[actor.id]
        if (!b || actor.activity === 'sleep' || (speaker != null && speaker !== actor.id)) continue
        const { root } = b
        const dx = camera.x - actor.x,
          dy = camera.y - actor.y,
          dz = camera.z - actor.z
        const limit = root.visible ? range : range - 3
        if (dx * dx + dy * dy + dz * dz > limit * limit) continue
        b.frame = frame
        root.visible = true
        root.position.set(actor.x, actor.y, actor.z)
        root.rotation.y = actor.yaw ?? 0
        pose(b, actor, time, camera, motion, response)
      }
      for (let i = 0; i < list.length; i++)
        if (list[i].frame !== frame) list[i].root.visible = false
    },
  }
}
