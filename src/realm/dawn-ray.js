import * as T from 'three'
import { creatureRig, metal, light, lens, sail, vec } from './creature-rig.js'

const { PI, sin, cos, exp, abs } = Math
const navy = 0x261b5e,
  iris = 0x5254c7,
  coral = 0xff6854,
  gold = 0xffb243,
  ivory = 0xfff2d2,
  onyx = 0x130d2f
const smooth = T.MathUtils.smoothstep

// One continuous chord from the nose to the tail, narrowing to a sharp
// recurved tip. Both the luminous inlay and the skin follow this surface.
function mantle(u, v, face = 1, offset = 0) {
  const t = u < 0.16 ? u * (u / 0.16) * (2 - u / 0.16) : u
  const front = 0.305 - 0.275 * t - 0.192 * t ** 3 + 0.024 * sin(2 * PI * t) * exp(-1.6 * t)
  const back = -0.28 + 0.15 * sin(PI * t ** 0.65) + 0.118 * t
  const thick = (0.024 + 0.103 * exp(-33 * t * t)) * (1 - t ** 3)
  const y = 0.019 * cos(PI * v) * (1 - t) + 0.152 * t ** 4 + 0.033 * sin(t * PI) - 0.012
  const a = sin(PI * v) ** 0.56 * (1.36 - 0.78 * v)
  return [0.599 * u, y + face * (a * thick + offset), front + (back - front) * v]
}

// Map a regular patch onto the manta or one of its delicate fins.
function patch(nx, ny, point, reverse = false) {
  const g = new T.PlaneGeometry(1, 1, nx, ny)
  const { uv, position } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    position.setXYZ(i, ...point(reverse ? 1 - u : u, v))
  }
  g.computeVertexNormals()
  return g
}

// Cool sky at the tips, lilac on the belly, a trace of sunset towards
// the trailing edge. Bake these into vertices, keeping one skin material.
function iridescence(grid, face, exalted) {
  const base = new T.Color(face === 1 ? navy : ivory)
  const edge = new T.Color(face === 1 ? 0x5067d9 : 0xb695ea)
  const dusk = new T.Color(face === 1 ? 0x9a406e : 0xff9460)
  const shade = new T.Color()
  const { uv, position } = grid.attributes
  const colors = new T.BufferAttribute(new Float32Array(uv.count * 3), 3)
  for (let i = 0; i < uv.count; i++) {
    const u = abs(position.getX(i)) / 0.599,
      v = uv.getY(i)
    shade.copy(base).lerp(edge, smooth(u, 0.15, 1) * (0.47 + 0.46 * sin(v * PI)))
    shade.lerp(dusk, 0.58 * smooth(v, 0.68, 1) * smooth(u, 0.22, 0.66))
    if (exalted) shade.lerp(edge, 0.64 * smooth(u, 0.25, 0.85) * (1 - smooth(v, 0.16, 0.46)))
    colors.setXYZ(i, shade.r, shade.g, shade.b)
  }
  grid.setAttribute('color', colors)
}

