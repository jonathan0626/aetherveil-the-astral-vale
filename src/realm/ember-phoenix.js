import * as T from 'three'
import { creatureRig, lens, light, metal, pinion, vec } from './creature-rig.js'

const { PI, sin, cos, exp } = Math
const plum = 0x451332,
  wine = 0x9b123b,
  ruby = 0xdf163a,
  coral = 0xff4936
const amber = 0xff962e,
  gold = 0xffc54f,
  cream = 0xffe9af,
  spark = 0xfff8ce
const blaze = [plum, ruby, amber],
  flame = [ruby, coral, gold],
  sun = [coral, gold, cream]
const front = [0, 0, 1],
  top = [0, 1, 0],
  wingFace = [0, -0.65, 1]
const { smoothstep } = T.MathUtils

// A single cross-section follows the quill through each curl.
// Paint the keel and the two tapered vanes at build time, in linear space.
function quill(path, guide, width, palette, low, thickness) {
  const curve = new T.CatmullRomCurve3(path.map(vec))
  const long = path.length >= 4
  const steps = (path.length - 1) * ((low ? 2 : 3) + Number(long)),
    sides = low ? (width <= 0.031 ? 5 : 6) : 8
  const xyz = [],
    uv = [],
    rgb = [],
    indices = []
  const [root, middle, tip] = palette.map((c) => new T.Color(c))
  const tone = new T.Color(),
    position = new T.Vector3()
  const normal = vec(guide),
    axis = new T.Vector3(),
    across = new T.Vector3()
  const center = new T.Vector3(),
    ridge = new T.Vector3()
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    curve.getPoint(t, center)
    curve.getTangent(t, axis)
    across.crossVectors(normal, axis).normalize()
    ridge.crossVectors(axis, across)
    const r = width * (0.017 + Math.pow(sin(t * PI), 0.68) * (1.32 - 0.74 * t))
    for (let j = 0; j < sides; j++) {
      const angle = (2 * PI * j) / sides,
        x = sin(angle),
        y = cos(angle)
      position
        .copy(center)
        .addScaledVector(across, r * x)
        .addScaledVector(ridge, r * thickness * y)
      xyz.push(position.x, position.y, position.z)
      uv.push(x * 0.5 + 0.5, t)
      tone
        .copy(root)
        .lerp(middle, smoothstep(t, 0, 0.57))
        .lerp(tip, smoothstep(t + 0.14 * y * y, 0.55, 1))
        .multiplyScalar(0.48 + 0.8 * y * y)
      rgb.push(tone.r, tone.g, tone.b)
      if (i === steps) continue
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, a + sides, b, b, a + sides, b + sides)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function createPhoenix(low = false, evolved = false, exalted = false) {
  const { root, bone, boneList, skin, oval, gem, tube, blend, bind } = creatureRig(
    low,
    evolved ? 'Solar phoenix' : 'Cinder hatchling',
  )
  function plume(joint, path, width, palette = flame, normal = front, thickness = 0.31) {
    skin.add(quill(path, normal, width, palette, low, thickness), coral, pinion, joint)
  }
  function fire(joint, point, size) {
    gem(joint, spark, point, [size * 0.43, size, size * 0.39], light)
    gem(joint, cream, point, [size * 0.88, size * 0.23, size * 0.29], light)
  }
  const body = bone('Breast', null, [0, 0, 0])
  const neck = bone('Neck', body, [0, 0.012, 0.046])
  const head = bone('Head', neck, [0, 0.124, 0.124])
  const crest = bone('Flame crest', head, [0, 0.246, 0.12])
  const bill = bone('Bill', head, [0, 0.105, 0.247])
  const neckSkin = (_, y) => blend(body, neck, y, 0.016, 0.104)
  const limbs = [],
    tails = []
  oval(body, wine, [0, -0.039, -0.048], [0.115, 0.113, 0.172], 0, 0, 13)
  tube(
    neckSkin,
    ruby,
    [
      [0, -0.054, -0.046],
      [0, -0.026, 0.034],
      [0, 0.036, 0.072],
      [0, 0.126, 0.131],
    ],
    [0.106, 0.106, 0.078, 0.083],
    0,
    11,
  )
  oval(head, coral, [0, 0.151, 0.136], [0.13, 0.116, 0.127], 0, 0, 16)
  oval(head, cream, [0, 0.103, 0.195], [0.098, 0.065, 0.073], 0, 0, 12)
  // A hooked upper bill with a separately hinged lower jaw.
  tube(
    head,
    gold,
    [
      [0, 0.125, 0.233],
      [0, 0.119, 0.274],
      [0, 0.099, 0.309],
      [0, 0.07, 0.312],
    ],
    [0.036, 0.034, 0.017, 0.0005],
    metal,
    9,
  )
  tube(
    bill,
    amber,
    [
      [0, 0.091, 0.232],
      [0, 0.08, 0.27],
      [0, 0.088, 0.303],
    ],
    [0.03, 0.019, 0.001],
    metal,
    7,
  )
  tube(
    bill,
    plum,
    [
      [0, 0.104, 0.235],
      [0, 0.097, 0.273],
      [0, 0.094, 0.304],
    ],
    [0.032, 0.021, 0.002],
    0,
    7,
  )
  plume(
    neckSkin,
    [
      [0, 0.09, 0.199],
      [0, 0.012, 0.165],
      [0, -0.093, 0.12],
      [0, -0.177, 0.043],
    ],
    0.073,
    sun,
    front,
    0.35,
  )
  gem(neckSkin, wine, [0, -0.029, 0.171], [0.041, 0.058, 0.028])
  gem(neckSkin, gold, [0, -0.029, 0.185], [0.029, 0.045, 0.018])
  fire(neckSkin, [0, -0.029, 0.199], 0.024)
  const crown = (_, y) => blend(head, crest, y, 0.23, 0.29)
  const point = exalted ? [0, 0.512, -0.229] : evolved ? [0, 0.449, -0.169] : [0, 0.349, -0.035]
  plume(
    crown,
    [[0, 0.225, 0.205], [0, 0.311, 0.149], [0, evolved ? 0.359 : 0.313, 0.039], point],
    exalted ? 0.073 : evolved ? 0.065 : 0.055,
    flame,
    top,
    0.72,
  )
  tube(
    crown,
    gold,
    [[0, 0.215, 0.238], [0, 0.298, 0.206], [0, evolved ? 0.39 : 0.342, 0.078], point],
    [0.005, 0.007, 0.005, 0.001],
    metal,
  )
  gem(head, wine, [0, 0.213, 0.239], [0.025, 0.034, 0.016])
  fire(head, [0, 0.211, 0.254], 0.019)

  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x * side, y, z]
    fire(crest, p(0.047, evolved ? 0.352 : 0.315, 0.039), 0.011)
    const eye = bone('Eye', head, p(0.078, 0.16, 0.22))
    const cheek = p(1, 0, 0.48)
    oval(eye, plum, p(0.081, 0.161, 0.205), [0.058, 0.055, 0.032], 0, side * 0.69, 12)
    oval(eye, 0xff7e36, p(0.08, 0.158, 0.222), [0.049, 0.051, 0.03], lens, side * 0.615, 15)
    // A warm pair of eyelid feathers tuck into the eye stripe.
    plume(
      eye,
      [p(0.041, 0.195, 0.245), p(0.08, 0.21, 0.237), p(0.137, 0.217, 0.194)],
      0.009,
      [plum, plum, amber],
      front,
      0.72,
    )
    plume(
      eye,
      [p(0.046, 0.126, 0.246), p(0.091, 0.115, 0.215), p(0.129, 0.116, 0.159)],
      0.009,
      sun,
      cheek,
      0.67,
    )
    // A dark swept eye stripe, bright brow and cheek ruff.
    plume(
      head,
      [p(0.092, 0.159, 0.205), p(0.132, 0.171, 0.148), p(0.144, 0.194, 0.058)],
      0.036,
      [plum, plum, wine],
      cheek,
    )
    plume(
      head,
      [
        p(0.026, 0.176, 0.247),
        p(0.083, 0.216, 0.221),
        p(0.134, 0.223, 0.136),
        p(0.154, 0.248, 0.056),
      ],
      0.02,
      sun,
      cheek,
      0.65,
    )
    for (let i = 0; i < 3; i++) {
      const y = 0.116 - i * 0.019
      plume(
        head,
        [
          p(0.062, y, 0.221 - i * 0.024),
          p(0.115, y + 0.005, 0.167 - i * 0.034),
          p(0.148, y + 0.02, 0.107 - i * 0.031),
          p(0.165 - i * 0.013, y + 0.053, 0.052 - i * 0.039),
        ],
        0.021,
        i === 0 ? sun : flame,
        cheek,
      )
      plume(
        neckSkin,
        [
          p(0.021, 0.073 - i * 0.04, 0.131),
          p(0.065, 0.011 - i * 0.04, 0.125 - i * 0.013),
          p(0.087, -0.055 - i * 0.035, 0.074 - i * 0.031),
        ],
        0.03,
        i === 0 ? sun : flame,
        p(0.58, 0, 1),
      )
      plume(
        body,
        [
          p(0.008 + i * 0.021, 0.064, -0.021),
          p(0.046 + i * 0.021, 0.041 - i * 0.013, -0.124),
          p(0.051 + i * 0.037, -0.061, -0.235 + i * 0.022),
        ],
        0.036,
        i === 1 ? flame : blaze,
        top,
      )
    }
    tube(
      neckSkin,
      gold,
      [p(0, -0.029, 0.185), p(0.061, -0.003, 0.145), p(0.068, 0.025, 0.077)],
      [0.004, 0.006, 0.002],
      metal,
    )
    tube(
      head,
      gold,
      [p(0, 0.126, 0.007), p(0.061, 0.143, 0.019), p(0.113, 0.177, 0.068)],
      [0.003, 0.006, 0.001],
      metal,
    )
    for (let i = 0; i < 3; i++) {
      const u = 0.021 + i * 0.026
      plume(
        head,
        [
          p(u, 0.246, 0.086),
          p(u * 1.22, 0.195, 0.009 + i * 0.008),
          p(u * 1.18, 0.119 - i * 0.011, -0.017 + i * 0.014),
        ],
        0.025,
        i === 1 ? flame : blaze,
        [0, 0, -1],
      )
    }
    for (let i = 0; i < (evolved ? 3 : 1); i++) {
      const reach = exalted ? 0.125 : evolved ? 0.102 : 0.086
      const tip = p(
        reach + (exalted ? 0.063 : 0.045) * i,
        exalted ? 0.458 - 0.067 * i : evolved ? 0.397 - 0.053 * i : 0.348,
        exalted ? -0.177 - i * 0.041 : evolved ? -0.132 - i * 0.026 : -0.047,
      )
      plume(
        crown,
        [
          p(0.034 + i * 0.024, 0.214, 0.162),
          p(reach * 0.71 + i * 0.031, 0.294 - i * 0.022, 0.09),
          p(reach + i * 0.044, tip[1] - (exalted ? 0.098 : 0.055), -0.03),
          tip,
        ],
        exalted ? 0.044 : 0.035,
        i === 1 ? sun : exalted ? blaze : flame,
        top,
        0.61,
      )
      if (evolved && i === 1) fire(crown, tip, 0.013)
    }
    const foot = bone('Claws', body, p(0.049, -0.095, -0.008))
    oval(foot, ruby, p(0.051, -0.128, -0.012), [0.031, 0.049, 0.049])
    tube(foot, gold, [p(0.05, -0.137, -0.014), p(0.05, -0.176, -0.035)], [0.019, 0.013], metal)
    for (let i = -1; i <= 1; i++) {
      tube(
        foot,
        gold,
        [
          p(0.05, -0.172, -0.035),
          p(0.051 + 0.017 * i, -0.184, -0.013),
          p(0.051 + 0.018 * i, -0.205, -0.009),
        ],
        [0.009, 0.008, 0.001],
        metal,
        4,
      )
    }
    const arm = bone('Wing', body, p(0.078, 0.012, -0.019))
    const wrist = bone('Wrist', arm, p(0.266, 0.154, 0.012))
    const wing = (x) => blend(arm, wrist, Math.abs(x), 0.209, 0.334)
    limbs.push({ side, eye, foot, arm, wrist })
    const knuckle = p(0.266, 0.154, 0.012)
    tube(
      wing,
      wine,
      [p(0.052, 0.021, -0.029), p(0.175, 0.077, -0.054), knuckle],
      [0.058, 0.059, 0.031],
      0,
      8,
    )
    // The primary quills hook upward. The inner vanes sweep aft to
    // close the gap above the train when the wrists fold on recovery.
    const count = evolved ? 11 : 9
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        angle = (PI * t) / 2
      // Stagger the flame tips along the fan, keeping each gold vein
      // rooted in its quill as the wings fold.
      const short = exalted && i % 2 === 1
      const x = 0.141 + (exalted ? (short ? 0.45 : 0.509) : evolved ? 0.47 : 0.402) * cos(angle)
      const y = exalted
        ? (short ? 0.431 : 0.492) - (short ? 0.553 : 0.653) * sin(angle)
        : (evolved ? 0.428 : 0.34) - (evolved ? 0.567 : 0.449) * sin(angle)
      const z = -0.06 - (exalted ? 0.301 : 0.232) * t
      const path = [
        p(0.195 - 0.116 * t, 0.111 - 0.111 * t, -0.025 - 0.041 * t),
        p(0.305 - 0.176 * t, 0.161 - 0.188 * t, -0.007 - 0.14 * t),
        p(x * (exalted ? 0.797 : 0.828), 0.52 * y + 0.005 - 0.027 * t, z * 0.57),
        p(x, y, z),
      ]
      plume(
        wing,
        path,
        exalted ? 0.06 : 0.054,
        short ? [plum, wine, ruby] : i % 3 === 1 ? flame : blaze,
        wingFace,
      )
      if (i % 2 === 0) {
        const vein = path.map(([x, y, z], j) => (j === 3 ? [x, y, z] : [x, y + 0.013, z - 0.012]))
        tube(wing, gold, vein, [0.003, 0.004, 0.003, 0.0005], metal, 4)
        fire(wing, path.at(-1), evolved ? 0.014 : 0.009)
      }
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const x = 0.143 + (evolved ? 0.335 : 0.281) * cos(t * PI * 0.5)
      const y = (evolved ? 0.237 : 0.201) - (evolved ? 0.325 : 0.289) * sin(t * PI * 0.5)
      plume(
        wing,
        [
          p(0.092, 0.012, -0.019),
          p(x * 0.74, 0.09 - 0.125 * t, 0.051 - 0.12 * t),
          p(x, y, 0.013 - 0.208 * t),
        ],
        0.06,
        i % 2 ? blaze : flame,
        wingFace,
      )
    }
    for (let i = 0; i < 4; i++) {
      plume(
        wing,
        [
          p(0.096, 0.018, 0.009),
          p(0.186, 0.066 - i * 0.018, 0.063 - i * 0.018),
          p(0.326 - 0.041 * i, 0.176 - i * 0.054, 0.062 - i * 0.015),
        ],
        0.037,
        i % 2 ? flame : sun,
        wingFace,
      )
    }
    tube(
      wing,
      gold,
      [
        p(0.092, 0.029, 0.004),
        p(0.187, 0.089, 0.055),
        p(0.271, 0.161, 0.043),
        p(0.322, 0.213, -0.017),
      ],
      [0.009, 0.009, 0.007, 0.001],
      metal,
    )
    tube(
      wing,
      gold,
      [p(0.094, 0.056, -0.069), p(0.176, 0.108, -0.101), p(0.266, 0.176, -0.029)],
      [0.004, 0.006, 0.001],
      metal,
    )
    fire(wing, p(0.17, 0.099, -0.113), 0.017)
    gem(wing, wine, p(0.26, 0.139, 0.069), [0.031, 0.045, 0.019])
    fire(wing, p(0.26, 0.139, 0.087), 0.021)
    if (evolved) {
      plume(
        wing,
        [
          knuckle,
          p(0.348, 0.22, 0.008),
          p(0.421, 0.347, -0.075),
          exalted ? p(0.447, 0.508, -0.208) : p(0.47, 0.448, -0.176),
        ],
        0.043,
        sun,
        wingFace,
      )
      tube(
        wing,
        spark,
        [
          knuckle,
          p(0.351, 0.217, 0.02),
          p(0.432, 0.341, -0.072),
          exalted ? p(0.448, 0.51, -0.208) : p(0.474, 0.453, -0.177),
        ],
        [0.004, 0.005, 0.004, 0.0003],
        light,
        4,
      )
    }
  }
  fire(head, [0, 0.153, -0.008], 0.024)
  // Each tail gets a separate root and delayed tip. The streamers fan
  // apart in hover and settle into a narrower train at cruising speed.
  const fan = evolved ? 2 : 1
  for (let i = -fan; i <= fan; i++) {
    const n = i / fan,
      a = Math.abs(n),
      reach = exalted ? 0.847 - a * 0.174 : (evolved ? 0.786 : 0.557) - a * 0.123
    const path = [
      [n * 0.042, -0.065, -0.123],
      [n * 0.096, -0.137, -0.239],
      [n * (exalted ? 0.241 : 0.178), -0.29 + a * 0.134, -0.66 * reach],
      [n * (exalted ? 0.332 : 0.242), -0.318 + a * 0.212, -0.87 * reach],
      [n * (exalted ? 0.363 : 0.249), -0.207 + a * (exalted ? 0.316 : 0.245), -reach],
    ]
    const base = bone('Train', body, path[0])
    const tip = bone('Flame tip', base, path[2])
    tails.push({ base, tip, n })
    const train = (_, y, z) => blend(base, tip, -z, reach * 0.51, reach * 0.81)
    plume(train, path, exalted ? 0.065 : 0.054, i % 2 ? blaze : flame, top)
    const line = path.map(([x, y, z], j) => [x, y + (j === 4 ? 0 : 0.014), z])
    tube(train, gold, line, [0.006, 0.009, 0.008, 0.007, 0.001], metal)
    const end = path[4]
    fire(tip, end, 0.018)
    if (evolved) {
      const finial = [
        end[0] * (exalted ? 0.765 : 0.88),
        end[1] + (exalted ? 0.184 : 0.129),
        end[2] - 0.046,
      ]
      plume(tip, [path[3], end, finial], exalted ? 0.049 : 0.034, sun, front)
      tube(
        tip,
        spark,
        [path[3], [end[0], end[1], end[2] - 0.012], finial],
        [0.001, 0.004, 0.001],
        light,
        4,
      )
      fire(tip, finial, 0.011)
    }
  }
  const illuminate = bind(1.1, exalted ? 'ember' : null)
  let beat = 0.46,
    cruise = 0,
    lean = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0xff7549 } = {}) {
    const rate = 1 - exp(-9 * dt)
    cruise += (smoothstep(speed, 1, 18) - cruise) * rate
    lean += (bank - lean) * rate
    beat = (beat + dt * ((evolved ? 8.9 : 11.8) - 5.1 * cruise + 4 * burst)) % (2 * PI)
    illuminate(tint, 1.31 + 0.23 * sin(time * 5) + 2.2 * burst, time, lean, burst)
    boneList[body].position.y = 0.017 * cos(beat) * (1 - cruise) + 0.007 * sin(time * 4)
    boneList[body].rotation.set(0.04 * sin(beat) + 0.28 * cruise - 0.14 * burst, 0, -lean * 0.62)
    boneList[neck].rotation.set(0.13 * cruise - 0.06 * cos(beat), 0.1 * lean, 0)
    boneList[head].rotation.set(
      -0.36 * cruise + 0.082 * sin(time * 2.74),
      0.23 * sin(time * 1.41) + 0.32 * lean,
      0.21 * lean,
    )
    boneList[bill].rotation.x = 0.49 * burst + 0.15 * Math.pow(Math.max(0, sin(time * 2.1)), 18)
    boneList[crest].rotation.set(
      -0.09 * sin(time * 4) - 0.19 * cruise,
      0.11 * sin(time * 3),
      0.09 * sin(beat - 1.4) - 0.17 * lean,
    )
    const blink = 0.033 + 0.967 * smoothstep(Math.abs((time % 4.22) - 3.79), 0.015, 0.107)
    for (const { side, eye, foot, arm, wrist } of limbs) {
      boneList[eye].scale.y = blink
      boneList[arm].rotation.z = side * ((0.77 - 0.63 * cruise) * sin(beat) - 0.34) - 0.14 * lean
      boneList[wrist].rotation.z = side * ((0.54 - 0.45 * cruise) * sin(beat - 0.89) - 0.043)
      boneList[wrist].rotation.y = side * (0.34 * cruise + 0.107 * cos(beat))
      boneList[foot].rotation.x = 0.14 + cruise * 1.1 + 0.12 * sin(time * 3 + side)
    }
    for (const { base, tip, n } of tails) {
      const wave = time * 3.3 + n * 1.1
      boneList[base].rotation.set(
        0.108 * sin(wave) + 0.1 * cruise,
        0.087 * sin(time * 2) + n * 0.09 * cruise - 0.28 * lean,
        0,
      )
      boneList[tip].rotation.set(
        0.17 * sin(wave - 0.9) - 0.19 * cruise,
        0.17 * sin(time * 2 - 1) - 0.19 * lean,
        0.15 * n * sin(wave),
      )
    }
  }
  update(0, 0)
  return { root, update }
}
