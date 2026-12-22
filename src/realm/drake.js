import * as T from 'three'
import { drakeMaterial } from './drake-finish.js'
const { cos, sin, exp, PI } = Math
const teal = 0x157889,
  lagoon = 0x25b7b1,
  ocean = 0x17325b,
  gold = 0xffb651,
  ivory = 0xffedc6,
  ink = 0x16132c
const vec = ([x, y, z]) => new T.Vector3(x, y, z)
const metal = 1,
  light = 2,
  lens = 3,
  sail = 4

// Assemble in model space. Two influences per vertex are enough to
// bend the tail and fold the wing spar without separating its membrane.
function batch() {
  const xyz = [],
    norm = [],
    colour = [],
    surface = [],
    index = [],
    joints = [],
    weights = []
  function add(g, color, finish, bind, uv = g.attributes.uv) {
    const offset = xyz.length / 3
    const tone = new T.Color(color)
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const [a, b = 0, w = 0] = typeof bind === 'function' ? bind(x, y, z) : [bind]
      xyz.push(x, y, z)
      norm.push(n.getX(i), n.getY(i), n.getZ(i))
      colour.push(tone.r, tone.g, tone.b)
      surface.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0, finish)
      joints.push(a, b, 0, 0)
      weights.push(1 - w, w, 0, 0)
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      index.push(offset + (g.index ? g.index.getX(i) : i))
  }
  function finish(root, rig, glow, web = false) {
    const g = new T.BufferGeometry()
    for (const [name, values] of Object.entries({
      position: xyz,
      normal: norm,
      color: colour,
      surface,
    }))
      g.setAttribute(name, new T.Float32BufferAttribute(values, 3))
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    g.setIndex(index)
    const mesh = new T.SkinnedMesh(g, drakeMaterial(glow, web))
    mesh.name = web ? 'Starlit sails' : 'Pearl scales'
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 0.94)
    root.add(mesh)
    mesh.bind(rig, new T.Matrix4())
  }
  return { add, finish }
}

