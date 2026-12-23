import * as T from 'three'
import { assembleStatic } from './static-batch.js'

const tau = 2 * Math.PI
const gold = 0xf9be61,
  brass = 0xbb7336,
  ink = 0x102d40,
  teal = 0x12828a,
  ivory = 0xffebbd
const rail = 0x653326,
  keel = 0x3a2230
const { sin, cos } = Math
const both = [-1, 1]

// A rectangular strip of fabric. Compartments share the same profile so
// the ropes and bands follow the skin even on the reduced tessellation.
function strip(steps, rows, point) {
  const p = [],
    index = []
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j <= rows; j++) {
      p.push(...point(i / steps, j / rows))
      if (i === steps || j === rows) continue
      const a = i * (rows + 1) + j,
        b = a + rows + 1
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

function workshop(low) {
  const unit = new T.Object3D()
  const box = new T.BoxGeometry()
  const shaft = new T.CylinderGeometry(1, 1, 1, low ? 6 : 10)
  const rod = new T.CylinderGeometry(1, 1, 1, low ? 4 : 5, 1, true)
  const v = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.22, roughness: 0.43 })
  const silk = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.79,
  })
  function put(layer, color, shape, x = 0, y = 0, z = 0, w = 1, h = w, d = w, roll = 0, yaw = 0) {
    unit.position.set(x, y, z)
    unit.scale.set(w, h, d)
    unit.rotation.set(0, yaw, roll, 'YXZ')
    unit.updateMatrix()
    layer.push({ color: new T.Color(color), g: shape, matrix: unit.matrix.clone() })
  }
  function line(layer, color, r, [x, y, z], [u, b, c]) {
    v.set(u - x, b - y, c - z)
    const length = v.length()
    unit.position.set((x + u) / 2, (y + b) / 2, (z + c) / 2)
    unit.quaternion.setFromUnitVectors(up, v.normalize())
    unit.scale.set(r, length, r)
    unit.updateMatrix()
    layer.push({ color: new T.Color(color), g: rod, matrix: unit.matrix.clone() })
  }
  function cord(layer, color, r, steps, curve) {
    let prev = curve(0)
    for (let i = 1; i <= steps; i++) {
      const current = curve(i / steps)
      line(layer, color, r, prev, current)
      prev = current
    }
  }
  function batch(parent, name, layer, material = metal) {
    const mesh = new T.Mesh(assembleStatic(layer), material)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
  return { low, put, line, cord, batch, box, shaft, silk }
}

