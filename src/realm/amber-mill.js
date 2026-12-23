import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { sin, cos, PI } = Math
const tau = PI * 2
const beam = 0x522d23,
  bark = 0x331e22,
  copper = 0x397975,
  trim = 0x80c0a0,
  brass = 0xe9a852,
  limewash = 0xf6dab1,
  light = 0xffb04e,
  slate = 0x414254
const hill = -21
const spindle = 12.7

// The linen twists towards its trailing edge. Ribs keep the fabric taut
// at the spar, leaving a shallow pocket of wind in each stitched panel.
function linen(low) {
  const geometry = new T.PlaneGeometry(1, 1, low ? 4 : 9, low ? 10 : 20)
  const { position: p, uv } = geometry.attributes
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    p.setXYZ(
      i,
      u * (1.03 + v * 0.96) + 0.06,
      2.08 + v * 6.54 - u * 0.28,
      0.04 + u * (0.48 - v * 0.27) + sin(u * PI) * (0.21 + 0.045 * sin(10 * PI * v)),
    )
  }
  geometry.computeVertexNormals()
  return geometry
}

function weathering(texture) {
  const m = new T.MeshStandardMaterial({
    map: texture ?? null,
    vertexColors: true,
    roughness: 0.81,
  })
  if (texture)
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv=(abs(normal.y)>.74 ? position.xz : vec2(position.x+.77*position.z,position.y))*.16;
    `,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 grain=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=.53+.7*grain.r+.18*grain.g;
    `,
      )
    }
  return m
}

