import { lookout } from './bay-score.js'
import { conversationView } from './court-camera.js'
import { marketCamera } from './market-camera.js'
import { duskAt } from './daylight.js'
import { familiar } from './familiar.js'
import { awake, formOf } from './bond.js'
import { createRider } from '../rider/index.js'
import { createWand } from './wand.js'
import { guidingLight } from './guide.js'
import { traces } from './traces.js'
import { mix, clamp, ease } from './valley.js'
import { frostveil } from './signals.js'

// A portrait lens at the seal otherwise cuts both forewings off. Widen
// gradually along the aisle, without turning the player or changing aim.
export function cloisterLens(eye, aspect, aim) {
  if (aspect >= 0.72 || aim >= 1 || Math.abs(eye.x - frostveil.x) >= 16) return 0
  const r = Math.hypot(eye.x - frostveil.x, eye.z - frostveil.z, eye.y - frostveil.y - 1.6)
  return (1 - ease(3, 16, r)) * (1 - ease(0.43, 0.72, aspect)) * 26 * (1 - aim)
}

export function cycleView(p) {
  const chase = p.third && !p.front
  p.third = !p.third || chase
  p.front = chase
}

// Orbit the camera, never the pilot. Looking back must not rotate movement,
// cast direction or the stored heading. Aim always sees the forward ray.
export function cameraBoom(world, motion) {
  const eye = { x: 0, y: 0, z: 0 }
  const view = { eye, yaw: 0, pitch: 0, distance: 0, visible: false }
  let phase, arm
  function reset() {
    phase = undefined
    arm = 0
  }
  reset()
  function sample(p, input, dt, portrait, bob = 0, impact = 0, attacking = false, pair = false) {
    const chase = p.third && !input.aim
    const front = !!(chase && p.front && !input.firing && !attacking)
    const start = phase === undefined
    if (!motion || start || !front) phase = Number(front)
    else phase = Math.min(1, phase + dt / 0.48)
    const turn = ease(0, 1, phase)
    const roll = Math.abs(input.dodge || 0)
    view.visible = false
    view.distance = 0
    if (chase) {
      const yaw = p.yaw + Math.PI * turn
      const pitch = mix(
        clamp(p.pitch - 0.18, -1.25, 1.07),
        clamp(p.pitch * 0.68 - 0.11, -0.86, 0.5),
        turn,
      )
      const lift = motion ? 0.24 * roll + 0.04 * impact : 0
      const anchor = p.y + mix(2.4, p.flying ? 1.17 : 1.01, turn) - lift
      const dx = -Math.sin(yaw) * Math.cos(pitch)
      const dz = Math.cos(yaw) * Math.cos(pitch)
      const dy = -Math.sin(pitch)
      const landing = p.landing ? ease(0, 1.4, p.clearance) : 0
      const reach = mix(
        p.flying ? 6.6 : 5.35 + landing * 1.25,
        p.flying ? 4.2 : portrait && pair ? 3.84 : portrait ? 2.65 : 3.12,
        turn,
      )
      const target = start || !motion ? reach : mix(arm, reach, 1 - Math.exp(-dt * 8))
      // Retract immediately at an obstruction. Only the return is damped.
      arm = 0
      while (arm < target) {
        const d = Math.min(target, arm + 0.2)
        if (world.blocked(p.x + dx * d, anchor + dy * d - 0.25, p.z + dz * d)) break
        arm = d
      }
      if (arm > mix(2.15, 1.45, turn)) {
        eye.x = p.x + dx * arm
        eye.y = anchor + dy * arm
        eye.z = p.z + dz * arm
        view.distance = arm
        view.visible = true
        // Frame the pair together on a phone. The player's actual aim,
        // the collision sweep and the firing camera stay on the original axis.
        view.yaw = yaw + (portrait && pair ? 0.104 * turn : 0)
        view.pitch = pitch
        return view
      }
    } else arm = 0
    // Never show the back of a wall (or the inside of the character).
    eye.x = p.x
    eye.y = p.y + 1.68 + bob - (motion ? 0.59 * roll + 0.105 * impact : 0)
    eye.z = p.z
    view.yaw = p.yaw
    view.pitch = p.pitch
    return view
  }
  return { sample, reset }
}

