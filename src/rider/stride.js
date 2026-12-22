import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { joint, parts, honey, leather, ink, deep, milk } from './shapes.js'

const { sin, cos, hypot, PI, atan2, acos, exp } = Math
const upper = 0.301,
  lower = 0.289,
  hipHeight = 0.095,
  sole = 0.103
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function bone(parent, name, origin) {
  const b = new T.Bone()
  b.name = name
  if (origin) b.position.set(...origin)
  parent.add(b)
  return b
}

// These rigid pieces have one influence per vertex. Skin them together once
// so the avatar adds one draw call for all eight articulated limb sections.
function bindLimbs(ride) {
  const bones = []
  ride.traverse((node) => {
    if (node.isBone) bones.push(node)
  })
  ride.updateMatrixWorld(true)
  const geometries = []
  let finish
  for (const [i, b] of bones.entries()) {
    const part = b.children.find((child) => child.isMesh)
    const g = part.geometry
    const n = g.attributes.position.count
    const ids = new Uint8Array(4 * n),
      weights = new Uint8Array(4 * n)
    for (let k = 0; k < n; k++) {
      ids[k * 4] = i
      weights[k * 4] = 1
    }
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(ids, 4))
    g.setAttribute('skinWeight', new T.Uint8BufferAttribute(weights, 4))
    geometries.push(g.applyMatrix4(b.matrixWorld))
    finish = part.material
    b.remove(part)
  }
  const mesh = new T.SkinnedMesh(mergeGeometries(geometries), finish)
  mesh.name = 'Starling / articulated limbs'
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 1.4)
  ride.add(mesh)
  mesh.bind(new T.Skeleton(bones))
}

// Separate heel, welt and tongue. Everything below the ankle shares a draw.
function boot(ankle, side) {
  const { shell, oval, thread, finish } = parts(ankle)
  const sections = [
    [0, -sole, 0.043, 0.098, 0.151],
    [0, -0.084, 0.043, 0.108, 0.16],
    [0, -0.069, 0.043, 0.109, 0.161],
    [0, -0.039, 0.044, 0.108, 0.157],
    [0, -0.017, 0.04, 0.101, 0.143],
    [0, 0.006, 0.024, 0.094, 0.114],
    [0, 0.061, -0.008, 0.084, 0.082],
  ]
  shell('#281c32', sections.slice(0, 2), null, 'wool', 14)
  shell('#bd7741', sections.slice(1, 3), null, 'wool', 14)
  shell('#6c3230', sections.slice(2), null, 'leather', 14)
  oval('#321b2b', [0, -0.092, 0.044], [0.1, 0.011, 0.153], undefined, 'wool', 14)
  oval('#995039', [0, -0.03, 0.121], [0.096, 0.036, 0.085])
  for (const z of [0.037, 0.055, 0.073])
    thread(
      '#eaaa60',
      [
        [-0.052, 0.012, z],
        [0, 0.028, z + 0.008],
        [0.052, 0.012, z],
      ],
      0.004,
      'wool',
      4,
    )
  oval(honey, [0.089 * side, -0.012, 0.016], [0.011, 0.026, 0.029], undefined, 'metal', 8)
  finish()
}

function leg(parent, side) {
  const hip = bone(parent, side > 0 ? 'Left hip' : 'Right hip')
  const thigh = parts(hip)
  thigh.shell(
    ink,
    [
      [0, -upper, 0.004, 0.078, 0.08],
      [0, -0.24, 0.006, 0.091, 0.086],
      [0, -0.15, 0, 0.103, 0.105],
      [0, 0, 0, 0.118, 0.124],
    ],
    null,
    'wool',
    12,
  )
  thigh.oval('#251c45', [0, -0.055, 0], [0.116, 0.101, 0.121])
  thigh.thread(
    '#827ab3',
    [
      [0.112 * side, -0.046, 0],
      [0.102 * side, -0.161, 0],
      [0.083 * side, -upper, 0.014],
    ],
    0.006,
    'wool',
    4,
  )
  thigh.finish()
  const knee = bone(hip, 'Knee', [0, -upper, 0])
  const shin = parts(knee)
  shin.oval(ink, [0, 0, 0], [0.084, 0.083, 0.084])
  shin.shell(
    '#492635',
    [
      [0, -lower, 0, 0.078, 0.077],
      [0, -0.209, 0, 0.082, 0.088],
      [0, -0.119, -0.012, 0.092, 0.093],
      [0, -0.057, 0, 0.092, 0.091],
    ],
    null,
    'leather',
    14,
  )
  for (const [tint, y, width, size] of [
    [leather, -0.103, 0.054, 0.106],
    [honey, -0.062, 0.011, 0.108],
    [honey, -0.106, 0.009, 0.106],
    ['#74372b', -0.248, 0.036, 0.091],
  ]) {
    shin.shell(
      tint,
      [
        [0, y, 0, size * 0.85],
        [0, y + 0.005, 0, size],
        [0, y + width, 0, size],
        [0, y + width + 0.004, 0, 0.083],
      ],
      null,
      tint === honey ? 'metal' : 'wool',
      12,
    )
  }
  shin.oval('#926144', [side * 0.098, -0.078, 0.01], [0.015, 0.039, 0.032])
  shin.glint([side * 0.113, -0.078, 0.01], 0.028)
  shin.finish()
  const ankle = bone(knee, 'Boot', [0, -lower, 0])
  boot(ankle, side)
  return { hip, knee, ankle, side }
}