function envelope(tools, sails, ribs, inlay, lights) {
  const { low, put, cord, line } = tools
  const centre = 12.9
  const segments = low ? 18 : 32
  const hoops = low ? 16 : 28
  // Longitudinal silk gores. A narrower stern and a raised prow give the
  // balloon its direction, with slight fullness between tension cables.
  const skin = (u, a, lift = 0) => {
    const t = (u - 0.5) * Math.PI
    const x = 11.45 * sin(t),
      r = 4.43 * cos(t) * (1 + 0.17 * sin(t))
    const bulge = r * (1 + 0.019 * sin(6 * a) ** 2) + lift
    return [x, centre + 0.26 * sin(t) + bulge * cos(a), bulge * sin(a)]
  }
  for (let i = 0; i < 12; i++) {
    const c = [teal, ivory, ivory, 0x14717d, ink, teal][i < 6 ? i : 11 - i]
    const seam = (i * tau) / 12
    put(
      sails,
      c,
      strip(segments, low ? 3 : 5, (u, a) => skin(u, seam + (a * tau) / 12)),
    )
    cord(inlay, gold, 0.033, segments, (t) => skin(t, seam, 0.021))
  }
  for (const u of [0.162, 0.282, 0.718, 0.838]) {
    put(
      sails,
      ink,
      strip(2, hoops, (a, t) => skin(u + 0.026 * (a - 0.5), t * tau, 0.056)),
    )
    for (const side of both)
      cord(ribs, gold, 0.066, hoops, (t) => skin(u + 0.013 * side, t * tau, 0.063))
  }
  for (const side of both) {
    // A double-sided compass pin. Its jewel lights with the dock's signal.
    const z = side * 4.49,
      y = centre
    put(ribs, ink, new T.SphereGeometry(1, low ? 10 : 18, low ? 5 : 8), 0, y, z, 1.72, 1.72, 0.23)
    for (const r of [1.57, 1.19])
      put(ribs, gold, new T.TorusGeometry(r, 0.059, 5, hoops), 0, y, z + 0.14 * side)
    for (let i = 0; i < 8; i++) {
      const angle = (i * tau) / 8
      const arm = i % 2 ? 0.84 : 1.28
      put(
        ribs,
        i % 2 ? brass : ivory,
        new T.OctahedronGeometry(),
        -sin(angle) * arm * 0.77,
        y + cos(angle) * arm * 0.77,
        z + side * 0.26,
        0.255,
        arm * 0.88,
        0.09,
        angle,
      )
    }
    put(lights, 0x67ffff, new T.OctahedronGeometry(), 0, y, z + 0.35 * side, 0.38, 0.49, 0.15)
    // Gold chevrons fan out from the compass, lifting off the bow in profile.
    for (const dir of both) {
      for (let j = 0; j < 2; j++) {
        const sweep = (t) =>
          skin(
            0.5 + dir * (0.036 + 0.164 * t),
            side * Math.PI * (0.53 + j * 0.041 - 0.064 * t * t),
            0.045,
          )
        cord(inlay, j ? brass : gold, j ? 0.038 : 0.054, low ? 5 : 10, sweep)
      }
      for (let k = 0; k < 4; k++) {
        const center = skin(
          0.5 + dir * (0.062 + 0.04 * k),
          side * Math.PI * (0.575 - 0.008 * k),
          0.08,
        )
        put(inlay, gold, new T.OctahedronGeometry(), ...center, 0.085, 0.23 - 0.033 * k, 0.09)
      }
    }
    for (const u of [0.282, 0.718]) {
      const [x, h, w] = skin(u, side * Math.PI * 0.67)
      line(ribs, brass, 0.078, [x, h, w], [x * 0.63, 6.25, 1.43 * side])
      line(ribs, ink, 0.045, [x, h, w], [x * 0.19, 6.25, 1.43 * side])
      line(inlay, rail, 0.045, skin(u, side * Math.PI * 0.84), [x * 0.82, 6.5, 1.1 * side])
    }
    put(
      ribs,
      brass,
      new T.ConeGeometry(0.94, 1.66, hoops),
      11.62 * side,
      centre + side * 0.26,
      0,
      1,
      1,
      1,
      (-side * Math.PI) / 2,
    )
  }
  // Swept steering sails. Use a convex belly and a hollow trailing edge,
  // like a pair of fan tails rather than flat vertical planes.
  function vane(root, tip, tail, camber) {
    const point = (t, f) => {
      const lead = root[0] + (tip[0] - root[0]) * t ** 1.62
      const trail = root[0] + tail + (tip[0] - root[0] - tail) * t ** 0.74
      return [
        lead + (trail - lead) * f,
        root[1] + (tip[1] - root[1]) * t,
        root[2] + (tip[2] - root[2]) * t + camber * 4 * f * (1 - f) * (1 - t),
      ]
    }
    const n = low ? 6 : 11
    for (let i = 0; i < 4; i++) {
      put(
        sails,
        [teal, ivory, teal, ink][i],
        strip(n, 3, (t, v) => point(t, (i + v) / 4)),
      )
      cord(ribs, gold, i ? 0.044 : 0.096, n, (t) => point(t, i / 4))
    }
    cord(ribs, brass, 0.068, n, (t) => point(t, 1))
  }
  vane([-6.25, 13.5, 0], [-14.75, 19.65, 0], -4.56, 0.28)
  vane([-7.6, 12.65, 0], [-14.4, 8.21, 0], -3, -0.23)
  for (const side of both)
    vane([-5.9, 12.24, side * 2.9], [-14.55, 15.15, side * 6.13], -4.2, side * 0.51)
  // A fluted bowsprit. Avoid extra meshes for the nose lantern.
  line(ribs, brass, 0.105, [11.9, 13.16, 0], [13.9, 13.16, 0])
  put(lights, 0xffcc73, new T.OctahedronGeometry(), 13.22, 13.16, 0, 0.52, 0.32, 0.32)
}