export function createRay(low = false, evolved = false, exalted = false) {
  const { root, bone, boneList, skin, web, oval, gem, tube, blend, bind } = creatureRig(
    low,
    evolved ? 'Dawn ray · Solstice' : 'Dawn ray',
  )
  const torso = bone('Mantle', null, [0, 0, 0])
  const tail = bone('Tail root', torso, [0, -0.014, -0.18])
  const tailMid = bone('Tail bend', tail, [0, -0.051, -0.374])
  const tailEnd = bone('Tail star', tailMid, [0, -0.029, -0.54])
  const spine = [tail, tailMid, tailEnd].map((id) => boneList[id])
  const aureole = evolved ? bone('Solar arc', torso, [0, 0.134, 0.042]) : null
  const tailBind = (x, y, z) =>
    z > -0.29
      ? blend(torso, tail, -z, 0.19, 0.29)
      : z > -0.46
        ? blend(tail, tailMid, -z, 0.31, 0.44)
        : blend(tailMid, tailEnd, -z, 0.47, 0.59)
  const limbs = []
  function star(bind, point, r, depth = false) {
    gem(bind, ivory, point, [r, 0.36 * r, 0.36 * r], light)
    gem(
      bind,
      ivory,
      point,
      [0.28 * r, depth ? 0.38 * r : 1.33 * r, depth ? 1.32 * r : 0.38 * r],
      light,
    )
  }
  const tailPath = [
    [0, -0.017, -0.17],
    [0, -0.043, -0.265],
    [0, -0.059, -0.398],
    [0, -0.046, -0.5],
    [0, 0.002, -0.605],
    [0, 0.013, -0.695],
  ]
  tube(tailBind, navy, tailPath, [0.049, 0.03, 0.016, 0.01, 0.006, 0.002], 0, 8)
  tube(
    tailBind,
    gold,
    tailPath.map(([x, y, z], i) => [x, y + [0.046, 0.028, 0.015, 0.01, 0.006, 0.003][i], z]),
    [0.012, 0.008, 0.004, 0.003, 0.002, 0.001],
    metal,
  )
  star(tailEnd, tailPath[5], 0.038)
  for (let i = 0; i < 3; i++)
    gem(tailBind, ivory, [0, -0.009 + i * 0.015, -0.56 - i * 0.042], [0.007, 0.009, 0.012], light)
  // Soft muzzle, underbelly and a small upturned smile.
  oval(torso, navy, [0, 0.024, 0.174], [0.169, 0.127, 0.145], 0, 0, 17)
  oval(torso, ivory, [0, -0.024, 0.198], [0.143, 0.074, 0.126], 0, 0, 14)
  tube(
    torso,
    onyx,
    [
      [-0.049, -0.009, 0.31],
      [-0.029, -0.022, 0.322],
      [0, -0.026, 0.325],
      [0.029, -0.022, 0.322],
      [0.049, -0.009, 0.31],
    ],
    [0.001, 0.0035, 0.004, 0.0035, 0.001],
  )
  gem(torso, gold, [0, 0.115, 0.275], [0.027, 0.041, 0.013])
  gem(torso, ivory, [0, 0.116, 0.284], [0.013, 0.021, 0.009], light)
  // A northern star on the back is the main landmark in chase view.
  gem(torso, gold, mantle(0, 0.634, 1, 0.004), [0.044, 0.013, 0.061])
  star(torso, mantle(0, 0.634, 1, 0.018), 0.033, true)
  for (let i = 0; i < 4; i++) {
    const r = 0.009 - i * 0.0013
    gem(tailBind, ivory, mantle(0, 0.755 + 0.053 * i, 1, 0.003), [r, r, 1.35 * r], light)
  }
  if (evolved) {
    const center = [0, 0.212, 0.189]
    gem(torso, gold, center, [0.036, 0.067, 0.027])
    star(torso, [0, 0.222, 0.204], 0.032)
    star(aureole, [0, 0.302, 0.042], 0.016)
  }

  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x * side, y, z]
    // Sweep the tips above the disc. Sample the same curve for the skin,
    // gold trim and constellation so that they bend as one in flight.
    function at(u, v, face, offset) {
      const [x, y, z] = mantle(u, v, face, offset)
      if (!exalted) return p(x, y, z)
      const flare = smooth(u, 0.29, 1)
      return p(x + 0.024 * flare, y + 0.11 * flare * u, z - 0.091 * flare * u)
    }
    const arm = bone('Pectoral', torso, p(0.114, 0.032, 0.035))
    const elbow = bone('Pectoral bend', arm, p(0.29, 0.036, 0.009))
    const tip = bone('Fin tip', elbow, p(0.446, 0.061, -0.032))
    const wing = (x, y, z) => {
      const u = abs(x)
      if (u < 0.21) return z > 0.22 ? [torso] : blend(torso, arm, u, 0.115, 0.21)
      return u < 0.368 ? blend(arm, elbow, u, 0.214, 0.368) : blend(elbow, tip, u, 0.37, 0.545)
    }
    for (const face of [1, -1]) {
      const grid = patch(
        low ? 20 : 34,
        low ? 12 : 21,
        (u, v) => at(u, (1 - cos(PI * v)) / 2, face),
        face * side < 0,
      )
      iridescence(grid, face, exalted)
      skin.add(grid, navy, 0, wing)
      // A sunset rim washes into the dark leading edge.
      const hem = patch(
        low ? 16 : 32,
        3,
        (u, v) => {
          const t = 0.225 + 0.775 * u
          return at(t, v * (0.038 + 0.18 * u * u), face, 0.0023 * (1 - v * u))
        },
        face * side < 0,
      )
      skin.add(hem, coral, 0, wing)
    }
    const edge = (v, c, r, finish = metal) => {
      const path = Array.from({ length: 10 }, (_, i) =>
        at(0.23 + (0.768 * i) / 9, v(i / 9), 1, 0.003),
      )
      tube(wing, c, path, r, finish, 4)
    }
    edge(() => 0, gold, [0.009, 0.006, 0.004, 0.003])
    edge((u) => 0.078 + 0.21 * u * u, ivory, [0.002, 0.002, 0.001], light)
    edge((u) => 0.96 - 0.13 * sin(PI * u), iris, [0.005, 0.008, 0.002], 0)
    const arcs = [
      [0, 0.634],
      [0.064, 0.681],
      [0.117, 0.711],
      [0.19, 0.707],
      [0.257, 0.665],
      [0.332, 0.644],
      [0.429, 0.651],
      [0.542, 0.691],
    ]
    tube(
      wing,
      gold,
      arcs.map(([u, v]) => at(u, v, 1, 0.003)),
      [0.006, 0.004, 0.006, 0.003, 0.001],
      metal,
      4,
    )
    const nodes = [
      [0.274, 0.32],
      [0.372, 0.44],
      [0.477, 0.269],
      [0.565, 0.545],
      [0.646, 0.363],
      [0.743, 0.53],
      [0.851, 0.403],
    ]
    for (let i = 0; i < nodes.length; i++) {
      const [u, v] = nodes[i],
        spot = at(u, v, 1, 0.004)
      if (i > 0) {
        const [a, b] = nodes[i - 1]
        tube(
          wing,
          ivory,
          [at(a, b, 1, 0.004), at((a + u) * 0.5, (b + v) * 0.5, 1, 0.004), spot],
          [0.0016, 0.0016],
          light,
          3,
        )
      }
      if (i === 1 || i === 4) {
        gem(wing, gold, spot, [0.024, 0.009, 0.023])
        star(wing, at(u, v, 1, 0.014), 0.024, true)
      } else gem(wing, ivory, spot, [0.007, 0.009, 0.011], light)
    }
    for (let i = 0; i < 16; i++) {
      const u = 0.246 + 0.65 * ((i * 0.618) % 1),
        v = 0.21 + 0.53 * ((i * 0.344) % 1)
      const r = 0.003 + (i % 4) * 0.0009
      gem(
        wing,
        i % 3 === 0 ? coral : ivory,
        at(u, v, 1, 0.002),
        [r, r, r],
        i % 3 === 0 ? metal : light,
      )
    }
    star(wing, at(1, 0), exalted ? 0.028 : 0.018)
    for (let i = 0; i < 5; i++) {
      const u = 0.35 + 0.105 * i
      const spot = at(u, 0.44 + 0.19 * sin(i * 0.91), -1, 0.004)
      if (i === 2) star(wing, spot, 0.022, true)
      else gem(wing, ivory, spot, [0.005, 0.007, 0.009], light)
    }
    // Five ventral gill openings follow the curved underside of the disc.
    for (let j = 0; j < 5; j++) {
      const v = 0.39 + 0.054 * j
      const x = 0.27 - 0.012 * j
      tube(
        wing,
        navy,
        [at(0.112, v, -1, 0.002), at(x * 0.74, v - 0.012, -1, 0.004), at(x, v + 0.016, -1, 0.002)],
        [0.001, 0.004, 0.0003],
        0,
        4,
      )
    }
    // Paired pelvic fins sweep back to a point and frame the tail.
    function fan(base, mid, end, width, joint = wing) {
      const path = new T.CatmullRomCurve3([base, mid, end].map(vec))
      const g = patch(low ? 4 : 7, low ? 10 : 15, (u, t) => {
        const pt = path.getPoint(t)
        const spread = width * sin(PI * t)
        pt.x += side * spread * (u - 0.5)
        pt.y += spread * (0.21 * sin(PI * u) + 0.48 * (u - 0.5))
        return pt.toArray()
      })
      web.add(g, coral, sail, joint)
      tube(joint, gold, [base, mid, end], [0.009, 0.005, 0.001], metal, 4)
      gem(joint, ivory, end, [0.006, 0.008, 0.011], light)
    }
    fan(
      p(0.051, 0.002, -0.093),
      p(0.114, -0.007, -0.193),
      p(0.085, -0.067, -0.327),
      0.108,
      tailBind,
    )
    fan(
      p(0.009, -0.057, -0.405),
      p(0.046, -0.036, -0.513),
      p(0.023, 0.008, -0.635),
      0.066,
      tailBind,
    )
    if (evolved) {
      if (exalted) {
        // Three rising sails frame the ribbon tail, longest at the centre.
        fan(at(0.42, 0.69), p(0.352, 0.119, -0.238), p(0.336, 0.192, -0.534), 0.175)
        fan(at(0.684, 0.61), p(0.51, 0.159, -0.226), p(0.535, 0.264, -0.433), 0.151)
        fan(at(0.267, 0.632), p(0.197, 0.076, -0.208), p(0.15, 0.132, -0.429), 0.149)
      } else {
        fan(at(0.42, 0.69), p(0.31, 0.083, -0.174), p(0.323, 0.141, -0.392), 0.156)
        fan(at(0.684, 0.61), p(0.431, 0.101, -0.142), p(0.439, 0.174, -0.322), 0.123)
        fan(at(0.267, 0.632), p(0.206, 0.041, -0.188), p(0.16, 0.073, -0.361), 0.136)
      }
      // Trailing ribbons travel with the whip tail and broaden at the tips.
      const path = [
        p(0.073, 0.033, -0.12),
        p(0.147, 0.053, -0.232),
        exalted ? p(0.247, -0.009, -0.361) : p(0.225, -0.017, -0.341),
        exalted ? p(0.31, -0.113, -0.569) : p(0.224, -0.078, -0.521),
        exalted ? p(0.284, -0.064, -0.797) : p(0.153, -0.028, -0.712),
        exalted ? p(0.184, 0.095, -0.913) : p(0.212, 0.064, -0.849),
      ]
      const curve = new T.CatmullRomCurve3(path.map(vec))
      const g = patch(low ? 4 : 6, low ? 21 : 30, (u, t) => {
        const pt = curve.getPoint(t)
        const w =
          (u - 0.5) *
          sin(PI * t) ** 0.57 *
          (0.048 + (exalted ? 0.09 : 0.051) * sin(t * PI * 2) ** 2)
        pt.y += w * cos(t * 5.3)
        pt.x += side * w * sin(t * 5.3)
        return pt.toArray()
      })
      web.add(g, coral, sail, tailBind)
      tube(tailBind, ivory, path, [0.006, 0.003], light)
      star(tailEnd, path[5], exalted ? 0.036 : 0.024)
    }
    const eye = bone('Eye', torso, p(0.096, 0.05, 0.274))
    oval(eye, iris, p(0.094, 0.048, 0.264), [0.068, 0.067, 0.036], 0, side * 0.37, 12)
    oval(eye, 0xffb52f, p(0.098, 0.05, 0.274), [0.056, 0.057, 0.033], lens, side * 0.37, 14)
    oval(torso, coral, p(0.115, -0.021, 0.269), [0.023, 0.009, 0.005], 0, side * 0.59, 6)
    // Forward curled cephalic lobes with a luminous inner lip.
    const cheek = bone('Cephalic lobe', torso, p(0.168, -0.009, 0.187))
    const ear = [
      p(0.149, 0.008, 0.176),
      p(0.211, 0.012, 0.221),
      p(0.241, 0.052, 0.258),
      exalted ? p(0.251, 0.137, 0.264) : p(0.234, 0.111, 0.28),
      exalted ? p(0.198, 0.204, 0.212) : p(0.206, 0.142, 0.27),
    ]
    tube(cheek, iris, ear, [0.047, 0.042, 0.031, 0.018, 0.001], 0, 8)
    tube(
      cheek,
      gold,
      [
        p(0.172, 0.039, 0.192),
        p(0.226, 0.044, 0.221),
        p(0.266, 0.06, 0.25),
        exalted ? p(0.264, 0.136, 0.258) : p(0.247, 0.113, 0.277),
        ear[4],
      ],
      [0.011, 0.009, 0.006, 0.005, 0.001],
      metal,
    )
    tube(
      cheek,
      coral,
      [p(0.168, -0.002, 0.218), p(0.215, 0.028, 0.262), p(0.224, 0.083, 0.287), ear[4]],
      [0.011, 0.021, 0.012, 0.001],
    )
    gem(cheek, ivory, ear[4], [0.008, 0.014, 0.011], light)
    // A short gilded frond and white pearls curl along the outer lobe.
    tube(
      cheek,
      gold,
      [
        p(0.198, 0.022, 0.23),
        p(0.246, 0.013, 0.241),
        p(0.293, 0.044, 0.225),
        p(0.314, 0.096, 0.19),
      ],
      [0.008, 0.006, 0.004, 0.0004],
      metal,
      5,
    )
    star(cheek, p(0.313, 0.093, 0.193), 0.015)
    for (let i = 0; i < 4; i++) {
      const r = 0.008 - i * 0.001
      gem(cheek, ivory, p(0.199 + i * 0.017, 0.019 + i * 0.021, 0.259 + i * 0.01), [r, r, r], light)
    }
    tube(
      torso,
      gold,
      [p(0, 0.109, 0.278), p(0.041, 0.121, 0.254), p(0.084, 0.112, 0.24), p(0.13, 0.102, 0.202)],
      [0.001, 0.006, 0.004, 0.0004],
      metal,
      4,
    )
    const crown = [
      p(0, 0.113, 0.271),
      p(0.06, 0.139, 0.216),
      p(0.113, 0.118, 0.165),
      p(0.132, 0.092, 0.131),
      p(0.155, 0.052, 0.096),
    ]
    tube(torso, gold, crown, [0.005, 0.007, 0.004, 0.001], metal)
    for (let i = 0; i < 3; i++)
      gem(
        torso,
        ivory,
        p(0.046 + 0.023 * i, 0.147 - 0.005 * i * i, 0.193 - 0.024 * i),
        [0.006, 0.011, 0.006],
        light,
      )
    if (evolved) {
      tube(
        torso,
        gold,
        [crown[0], p(0.042, 0.17, 0.22), p(0.081, 0.197, 0.172), p(0.103, 0.257, 0.15)],
        [0.014, 0.015, 0.011, 0.001],
        metal,
        6,
      )
      tube(
        torso,
        gold,
        [p(0.057, 0.139, 0.209), p(0.125, 0.162, 0.169), p(0.181, 0.199, 0.089)],
        [0.01, 0.012, 0.001],
        metal,
      )
      gem(torso, ivory, p(0.098, 0.24, 0.157), [0.009, 0.017, 0.011], light)
      gem(torso, coral, p(0.047, 0.196, 0.2), [0.013, 0.026, 0.013])
      const halo = Array.from({ length: 11 }, (_, i) =>
        p(0.192 * sin((i * PI) / 10), 0.134 + 0.168 * cos((i * PI) / 10), 0.042),
      )
      tube(aureole, gold, halo, [0.005, 0.003, 0.001], metal, 4)
      star(aureole, halo[3], 0.015)
      gem(aureole, ivory, halo[1], [0.006, 0.011, 0.006], light)
    }
    limbs.push({ side, arm, elbow, tip, eye, cheek })
  }
  const illuminate = bind(0.96, exalted ? 'ray' : null)
  let phase = 1.06,
    lean = 0,
    cruise = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0xffbf68 } = {}) {
    const fade = 1 - exp(-8 * dt)
    lean += (bank - lean) * fade
    cruise += (smooth(speed, 1, 18) - cruise) * fade
    phase = (phase + dt * (4.9 - 1.46 * cruise + 3 * burst)) % (4 * PI)
    illuminate(tint, 1 + 0.17 * sin(2.7 * time) + burst * 2.4, time, lean, burst)
    const body = boneList[torso]
    body.position.y = 0.022 * sin(phase - 0.55) + 0.013 * cos(time * 2.16)
    body.rotation.set(
      -0.109 + 0.073 * cos(phase) + 0.261 * cruise - 0.16 * burst,
      0.05 * sin(time * 1.99),
      -0.53 * lean,
    )
    if (evolved) {
      const arc = boneList[aureole]
      arc.position.y = 0.134 + 0.011 * cos(time * 1.72)
      arc.rotation.set(
        -0.11 * sin(time * 1.72) - 0.24 * cruise,
        0.14 * lean,
        0.18 * sin(time * 0.98),
      )
    }
    // The stroke propagates from the shoulder to the distal tip and down
    // the tail. Forward travel flattens the stroke into a glide.
    const stroke = 1 - 0.69 * cruise
    const blink = 0.049 + 0.951 * smooth(abs((time % 4.48) - 3.67), 0.018, 0.139)
    for (const { side, arm, elbow, tip, eye, cheek } of limbs) {
      boneList[eye].scale.y = blink
      boneList[cheek].rotation.set(
        0.116 * sin(phase + 0.5) + 0.08 * lean * side,
        side * (0.17 * sin(phase - 0.86) - 0.13 * burst),
        side * 0.075 * cos(phase + side),
      )
      boneList[arm].rotation.z = side * (0.38 * sin(phase) * stroke - 0.088) - 0.115 * lean
      boneList[elbow].rotation.z = side * (0.49 * sin(phase - 0.96) * stroke - 0.055)
      boneList[tip].rotation.z = side * (0.56 * sin(phase - 1.97) * stroke - 0.114)
      boneList[tip].rotation.y = side * (0.15 * cruise + 0.095 * cos(phase))
    }
    for (let i = 0; i < spine.length; i++) {
      spine[i].rotation.set(
        0.196 * sin(phase - 1.17 * i - 1.68),
        0.216 * cos(phase * 0.5 - 0.93 * i) - 0.27 * lean,
        0,
      )
    }
  }
  update(0, 0)
  return { root, update }
}
