import { moonCrown } from './relics.js'
import * as T from 'three'
import { parts, joint, honey, milk, deep } from './shapes.js'

// In first person the player sees the top of the right paw, then the
// gauntlet and the cuff as the wrist rolls forward into the aiming pose.
export function gauntlet(wand, engraveGrip) {
  const paw = joint(wand, 'Gripping paw', [0, -0.375, 0])
  const kit = parts(paw)
  const { oval, shell, add, finish } = kit
  oval('#f7e2bc', [0.057, -0.049, 0.006], [0.083, 0.097, 0.075], [0.18, -0.1, 0.31], 'wool', 16)
  for (let i = -1; i <= 1; i++) {
    const y = -0.038 + i * 0.039
    oval('#e5c3a6', [-0.023, y, -0.019], [0.048, 0.027, 0.04], [0, 0.12, -0.04])
    oval(milk, [-0.041, y + 0.004, 0.008], [0.043, 0.023, 0.044], [0.16, 0.35, 0.08], 'wool', 16)
  }
  oval(milk, [0.026, -0.046, 0.058], [0.068, 0.036, 0.032], [0.17, 0.14, -0.67], 'wool', 20)
  for (const [u, v, r, s, tint] of [
    [-0.97, -0.19, 0.201, 0.094, '#28305b'],
    [-0.23, -0.158, 0.108, 0.1, '#086775'],
    [-0.172, -0.098, 0.111, 0.095, '#4a2530'],
    [-0.181, -0.163, 0.113, 0.11, honey],
    [-0.218, -0.211, 0.108, 0.107, honey],
    [-0.113, -0.099, 0.104, 0.102, honey],
  ]) {
    const loop = (y, w) => [0.042 - y * 0.38, y, -0.026 - y * 0.3, w, w * 0.87]
    shell(tint, [loop(u, r), loop(v, s)], null, tint === honey ? 'metal' : 'wool', 24)
  }
  const ring = new T.TorusGeometry(0.036, 0.004, 6, 24)
  add(ring.rotateZ(-0.55).translate(0.095, -0.138, 0.103), honey, 'metal')
  oval('#0e294b', [0.095, -0.138, 0.104], [0.034, 0.034, 0.012])
  for (const angle of [0, Math.PI * 0.5])
    add(
      new T.OctahedronGeometry()
        .scale(0.007, 0.032, 0.005)
        .rotateZ(angle - 0.45)
        .translate(0.095, -0.138, 0.117),
      honey,
      'metal',
    )
  engraveGrip?.(kit)
  finish()
  return paw
}