function gondola(tools, sails, ribs, inlay, lights) {
  const { low, put, line, cord, box, shaft } = tools
  const n = low ? 16 : 27
  // Tapered clinker planks with a high stern, a deep keel and a rising bow.
  function frame(t, h, side) {
    const a = 2 * t - 1
    const flare = (1 - 0.72 * a * a) * (1 - 0.28 * a)
    const width = 1.9 * flare * (1 - 0.9 * a ** 8) * h ** 0.58
    return [7.25 * a + 0.5 * h * a, 3.55 + h * 2.56 + 1.72 * a ** 4 + 0.52 * a * a, side * width]
  }
  for (const side of both) {
    for (let i = 0; i < 5; i++) {
      put(
        sails,
        [ink, rail, 0x9d5131, teal, ink][i],
        strip(n, 2, (t, f) => frame(t, (i + f) * 0.2, side)),
      )
      if (i > 1) cord(ribs, i === 4 ? gold : brass, 0.057, n, (t) => frame(t, i * 0.2, side))
    }
    cord(ribs, gold, 0.103, n, (t) => frame(t, 1, side))
    const top = (t) => {
      const [x, y, z] = frame(t, 1, side)
      return [x, y + 0.58, z]
    }
    cord(inlay, brass, 0.055, n, top)
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      line(inlay, brass, 0.042, frame(t, 1, side), top(t))
      if (i % 2 === 0) line(inlay, brass, 0.08, frame(t, 0.31, side), frame(t, 1, side))
    }
    for (let i = 0; i < 7; i++) {
      const [x, y, z] = frame(0.24 + i * 0.086, 0.691, side)
      put(ribs, brass, shaft, x, y, z, 0.268, 0.265, 0.268, Math.PI / 2, Math.PI / 2)
      put(
        lights,
        0xffbe59,
        shaft,
        x,
        y,
        z + side * 0.146,
        0.193,
        0.068,
        0.193,
        Math.PI / 2,
        Math.PI / 2,
      )
    }
    // The pilot's warm chart room sits on the aft deck.
    for (let i = 0; i < 4; i++) {
      const x = -4.6 + i * 0.71
      put(lights, 0xffcd76, box, x, 7.04, 1.19 * side, 0.54, 0.76, 0.08)
      line(inlay, brass, 0.024, [x, 6.67, 1.26 * side], [x, 7.44, 1.26 * side])
    }
  }
  put(
    sails,
    rail,
    strip(n, 1, (t, f) => frame(t, 1, 2 * f - 1)),
  )
  put(ribs, keel, box, -3.55, 6.92, 0, 3, 1.52, 2.34)
  for (const [color, y, w, h, d] of [
    [brass, 7.7, 3.5, 0.12, 2.82],
    [teal, 7.94, 3.24, 0.37, 2.67],
    [gold, 8.16, 2.96, 0.09, 2.42],
  ])
    put(ribs, color, box, -3.55, y, 0, w, h, d)
  line(ribs, gold, 0.102, [6.5, 7.34, 0], [10.12, 9.65, 0])
  put(lights, 0xffc572, new T.OctahedronGeometry(), 9.6, 9.33, 0, 0.39, 0.62, 0.39)
  for (const side of both) {
    const curve = (t) => [
      6.25 + 3.36 * t,
      6.9 + 2.44 * t - 0.86 * sin(t * Math.PI),
      side * (1 - t) * 0.77,
    ]
    cord(ribs, brass, 0.065, 8, curve)
    line(ribs, ink, 0.16, [-4.7, 5.71, 1.03 * side], [-8.88, 6.65, side * 1.58])
  }
  line(ribs, brass, 0.23, [-8.88, 6.65, -2.78], [-8.88, 6.65, 2.78])
}