export function createDrake(low = false) {
  const root = new T.Group()
  root.name = 'Star drake'
  const boneList = [],
    origins = []
  function bone(name, parent, origin) {
    const j = new T.Bone()
    j.name = name
    j.position.copy(vec(origin))
    if (parent != null) j.position.sub(origins[parent])
    const owner = boneList[parent] || root
    owner.add(j)
    origins.push(vec(origin))
    return boneList.push(j) - 1
  }
  const torso = bone('Chest', null, [0, 0, 0])
  const head = bone('Head', torso, [0, 0.071, 0.077])
  const tail = bone('Tail', torso, [0, -0.054, -0.122])
  const fan = bone('Tail fan', tail, [0, -0.103, -0.305])
  const skin = batch(),
    web = batch()
  function oval(bind, c, center, r, finish = 0, angle = 0, n = 8) {
    const size = low ? n : Math.ceil(1.5 * n)
    const g = new T.SphereGeometry(1, size, Math.ceil(size * 0.66))
    const lensUV = finish === lens ? g.attributes.position.clone() : null
    g.scale(...r)
      .rotateY(angle)
      .translate(...center)
    skin.add(g, c, finish, bind, lensUV || g.attributes.uv)
  }
  function gem(bind, c, p, r, finish = metal) {
    skin.add(new T.OctahedronGeometry(1).scale(...r).translate(...p), c, finish, bind)
  }
  function tube(bind, c, pts, sizes, finish = 0, sides = 5) {
    const steps = (pts.length - 1) * (low ? 2 : 4)
    const path = new T.CatmullRomCurve3(pts.map(vec))
    const g = new T.TubeGeometry(path, steps, 1, low ? sides : sides + 2)
    const p = g.attributes.position,
      n = g.attributes.normal
    for (let i = 0; i <= steps; i++) {
      const center = path.getPointAt(i / steps)
      const s = (i * (sizes.length - 1)) / steps,
        k = Math.min(sizes.length - 2, Math.floor(s))
      const radius = T.MathUtils.lerp(sizes[k], sizes[k + 1], s - k)
      for (let j = 0; j <= g.parameters.radialSegments; j++) {
        const id = i * (g.parameters.radialSegments + 1) + j
        p.setXYZ(
          id,
          center.x + radius * n.getX(id),
          center.y + radius * n.getY(id),
          center.z + radius * n.getZ(id),
        )
      }
    }
    skin.add(g, c, finish, bind)
  }
  const blend = (a, b, v, l, h) => [a, b, T.MathUtils.smoothstep(v, l, h)]
  const tailBind = (x, y, z) =>
    z > -0.21 ? blend(torso, tail, -z, 0.12, 0.21) : blend(tail, fan, -z, 0.24, 0.36)
  oval(torso, teal, [0, -0.027, -0.042], [0.103, 0.119, 0.173], 0, 0, 14)
  oval(torso, ivory, [0, -0.045, 0.021], [0.084, 0.104, 0.121], 0, 0, 12)
  oval(torso, ocean, [0, 0.034, 0.057], [0.103, 0.046, 0.094], 0, 0, 12)
  gem(torso, gold, [0, -0.014, 0.142], [0.035, 0.039, 0.017])
  gem(torso, ivory, [0, -0.014, 0.156], [0.021, 0.028, 0.01], light)
  tube(
    torso,
    gold,
    [
      [-0.088, 0.024, 0.084],
      [-0.055, -0.011, 0.127],
      [0, -0.021, 0.144],
      [0.055, -0.011, 0.127],
      [0.088, 0.024, 0.084],
    ],
    [0.006, 0.006],
    metal,
  )
  for (let i = 0; i < 3; i++) {
    const y = -0.064 - 0.027 * i,
      z = [0.139, 0.129, 0.111][i],
      w = 0.047 - 0.008 * i
    tube(
      torso,
      0xd68e4f,
      [
        [-w, y + 0.009, z - 0.016],
        [0, y - 0.008, z],
        [w, y + 0.009, z - 0.016],
      ],
      [0.002, 0.004, 0.002],
    )
  }
  tube(
    tailBind,
    teal,
    [
      [0, -0.051, -0.119],
      [0, -0.071, -0.194],
      [0, -0.11, -0.296],
      [0.013, -0.08, -0.391],
      [0.012, 0.012, -0.474],
    ],
    [0.075, 0.052, 0.031, 0.019, 0.009],
    0,
    10,
  )
  for (let i = 0; i < 6; i++) {
    const z = -0.066 - i * 0.053
    const y = [0.073, 0.054, 0.012, -0.043, -0.079, -0.085][i]
    gem(
      tailBind,
      i === 1 ? gold : lagoon,
      [0, y, z],
      [0.019 - i * 0.002, 0.049 - 0.005 * i, 0.041 - i * 0.003],
    )
  }
  gem(fan, gold, [0.012, 0.02, -0.485], [0.024, 0.043, 0.03])
  gem(fan, ivory, [0.012, 0.03, -0.494], [0.017, 0.038, 0.032], light)
  gem(fan, ivory, [0.012, 0.027, -0.5], [0.034, 0.011, 0.01], light)
  tube(
    head,
    ocean,
    [
      [0, 0.258, 0.124],
      [0, 0.283, 0.06],
      [0, 0.262, -0.006],
      [0, 0.198, -0.051],
    ],
    [0.032, 0.022, 0.018, 0.001],
  )
  tube(
    head,
    gold,
    [
      [0, 0.278, 0.124],
      [0, 0.307, 0.065],
      [0, 0.282, -0.01],
      [0, 0.198, -0.051],
    ],
    [0.008, 0.007, 0.005, 0.001],
    metal,
  )
  oval(head, teal, [0, 0.145, 0.14], [0.151, 0.137, 0.138], 0, 0, 18)
  oval(head, ivory, [0, 0.086, 0.218], [0.108, 0.071, 0.079], 0, 0, 12)
  oval(head, lagoon, [0, 0.11, 0.243], [0.082, 0.048, 0.069], 0, 0, 12)
  tube(
    head,
    ink,
    [
      [-0.059, 0.091, 0.286],
      [-0.033, 0.081, 0.294],
      [0, 0.077, 0.296],
      [0.033, 0.081, 0.294],
      [0.059, 0.091, 0.286],
    ],
    [0.0002, 0.0024, 0.003, 0.0024, 0.0002],
  )
  gem(head, gold, [0, 0.224, 0.244], [0.027, 0.045, 0.016])
  gem(head, ivory, [0, 0.222, 0.255], [0.012, 0.027, 0.01], light)
  const limbs = []
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    const eye = bone('Eye', head, p(0.078, 0.16, 0.238))
    oval(eye, ocean, p(0.08, 0.158, 0.233), [0.07, 0.074, 0.027], 0, 0.61 * side, 12)
    oval(eye, ink, p(0.082, 0.155, 0.239), [0.06, 0.064, 0.032], lens, 0.61 * side, 14)
    tube(
      head,
      gold,
      [p(0.048, 0.222, 0.24), p(0.082, 0.233, 0.206), p(0.116, 0.223, 0.177)],
      [0.001, 0.008, 0.001],
      metal,
    )
    tube(
      head,
      lagoon,
      [p(0.079, 0.235, 0.173), p(0.129, 0.243, 0.112), p(0.157, 0.269, 0.059)],
      [0.021, 0.019, 0.001],
    )
    for (let i = 0; i < 3; i++) {
      const r = 0.008 - 0.001 * i
      gem(
        head,
        ivory,
        p(0.095 - i * 0.021, 0.234 + 0.017 * i, 0.172 + 0.004 * i),
        [r, r * 1.42, r],
        light,
      )
    }
    oval(head, ink, p(0.029, 0.122, 0.306), [0.008, 0.005, 0.004], 0, 0.35 * side, 6)
    // Brushed-back ear fins with an inset lining and polished swept horns.
    tube(
      head,
      ocean,
      [p(0.11, 0.17, 0.123), p(0.177, 0.207, 0.07), p(0.226, 0.27, 0.026)],
      [0.042, 0.033, 0.001],
      0,
      8,
    )
    tube(
      head,
      lagoon,
      [p(0.139, 0.191, 0.12), p(0.176, 0.212, 0.096), p(0.219, 0.26, 0.044)],
      [0.01, 0.019, 0.001],
    )
    tube(
      head,
      gold,
      [
        p(0.065, 0.237, 0.135),
        p(0.086, 0.278, 0.091),
        p(0.093, 0.298, 0.035),
        p(0.089, 0.316, -0.005),
        p(0.079, 0.344, -0.041),
      ],
      [0.032, 0.025, 0.016, 0.009, 0.001],
      metal,
      8,
    )
    tube(head, ocean, [p(0.064, 0.24, 0.14), p(0.077, 0.261, 0.111)], [0.036, 0.032], 0, 8)
    tube(head, gold, [p(0.074, 0.255, 0.119), p(0.079, 0.264, 0.107)], [0.037, 0.035], metal, 8)
    tube(
      head,
      ocean,
      [p(0.104, 0.112, 0.18), p(0.164, 0.088, 0.132), p(0.198, 0.105, 0.05)],
      [0.029, 0.026, 0.001],
    )
    for (let i = 0; i < 3; i++)
      gem(
        head,
        ivory,
        p(0.134 + i * 0.014, 0.111 - 0.004 * i, 0.194 - 0.023 * i),
        [0.01, 0.008, 0.013],
        light,
      )
    // Inlaid constellation on the nape is visible in chase view.
    const nape = (x, y) =>
      p(x, y, 0.14 - 0.138 * Math.sqrt(1 - (x / 0.151) ** 2 - ((y - 0.145) / 0.137) ** 2))
    const arc = [nape(0, 0.113), nape(0.059, 0.132), nape(0.094, 0.164), nape(0.112, 0.192)]
    tube(head, gold, arc, [0.002, 0.0025, 0.002, 0.001], metal, 4)
    for (let i = 1; i < 4; i++) gem(head, ivory, arc[i], [0.008, 0.013, 0.009], light)
    tube(
      head,
      teal,
      [p(0.126, 0.119, 0.091), p(0.151, 0.093, 0.054), p(0.16, 0.084, -0.005)],
      [0.025, 0.017, 0.001],
    )
    if (side > 0) {
      gem(head, gold, nape(0, 0.114), [0.025, 0.038, 0.011])
      gem(head, ivory, [0, 0.114, -0.005], [0.013, 0.026, 0.008], light)
      gem(head, ivory, [0, 0.114, -0.006], [0.022, 0.007, 0.009], light)
    }
    for (let i = 0; i < 5; i++) {
      const x = 0.037 + 0.007 * sin(i * 1.2)
      const y = [0.083, 0.077, 0.061, 0.038, 0.008][i]
      const z = -0.05 - i * 0.035
      gem(
        tailBind,
        i === 2 ? gold : ivory,
        p(x, y, z),
        [0.01, 0.012, 0.017],
        i === 2 ? metal : light,
      )
    }
    const hand = bone('Forepaw', torso, p(0.075, -0.028, 0.045))
    const foot = bone('Hind paw', torso, p(0.065, -0.063, -0.109))
    for (const [joint, x, y, z] of [
      [hand, 0.09, -0.082, 0.066],
      [foot, 0.074, -0.111, -0.136],
    ]) {
      oval(joint, teal, p(x, y, z), [0.035, 0.069, 0.041])
      oval(joint, ocean, p(x, y - 0.051, z + 0.005), [0.036, 0.035, 0.046])
      oval(joint, gold, p(x, y - 0.031, z), [0.035, 0.008, 0.043], metal)
      for (let k = -1; k <= 1; k++)
        oval(joint, ocean, p(x + k * 0.017, y - 0.064, z + 0.025), [0.012, 0.018, 0.023], 0, 0, 5)
      for (let k = -1; k <= 1; k++)
        gem(joint, ivory, p(x + k * 0.017, y - 0.071, z + 0.041), [0.007, 0.017, 0.012])
    }
    tube(
      fan,
      ocean,
      [p(0, -0.055, -0.424), p(0.033, -0.029, -0.457), p(0.062, 0.028, -0.485)],
      [0.012, 0.024, 0.001],
    )
    tube(
      fan,
      lagoon,
      [p(0.007, -0.056, -0.425), p(0.041, -0.029, -0.472), p(0.062, 0.028, -0.485)],
      [0.01, 0.013, 0.001],
    )
    const arm = bone('Wing', torso, p(0.065, 0.03, -0.04))
    const wrist = bone('Sail', arm, p(0.26, 0.154, -0.028))
    const wing = (x) => blend(arm, wrist, Math.abs(x), 0.234, 0.31)
    limbs.push({ arm, wrist, hand, foot, eye, side })
    const knuckle = p(0.26, 0.154, -0.028)
    tube(
      wing,
      ocean,
      [p(0.056, 0.03, -0.04), p(0.17, 0.081, -0.073), knuckle],
      [0.029, 0.019, 0.015],
      0,
      7,
    )
    tube(
      wing,
      gold,
      [p(0.076, 0.041, -0.021), p(0.166, 0.082, -0.056), p(0.248, 0.147, -0.019)],
      [0.005, 0.004, 0.003],
      metal,
    )
    oval(wing, gold, knuckle, [0.022, 0.024, 0.023], metal)
    tube(
      wing,
      gold,
      [knuckle, p(0.278, 0.185, -0.027), p(0.275, 0.209, -0.035)],
      [0.014, 0.008, 0.001],
      metal,
    )
    gem(wing, ivory, p(0.265, 0.156, -0.049), [0.011, 0.014, 0.009], light)
    gem(wing, ivory, p(0.265, 0.156, -0.006), [0.011, 0.014, 0.009], light)
    const rays = [
      [p(0.427, 0.193, -0.043), p(0.594, 0.172, -0.139)],
      [p(0.407, 0.135, -0.118), p(0.483, 0.062, -0.249)],
      [p(0.312, 0.096, -0.171), p(0.321, 0.023, -0.296)],
      [p(0.22, 0.059, -0.186), p(0.159, -0.003, -0.242)],
      [p(0.17, 0.081, -0.073), p(0.063, 0.021, -0.115)],
    ].map(([mid, end], i) => {
      const arc = [knuckle, mid, end]
      tube(
        wing,
        i === 0 ? gold : ocean,
        arc,
        [i === 0 ? 0.015 : 0.008, 0.007, 0.001],
        i === 0 ? metal : 0,
      )
      gem(wing, ivory, end, [0.007, 0.015, 0.01], light)
      return new T.CatmullRomCurve3(arc.map(vec))
    })
    for (let i = 0; i < 4; i++) {
      const g = new T.PlaneGeometry(1, 1, low ? 5 : 9, low ? 7 : 13)
      const { uv, position } = g.attributes
      for (let j = 0; j < uv.count; j++) {
        const u = uv.getX(j),
          t = uv.getY(j)
        const curve = sin(u * PI)
        const radial = t * (1 - 0.2 * curve * t)
        const v = rays[i].getPoint(radial).lerp(rays[i + 1].getPoint(radial), u)
        v.y += 0.023 * curve * sin(t * PI)
        position.setXYZ(j, v.x, v.y, v.z)
      }
      g.computeVertexNormals()
      web.add(g, teal, sail, wing)
    }
  }
  // Bind at the origin; the owner is free to reparent and scale the root.
  root.updateMatrixWorld(true)
  const rig = new T.Skeleton(boneList)
  const glow = { value: new T.Color() }

  skin.finish(root, rig, glow)
  web.finish(root, rig, glow, true)
  let beat = 0.37,
    lean = 0,
    cruise = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0x69fbe0 } = {}) {
    const fade = 1 - exp(-9 * dt)
    lean += (bank - lean) * fade
    cruise += (T.MathUtils.smoothstep(speed, 1, 18) - cruise) * fade
    // Wing frequency and wrist lag change continuously through takeoff.
    beat = (beat + dt * (12 - 6 * cruise + 5 * burst)) % (2 * PI)
    glow.value.set(tint).multiplyScalar(1 + 0.14 * sin(3 * time) + 2 * burst)
    const body = boneList[torso]
    body.position.y = 0.013 * cos(beat) * (1 - cruise) + 0.011 * sin(time * 3)
    body.rotation.set(0.03 * sin(beat) + 0.36 * cruise + 0.22 * burst, 0, -lean * 0.53)
    boneList[head].rotation.set(
      -0.19 * cruise - 0.045 * sin(3 * time),
      0.12 * sin(time * 1.44) + 0.32 * lean,
      0.24 * lean,
    )
    boneList[tail].rotation.set(
      0.2 * sin(time * 3) - 0.11 * cruise,
      0.3 * sin(time * 2) - 0.47 * lean,
      0,
    )
    boneList[fan].rotation.set(
      0.26 * sin(time * 3 - 0.79),
      0.4 * sin(time * 2 - 1.2) - 0.34 * lean,
      0,
    )
    const blink =
      0.024 + 0.976 * T.MathUtils.smoothstep(Math.abs((time % 4.15) - 3.34), 0.016, 0.126)
    for (const { arm, wrist, foot, hand, eye, side } of limbs) {
      boneList[eye].scale.y = blink
      boneList[arm].rotation.z = side * ((0.86 - 0.57 * cruise) * sin(beat) - 0.16) - 0.14 * lean
      boneList[wrist].rotation.z = side * ((0.56 - 0.42 * cruise) * sin(beat - 0.96) - 0.24)
      boneList[wrist].rotation.y = side * (0.23 * cruise + 0.12 * cos(beat))
      boneList[hand].rotation.x = 0.14 + 0.83 * cruise + 0.15 * sin(time * 3 + side)
      boneList[foot].rotation.x = 0.29 + 0.97 * cruise + 0.09 * cos(time * 3 + side)
    }
  }
  update(0, 0)
  return { root, update }
}