export function amberMill(site, low, texture, tex) {
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  const random = prng(32186)
  const solids = [],
    lintels = []
  const solid = (x, z, r, h, bottom = 0) =>
    solids.push({
      x: x + site.x,
      z: z + site.z,
      r,
      top: site.y + h,
      ...(bottom ? { bottom: site.y + bottom } : {}),
    })
  const barrier = (x, z, w, d, top, bottom = 0) =>
    lintels.push({ x: x + site.x, z: z + site.z, w, d, top: site.y + top, bottom: site.y + bottom })
  const carcass = [],
    joinery = [],
    lights = [],
    spars = [],
    cloth = [],
    garden = []
  const box = new T.BoxGeometry()
  const shard = new T.OctahedronGeometry()
  const drum = new T.CylinderGeometry(1, 1, 1, low ? 16 : 28)
  const post = new T.CylinderGeometry(1, 1, 1, low ? 6 : 8)
  const pear = new T.IcosahedronGeometry(1)
  const unit = new T.Object3D()
  function add(batch, g, c, x, y, z, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    unit.position.set(x, y, z)
    unit.rotation.set(rx, ry, rz, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    batch.push({ g, matrix: unit.matrix.clone(), color: new T.Color(c) })
  }
  function plank(batch, c, x, y, z, w, h, d, angle = 0) {
    add(batch, box, c, x, y, z, w, h, d, 0, 0, angle)
  }
  function link(batch, c, from, to, width, depth = width) {
    const [x, y, z] = from
    const delta = new T.Vector3(to[0] - x, to[1] - y, to[2] - z)
    const length = delta.length()
    const center = new T.Vector3(x, y, z).addScaledVector(delta, 0.5)
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      delta.normalize(),
    )
    batch.push({
      g: box,
      color: new T.Color(c),
      matrix: new T.Matrix4().compose(center, rotation, new T.Vector3(width, length, depth)),
    })
  }
  function mesh(name, parts, material) {
    const m = new T.Mesh(assembleStatic(parts, parts === cloth), material)
    m.name = name
    group.add(m)
    return m
  }
  // A limewashed taper over a battered fieldstone footing.
  function course(r0, r1, y0, y1, c, batch = carcass) {
    const shape = new T.CylinderGeometry(r1, r0, y1 - y0, low ? 16 : 28)
    add(batch, shape, c, 0, (y0 + y1) * 0.5, hill)
  }
  course(4.08, 3.64, -0.3, 3.9, 0x7c675c)
  course(3.7, 2.57, 3.9, 14.7, limewash)
  const masonry = [0x957c63, 0xb6a288, 0x9c8778, 0x8b7b70, 0xae9275]
  const divisions = low ? 16 : 24
  for (let row = 0; row < 8; row++) {
    const r = 4.05 - row * 0.05
    for (let j = 0; j < divisions; j++) {
      if (low && j > divisions * 0.275 && j < divisions * 0.725) continue
      const a = ((j + 0.5 * (row % 2)) * tau) / divisions
      if (Math.abs(sin(a) * r) < 1.18 && cos(a) > 0) continue
      add(
        joinery,
        box,
        masonry[Math.floor(random() * masonry.length)],
        r * sin(a),
        0.22 + row * 0.48,
        hill + r * cos(a),
        2 * r * Math.tan(PI / divisions) - 0.024,
        0.45,
        0.14,
        0,
        a,
      )
    }
  }
  for (const [r, y, h, c] of [
    [4.28, 0.2, 0.46, slate],
    [3.85, 3.83, 0.33, beam],
    [4.68, 6.95, 0.25, bark],
    [4.76, 7.13, 0.18, brass],
    [3.01, 11.27, 0.21, beam],
    [2.97, 14.47, 0.65, beam],
    [3.28, 14.91, 0.21, brass],
  ]) {
    add(carcass, drum, c, 0, y, hill, r, h, r)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const s = sin(a),
      v = cos(a)
    link(joinery, beam, [3.49 * s, 5.55, hill + 3.49 * v], [4.5 * s, 6.93, hill + 4.5 * v], 0.21)
    plank(joinery, beam, 4.49 * s, 7.69, hill + 4.49 * v, 0.13, 1.17, 0.13)
    if (i % 2 === 0) {
      link(carcass, beam, [3.69 * s, 3.83, hill + 3.69 * v], [2.65 * s, 14.4, hill + 2.65 * v], 0.2)
      for (const y of [5.32, 9.3, 12.91]) {
        const r = 4.15 - y * 0.105,
          angle = a + PI / 8
        function pane(list, tint, w, h, d) {
          add(
            list,
            box,
            tint,
            (r + d) * sin(angle),
            y,
            hill + (r + d) * cos(angle),
            w,
            h,
            0.11,
            -0.105,
            angle,
          )
        }
        pane(joinery, bark, 1.02, 1.85, 0.043)
        pane(lights, light, 0.81, 1.6, 0.107)
        pane(joinery, beam, 0.074, 1.65, 0.17)
        pane(joinery, beam, 0.84, 0.093, 0.18)
      }
    }
  }
  const rail = new T.TorusGeometry(4.49, 0.082, 5, low ? 16 : 32)
  add(joinery, rail, beam, 0, 8.22, hill, 1, 1, 1, PI / 2)
  add(joinery, rail, brass, 0, 7.64, hill, 1, 1, 1, PI / 2)
  // Patinated ogee roof and brass lightning rod.
  const profile = [
    [3.61, 15],
    [2.83, 15.52],
    [2.48, 16.36],
    [1.64, 17.23],
    [0.87, 17.71],
    [0.28, 18.9],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1],
      [end, top] = profile[i]
    course(r, end, y, top, i % 2 ? copper : 0x346362)
    add(joinery, drum, trim, 0, y + 0.01, hill, r + 0.023, 0.09, r + 0.023)
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4
      link(
        joinery,
        brass,
        [sin(a) * r, y, hill + cos(a) * r],
        [sin(a) * end, top, hill + cos(a) * end],
        0.073,
      )
    }
  }
  add(carcass, post, brass, 0, 19.72, hill, 0.073, 2.17, 0.073)
  add(carcass, shard, brass, 0, 18.93, hill, 0.45, 0.63, 0.45)
  add(carcass, shard, 0xb9452b, 0.83, 20.34, hill, 1, 0.34, 0.12)
  solid(0, hill, 4.13, 3.96)
  solid(0, hill, 3.69, 7.2)
  solid(0, hill, 4.67, 8.23, 6.75)
  solid(0, hill, 3.13, 15.37)
  solid(0, hill, 2.29, 16.97)
  solid(0, hill, 1.03, 18.88)
  // The sweep is decorative, above a clear walking lane. No invisible
  // disc collider spans the gaps between moving spokes.
  add(carcass, post, bark, 0, spindle, hill + 4, 0.43, 4, 0.43, PI / 2)
  solid(0, hill + 4, 0.47, spindle + 0.43, spindle - 0.43)
  const clothShape = linen(low)
  for (let blade = 0; blade < 4; blade++) {
    const angle = PI * 0.5 * blade
    const sail = (g, c, x, y, z, w, h, d, batch = spars, tilt = 0) => {
      add(
        batch,
        g,
        c,
        x * cos(angle) - y * sin(angle),
        x * sin(angle) + y * cos(angle),
        z,
        w,
        h,
        d,
        0,
        0,
        angle + tilt,
      )
    }
    sail(box, beam, 0, 4.44, 0, 0.24, 8.9, 0.23)
    sail(box, brass, 0, 4.44, 0.12, 0.043, 8.9, 0.032)
    sail(clothShape, 0xffdfa1, 0, 0, 0, 1, 1, 1, cloth)
    for (let i = 0; i <= 5; i++) {
      const v = i / 5,
        width = 1.08 + 0.96 * v
      const y = 2.08 + v * 6.54
      sail(box, beam, width / 2, y - 0.128, 0, width + 0.42, 0.081, 0.11, spars, -0.26 / width)
      sail(box, i === 0 || i === 5 ? brass : beam, -0.25, y, 0, 0.42, 0.086, 0.11)
    }
    sail(box, beam, 1.54, 5.06, 0.34, 0.075, 6.72, 0.11, spars, -0.148)
    sail(shard, brass, 0, 8.86, 0, 0.19, 0.41, 0.19)
  }
  for (const [r, c, z] of [
    [1.25, bark, 0.34],
    [1.02, brass, 0.61],
    [0.81, copper, 0.79],
    [0.52, brass, 0.95],
  ]) {
    add(spars, drum, c, 0, 0, z, r, 0.32, r, PI / 2)
  }
  add(spars, shard, light, 0, 0, 1.18, 0.42, 0.46, 0.36)

  // Door framing and wrought-iron strap hinges repeat across the hamlet.
  function entrance(x, z) {
    plank(joinery, bark, x, 1.37, z, 2.13, 2.75, 0.26)
    for (let i = -3; i <= 3; i++)
      plank(joinery, 0x925139, x + i * 0.26, 1.24, z + 0.15, 0.247, 2.46, 0.13)
    for (const y of [0.52, 1.73]) {
      plank(joinery, bark, x, 0.01 + y, z + 0.23, 1.75, 0.14, 0.06)
      for (const s of [-1, 1]) add(joinery, shard, brass, x + s * 0.71, y, z + 0.28, 0.07)
    }
    add(joinery, shard, brass, x + 0.52, 1.11, z + 0.32, 0.11, 0.13, 0.11)
    plank(lights, light, x, 2.81, z + 0.06, 1.8, 0.18, 0.14)
    plank(joinery, beam, x, 3, z + 0.06, 2.46, 0.19, 0.49)
  }
  entrance(0, hill + 4.08)
  function lantern(x, y, z) {
    add(joinery, post, bark, x, y + 0.48, z, 0.042, 0.44, 0.042)
    add(joinery, post, brass, x, y + 0.33, z, 0.342, 0.11, 0.342)
    add(lights, post, 0xffbb45, x, y, z, 0.271, 0.62, 0.271)
    add(joinery, post, bark, x, y - 0.32, z, 0.325, 0.14, 0.325)
    add(joinery, shard, brass, x, y - 0.5, z, 0.107, 0.26, 0.107)
    for (const s of [-1, 1]) plank(joinery, beam, x + s * 0.19, y, z + 0.195, 0.038, 0.65, 0.039)
  }
  lantern(-1.56, 2.48, hill + 4.09)
  lantern(1.56, 2.48, hill + 4.09)

  function windowBay(x, y, z) {
    plank(joinery, bark, x, y, z, 1.51, 1.98, 0.22)
    plank(lights, light, x, y, z + 0.13, 1.22, 1.66, 0.11)
    plank(joinery, beam, x, y, z + 0.22, 0.096, 1.83, 0.12)
    for (const off of [-0.3, 0.33]) plank(joinery, beam, x, y + off, z + 0.22, 1.29, 0.075, 0.12)
    plank(joinery, beam, x, y - 1.07, z + 0.14, 1.72, 0.17, 0.48)
    for (const s of [-1, 1]) {
      plank(joinery, copper, x + 0.97 * s, y, z, 0.41, 1.83, 0.11)
      plank(joinery, trim, x + 0.97 * s, y + 0.42, z + 0.065, 0.42, 0.091, 0.044)
      plank(joinery, trim, x + 0.97 * s, y - 0.42, z + 0.065, 0.42, 0.091, 0.044)
    }
  }
  function ivy(x, top, z, fall, count) {
    for (let i = 0; i < count; i++) {
      const xx = x + (random() - 0.5) * 1.13,
        y = top - fall * random()
      add(
        garden,
        shard,
        random() > 0.45 ? 0x6c903e : 0x456837,
        xx,
        y,
        z + 0.11 * random(),
        0.23,
        0.32,
        0.158,
        0.3,
        0.5,
        random() - 0.5,
      )
      if (i % 5 === 0)
        add(garden, shard, i % 2 ? 0xff9b41 : 0xffe2a5, xx, y, z + 0.19, 0.113, 0.14, 0.112)
    }
  }
  function cottage(x, face, width, height, depth, roof, plaster) {
    const z = face - depth * 0.5,
      w = width * 0.5
    const top = height + width * 0.65
    plank(carcass, plaster, x, height * 0.5 - 0.1, z, width, height + 0.2, depth)
    plank(carcass, 0x655251, x, 0.38, z, width + 0.23, 0.87, depth + 0.21)
    barrier(x, z, width, depth, height)
    const end = new T.Shape()
    end.moveTo(-w, 0)
    end.lineTo(w, 0)
    end.lineTo(0, top - height)
    end.closePath()
    const prism = new T.ExtrudeGeometry(end, { depth, bevelEnabled: false })
    add(carcass, prism, plaster, x, height, face - depth)
    // Step the roof collision towards the ridge rather than filling the air
    // above both eaves with an axis-aligned box.
    for (let j = 0; j < 5; j++)
      barrier(
        x,
        z,
        (1 - j / 5) * width + 0.22,
        depth + 0.56,
        height + ((top - height) * (j + 1)) / 5,
        height,
      )
    for (const h of [height, 3.15]) {
      plank(carcass, beam, x, h, z, width + 0.38, 0.27, depth + 0.41)
    }
    const rise = top - height
    const a = Math.atan2(rise, w)
    const length = Math.hypot(w, rise) + 0.9
    for (const s of [-1, 1]) {
      const outer = x + s * w
      plank(carcass, bark, outer, height * 0.5, face, 0.245, height, 0.31)
      plank(carcass, beam, outer, height * 0.5, face - depth, 0.21, height, 0.28)
      plank(joinery, beam, outer, height * 0.5, z, 0.22, height, 0.24)
      const middle = x + s * w * 0.5,
        cy = (height + top) / 2
      plank(carcass, roof, middle, cy, z, length, 0.26, depth + 0.95, -s * a)
      plank(carcass, beam, middle, cy, face + 0.52, length, 0.29, 0.19, -s * a)
      plank(joinery, brass, middle, cy, face + 0.63, length, 0.054, 0.07, -s * a)
      const courses = low ? 5 : 9
      for (let i = 0; i < courses; i++) {
        const t = (i + 0.3) / courses
        plank(
          joinery,
          i % 3 ? slate : beam,
          x + s * (w * t + 0.12),
          top - t * rise + 0.1,
          z,
          0.116,
          0.19,
          depth + 0.96,
          -s * a,
        )
      }
      for (const h of [0, 3.09]) {
        if (h + 2.9 > height) continue
        plank(joinery, beam, x + s * w * 0.39, h + 1.52, face, 0.185, 3, 0.24)
        windowBay(x + s * w * 0.69, h + 1.82, face + 0.06)
        for (const sign of [-1, 1])
          link(
            joinery,
            beam,
            [outer, h + 1.5, z + sign * 0.06],
            [outer, h + 2.94, z + sign * (depth * 0.46)],
            0.19,
          )
      }
      link(
        joinery,
        beam,
        [x, height, face + 0.08],
        [x + s * w * 0.47, height + 1.51, face + 0.08],
        0.17,
      )
      ivy(outer - 0.23 * s, height - 0.29, face + 0.34, 2.09, low ? 9 : 19)
    }
    plank(carcass, bark, x, top + 0.02, z, 0.32, 0.32, depth + 1.27)
    plank(joinery, beam, x, height + rise / 2, face + 0.11, 0.24, rise, 0.19)
    add(joinery, drum, beam, x, height + 1.72, face + 0.24, 0.78, 0.18, 0.78, PI / 2)
    add(lights, drum, light, x, height + 1.72, face + 0.35, 0.59, 0.13, 0.59, PI / 2)
    for (const a of [-PI / 4, PI / 4])
      plank(joinery, beam, x, height + 1.72, face + 0.45, 0.11, 1.2, 0.1, a)
    if (height > 5) windowBay(x, 4.92, face + 0.1)
    entrance(x, face + 0.08)
    const chimney = x + (x > 0 ? 1 : -1) * width * 0.27
    plank(carcass, 0x955440, chimney, top - 1.06, z, 0.96, 4, 0.96)
    plank(joinery, 0x713f35, chimney, top + 0.88, z, 1.16, 0.23, 1.16)
    plank(joinery, slate, chimney, top + 1.13, z, 1.12, 0.26, 1.12)
    barrier(chimney, z, 0.96, 0.96, top + 1.22, height)
  }
  cottage(-11.55, -10, 7.12, 6.22, 7.78, 0x873f32, 0xe8ba82)
  cottage(10.84, -8.72, 6.78, 3.53, 8.41, 0x37555a, 0xf0d9ba)
  cottage(16.38, -14.33, 6.11, 6.16, 6.9, 0x883e32, 0xe0b38b)

  // Striped fabric stalls, fruit crates and blooming boxes frame the lane.
  function stall(x, z, c) {
    plank(carcass, beam, x, 0.52, z, 4.36, 1.1, 1.45)
    plank(joinery, bark, x, 0.14, z + 0.72, 4.38, 0.19, 0.11)
    for (let i = -4; i <= 4; i++)
      plank(
        joinery,
        i % 2 ? 0x86523a : 0x79513c,
        x + i * 0.478,
        0.58,
        z + 0.726,
        0.452,
        0.89,
        0.071,
      )
    plank(joinery, 0xb97842, x, 1.12, z, 4.62, 0.17, 1.71)
    barrier(x, z, 4.5, 1.48, 1.22)
    for (const s of [-1, 1]) {
      plank(carcass, bark, x + s * 2, 1.75, z - 0.29, 0.15, 3.55, 0.14)
      lantern(x + s * 2, 2.06, z + 0.57)
    }
    for (let i = -4; i <= 4; i++) {
      const stripe = i % 2 ? limewash : c,
        xx = x + i * 0.546
      add(carcass, box, stripe, xx, 3.06, z, 0.55, 0.094, 3.08, 0.25)
      plank(joinery, stripe, xx, 2.54, z + 1.49, 0.55, 0.32, 0.105)
      add(joinery, post, stripe, xx, 2.4, z + 1.49, 0.273, 0.097, 0.253, PI / 2)
    }
    barrier(x, z, 4.87, 3, 3.53, 2.57)
    for (const side of [-1, 0, 1]) {
      const center = x + side * 1.33
      plank(joinery, 0x995b36, center, 1.315, z, 1.28, 0.31, 1.25)
      for (let i = 0; i < (low ? 7 : 14); i++) {
        add(
          garden,
          low ? shard : pear,
          [0xe26d23, 0xcd3425, 0xc6be59][side + 1],
          center + random() - 0.5,
          1.49 + random() * 0.19,
          z + random() - 0.5,
          0.17,
          0.18,
          0.17,
        )
      }
    }
    ivy(x, 1.08, z + 0.813, 0.58, low ? 6 : 16)
  }
  stall(-7.93, -5.65, 0xb6412b)
  stall(8.09, -3.9, 0x2e776e)
  for (const s of [-1, 1]) {
    const x = 5.34 * s,
      z = s < 0 ? -2.1 : -0.65
    plank(carcass, beam, x, 2.06, z, 0.183, 4.21, 0.183)
    solid(x, z, 0.19, 4.19)
    barrier(x - 0.91 * s, z, 0.56, 0.56, 3.87, 2.71)
    plank(joinery, beam, x - 0.47 * s, 3.92, z, 1.34, 0.15, 0.15)
    link(joinery, beam, [x, 3.09, z], [x - 0.65 * s, 3.94, z], 0.12)
    lantern(x - 0.93 * s, 3.22, z)
    plank(joinery, bark, x, 0.31, z + 0.19, 1.44, 0.61, 1.27)
    plank(joinery, brass, x, 0.5, z + 0.19, 1.51, 0.08, 1.32)
    barrier(x, z + 0.19, 1.42, 1.27, 0.66)
    ivy(x, 1.07, z + 0.22, 0.49, low ? 19 : 38)
  }
  // A narrow broken-joint path ends under the lintel. Individual stones
  // taper into the dirt and share the stone texture with the foundation.
  const paving = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  for (let i = 0; i < 13; i++) {
    const edge = 3 + (i < 4 ? 1 : 0),
      z = -6.69 - i * 0.78
    for (let j = -edge; j <= edge; j++) {
      if ((i < 2 || Math.abs(j) === edge) && random() < 0.42) continue
      const x = j + (i % 2 ? 0.21 : -0.21)
      add(
        joinery,
        paving,
        masonry[Math.floor(random() * masonry.length)],
        x,
        0.012,
        z + 0.021 * random(),
        0.89 + 0.058 * random(),
        1,
        0.72,
        0,
        0.025 * random(),
      )
    }
  }
  // Tiered larches break the silhouette of the roofline. Ragged boughs
  // are modelled directly in each tier instead of alpha-blended cards.
  const canopy = new T.ConeGeometry(1, 1, low ? 8 : 12)
  const p = canopy.attributes.position
  for (let j = 0; j < p.count; j++) {
    if (p.getY(j) > 0 || p.getX(j) ** 2 + p.getZ(j) ** 2 < 0.05) continue
    const a = Math.atan2(p.getX(j), p.getZ(j))
    const r = 0.92 + 0.19 * sin(a * 4)
    p.setXYZ(j, p.getX(j) * r, -0.49 + 0.09 * sin(a * 7), p.getZ(j) * r)
  }
  canopy.computeVertexNormals()
  for (const [x, z, h] of [
    [-8, -22, 8.25],
    [-11, -25, 13],
    [-17, -23, 9],
    [8, -23, 11],
    [11.5, -25, 14],
    [7, -26, 6.5],
    [20, -6, 8],
    [-19, -8, 9],
  ]) {
    solid(x, z, 0.23, h - 0.51)
    plank(carcass, beam, x, h * 0.35, z, 0.47, h * 0.7, 0.47)
    const n = low ? 5 : 8
    for (let i = 0; i < n; i++) {
      const t = i / n,
        r = h * (0.23 - 0.155 * t)
      add(
        carcass,
        canopy,
        i % 2 ? 0x31624d : 0x3f785e,
        x,
        h * (0.29 + 0.61 * t),
        z,
        r,
        h * 0.31,
        r,
        0,
        i * 1.96,
      )
    }
  }
  // Coopers' barrels and grain sacks recessed on either side of the door.
  const barrel = new T.CylinderGeometry(0.53, 0.53, 1.42, low ? 8 : 14)
  for (const [x, z] of [
    [-4.65, -17.4],
    [-5.86, -16.93],
    [5.37, -18],
    [4.49, -16.69],
  ]) {
    solid(x, z, 0.56, 1.44)
    add(joinery, barrel, 0xa45826, x, 0.71, z)
    for (const y of [0.17, 1.21]) add(joinery, post, bark, x, y, z, 0.585, 0.076, 0.585)
    add(joinery, post, brass, x, 1.41, z, 0.55, 0.084, 0.55)
  }
  const wall = weathering(texture)
  const frame = mesh('Honeywind · walls', carcass, wall)
  const finish = mesh('Mortise and copper', joinery, wall)
  const beds = mesh('Flower boxes', garden, new T.MeshLambertMaterial({ vertexColors: true }))
  const glass = mesh('Hearth light', lights, new T.MeshBasicMaterial({ vertexColors: true }))
  const wheel = mesh(
    'Windshaft',
    spars,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.17 }),
  )
  const fabric = mesh(
    'Sun linen',
    cloth,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x573415 }),
  )
  // Stitch the pattern into the folded cloth coordinates on both sides
  // rather than suspending rigid ornaments in front of the sail.
  fabric.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 stitch;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n stitch=uv;')
    shader.fragmentShader =
      'varying vec2 stitch;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 point=(stitch-vec2(.5,.77))*vec2(1.,2.22);
      float d=abs(point.x)+abs(point.y);
      float feather=max(.004,fwidth(d));
      float stripe=abs(stitch.x-.28)+max(0.,stitch.y-.41);
      vec3 ruby=vec3(.38,.058,.018);
      vec3 dye=mix(ruby,vec3(.89,.51,.13),smoothstep(.068-feather,.068+feather,d));
      dye=mix(dye,vec3(.026,.156,.146),smoothstep(.19-feather,.19+feather,d));
      diffuseColor.rgb=mix(dye,diffuseColor.rgb,smoothstep(.317-feather,.317+feather,d));
      diffuseColor.rgb=mix(ruby,diffuseColor.rgb,smoothstep(.039-feather,.039+feather,stripe));
      diffuseColor.rgb*=1.-.113*(1.-smoothstep(.001,.014,abs(fract(stitch.y*5.+.5)-.5)));
    `,
      )
  }
  wheel.position.set(0, spindle, hill + 5.66)
  fabric.position.copy(wheel.position)
  frame.receiveShadow = finish.receiveShadow = true

  // The pollen is one additive batch. The render loop changes only its
  // transform and opacity as the mill wakes.
  const cloud = new T.BufferGeometry()
  const seeds = []
  for (let j = 0; j < (low ? 74 : 145); j++) {
    const a = random() * tau,
      r = 1 + random() * 7.3
    seeds.push(sin(a) * r, random() ** 1.61 * 10, cos(a) * r)
  }
  cloud.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const fireflies = new T.Points(
    cloud,
    new T.PointsMaterial({
      color: 0xffac41,
      map: tex ?? null,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      size: tex ? 0.43 : 0.076,
    }),
  )
  fireflies.name = 'Golden pollen'
  group.add(fireflies)
  let previous,
    power = 0,
    phase = 0.72
  function update(time, eye, awakened = false) {
    const distance = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = distance < (group.visible ? 348 : 321) ** 2
    if (!group.visible) {
      previous = undefined
      return
    }
    const dt = previous === undefined ? 0 : Math.max(0, Math.min(0.18, time - previous))
    const target = Number(!!awakened)
    power = previous === undefined ? target : power + (target - power) * (1 - Math.exp(-dt * 2))
    previous = time
    const near = distance < (low ? 96 : 144) ** 2
    finish.visible = near
    beds.visible = distance < (low ? 55 : 87) ** 2
    fireflies.visible = distance < 89 ** 2 && power > 0.012
    if (fireflies.visible) {
      fireflies.rotation.y = time * 0.14
      fireflies.position.set(0, 0.18 + 0.89 * power + 0.54 * sin(time * 0.65), -8.1)
      fireflies.material.opacity = power * (0.78 + 0.18 * sin(time * 2.43))
    }
    glass.material.color.setRGB(1.06 + 3.42 * power, 0.71 + 1.93 * power, 0.57 + 1.28 * power)
    phase = (phase + dt * (0.116 + 0.452 * power + 0.024 * sin(time * 0.58))) % tau
    wheel.rotation.z = fabric.rotation.z = phase
    fabric.material.emissiveIntensity = 0.39 + power * 1.4
  }
  update(0, site)
  return { group, solids, lintels, update }
}