function propeller(tools, parent) {
  const { put, batch, shaft } = tools
  const blades = []
  for (let i = 0; i < 4; i++) {
    const a = (tau * i) / 4
    put(blades, gold, new T.OctahedronGeometry(), -sin(a), cos(a), 0, 0.26, 1.08, 0.1, a)
  }
  put(blades, teal, shaft, 0, 0, 0, 0.49, 0.57, 0.49, Math.PI / 2, Math.PI / 2)
  put(blades, gold, shaft, 0, 0, 0, 0.29, 0.68, 0.29, Math.PI / 2, Math.PI / 2)
  const rotor = batch(parent, 'Aft impeller', blades)
  rotor.position.set(-8.88, 6.65, 2.56)
  return rotor
}

function mooring(tools, dock, lamps, detail, signal, solid) {
  const { put, line, cord, box, shaft } = tools
  const wood = [0x905c46, 0x855444, 0x754435, 0x815347, 0x935d43]
  // The threshold is flush with the walkable mountain shelf.
  for (let i = 0; i < 38; i++) {
    const z = 6.75 - i * 0.5,
      w = i < 27 ? 7.2 : 24.3
    put(dock, wood[(i * 7) % 5], box, 0, -0.06, z, w, 0.197, 0.478)
    if (i % 2 === 0)
      for (const s of both)
        put(detail, brass, shaft, (w * 0.5 - 0.17) * s, 0.044, z, 0.057, 0.014, 0.057)
  }
  const crystal = new T.OctahedronGeometry()
  const taper = new T.CylinderGeometry(0.57, 1, 1, 8)
  for (const side of both) {
    const x = side * 4.6
    for (let i = 0; i < 3; i++) {
      const z = 5 - i * 4.94
      put(dock, keel, shaft, x, 0.54, z, 0.35, 1.7, 0.35)
      for (const h of [0.19, 1.16, 1.42]) put(dock, brass, shaft, x, h, z, 0.385, 0.106, 0.385)
      if (i !== 1) {
        put(dock, teal, taper, x, 1.61, z, 0.38, 0.36, 0.38)
        put(lamps, 0xffce71, crystal, x, 2.04, z, 0.19, 0.4, 0.19)
      }
      if (i !== 2) cord(dock, rail, 0.051, 9, (t) => [x, 1.25 - 2.63 * t * (1 - t), z - t * 4.94])
      solid(x, z, 0.37, 1.66)
    }
    const u = side * 10.35,
      z = -8.84
    put(dock, ink, shaft, u, 0.19, z, 1.1, 0.78, 1.1)
    put(dock, brass, shaft, u, 0.63, z, 1.07, 0.12, 1.07)
    put(dock, teal, taper, u, 1.95, z, 0.87, 2.6, 0.87)
    put(dock, brass, shaft, u, 3.36, z, 0.8, 0.22, 0.8)
    put(dock, ink, taper, u, 4.63, z, 0.49, 2.46, 0.49)
    put(signal, 0xffd178, crystal, u, 6.62, z, 0.47, 1.13, 0.47)
    for (const y of [3.65, 5.48]) put(dock, gold, shaft, u, y, z, 0.59, 0.125, 0.59)
    for (const dx of both) line(dock, gold, 0.076, [u, 5.55, z], [u + dx * 0.76, 6.84, z])
    solid(u, z, 0.78, 5.96)
    // Paired pennants and mooring hawsers lead the eye up towards the bow.
    line(dock, brass, 0.064, [u, 5.15, z], [u + side * 3.6, 5.15, z])
    for (let i = 0; i < 4; i++) {
      const x = u + side * (1.13 + 0.53 * i)
      put(detail, i % 2 ? ivory : teal, taper, x, 4.325 + i * 0.16, z, 0.25, 1.65 - 0.32 * i, 0.055)
    }
    cord(dock, keel, 0.058, 12, (t) => [
      u + (side * 6.32 - u) * t,
      3.51 + 3.75 * t - 1.43 * sin(t * Math.PI),
      z - 6.65 * t,
    ])
    line(dock, brass, 0.05, [3.55 * side, 0.055, 6.9], [3.55 * side, 0.055, -11.86])
    for (let k = 0; k < 3; k++) {
      line(
        detail,
        brass,
        0.043,
        [2.4 * side, 0.045, 5.25 - 1.15 * k],
        [3.55 * side, 0.045, 4.1 - 1.15 * k],
      )
      line(
        detail,
        brass,
        0.043,
        [2.4 * side, 0.045, -4.61 + 1.15 * k],
        [3.55 * side, 0.045, -3.46 + 1.15 * k],
      )
    }
    for (const dx of [-0.58, 0.58]) {
      const x = side * 6.66 + dx
      put(dock, wood[2], box, x, 0.57, -8.5, 1.08, 1.1, 1.05)
      for (const dir of both) {
        put(detail, brass, box, x + 0.43 * dir, 0.57, -8.5, 0.092, 1.11, 1.07)
        put(detail, wood[4], box, x, 0.57, -7.955, 1.27, 0.106, 0.06, dir * 0.78)
      }
      solid(x, -8.5, 0.58, 1.11)
    }
  }
}