function freeArm(parent) {
  const arm = bone(parent, 'Leading shoulder', [0.246, 0.337, 0.042])
  const sleeve = parts(arm)
  sleeve.oval('#3c3b77', [0, -0.095, 0], [0.096, 0.177, 0.097], [-0.12, 0, 0])
  sleeve.shell(
    '#3f4083',
    [
      [0, -0.237, 0.012, 0.085],
      [0, -0.201, 0.012, 0.096],
      [0, -0.086, 0, 0.103],
    ],
    null,
    'wool',
    12,
  )
  sleeve.finish()
  const fore = bone(arm, 'Leading elbow', [0, -0.215, 0.01])
  const { oval, shell, finish } = parts(fore)
  oval(deep, [0, -0.082, 0], [0.087, 0.133, 0.092])
  for (const [y, r, c] of [
    [-0.183, 0.093, leather],
    [-0.18, 0.094, honey],
    [-0.129, 0.096, honey],
  ]) {
    shell(
      c,
      [
        [0, y, 0, r],
        [0, y + (c === leather ? 0.056 : 0.011), 0, r],
      ],
      null,
      c === honey ? 'metal' : 'wool',
      12,
    )
  }
  oval(milk, [0, -0.211, 0.008], [0.078, 0.081, 0.082])
  for (let i = -1; i <= 1; i++) oval(milk, [i * 0.035, -0.257, 0.029], [0.034, 0.039, 0.044])
  oval(milk, [-0.055, -0.229, 0.053], [0.036, 0.037, 0.036])
  finish()
  return (seat, swing, strength, lift, roll) => {
    arm.rotation.set(
      -1.2 * seat + swing * 0.67 - 0.13 * strength,
      -0.54 * seat,
      0.22 * (1 - seat) + lift * 0.49 + roll * 0.32,
      'YXZ',
    )
    fore.rotation.set(-0.5 + 0.18 * seat - 0.31 * strength + 0.17 * swing, 0, 0)
  }
}

// Solve two links from the hip to the boot. The boot stays level while the
// knee folds, even for side steps and backward movement.
function plant({ hip, knee, ankle, side }, seat, drop, reach, lateral, toe) {
  hip.position.set(side * (0.134 + 0.092 * seat), hipHeight, 0)
  const lean = atan2(lateral, drop)
  const bend = acos(
    clamp(
      (drop * drop + reach * reach + lateral * lateral - upper ** 2 - lower ** 2) /
        (2 * upper * lower),
      -0.985,
      1,
    ),
  )
  const pitch =
    -atan2(reach, hypot(drop, lateral)) - atan2(lower * sin(bend), upper + lower * cos(bend))
  hip.rotation.set(pitch, 0, lean, 'ZXY')
  knee.rotation.x = bend
  ankle.rotation.set(toe - pitch - bend, side * 0.057, -lean, 'XZY')
}

export function stride(ride, pilot) {
  const pelvis = joint(ride, 'Stride')
  const legs = [leg(pelvis, -1), leg(pelvis, 1)]
  const gesture = freeArm(pilot)
  bindLimbs(ride)
  let phase = 0,
    moving = 0,
    forward = 1,
    right = 0
  return (dt, seat, onGround, speed, ahead, across, impact, roll) => {
    const ease = 1 - exp(-dt * 14)
    const floor = 1 - seat
    const lift = onGround ? 0 : floor
    const run = clamp((speed - 4.8) / 4.2, 0, 1)
    const stride = onGround ? Math.min(1, speed / 2.6) : 0
    moving += (stride - moving) * ease
    if (speed > 0.1) {
      forward += (ahead / speed - forward) * ease
      right += (across / speed - right) * ease
    }
    const weight = moving * floor * (1 - lift) * (1 - roll)
    // The interval of foot contact shortens at a sprint. During contact
    // move the foot back at ground speed, then arc it through recovery.
    const cycle = 1.9 + run * 0.93,
      stance = 0.37 - 0.14 * run
    if (onGround && !seat) phase = (phase + (Math.min(speed, 10) * dt) / cycle) % 1
    const gait = cos((phase - stance / 2) * 2 * PI)
    const swing = sin((phase - stance / 2) * 2 * PI) * weight
    const bounce = weight * (0.031 + 0.061 * run) * gait * gait
    const height =
      (0.56 - 0.101 * weight + bounce - 0.095 * impact - 0.13 * roll) * floor + 0.86 * seat
    pelvis.position.y = pilot.position.y = height - 0.86
    for (const limb of legs) {
      const v = (phase + (limb.side > 0 ? 0.5 : 0)) % 1
      const u = clamp((v - stance) / (1 - stance), 0, 1)
      const arc = sin(PI * u)
      const shift =
        (v < stance ? 0.5 - v / stance : u * u * (3 - 2 * u) - 0.5) * stance * cycle * weight
      const raise = arc * (0.16 + 0.064 * run) * weight + lift * (limb.side > 0 ? 0.14 : 0.055)
      plant(
        limb,
        seat,
        height + hipHeight - sole - raise - seat * 0.59,
        shift * forward + seat * 0.093 + limb.side * lift * 0.09,
        -shift * right + limb.side * floor * (0.022 + 0.103 * roll),
        seat * 0.13 + lift * 0.32 + arc * (0.38 + 0.37 * run) * weight * (1.5 - 2 * u),
      )
    }
    gesture(seat, swing * forward, weight, lift, roll)
    return swing
  }
}