export function observer(engine, settings, p) {
  const { scene, renderer, tex } = engine
  const rider = createRider(),
    wand = createWand(tex, engine.low)
  engine.wandTip = wand.tip
  engine.riderTip = rider.tip
  rider.root.visible = false
  rider.root.traverse((n) => (n.castShadow = false))
  scene.add(rider.root)
  const friend = familiar(engine, settings)
  const guide = guidingLight(scene, tex)
  const wake = traces(scene, tex)
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const boom = cameraBoom({ blocked: (x, y, z) => engine.cameraBlocked(p, x, y, z) }, motion)
  const atCounter = marketCamera()
  let lastReply,
    replyTime = 0
  let dusk = duskAt(settings.hour),
    clock = 0,
    cast = 0,
    bank = 0,
    lens = 0,
    combatView = 0,
    aim = 0,
    descending = false,
    previousFall = 0,
    settle = 0,
    strength = 0,
    shot = 0,
    hue = 0xffd977
  function draw(dt, preview, input) {
    clock += dt
    dusk = mix(dusk, duskAt(settings.hour), 1 - Math.exp(-dt * 2.5))
    const aspect = engine.camera.aspect,
      portrait = aspect < 1
    const paint = (pos, yaw, pitch, fov, roll = 0, distance = 0) =>
      engine.paint(
        clock,
        pos,
        yaw,
        pitch,
        settings.found,
        dusk,
        fov,
        roll,
        distance,
        preview ? null : p,
      )
    engine.placeRider(rider.root, p.court && !preview)
    rider.root.visible = false
    guide.update(preview ? 10 : dt)
    if (preview) {
      friend.update(p, dt, clock, true)
      wake(p, clock, false, 0)
      const sway = motion ? Math.sin(clock * 0.11) : 0
      if (portrait) {
        paint({ x: -12 + sway * 1.6, y: 15, z: 57 }, 0.078, -0.062, clamp(94 - 31 * aspect, 72, 88))
      } else {
        const yaw = 0.18 - Math.atan(Math.min(aspect, 2) * 0.202)
        paint({ x: -22 + sway * 2.6, y: 18 + sway * 0.55, z: 47 }, yaw, 0.1, 57)
      }
      return
    }
    const rate = 1 - Math.exp(-dt * 7)
    const speed = Math.hypot(p.vx, p.vz)
    aim = mix(aim, input.aim ? 1 : 0, 1 - Math.exp(-dt * 15))
    const fast = !!input.fast && speed > 6
    const roll = input.dodge || 0
    const landing = p.landing ? ease(0, 1.4, p.clearance) : 0
    const contact = !!(p.onGround && !p.flying && (descending || previousFall < -3.8))
    if (contact) {
      settle = 1
      strength = descending ? 0.95 : clamp(-previousFall / 9, 0.4, 1)
    }
    descending = !!p.landing
    previousFall = p.vy
    settle = Math.max(0, settle - dt / 0.36)
    const impact = strength * Math.sin((1 - settle) * Math.PI) * settle * 1.54
    bank = mix(bank, p.flying ? -(input.right || 0) * 0.18 : 0, rate)
    lens = mix(lens, Number(p.flying) * 4 + Number(fast) * 5, rate)
    const amount = p.onGround && !p.flying && motion ? Math.min(1, speed / 5) : 0
    const bob = Math.sin(p.stride * 2) * amount * 0.037
    combatView = Math.max(0, combatView - dt)
    const pair = aspect < 0.85 && p.front && awake(settings) && formOf(settings) === 3
    const view = boom.sample(p, input, dt, portrait, bob, impact, combatView > 0, pair)
    rider.root.visible = view.visible
    if (view.visible) {
      rider.root.position.set(
        p.x,
        p.y + 0.86 + (motion && !p.flying ? 0.18 * Math.abs(roll) : 0),
        p.z,
      )
      rider.root.rotation.set(0, Math.PI - p.yaw, motion ? input.turn || 0 : 0, 'YXZ')
      const sin = Math.sin(p.yaw),
        cos = Math.cos(p.yaw)
      rider.update(clock, dt, {
        speed,
        bank,
        boosting: fast,
        aim,
        shot,
        hue,
        gear: settings.gear,
        landed: p.onGround && !p.flying,
        flying: p.flying,
        landing,
        forward: p.vx * sin - p.vz * cos,
        right: p.vx * cos + p.vz * sin,
        impact,
        roll: Math.abs(roll),
      })
    }
    engine.chasing = rider.root.visible
    friend.update(
      p,
      dt,
      clock,
      false,
      rider.root.visible,
      input.aim,
      p.front && !input.firing && combatView <= 0,
    )
    wake(p, clock, !p.court && rider.root.visible, speed, contact && motion)
    paint(
      view.eye,
      view.yaw,
      view.pitch,
      (portrait ? 73 + cloisterLens(view.eye, aspect, aim) : 61) -
        aim * 19 + (motion ? lens * (1 - aim) + 5 * Math.abs(roll) : 0),
      motion ? bank * 0.12 - roll * 0.21 : 0,
      view.distance,
    )
    cast = Math.max(0, cast - dt / 0.67)
    if (!rider.root.visible)
      wand.draw(
        renderer,
        clock,
        p.stride,
        amount,
        cast,
        p.flying,
        aim,
        shot,
        hue,
        motion ? roll : 0,
        settings.gear,
      )
    shot = Math.max(0, shot - dt * 4.9)
  }
  return {
    draw,
    watchFen(dt, eye, fov) {
      clock += dt
      guide.dismiss()
      rider.root.visible = false
      friend.update(p, dt, clock, true)
      engine.paint(clock, eye, Math.PI / 2, -0.055, settings.found, dusk, fov)
    },
    watchBay(dt, spot, note) {
      clock += dt
      const v = lookout(innerWidth / innerHeight, clock, motion)
      const eye = { x: spot.x + v.x, y: spot.y + v.y, z: spot.z + v.z }
      rider.root.visible = false
      friend.update(p, dt, clock, true)
      engine.soundCrystal(note)
      engine.paint(clock, eye, v.yaw, v.pitch, settings.found, dusk, v.fov)
    },
    converse(dt, spot, reply) {
      if (motion) clock += dt
      // A nearby pin can still be travelling when the portrait camera cuts in.
      guide.dismiss()
      rider.root.visible = false
      const aspect = innerWidth / innerHeight
      const { eye, yaw, pitch, fov } = p.court
        ? conversationView(spot, aspect)
        : atCounter(spot, aspect)
      if (!p.court) friend.update(p, dt, clock, true)
      if (motion && reply) {
        if (reply !== lastReply) replyTime = clock
        eye.speaker = spot.id
        eye.reply = reply.mood
        eye.replyAge = clock - replyTime
      }
      lastReply = reply
      engine.paint(clock, eye, yaw, pitch, settings.found, dusk, fov, 0, 0, eye)
    },
    friend,
    rider,
    fire(color) {
      hue = color
      shot = 1
      combatView = 0.85
    },
    reset() {
      aim = shot = combatView = cast = lens = bank = 0
      boom.reset()
      previousFall = settle = 0
      descending = false
      friend.reset()
      guide.dismiss()
    },
    flourish() {
      cast = 1
    },
    cast(site, awaken) {
      cast = 1
      guide.cast(p, site, awaken)
    },
  }
}