export function skyport(site, low) {
  const group = new T.Group()
  group.position.set(site.x, site.y, site.z)
  group.name = site.en
  const tools = workshop(low)
  const dock = [],
    lamps = [],
    detail = [],
    signal = [],
    sails = [],
    ribs = [],
    inlay = [],
    lights = []
  const solids = []
  const solid = (x, z, r, top) =>
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + top })
  mooring(tools, dock, lamps, detail, signal, solid)
  const lamp = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2, 2, 2) })
  const beacons = new T.MeshBasicMaterial({ vertexColors: true })
  tools.batch(group, 'Timber landing', dock)
  tools.batch(group, 'Pier lanterns', lamps, lamp)
  tools.batch(group, 'Docking lights', signal, beacons)
  const cargo = tools.batch(group, 'Cargo straps', detail)
  const ship = new T.Group()
  ship.name = 'Aster • sky cutter'
  group.add(ship)
  ship.position.z = -16
  envelope(tools, sails, ribs, inlay, lights)
  gondola(tools, sails, ribs, inlay, lights)
  tools.batch(ship, 'Silk and clinker planks', sails, tools.silk)
  tools.batch(ship, 'Brass stays', ribs)
  tools.batch(ship, 'Cabin lights', lights, lamp)
  const stitch = tools.batch(ship, 'Gores and guardrails', inlay)
  const rotor = propeller(tools, ship)
  const rear = rotor.clone()
  rear.name = 'Port impeller'
  rear.position.z = -rotor.position.z
  ship.add(rear)
  const lintels = []
  // Short sections track the envelope taper without sealing the space
  // under the keel. A flyer can land on top or pass underneath.
  function section(x, width, depth, bottom, top) {
    lintels.push({
      x: site.x + x,
      z: site.z + ship.position.z,
      w: width,
      d: depth,
      bottom: site.y + bottom,
      top: site.y + top,
    })
  }
  section(0, 10, 3.55, 3.78, 7.9)
  section(0, 8, 8.8, 8.56, 17.39)
  for (const s of both) {
    section(s * 6.15, 2.4, 2.35, 5.48, 8.47)
    section(s * 6, 4, 7.1, 9.37, 16.68)
    section(s * 9.6, 3.2, 4.49, 10.62, 15.34)
  }
  let last = -1
  function update(time, eye, dusk = 0, lit = false) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 345 : 322) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 79 : 121) ** 2
    cargo.visible = stitch.visible = near
    rotor.visible = rear.visible = d2 < 175 ** 2
    beacons.color.setScalar(lit ? 3.9 : 0.45)
    lamp.color.setScalar(1.57 + dusk * 0.78)
    if (!rotor.visible || time === last) return
    const dt = last < 0 ? 0 : Math.min(0.15, Math.max(0, time - last))
    last = time
    rotor.rotation.z = (rotor.rotation.z + dt * (lit ? 7.3 : 0.6)) % tau
    rear.rotation.z = -rotor.rotation.z
    ship.position.y = 0.14 * sin(0.77 * time) + (lit ? 0.09 : 0)
    ship.rotation.z = 0.009 * sin(0.62 * time)
  }
  return { group, solids, lintels, update }
}