// The flight rig gets a light, silhouette-first version of the same
// astrolabe wand. Its pivots are the casting shoulder and wrist.
export function caster(parent) {
  const arm = joint(parent, 'Casting shoulder', [-0.183, 0.35, 0.051])
  const sleeve = parts(arm)
  sleeve.thread(
    '#414778',
    [
      [0, 0, 0],
      [-0.116, -0.034, 0.044],
      [-0.204, -0.095, 0.11],
      [-0.274, -0.054, 0.213],
      [-0.286, 0.001, 0.267],
    ],
    0.096,
    'wool',
    10,
  )
  for (const [y, z, s, tint] of [
    [-0.055, 0.205, 0.117, deep],
    [-0.038, 0.232, 0.119, honey],
    [-0.027, 0.243, 0.103, '#69362f'],
  ]) {
    sleeve.oval(
      tint,
      [-0.27, y, z],
      [s, s, 0.028],
      [-0.44, -0.22, 0],
      tint === honey ? 'metal' : 'wool',
    )
  }
  sleeve.finish()
  const wrist = joint(arm, 'Wrist', [-0.296, 0.02, 0.3])
  const grip = parts(wrist)
  const { oval, shell } = grip
  oval(milk, [0.022, -0.007, 0.002], [0.088, 0.082, 0.088], undefined, 'fur')
  for (let i = -1; i <= 1; i++) oval(milk, [-0.047, 0.037 * i, 0.033], [0.05, 0.026, 0.052])
  oval(milk, [0.045, 0.057, 0.032], [0.06, 0.042, 0.045])
  shell('#161533', [
    [0, -0.16, 0, 0.021],
    [0, -0.137, 0, 0.039],
    [0, 0.099, 0, 0.032],
    [0, 0.346, 0, 0.021],
    [0, 0.452, 0, 0.013],
    [0, 0.47, 0, 0.025],
  ])
  for (const [y, r] of [
    [-0.126, 0.04],
    [0.117, 0.036],
    [0.14, 0.034],
    [0.327, 0.026],
    [0.432, 0.025],
    [0.46, 0.035],
  ]) {
    shell(
      honey,
      [
        [0, y - 0.008, 0, r * 0.8],
        [0, y, 0, r],
        [0, y + 0.009, 0, r * 0.95],
      ],
      null,
      'metal',
      10,
    )
  }
  grip.finish()
  const oak = joint(wrist, 'Orrery')
  const { thread, glint, add, finish } = parts(oak)
  for (const s of [-1, 1]) {
    thread(
      honey,
      [
        [0, 0.417, 0],
        [0.048 * s, 0.477, 0],
        [0.089 * s, 0.54, 0],
        [0.088 * s, 0.599, 0],
        [0.055 * s, 0.652, 0],
      ],
      0.011,
      'metal',
    )
    thread(
      honey,
      [
        [0, 0.446, 0],
        [0.054 * s, 0.492, -0.014],
        [0.084 * s, 0.54, -0.021],
        [0.104 * s, 0.568, -0.018],
      ],
      0.004,
      'metal',
    )
    glint([0.102 * s, 0.573, -0.018], 0.018)
  }
  add(
    new T.TorusGeometry(0.08, 0.004, 5, 24).rotateZ(0.48).rotateY(0.45).translate(0, 0.563, 0),
    honey,
    'metal',
  )
  add(
    new T.TorusGeometry(0.08, 0.004, 5, 24).rotateX(1.17).rotateZ(-0.28).translate(0, 0.563, 0),
    honey,
    'metal',
  )
  finish()
  const core = new T.Mesh(new T.SphereGeometry(0.057, 14, 9), new T.MeshBasicMaterial())
  const tip = joint(wrist, 'Spell focus', [0, 0.565, 0])
  const moon = moonCrown(tip)
  moon.crown.scale.setScalar(1.4)
  tip.add(core)
  // A tiny star halo still reads when the crystal is only a few pixels
  // across. Bake it once, keeping the rig independent of DOM and lighting.
  const pixels = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 64 * 64; i++) {
    const x = Math.abs(((i % 64) - 31.5) / 32),
      y = Math.abs(((i >> 6) - 31.5) / 32)
    const falloff = Math.pow(Math.max(0, 1 - Math.hypot(x, y)), 3)
    const rays = Math.exp(-Math.min(x, y) * 42)
    pixels.set([255, 255, 255, 255 * Math.min(1, falloff * (1.2 + rays * 2))], i * 4)
  }
  const light = new T.DataTexture(pixels, 64, 64)
  light.magFilter = light.minFilter = T.LinearFilter
  light.needsUpdate = true
  const glimmer = new T.Sprite(
    new T.SpriteMaterial({
      map: light,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  tip.add(glimmer)
  function cast(time, lean, aim, shot, hue, gear, seat, swing, lift) {
    const active = moon.update(gear, time)
    core.visible = oak.visible = !active
    if (active && !shot) hue = 0x45efff
    const pulse = 0.05 * Math.sin(time * 2.4)
    const walk = 1 - seat
    // Snap the elbow out first. The focus follows through and eases back
    // into a relaxed carry so successive starbolts have a readable rhythm.
    const reach = shot * (2 - shot)
    const snap = Math.sin(shot * Math.PI)
    arm.rotation.set(
      walk * 0.53 + aim * 0.13 - 0.54 * reach + 0.26 * swing - lift * 0.41,
      pulse - 0.084 * aim + 0.26 * reach,
      walk * 0.44 - 0.075 - lean * 0.23 - 0.41 * aim - 0.29 * reach,
      'ZXY',
    )
    wrist.rotation.set(
      0.45 + 0.52 * aim + 0.95 * reach + 0.11 * snap + pulse - walk * 0.41 - 0.14 * swing,
      0.11 * Math.sin(time * 1.75),
      0.56 - 0.12 * aim - 0.19 * shot - 0.29 * walk,
    )
    core.material.color.setHex(hue).multiplyScalar(2.15 + shot * 3)
    tip.scale.setScalar(1 + 0.08 * aim + 0.34 * shot)
    glimmer.material.color.setHex(hue)
    glimmer.scale.setScalar(0.54 + pulse + 0.43 * shot)
    glimmer.material.opacity = 0.49 + 0.46 * shot
  }
  return { cast, tip }
}
