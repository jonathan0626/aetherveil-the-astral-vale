import * as T from 'three'
import { creatureRig, metal, light, lens, scales } from './creature-rig.js'

const { sin, cos, PI } = Math
const silk = 0xffefcf, ink = 0x171631, lagoon = 0x1a8b95, moon = 0x90f7f4,
  gold = 0xffbc65, violet = 0x5445ac, dusk = 0x252055

// Outline anchors run clockwise around each eyespot. The trailing edges
// overlap at the shoulder but fan out into a scalloped fork at the tips.
const fore = [
  [0.045, 0.055], [0.25, 0.325], [0.51, 0.455], [0.79, 0.48],
  [0.742, 0.314], [0.717, 0.202], [0.65, 0.096], [0.543, 0.019],
  [0.415, -0.033], [0.226, -0.055], [0.053, -0.063],
]
const hind = [
  [0.049, 0.034], [0.31, 0.079], [0.51, 0.046], [0.599, -0.069],
  [0.552, -0.191], [0.465, -0.30], [0.346, -0.402],
  [0.255, -0.353], [0.164, -0.278], [0.053, -0.11],
]

// Weave concentric colour bands into the skin itself. No layered alpha
// sheets, extra textures or additional draw calls on the paired wings.
function panel(rig, low, side, lower, wing, tip, evolved) {
  const outline = lower ? hind : fore
  const cx = lower ? 0.358 : 0.474
  const cy = lower ? -0.15 : 0.218
  const span = evolved ? 1 : 0.86
  const bands = [
    [0, silk], [0.1, moon], [0.14, ink], [0.25, dusk], [0.274, gold],
    [0.312, ink], [0.38, lower ? violet : lagoon], [0.63, lower ? moon : 0xabffe1],
    [0.71, lagoon], [0.75, dusk], [0.855, 0x35236a], [0.89, gold],
    [0.922, ink], [1, 0x221d49],
  ]
  const points = [], colors = [], uv = [], indices = []
  const count = outline.length * (low ? 3 : 6)
  const paint = new T.Color()
  const border = new T.CatmullRomCurve3(outline.map(([x, y]) => new T.Vector3(x, y, 0)), true)
  const vertex = new T.Vector3()
  const weights = x => rig.blend(wing, tip, Math.abs(x) / span, 0.27, 0.73)
  // Match the bend on both faces, with independent normals for the back.
  for (const face of [-1, 1]) {
    for (let i = 0; i <= count; i++) {
      const u = i / count
      border.getPoint(u, vertex)
      const a = Math.atan2(vertex.y - cy, vertex.x - cx)
      const fluting = Math.cos(PI * 2 * u * outline.length)
      for (let j = 0; j < bands.length; j++) {
        const [t, hue] = bands[j]
        const f = Math.max(0, 1 - (t - 0.31) / 0.69)
        const r = t * (1 + 0.035 * fluting * t)
        const x = cx + r * T.MathUtils.lerp(vertex.x - cx, 0.313 * cos(a), f)
        const y = cy + r * T.MathUtils.lerp(vertex.y - cy, 0.232 * sin(a), f)
        const z = (lower ? -0.09 : -0.012) - 0.22 * x + 0.055 * (1 - t * t) + 0.008 * fluting * t
        // Tiny stitches set into the dark hem, visible from either side.
        if (evolved && face === 1 && t === 0.855 && i < count && i % (low ? 3 : 6) === 0 && x > 0.18) {
          const r = i % (low ? 6 : 12) ? 0.009 : 0.014
          rig.gem(weights, silk, [side * x * span, y * span, z], [r, 1.42 * r, r], light)
        }
        const k = points.length / 3
        points.push(side * x * span, y * span, z)
        paint.setHex(hue)
        if (t > 0.33 && t < 0.88) paint.multiplyScalar(0.87 - 0.32 * fluting)
        colors.push(paint.r, paint.g, paint.b)
        uv.push(u, t)
        if (i && j) {
          const n = k - bands.length
          if (side === face) {
            indices.push(n, k, k - 1)
            if (j > 1) indices.push(n, k - 1, n - 1)
          } else {
            indices.push(n, k - 1, k)
            if (j > 1) indices.push(n, n - 1, k - 1)
          }
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [key, data] of Object.entries({ position: points, uv, color: colors }))
    g.setAttribute(key, new T.Float32BufferAttribute(data, key === 'uv' ? 2 : 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  rig.skin.add(g, moon, scales, weights)
  // Faceted stars sit in the dark centre of each wing like embroidered beads.
  rig.gem(weights, silk, [side * cx * span, cy * span, (lower ? -0.09 : -0.012) - 0.22 * cx + 0.053],
    [0.032, 0.043, 0.015], light)
}

// The hindwing extends into a twisting, independently flexed streamer.
// Its forked end appears at the second moult.
function train({ tube, blend, gem }, p, wing, tail, evolved) {
  const swing = (x, y) => blend(wing, tail, -y, 0.25, 0.5)
  const path = [p(0.374, -0.273, -0.231), p(0.383, -0.359, -0.227),
    p(0.284, -0.508, -0.242), p(0.3, -0.62, -0.215), p(0.36, -0.695, -0.16)]
  const size = [0.033, 0.042, 0.014, 0.028, 0.001]
  if (!evolved) {
    path.pop()
    size.pop()
    size[3] = 0.001
  }
  tube(swing, dusk, path, size, scales, 8)
  tube(swing, gold, path.map(([x, y, z], i) => [x, y, z + size[i]]),
    [0.007, 0.009, 0.003], metal, 4)
  if (evolved) {
    tube(swing, lagoon, [path[0], p(0.465, -0.36, -0.18), p(0.42, -0.507, -0.094),
      p(0.447, -0.584, -0.064)], [0.03, 0.023, 0.012, 0.001], scales, 6)
    gem(tail, moon, p(0.3, -0.62, -0.188), [0.013, 0.034, 0.012], light)
  }
}

export function createSilkmoth(low, evolved = false, exalted = false) {
  const rig = creatureRig(low, 'Moonsilk Moth')
  const { root, bone, boneList, oval, gem, tube, bind } = rig
  const heart = bone('Thorax', null, [0, 0, 0])
  const head = bone('Brow', heart, [0, 0.087, 0.093])
  const abdomen = bone('Spinner', heart, [0, -0.08, -0.035])
  oval(heart, dusk, [0, -0.018, 0.025], [0.101, 0.171, 0.099], scales, 0, 12)
  for (let i = 0; i < 5; i++) {
    const r = 0.079 - i * 0.01
    oval(abdomen, i % 2 ? lagoon : dusk, [0, -0.118 - i * 0.046, -0.054 - i * 0.023],
      [r, 0.073 - i * 0.007, r], scales)
  }
  gem(abdomen, moon, [0, -0.35, -0.17], [0.027, 0.05, 0.027], light)
  oval(head, ink, [0, 0.13, 0.127], [0.138, 0.119, 0.132], 0, 0, 14)
  oval(head, silk, [0, 0.203, 0.108], [0.126, 0.064, 0.107], 0, 0, 12)
  // A ruff of down around the neck; stagger the tufts front and back.
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    const tuft = [0.096 * cos(a), 0.021 + 0.014 * (i % 2), 0.047 + 0.088 * sin(a)]
    oval(heart, i % 2 ? silk : 0xfac694, tuft, [0.057, 0.063, 0.062], 0, 0, 6)
  }
  gem(heart, gold, [0, -0.011, 0.188], [0.05, 0.069, 0.026])
  gem(heart, moon, [0, -0.012, 0.206], [0.031, 0.048, 0.018], light)
  if (evolved) {
    gem(head, gold, [0, 0.248, 0.192], [0.04, 0.09, 0.032])
    gem(head, moon, [0, 0.242, 0.222], [0.022, 0.043, 0.01], light)
  }
  const sides = []
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    const eye = bone('Eye', head, p(0.066, 0.137, 0.222))
    oval(eye, 0xf89e62, p(0.066, 0.137, 0.222), [0.054, 0.06, 0.046], lens, side * 0.31, 12)
    oval(head, 0xe1877c, p(0.081, 0.083, 0.216), [0.021, 0.009, 0.013], 0, side * 0.31, 6)
    if (evolved) {
      tube(head, gold, [p(0.013, 0.231, 0.192), p(0.072, 0.234, 0.186), p(0.101, 0.265, 0.139)],
        [0.009, 0.013, 0.001], metal)
      gem(head, gold, p(0.05, 0.247, 0.189), [0.014, 0.049, 0.009])
    }
    const comb = bone('Antenna', head, p(0.046, 0.203, 0.148))
    const plume = t => p(0.046 + 0.17 * t, 0.203 + 0.27 * t - 0.094 * t * t, 0.145 - 0.08 * t)
    tube(comb, gold, [plume(0), plume(0.5), plume(1)], [0.013, 0.01, 0.003], metal)
    for (let i = 1; i <= 6; i++) {
      const t = 0.25 + 0.1 * i
      const [x, y, z] = plume(t)
      tube(comb, i % 2 ? silk : moon, [[x, y, z], [x + side * 0.012, y + 0.073 * sin(PI * t), z - 0.033]],
        [0.013, 0.001], 0, 4)
    }
    if (evolved) {
      const curl = [plume(1), p(0.256, 0.406, 0.059), p(0.257, 0.45, 0.078),
        p(0.219, 0.445, 0.078), p(0.23, 0.426, 0.084)]
      tube(comb, gold, curl, [0.006, 0.005, 0.0025], metal)
      gem(comb, moon, curl.at(-1), [0.008, 0.012, 0.009], light)
    }
    gem(comb, moon, plume(1), [0.014, 0.022, 0.014], light)
    for (let i = 0; i < 3; i++) {
      const y = -0.018 - i * 0.041
      tube(heart, ink, [p(0.068, y, 0.05), p(0.132, y - 0.035, 0.151 - 0.062 * i),
        p(0.105, y - 0.099, 0.182 - 0.065 * i)], [0.021, 0.014, 0.004])
      gem(heart, gold, p(0.132, y - 0.035, 0.151 - 0.062 * i), [0.017, 0.018, 0.016])
    }
    const wing = bone('Forewing', heart, p(0.048, 0.038, -0.02))
    const tip = bone('Wingtip', wing, p(0.406, 0.144, -0.1))
    const hindwing = bone('Hindwing', heart, p(0.048, -0.064, -0.08))
    const tail = bone('Silk streamer', hindwing, p(0.36, -0.34, -0.186))
    panel(rig, low, side, false, wing, tip, evolved)
    panel(rig, low, side, true, hindwing, hindwing, evolved)
    train(rig, p, hindwing, tail, evolved)
    sides.push({ side, wing, tip, hindwing, tail, eye, comb })
  }

  const illuminate = bind(1.08, exalted ? 'silkmoth' : null)
  function update(t, dt, { speed = 0, bank = 0, burst = 0, tint = moon } = {}) {
    const rush = Math.min(1, speed / 15)
    const beat = t * 8 + 0.57 * sin(2.5 * t)
    const blink = T.MathUtils.smoothstep(Math.abs(t % 4.2 - 3.86), 0.008, 0.105)
    boneList[heart].rotation.set(-0.14 - 0.55 * rush + 0.059 * sin(beat), 0, -0.29 * bank)
    boneList[head].rotation.set(0.33 * rush + 0.09 * cos(2 * t), 0.15 * bank, 0.061 * sin(3.8 * t))
    boneList[abdomen].rotation.x = 0.17 * sin(beat - 0.9)
    for (const { side, wing, tip, hindwing, tail, eye, comb } of sides) {
      const flutter = side * (0.225 + 0.57 * sin(beat) * (1 - 0.84 * burst) + 0.21 * rush)
      boneList[wing].rotation.set(0, flutter, side * (0.098 * cos(beat) + 0.08 * burst))
      boneList[tip].rotation.y = -side * 0.33 * cos(beat - 0.42)
      boneList[hindwing].rotation.set(0, 0.85 * flutter, -side * 0.08 * cos(beat - 0.55))
      boneList[tail].rotation.set(0.23 * sin(4.5 * t), 0, side * 0.19 * sin(beat - 1.36))
      boneList[comb].rotation.z = side * (0.07 * cos(beat) + 0.12 * burst)
      boneList[eye].scale.y = 0.07 + 0.93 * blink
    }
    illuminate(tint, 0.75 + 0.12 * sin(2.6 * t) + 0.7 * burst, t, bank, burst)
  }
  update(0, 0)
  return { root, update }
}
