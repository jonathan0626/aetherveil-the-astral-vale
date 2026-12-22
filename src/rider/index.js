import { Group } from 'three'
import { joint } from './shapes.js'
import { armor } from './relics.js'
import { buildBroom } from './broom.js'
import { buildKitten, buildHat } from './head.js'
import { buildCoat, buildTail, buildScarf } from './coat.js'
import { mantle, flutter } from './mantle.js'
import { stride } from './stride.js'
import { caster } from './caster.js'

// Saddle at the origin, forward along +Z. The caller owns root for
// navigation and aerobatics. All secondary motion stays local to it.
export function createRider() {
  const root = new Group()
  root.name = 'Starling'
  const ride = joint(root, 'Flight')
  const pilot = joint(ride, 'Kitten')
  const broom = joint(ride, 'Broom')
  const phoenix = joint(ride, 'Phoenix')
  buildBroom(broom)
  buildBroom(phoenix, true)
  const plates = armor(pilot)
  buildCoat(pilot)
  const walk = stride(ride, pilot)
  const { head, gaze } = buildKitten(pilot)
  const { hat, charm } = buildHat(head)
  const tail = buildTail(pilot)
  const scarf = [-1, 1].map((s) => buildScarf(pilot, s))
  const cloth = [mantle(pilot), ...scarf.map(flutter)]
  const { cast, tip } = caster(pilot)
  let drive = 0
  let lean = 0

  function update(
    t,
    dt,
    {
      speed = 0,
      bank = 0,
      boosting = false,
      landed = false,
      flying = !landed,
      landing = 0,
      forward = speed,
      right = 0,
      impact = 0,
      roll = 0,
      aim = 0,
      shot = 0,
      hue = 0x60d9ff,
      gear,
    } = {},
  ) {
    const ease = 1 - Math.exp(-10 * dt)
    drive += ((boosting ? 1 : Math.min(0.76, speed * 0.18)) - drive) * ease
    lean += (bank - lean) * ease
    const seat = flying ? 1 : landing
    const swing = walk(dt, seat, landed, speed, forward, right, impact, roll)
    const idle = 1 - drive
    const breathe = Math.sin(t * 2.6)
    ride.position.y = seat * (0.022 + 0.03 * idle) * breathe
    ride.rotation.set(seat * (0.038 * idle * breathe + 0.061 * drive), 0, lean)
    pilot.rotation.set(
      drive * 0.087 + 0.053 * aim - 0.087 * shot + 0.27 * impact + 0.45 * roll,
      0.067 * aim + 0.12 * swing + 0.09 * shot,
      0.044 * swing + 0.022 * idle * Math.sin(1.32 * t) - 0.071 * shot,
    )
    phoenix.visible = seat > 0 && gear?.broom === 'phoenix'
    broom.visible = seat > 0 && !phoenix.visible
    const mount = phoenix.visible ? phoenix : broom
    if (mount.visible) mount.scale.setScalar(Math.min(1, seat * 1.36))
    if (phoenix.visible) {
      phoenix.rotation.z = -0.17 * lean + 0.017 * Math.sin(5 * t)
      phoenix.rotation.x = 0.025 * Math.cos(3.7 * t) - 0.05 * drive
    }
    plates.visible = gear?.armor === 'aegis'
    cast(t, lean, aim, shot, hue, gear, seat, swing, landed ? 0 : 1 - seat)
    for (const wave of cloth) wave(t, drive, lean, seat)
    charm.rotation.set(
      -0.21 - 0.77 * drive + 0.074 * Math.sin(2.52 * t),
      0,
      0.26 - 0.62 * lean + 0.202 * Math.sin(t * 3.32),
    )
    head.rotation.set(
      -0.16 * impact - 0.054 - drive * 0.15 + 0.033 * Math.sin(2 * t),
      -0.12 * swing + 0.14 * idle * (1 - aim) * Math.sin(t * 1.13) - 0.36 * lean - 0.083 * aim,
      -0.34 * lean + 0.045 * idle * Math.sin(t * 1.6),
    )
    hat.rotation.set(
      -0.041 - 0.092 * drive + 0.027 * Math.sin(t * 3.1),
      0,
      0.036 * Math.sin(t * 1.84),
    )
    tail.rotation.set(
      0.089 * Math.cos(t * 3.44),
      0.13 * Math.sin(t * 2.09) + 0.2 * swing,
      0.16 * Math.sin(2.82 * t),
    )
    for (const [i, ribbon] of scarf.entries()) {
      ribbon.rotation.set(
        -0.77 * (1 - seat) * (1 - drive * 0.66) - 0.073 * idle + 0.085 * Math.sin(5 * t + 2 * i),
        0.055 * Math.sin(t * 3.1 + i),
        0.13 * Math.cos(t * 4 + i),
      )
    }
    const cycle = t % 5.4
    const gap = Math.min(Math.abs(cycle - 2.73), Math.abs(cycle - 3.01), Math.abs(cycle - 5.2))
    gaze.scale.y = 0.065 + 0.935 * Math.min(1, gap / 0.092)
  }
  update(0, 0)
  return { root, update, tip }
}
