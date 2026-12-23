import * as T from 'three'
import { creatureRig, metal, light, lens, sail, pinion, vec } from './creature-rig.js'

const { sin, cos, exp, PI } = Math
const snow = 0xfff9ee,
  snowcap = 0xe3f8ff,
  mist = 0x9ec7ed,
  ice = 0x59e6ff,
  dusk = 0x385a9d,
  night = 0x152855,
  gold = 0xffbc54

// A curved keel and two vanes. Each ring shades the shaft and the edges
// separately so the wing stays legible in silhouette and in backlight.
function plume(low, start, end, normal, width, base, tip, arch) {
  const a = vec(start),
    b = vec(end)
  const axis = b.clone().sub(a).normalize()
  const span = vec(normal).cross(axis).normalize()
  const face = axis.clone().cross(span)
  const rows = low ? 5 : 8,
    sides = low ? 6 : 8
  const geometry = new T.BufferGeometry()
  const xyz = [],
    colors = [],
    uv = [],
    index = []
  const shade = new T.Color(base),
    highlight = new T.Color(tip)
  const v = new T.Vector3(),
    c = new T.Color()
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    const wave = sin(t * PI)
    const radius = width * (0.035 + Math.pow(wave, 0.58))
    for (let k = 0; k < sides; k++) {
      const angle = (k * 2 * PI) / sides
      const x = sin(angle),
        ridge = cos(angle)
      v.lerpVectors(a, b, t)
        .addScaledVector(span, radius * x)
        .addScaledVector(face, arch * wave + radius * (0.29 * ridge - 0.11 * x * x))
      xyz.push(v.x, v.y, v.z)
      uv.push(0.5 + 0.5 * x, t)
      c.copy(shade)
        .lerp(highlight, T.MathUtils.smoothstep(t, 0.19, 0.98))
        .multiplyScalar(0.65 + 0.43 * ridge * ridge)
      colors.push(c.r, c.g, c.b)
      if (i === rows) continue
      const q = i * sides + k,
        r = i * sides + ((k + 1) % sides)
      index.push(q, q + sides, r, r, q + sides, r + sides)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export function createOwl(low = false, evolved = false, exalted = false) {
  const { root, bone, boneList, skin, web, oval, gem, tube, blend, bind } = creatureRig(
    low,
    evolved ? 'Aurora owl' : 'Frost owlet',
  )
  const chest = bone('Breast', null, [0, 0, 0])
  const head = bone('Head', chest, [0, 0.063, 0.04])
  const tail = bone('Train', chest, [0, -0.108, -0.092])
  const limbs = []
  const front = [0, 0, 1],
    back = [0, 0, -1],
    flight = [0, -0.59, 0.81]
  function feather(joint, a, b, width, base, tip, normal = front, arch = 0.012, finish = pinion) {
    const vane = plume(low, a, b, normal, width, base, tip, arch)
    const batch = finish === sail ? web : skin
    batch.add(vane, tip, finish, joint)
  }
  function star(joint, p, size) {
    gem(joint, snowcap, p, [size * 0.32, size, size * 0.21], light)
    gem(joint, snowcap, p, [size * 0.74, size * 0.19, size * 0.21], light)
  }

  oval(chest, night, [0, -0.061, -0.02], [0.143, 0.169, 0.133], 0, 0, 11)
  oval(chest, snowcap, [0, -0.071, 0.035], [0.128, 0.151, 0.109], 0, 0, 10)
  oval(head, mist, [0, 0.112, 0.053], [0.179, 0.157, 0.158], 0, 0, 16)
  // The forward curve of the bill is visible from the side, even at rest.
  tube(
    head,
    gold,
    [
      [0, 0.096, 0.216],
      [0, 0.081, 0.253],
      [0, 0.04, 0.252],
    ],
    [0.021, 0.019, 0.0005],
    metal,
    8,
  )
  const crest = exalted ? 0.47 : evolved ? 0.419 : 0.305
  feather(
    head,
    [0, 0.201, 0.154],
    [0, crest, 0.012],
    0.045,
    evolved ? dusk : mist,
    snowcap,
    front,
    0.032,
  )
  gem(head, gold, [0, 0.207, 0.193], [0.023, 0.039, 0.014])
  star(head, [0, 0.208, 0.206], 0.023)
  if (evolved) {
    star(head, [0, crest + 0.019, 0.012], 0.03)
    tube(
      head,
      gold,
      [
        [0, 0.227, 0.178],
        [0, 0.324, 0.125],
        [0, crest, 0.012],
      ],
      [0.004, 0.004, 0.001],
      metal,
    )
  }

  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    const eye = bone('Eye', head, p(0.074, 0.11, 0.219))
    const turn = side * 0.29
    oval(head, dusk, p(0.074, 0.11, 0.139), [0.106, 0.11, 0.062], 0, turn, 10)
    oval(head, snow, p(0.071, 0.112, 0.158), [0.1, 0.105, 0.068], 0, turn, 14)
    oval(eye, night, p(0.076, 0.11, 0.216), [0.069, 0.071, 0.023], 0, turn, 11)
    oval(eye, 0x69bcff, p(0.078, 0.11, 0.225), [0.059, 0.061, 0.028], lens, turn, 15)
    // Two rows follow the heart-shaped facial disk. The outer row
    // fans past the cheek while the short inner row frames the bill.
    for (let i = 0; i < 6; i++) {
      const a = -0.24 + i * 0.438
      const c = cos(a),
        k = sin(a)
      const arc = (r, z) => p(0.07 + r * c, 0.11 - r * k, z - 0.023 * c)
      feather(
        head,
        arc(0.061, 0.21),
        arc(0.116 - 0.018 * k, 0.188 + 0.014 * k),
        0.022,
        i % 2 ? snowcap : mist,
        snow,
        front,
        0.006,
        0,
      )
      feather(head, arc(0.059, 0.215), arc(0.088, 0.206), 0.019, mist, snow, front, 0.008, 0)
    }
    // White brows dip into the bill, then break into swept ear tufts.
    tube(
      head,
      snowcap,
      [
        p(0.009, 0.144, 0.217),
        p(0.067, 0.184, 0.207),
        p(0.121, 0.202, 0.176),
        p(0.19, 0.228, 0.082),
      ],
      [0.004, 0.017, 0.018, 0.001],
      0,
      6,
    )
    const tuft = bone('Ear plume', head, p(0.098, 0.17, 0.104))
    for (let i = 0; i < 3; i++) {
      const y = 0.225 - i * 0.037
      const extent = evolved ? 0.117 : 0.072
      feather(
        tuft,
        p(0.067 + i * 0.014, y - 0.032, 0.141),
        exalted
          ? p(0.35 - i * 0.034, y + 0.177 - i * 0.041, -0.073 + i * 0.034)
          : p(0.167 + extent - i * 0.005, y + extent - i * 0.018, 0.005),
        exalted ? 0.046 : 0.039,
        [dusk, night, mist][i],
        [snowcap, exalted ? dusk : ice, snowcap][i],
        front,
        exalted ? 0.047 : 0.022,
      )
      feather(
        head,
        p(0.129, 0.112 - i * 0.025, 0.162),
        p(0.213 - i * 0.012, 0.074 - i * 0.038, 0.065),
        0.024,
        mist,
        snow,
        p(0.58, 0, 1),
      )
    }
    if (evolved) {
      feather(head, p(0.021, 0.239, 0.121), p(0.137, 0.382, -0.019), 0.046, dusk, ice, front, 0.027)
      feather(
        head,
        p(0.036, 0.243, 0.153),
        p(0.127, 0.359, 0.007),
        0.018,
        snowcap,
        snow,
        front,
        0.019,
      )
      tube(
        head,
        gold,
        [
          p(0, 0.205, 0.19),
          p(0.091, 0.239, 0.157),
          p(0.156, 0.267, 0.116),
          exalted ? p(0.342, 0.398, -0.061) : p(0.265, 0.334, 0.018),
        ],
        [0.004, 0.006, 0.004, 0.001],
        metal,
      )
    }
    // Frost scallops on the nape frame the star seen from chase view.
    for (let i = 0; i < 3; i++) {
      const x = 0.038 + 0.044 * i
      feather(
        head,
        p(x, 0.218 - i * 0.02, -0.023),
        p(x * 0.87, 0.048 + 0.017 * i, -0.106 + 0.018 * i),
        0.046,
        mist,
        i === 1 ? dusk : snowcap,
        back,
        0.035,
      )
      feather(
        chest,
        p(0.018 + 0.028 * i, 0.015, -0.1),
        p(0.041 + 0.039 * i, -0.171 + 0.025 * i, -0.149 + 0.012 * i),
        0.046,
        mist,
        i === 1 ? ice : snowcap,
        back,
        0.051 - i * 0.007,
      )
      feather(
        chest,
        p(0.023 + 0.032 * i, -0.056, 0.135 - i * 0.015),
        p(0.031 + 0.036 * i, -0.179 + 0.018 * i, 0.115 - i * 0.015),
        0.031,
        snowcap,
        mist,
        front,
        0.018,
      )
    }
    tube(
      chest,
      gold,
      [p(0, -0.069, 0.158), p(0.076, -0.043, 0.129), p(0.136, -0.01, 0.049)],
      [0.006, 0.007, 0.004],
      metal,
    )
    tube(
      chest,
      gold,
      [p(0, -0.084, -0.199), p(0.071, -0.058, -0.192), p(0.109, -0.034, -0.147)],
      [0.004, 0.005, 0.002],
      metal,
    )
    const foot = bone('Talons', chest, p(0.056, -0.163, 0.014))
    oval(foot, snowcap, p(0.058, -0.181, 0.033), [0.052, 0.054, 0.061])
    for (let i = -1; i <= 1; i++) {
      const x = 0.059 + 0.023 * i
      tube(
        foot,
        gold,
        [p(x, -0.21, 0.05), p(x, -0.231, 0.08), p(x, -0.245, 0.069)],
        [0.011, 0.012, 0.001],
        metal,
      )
    }
    // The tail spreads below the feet in hover and streams aft in flight.
    for (let i = 0; i < 3; i++) {
      feather(
        tail,
        p(0.017 + i * 0.022, -0.104, -0.067),
        exalted
          ? p(0.034 + i * 0.093, -0.381 + i * 0.067, -0.484 + i * 0.068)
          : p(
              0.038 + i * 0.066,
              (evolved ? -0.348 : -0.257) + 0.034 * i,
              (evolved ? -0.45 : -0.327) + 0.042 * i,
            ),
        exalted ? 0.066 : 0.055,
        i === 1 ? night : dusk,
        i === 1 ? ice : snowcap,
        [0, 1, -1],
        0.019,
      )
    }
    const arm = bone('Wing', chest, p(0.096, -0.021, -0.008))
    const wrist = bone('Primary fan', arm, p(0.277, 0.103, 0.01))
    const wing = (x) => blend(arm, wrist, Math.abs(x), 0.218, 0.35)
    limbs.push({ side, arm, wrist, eye, foot, tuft })
    const reach = exalted ? 0.693 : evolved ? 0.665 : 0.589
    const count = evolved ? 12 : 9
    // The long primaries point out, the inner secondaries fan out aft.
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1)
      const x = 0.175 + (reach - 0.175) * cos(t * PI * 0.5)
      const y = exalted
        ? 0.39 - 0.572 * sin(t * PI * 0.5)
        : (evolved ? 0.349 : 0.246) - (evolved ? 0.504 : 0.354) * sin(t * PI * 0.5)
      const z = 0.019 - (exalted ? 0.301 : 0.261) * t
      const base = p(0.257 - 0.151 * t, 0.095 - 0.137 * t, 0.014 - 0.054 * t)
      // Dark primaries frame a second, translucent fan of ice crystals.
      const tip = exalted ? (i % 2 ? dusk : mist) : i % 3 === 1 ? mist : snowcap
      feather(wing, base, p(x, y, z), 0.064, night, tip, flight, 0.009)
      if (evolved && i % 2 === 0) {
        feather(
          wing,
          base,
          exalted
            ? p(x + 0.056, y + 0.052 - t * 0.107, z - 0.076)
            : p(x + 0.046, y + 0.038, z - 0.058),
          0.053,
          dusk,
          ice,
          flight,
          -0.028,
          sail,
        )
      }
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6
      const x = 0.153 + (reach * 0.77 - 0.153) * cos(t * PI * 0.5)
      const y = exalted
        ? 0.307 - 0.394 * sin(t * PI * 0.5)
        : (evolved ? 0.283 : 0.214) - (evolved ? 0.356 : 0.284) * sin(t * PI * 0.5)
      const z = 0.069 - 0.189 * t
      feather(
        wing,
        p(0.116, -0.017, -0.021),
        p(x, y, z),
        0.057,
        dusk,
        i % 2 === 0 ? ice : exalted ? night : mist,
        flight,
        0.046,
      )
      if (i % 2 === 0) {
        const mark = p(0.8 * x + 0.027, 0.8 * y - 0.022, 0.8 * z + 0.03)
        star(wing, mark, 0.012)
      }
    }
    for (let i = 0; i < 4; i++) {
      feather(
        wing,
        p(0.079, -0.007, -0.009),
        p(0.394 - i * 0.06, 0.194 - i * 0.049, 0.068 - i * 0.022),
        0.054,
        mist,
        snowcap,
        flight,
        0.035,
      )
    }
    tube(
      wing,
      gold,
      [
        p(0.132, 0.016, 0.058),
        p(0.229, 0.092, 0.082),
        p(0.295, 0.143, 0.082),
        p(0.393, 0.195, 0.068),
      ],
      [0.004, 0.007, 0.005, 0.001],
      metal,
    )
    gem(wing, night, p(0.284, 0.121, 0.088), [0.035, 0.044, 0.012])
    star(wing, p(0.284, 0.121, 0.1), 0.029)
  }
  star(head, [0, 0.127, -0.118], 0.037)
  gem(chest, night, [0, -0.077, -0.18], [0.051, 0.064, 0.033])
  gem(chest, gold, [0, -0.077, -0.197], [0.038, 0.052, 0.019])
  star(chest, [0, -0.077, -0.213], 0.032)
  gem(chest, night, [0, -0.063, 0.147], [0.062, 0.068, 0.029])
  gem(chest, gold, [0, -0.066, 0.158], [0.046, 0.059, 0.022])
  gem(chest, dusk, [0, -0.066, 0.169], [0.035, 0.047, 0.014])
  star(chest, [0, -0.066, 0.18], 0.033)

  const illuminate = bind(1, exalted ? 'owl' : null)
  let beat = 0.31,
    cruise = 0,
    lean = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0x9cdcff } = {}) {
    const response = 1 - exp(-8 * dt)
    cruise += (T.MathUtils.smoothstep(speed, 0.5, 16) - cruise) * response
    lean += (bank - lean) * response
    beat = (beat + dt * ((evolved ? 7.9 : 10.8) - 4.4 * cruise + 4 * burst)) % (2 * PI)
    illuminate(tint, 1.08 + 0.13 * sin(time * 2.6) + 2.1 * burst, time, lean, burst)
    const body = boneList[chest]
    body.position.y = 0.014 * cos(beat) * (1 - cruise) + 0.009 * sin(time * 3)
    body.rotation.set(0.04 * sin(beat) + 0.53 * cruise + 0.18 * burst, 0, -lean * 0.46)
    const tilt = sin(time * 1.29)
    boneList[head].rotation.set(
      -0.44 * cruise + 0.044 * sin(time * 3.3) - 0.09 * burst,
      0.21 * sin(time * 1.56) + 0.22 * lean,
      0.31 * lean + (1 - cruise) * 0.21 * tilt * tilt * tilt,
    )
    boneList[tail].rotation.set(
      0.12 * sin(beat - 1) + 0.07 * cruise,
      0.18 * sin(time * 2) - 0.35 * lean,
      0,
    )
    const blink =
      0.025 + 0.975 * T.MathUtils.smoothstep(Math.abs((time % 4.71) - 3.79), 0.018, 0.124)
    for (const { side, arm, wrist, eye, foot, tuft } of limbs) {
      boneList[tuft].rotation.z =
        side * (0.11 * sin(3.62 * time + side) + 0.24 * burst - 0.12 * cruise)
      boneList[eye].scale.y = blink
      boneList[arm].rotation.z = side * ((0.71 - 0.56 * cruise) * sin(beat) - 0.23) - 0.18 * lean
      boneList[wrist].rotation.z = side * ((0.49 - 0.39 * cruise) * sin(beat - 0.98) - 0.09)
      boneList[wrist].rotation.y = side * (0.18 * cruise + 0.11 * cos(beat))
      boneList[foot].rotation.x = 0.16 + 1.05 * cruise + 0.09 * sin(time * 3 + side)
    }
  }
  update(0, 0)
  return { root, update }
}
