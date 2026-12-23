import * as T from 'three'
import { creatureRig, metal, light, lens, sail, scales, vec } from './creature-rig.js'
const { cos, sin, exp, PI } = Math
const teal = 0x157889,
  lagoon = 0x25b7b1,
  ocean = 0x17325b,
  gold = 0xffb651,
  ivory = 0xffedc6,
  ink = 0x16132c
export function createDrake(low = false, evolved = false, exalted = false) {
  const { root, bone, boneList, skin, web, oval, gem, tube, blend, bind } = creatureRig(
    low,
    'Star drake',
  )
  const torso = bone('Chest', null, [0, 0, 0])
  const head = bone('Head', torso, [0, 0.071, 0.077])
  const tail = bone('Tail', torso, [0, -0.054, -0.122])
  const fan = bone('Tail fan', tail, [0, -0.103, -0.305])
  const tailBind = (x, y, z) =>
    z > -0.21 ? blend(torso, tail, -z, 0.12, 0.21) : blend(tail, fan, -z, 0.24, 0.36)
  oval(torso, teal, [0, -0.027, -0.042], [0.103, 0.119, 0.173], scales, 0, 14)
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
  oval(head, teal, [0, 0.145, 0.14], [0.151, 0.137, 0.138], scales, 0, 18)
  oval(head, ivory, [0, 0.086, 0.218], [0.108, 0.071, 0.079], 0, 0, 12)
  oval(head, lagoon, [0, 0.11, 0.243], [0.082, 0.048, 0.069], scales, 0, 12)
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
  // Ascended Lumen carries a rotating orrery over the crown. Its axis is
  // bound to the skull so the gold leaf stays aligned during turns.
  let crown
  if (evolved) {
    crown = bone('Orrery', head, [0, 0.362, 0.085])
    for (let i = 0; i < 10; i++) {
      const a = PI * 0.2 * i,
        x = 0.144 * cos(a),
        z = 0.085 + 0.144 * sin(a)
      gem(
        crown,
        i % 2 ? ivory : gold,
        [x, 0.365, z],
        [0.012, i % 2 ? 0.016 : 0.034, 0.012],
        i % 2 ? light : metal,
      )
    }
    for (const [r, y] of [
      [0.144, 0.365],
      [0.123, 0.346],
    ]) {
      skin.add(
        new T.TorusGeometry(r, 0.004, 5, low ? 26 : 50).rotateX(PI / 2).translate(0, y, 0.085),
        gold,
        metal,
        crown,
      )
    }
    gem(head, gold, [0, 0.292, 0.195], [0.038, 0.076, 0.028])
    gem(head, ivory, [0, 0.297, 0.211], [0.026, 0.055, 0.021], light)
  }
  const limbs = []
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [side * x, y, z]
    if (evolved) {
      // Side crests, fluted shoulder plates and tapered tail pennants
      for (let j = 0; j < 3; j++) {
        // Keep the luminous ridge on the curved horn as its tines fan out.
        const x = exalted ? 0.2 + 0.055 * j : 0.17 + 0.044 * j
        const bend = exalted
          ? p(0.195 + j * 0.014, 0.321 - 0.045 * j, 0.055)
          : p(x * 0.85, 0.286 - 0.034 * j, 0.07)
        const tip = exalted
          ? p(x, 0.472 - 0.092 * j, -0.079 - j * 0.03)
          : p(x, 0.402 - 0.06 * j, -0.04)
        tube(
          head,
          j === 1 ? gold : ocean,
          [p(0.09, 0.224, 0.14), bend, tip],
          [0.033, exalted ? 0.029 : 0.022, 0.001],
          j === 1 ? metal : 0,
          7,
        )
        tube(
          head,
          ivory,
          [
            p(0.097, 0.225, 0.16),
            [bend[0], bend[1], bend[2] + (exalted ? 0.029 : 0.022)],
            [tip[0], tip[1], tip[2] + 0.001],
          ],
          [0.006, 0.009, 0.0001],
          light,
        )
        gem(torso, gold, p(0.095, 0.043 - 0.022 * j, 0.044), [0.045, 0.034, 0.06])
        gem(torso, ocean, p(0.097, 0.046 - 0.022 * j, 0.05), [0.041, 0.033, 0.059], 0)
      }
      tube(
        fan,
        gold,
        [
          p(0.02, -0.09, -0.34),
          p(0.098, -0.043, -0.43),
          exalted ? p(0.187, 0.105, -0.58) : p(0.127, 0.044, -0.55),
        ],
        [0.009, exalted ? 0.029 : 0.019, 0.001],
        metal,
      )
      tube(
        fan,
        ivory,
        [
          p(0.02, -0.08, -0.34),
          p(0.106, -0.043, -0.43),
          exalted ? p(0.187, 0.106, -0.58) : p(0.127, 0.045, -0.55),
        ],
        [0.006, 0.013, 0.001],
        light,
      )
    }
    const eye = bone('Eye', head, p(0.078, 0.16, 0.238))
    oval(eye, ocean, p(0.08, 0.158, 0.233), [0.07, 0.074, 0.027], 0, 0.61 * side, 12)
    tube(
      eye,
      ocean,
      [
        p(0.027, 0.184, 0.277),
        p(0.072, 0.213, 0.246),
        p(0.125, 0.198, 0.218),
        p(0.145, 0.206, 0.188),
      ],
      [0.002, 0.006, 0.009, 0.001],
    )
    oval(eye, 0x42ead1, p(0.082, 0.155, 0.239), [0.06, 0.064, 0.032], lens, 0.61 * side, 14)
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
    // Layer the cheek fins and give the outer membrane a delayed flick.
    const fin = bone('Cheek fin', head, p(0.122, 0.15, 0.111))
    for (let j = 0; j < 3; j++) {
      const height = 0.195 - j * 0.054
      const tip = p(0.249 - 0.015 * j, height, 0.012 - j * 0.026)
      tube(
        fin,
        j === 1 ? teal : ocean,
        [p(0.112, 0.16 - 0.023 * j, 0.133), p(0.179, height - 0.003, 0.081), tip],
        [0.024, 0.026, 0.0003],
        scales,
        6,
      )
      tube(
        fin,
        j === 1 ? gold : lagoon,
        [p(0.144, 0.167 - 0.035 * j, 0.142), p(0.191, height, 0.096), tip],
        [0.005, 0.009, 0.0003],
        j === 1 ? metal : 0,
      )
      gem(fin, ivory, tip, [0.007, 0.01, 0.008], light)
    }
    tube(
      fin,
      ocean,
      [p(0.11, 0.17, 0.123), p(0.177, 0.207, 0.07), p(0.226, 0.27, 0.026)],
      [0.042, 0.033, 0.001],
      0,
      8,
    )
    tube(
      fin,
      lagoon,
      [p(0.139, 0.191, 0.12), p(0.176, 0.212, 0.096), p(0.219, 0.26, 0.044)],
      [0.01, 0.019, 0.001],
    )
    tube(
      head,
      gold,
      [
        p(0.065, 0.237, 0.135),
        p(0.084, 0.281, 0.091),
        p(0.102, 0.314, 0.054),
        p(0.101, 0.353, 0.023),
        p(0.082, 0.392, -0.017),
      ],
      [0.032, 0.03, 0.023, 0.014, 0.001],
      metal,
      8,
    )
    // Raised horn collars follow the sweep of the horn.
    for (let j = 0; j < 3; j++) {
      const y = 0.29 + j * 0.032,
        z = 0.081 - j * 0.029
      const x = j === 0 ? 0.089 : 0.102
      const r = 0.032 - j * 0.007
      tube(
        head,
        j === 0 ? ocean : ivory,
        [p(x, y, z), p(x + 0.002, y + 0.006, z - 0.007)],
        [r, r - 0.001],
        j === 0 ? 0 : metal,
        9,
      )
    }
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
    limbs.push({ arm, wrist, hand, foot, eye, fin, side })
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
    if (evolved) {
      for (let i = 0; i < 4; i++) {
        const base = exalted
          ? p(0.26 + i * 0.062, 0.154 + i * 0.028, -0.028 - i * 0.008)
          : p(0.26 + i * 0.06, 0.15 + i * 0.01, -0.035 - i * 0.021)
        const tip = exalted
          ? p(0.361 + i * 0.08, 0.387 - i * 0.024, -0.131)
          : p(0.3 + i * 0.09, 0.31 - i * 0.029, -0.12 - i * 0.03)
        const spur = exalted
          ? p(0.299 + i * 0.072, 0.268, -0.067)
          : p(0.27 + i * 0.074, 0.22, -0.07 - i * 0.026)
        tube(wing, gold, [base, spur, tip], [0.012, 0.017, 0.001], metal)
        gem(wing, ivory, tip, [0.009, 0.022, 0.009], light)
      }
    }
    // Shape the tips and the membrane from the same spars to keep the
    // deeper scallops anchored when the wrist folds.
    const spars = exalted
      ? [
          [p(0.449, 0.24, -0.051), p(0.638, 0.24, -0.136)],
          [p(0.443, 0.165, -0.133), p(0.58, 0.022, -0.284)],
          [p(0.354, 0.101, -0.187), p(0.361, -0.069, -0.374)],
          [p(0.221, 0.064, -0.197), p(0.153, -0.047, -0.277)],
          [p(0.17, 0.081, -0.073), p(0.063, 0.021, -0.115)],
        ]
      : [
          [p(0.427, 0.193, -0.043), p(0.594, 0.172, -0.139)],
          [p(0.407, 0.135, -0.118), p(0.483, 0.062, -0.249)],
          [p(0.312, 0.096, -0.171), p(0.321, 0.023, -0.296)],
          [p(0.22, 0.059, -0.186), p(0.159, -0.003, -0.242)],
          [p(0.17, 0.081, -0.073), p(0.063, 0.021, -0.115)],
        ]
    const rays = spars.map(([mid, end], i) => {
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
        const radial = t * (1 - (exalted ? 0.264 : 0.2) * curve * t)
        const v = rays[i].getPoint(radial).lerp(rays[i + 1].getPoint(radial), u)
        v.y += 0.023 * curve * sin(t * PI)
        position.setXYZ(j, v.x, v.y, v.z)
      }
      g.computeVertexNormals()
      web.add(g, teal, sail, wing)
    }
  }
  const illuminate = bind(1.43, exalted ? 'lumen' : null)
  let beat = 0.37,
    lean = 0,
    cruise = 0
  function update(time, dt, { speed = 0, bank = 0, burst = 0, tint = 0x69fbe0 } = {}) {
    const fade = 1 - exp(-9 * dt)
    lean += (bank - lean) * fade
    cruise += (T.MathUtils.smoothstep(speed, 1, 18) - cruise) * fade
    // Wing frequency and wrist lag change continuously through takeoff.
    beat = (beat + dt * (12 - 6 * cruise + 5 * burst)) % (2 * PI)
    illuminate(tint, 1 + 0.14 * sin(3 * time) + 2 * burst, time, lean, burst)
    if (evolved) boneList[crown].rotation.set(0.14, time * 0.49, 0.1 * sin(1.7 * time))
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
    for (const { arm, wrist, foot, hand, eye, fin, side } of limbs) {
      boneList[eye].scale.y = blink
      boneList[fin].rotation.set(
        0.07 * sin(beat - 0.83),
        side * (0.15 * cruise - 0.18 * burst),
        side * 0.12 * cos(time * 3.6 + side),
      )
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
