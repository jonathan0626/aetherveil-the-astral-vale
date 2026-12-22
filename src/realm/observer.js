import { familiar } from './familiar.js'
import { createRider } from '../rider/index.js'
import { createWand } from './wand.js'
import { guidingLight } from './guide.js'
import { traces } from './traces.js'
import { mix, clamp, ease } from './valley.js'

export function observer(engine, settings, p) {
  const { scene, renderer, tex, world } = engine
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
  let dusk = settings.night ? 1 : 0.29,
    clock = 0,
    cast = 0,
    bank = 0,
    lens = 0,
    offset = 0,
    aim = 0,
    descending = false,
    previousFall = 0,
    settle = 0,
    strength = 0,
    shot = 0,
    hue = 0xffd977
  function draw(dt, preview, input) {
    clock += dt
    dusk = mix(dusk, settings.night ? 1 : 0.29, 1 - Math.exp(-dt * 2.5))
    const aspect = engine.camera.aspect,
      portrait = aspect < 1
    const paint = (pos, yaw, pitch, fov, roll = 0) =>
      engine.paint(clock, pos, yaw, pitch, settings.found, dusk, fov, roll, preview ? 0 : offset)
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
    const chase = p.third && !input.aim
    // The camera and the combat ray share the same near-plane origin, even
    // when a wall forces the boom shorter than its preferred length.
    const bob = Math.sin(p.stride * 2) * amount * 0.037
    const eye = { x: p.x, y: p.y + 1.68 + (chase ? 0.72 : bob), z: p.z }
    const pitch = chase ? clamp(p.pitch - 0.18, -1.25, 1.07) : p.pitch
    if (chase) {
      const dx = -Math.sin(p.yaw) * Math.cos(pitch),
        dz = Math.cos(p.yaw) * Math.cos(pitch)
      const dy = -Math.sin(pitch)
      const reach = p.flying ? 6.6 : 5.35 + landing * 1.25
      let distance = 0
      for (let d = 0.2; d <= Math.max(offset, reach) + 0.2; d += 0.2) {
        if (world.blocked(p.x + dx * d, eye.y + dy * d - 0.25, p.z + dz * d)) break
        distance = d
      }
      offset = Math.min(distance, mix(offset, reach, rate))
      eye.x += dx * offset
      eye.y += dy * offset
      eye.z += dz * offset
      rider.root.visible = offset > 2.15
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
    } else offset = 0
    engine.chasing = rider.root.visible
    friend.update(p, dt, clock, false, rider.root.visible, input.aim)
    wake(p, clock, rider.root.visible, speed, contact && motion)
    if (motion) eye.y -= (chase ? 0.24 : 0.59) * Math.abs(roll) + (chase ? 0.04 : 0.105) * impact
    paint(
      eye,
      p.yaw,
      pitch,
      (portrait ? 73 : 61) - aim * 19 + (motion ? lens * (1 - aim) + 5 * Math.abs(roll) : 0),
      motion ? bank * 0.12 - roll * 0.21 : 0,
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
    friend,
    rider,
    fire(color) {
      hue = color
      shot = 1
    },
    reset() {
      aim = shot = offset = cast = lens = bank = 0
      previousFall = settle = 0
      descending = false
      friend.reset()
      guide.update(10)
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
