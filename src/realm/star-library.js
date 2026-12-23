import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { PI, cos, sin } = Math
const tau = 2 * PI
const brass = 0xd39347
const gilt = 0xffd785
const stone = 0x988c83
const night = 0x323248
const slate = 0x49405c
const oak = 0x703d29

// The glass and the inlaid pavement share a design, but one is lit from
// behind and the other catches light from the sky. Bake them just once.
function plate(size, window) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  const rand = prng(3706)
  g.translate(size / 2, size / 2)
  g.scale(size / 1000, size / 1000)
  function circle(x, y, r, stroke, width, fill) {
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    g.lineWidth = width
    g.strokeStyle = stroke
    g.stroke()
  }
  const ring = (r, c, w) => circle(0, 0, r, c, w)
  const gold = '#f5c676'
  const lead = '#141628'
  g.fillStyle = lead
  g.fillRect(-500, -500, 1000, 1000)
  if (window) {
    // Radial stone mullions over cobalt, mulberry and turquoise panes.
    const palette = ['#256597', '#15447b', '#356bb6', '#0c3560', '#157fa7', '#23468b']
    for (let i = 0; i < 60; i++) {
      for (let j = 0; j < 10; j++) {
        const r = 30 + 45 * j
        g.beginPath()
        g.arc(0, 0, r, (i * tau) / 60, ((i + 1) * tau) / 60)
        g.arc(0, 0, r + 45, ((i + 1) * tau) / 60, (i * tau) / 60, true)
        g.closePath()
        g.fillStyle = palette[Math.floor(rand() * palette.length)]
        g.fill()
        g.strokeStyle = lead
        g.lineWidth = 2
        g.stroke()
      }
    }
    for (let j = 0; j < 12; j++) {
      g.rotate(tau / 12)
      const petal = g.createLinearGradient(0, -90, 0, -415)
      for (const [s, c] of [
        [0, '#462c76'],
        [0.32, '#895696'],
        [0.54, '#3269ad'],
        [0.86, '#41d7e5'],
        [1, '#fff3cd'],
      ])
        petal.addColorStop(s, c)
      g.beginPath()
      g.moveTo(0, -57)
      for (const dir of [1, -1]) {
        if (dir === 1) g.bezierCurveTo(9, -197, 131, -271, 0, -407)
        else g.bezierCurveTo(-131, -271, -9, -197, 0, -57)
      }
      g.fillStyle = petal
      g.fill()
      for (const [w, c] of [
        [14, lead],
        [2, gold],
      ]) {
        g.lineWidth = w
        g.strokeStyle = c
        g.stroke()
      }
      for (let i = 0; i < 4; i++) {
        const y = -163 - i * 49
        const w = [23, 38, 52, 49][i]
        g.beginPath()
        g.moveTo(-w, y - 8)
        g.lineTo(0, y + 24)
        g.lineTo(w, y - 8)
        g.lineTo(0, y - 38)
        g.closePath()
        g.fillStyle = i % 2 ? '#155390' : '#52cfd9'
        g.fill()
        g.lineWidth = 4
        g.strokeStyle = lead
        g.stroke()
      }
      circle(0, -265, 31, lead, 5, '#ffb464')
      circle(0, -265, 19, gold, 3, '#ee6f4a')
      g.rotate(PI / 12)
      circle(0, -363, 46, lead, 9, '#7e3e6d')
      for (let i = 0; i < 4; i++) {
        g.save()
        g.translate(0, -363)
        g.rotate((i * PI) / 2)
        circle(0, -21, 17, '#ffbc75', 2, '#b94262')
        g.restore()
      }
      circle(0, -363, 12, lead, 4, '#fff5b6')
      g.rotate(-PI / 12)
    }
    ring(414, lead, 14)
    ring(414, gold, 3)
    circle(0, 0, 117, lead, 10, '#153268')
    ring(112, gold, 3)
  } else {
    // Offset courses with pale bevels and a charcoal joint.
    for (let j = -8; j < 8; j++)
      for (let i = -5; i <= 4; i++) {
        const x = 148 * i + 74 * (j & 1),
          y = 75 * j
        g.fillStyle = ['#514652', '#37364b', '#3b3949', '#464254'][Math.floor(rand() * 4)]
        g.fillRect(x + 1, y + 1, 146, 73)
        g.fillStyle = 'rgba(255,219,164,.22)'
        g.fillRect(x + 1, y + 1, 146, 2)
        for (let k = 0; k < 520; k++) {
          g.fillStyle = k % 2 ? '#dcbf8720' : '#18101225'
          g.fillRect(x + 147 * rand(), y + 73 * rand(), 2, 1)
        }
      }
    const shade = g.createRadialGradient(0, 0, 180, 0, 0, 505)
    shade.addColorStop(0, 'rgba(66,124,215,.22)')
    shade.addColorStop(1, 'rgba(12,9,18,.75)')
    circle(0, 0, 462, '#0e1121', 24, shade)
    for (let j = 0; j < 12; j++) {
      g.rotate(tau / 12)
      circle(0, -197, 197, '#b88b50', 2)
    }
    ring(160, gold, 4)
  }
  for (let i = 0; i < 96; i++) {
    g.rotate(tau / 96)
    // A ring of individual gilt strokes forming an invented alphabet.
    g.save()
    g.translate(0, -442)
    g.beginPath()
    g.moveTo(-6, 9)
    g.lineTo(-6, -10)
    g.lineTo(6, -2)
    g.lineTo(-6, 3)
    if (rand() > 0.5) {
      g.moveTo(-6, -5)
      g.lineTo(7, 10)
    } else {
      g.moveTo(6, 10)
      g.lineTo(6, -12)
    }
    g.strokeStyle = gold
    g.lineWidth = 3
    g.stroke()
    g.restore()
  }
  for (const r of [422, 463, 472]) ring(r, gold, 3)
  for (let i = 0; i < 12; i++) {
    g.rotate(tau / 12)
    g.beginPath()
    g.moveTo(-16, 0)
    g.lineTo(0, i % 3 ? -63 : -108)
    g.lineTo(16, 0)
    g.fillStyle = i % 3 ? '#fa9341' : '#fff7b6'
    g.fill()
  }
  circle(0, 0, 24, '#cb7139', 4, '#fffacc')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function starLibrary(site, low, texture, tex) {
  const group = new T.Group()
  group.name = site.en || 'Starfall Library'
  group.position.set(site.x, site.y, site.z)
  const rand = prng(3709)
  const masonry = [],
    detail = [],
    lights = [],
    solids = [],
    lintels = []
  const cube = new T.BoxGeometry()
  const gem = new T.OctahedronGeometry()
  const cylinder = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const tip = new T.ConeGeometry(1, 1, 8)
  const unit = new T.Object3D()
  const add = (list, g, color, x, y, z, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0) => {
    unit.position.set(x, y, z)
    unit.rotation.set(rx, ry, rz, 'ZYX')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: unit.matrix.clone() })
  }
  const stonework = (...args) => add(masonry, cube, ...args)
  const ornament = (...args) => add(detail, cube, ...args)
  const block = (x, z, w, d, bottom, top) =>
    lintels.push({ x: site.x + x, z: site.z + z, w, d, bottom: site.y + bottom, top: site.y + top })
  const colors = [0x91877d, 0x9e9285, 0x857d7a, 0x746c69, 0xa29b91]
  const ashlar = () => colors[Math.floor(rand() * colors.length)]

  // Each half of the pointed arch uses a different circle centre. Individual
  // wedge stones keep the intrados open. Thin matching collision slices
  // let the rider pass under the arch or fly over it.
  function arch(x, y, z, r, depth, thickness, side = false) {
    const n = low ? 6 : 10
    const rise = (a) => Math.sqrt(Math.max(0, 4 * r * r - (a + r) ** 2))
    const apex = y + rise(0)
    stonework(
      slate,
      x,
      apex + 0.34,
      z,
      side ? depth + 0.18 : thickness,
      0.92,
      side ? thickness : depth + 0.18,
    )
    add(
      detail,
      gem,
      brass,
      side ? x - Math.sign(x) * depth * 0.56 : x,
      apex + 0.31,
      side ? z : z + depth * 0.56,
      0.25,
      0.59,
      0.25,
    )
    for (const sign of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const a = (i * PI) / (3 * n),
          b = ((i + 1) * PI) / (3 * n)
        const rim = (angle, w) =>
          new T.Vector2(sign * ((2 * r + w) * cos(angle) - r), (2 * r + w) * sin(angle))
        const shape = new T.Shape([
          rim(a + 0.0008, 0),
          rim(b - 0.0008, 0),
          rim(b - 0.0008, thickness),
          rim(a + 0.0008, thickness),
        ])
        const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
        add(
          masonry,
          g,
          ashlar(),
          side ? x - depth / 2 : x,
          y,
          side ? z : z - depth / 2,
          1,
          1,
          1,
          0,
          side ? PI / 2 : 0,
        )
      }
      for (let i = 0; i < 9; i++) {
        const lo = r * sin((i * PI) / 18),
          hi = r * sin(((i + 1) * PI) / 18)
        const u = (sign * (lo + hi)) / 2
        const top = Math.sqrt((2 * r + thickness) ** 2 - (lo + r) ** 2)
        block(
          side ? x : x + u,
          side ? z + u : z,
          side ? depth : hi - lo,
          side ? hi - lo : depth,
          y + rise(hi),
          y + top,
        )
      }
      const curve = new T.Curve()
      curve.getPoint = (t) => {
        const a = (t * PI) / 3,
          u = sign * ((2 * r + 0.08) * cos(a) - r)
        return new T.Vector3(side ? 0 : u, (2 * r + 0.08) * sin(a), side ? u : 0)
      }
      const molding = new T.TubeGeometry(curve, n, 0.088, low ? 4 : 6)
      add(
        detail,
        molding,
        brass,
        side ? x - (Math.sign(x) * depth) / 2 : x,
        y,
        side ? z : z + depth / 2,
      )
    }
  }

  function tower(x, z, h, spire = 0) {
    const width = spire ? 2.28 : 1.54
    const shaft = width * 0.45
    const r = width * 0.64
    const sides = low ? 8 : 12
    const segments = [
      [r, -0.2],
      [r, 0.41],
      [r - 0.14, 0.56],
      [r - 0.14, 0.89],
      [shaft, 1.19],
      [shaft, h - 0.8],
      [r - 0.14, h - 0.46],
      [r, h - 0.35],
      [r, h],
    ]
    const g = new T.LatheGeometry(
      segments.map(([a, b]) => new T.Vector2(a, b)),
      sides,
    )
    add(masonry, g, ashlar(), x, 0, z)
    add(masonry, cylinder, slate, x, h, z, r, 0.15, r)
    for (const dy of [0.56, 1.17, h - 0.46, h - 0.06])
      add(
        detail,
        cylinder,
        brass,
        x,
        dy,
        z,
        dy === 1.17 ? shaft + 0.07 : r + 0.04,
        0.12,
        dy === 1.17 ? shaft + 0.07 : r + 0.04,
      )
    for (let k = 0; k < 4; k++) {
      const angle = (k * PI) / 2
      add(
        detail,
        cylinder,
        0xb3a18f,
        x + shaft * cos(angle),
        h * 0.5,
        z + shaft * sin(angle),
        0.142,
        h - 1.2,
        0.142,
      )
    }
    solids.push({ x: site.x + x, z: site.z + z, r: shaft + 0.135, top: site.y + h })
    if (spire) {
      add(masonry, tip, slate, x, h + spire / 2, z, r * 1.12, spire, r * 1.12)
      for (let k = 0; k < 4; k++) {
        const a = ((k + 0.5) * PI) / 2
        add(detail, tip, brass, x + r * cos(a), h + 1.45, z + r * sin(a), 0.21, 3, 0.21)
      }
      add(lights, gem, gilt, x, h + spire + 0.15, z, 0.21, 0.68, 0.21)
      for (let i = 0; i < 3; i++) {
        solids.push({
          x: site.x + x,
          z: site.z + z,
          r: r * (1 - i / 3),
          bottom: site.y + h + (i * spire) / 3,
          top: site.y + h + ((i + 1) * spire) / 3,
        })
      }
    }
  }

  const apse = -17
  const rubble = prng(206)
  arch(0, 10.8, apse, 6.3, 1.46, 0.88)
  arch(0, 2.12, apse, 2.02, 1.43, 0.43)
  for (const sign of [-1, 1]) {
    tower(sign * 6.83, apse, 19.7, 7.4)
    tower(sign * 15.83, apse, sign < 0 ? 10 : 13, 3.7)
    arch(sign * 11.33, 5.3, apse, 4.5, 1.23, 0.59)
    for (let j = 0; j < 7; j++) {
      const color = ashlar()
      stonework(color, sign * 4.41, 0.37 + j * 0.75, apse, 4.72, 0.746, 1.48)
    }
    block(sign * 4.41, apse, 4.72, 1.48, 0, 5.24)
    for (const y of [5.29, 5.52])
      ornament(y === 5.29 ? night : brass, sign * 4.54, y, apse, 4.85, 0.18, 1.69)
    // Open side aisles frame the sky as the vault falls away toward the trail.
    const sx = sign * 7.6
    for (let i = 0; i < 3; i++) {
      const z = apse + 9 * (i + 1)
      const h = i === 2 ? (sign < 0 ? 3.36 : 6.12) : 9.5 - i * 1.4
      tower(sx, z, h)
      if (i < 2) arch(sx, 6.2, z - 4.5, 4.5, 1.13, 0.59, true)
      if (i < 2) {
        const sconce = sx - sign * 0.93
        ornament(slate, sconce, 2.66, z, 0.61, 0.14, 0.61)
        add(lights, gem, 0xffc87e, sconce, 3.2, z, 0.31, 0.52, 0.31)
        add(detail, tip, brass, sconce, 3.86, z, 0.39, 0.48, 0.39)
      }
    }
    for (let i = 0; i < 5; i++) {
      const w = 1.6 + rubble() * 0.6
      const x = sign * (12.62 + i * 0.76),
        z = 10 - i * 3.4
      stonework(ashlar(), x, 0.61, z, w, 1.4, w, rubble() * 0.31, rubble(), rubble() * 0.3)
      solids.push({ x: site.x + x, z: site.z + z, r: w * 0.49, top: site.y + 1.4 })
    }
  }

  const paneRadius = 5.56
  const roseY = 11.25
  const pane = new T.Mesh(
    new T.CircleGeometry(paneRadius, low ? 48 : 80),
    new T.MeshBasicMaterial({ map: plate(low ? 512 : 1024, true), side: T.DoubleSide }),
  )
  pane.name = 'Rose of the First Star'
  pane.position.set(0, roseY, apse)
  group.add(pane)
  for (const dr of [-0.26, 0.04, 0.39]) {
    const g = new T.TorusGeometry(
      paneRadius + dr,
      dr === 0.04 ? 0.31 : 0.072,
      low ? 5 : 8,
      low ? 44 : 72,
    )
    add(masonry, g, dr === 0.04 ? slate : brass, 0, roseY, apse)
  }
  const rib = new T.TorusGeometry(1.412, 0.081, low ? 4 : 6, low ? 16 : 24)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12 + PI / 12
    add(
      detail,
      rib,
      night,
      sin(a) * 3.52,
      roseY + cos(a) * 3.52,
      apse + 0.09,
      0.611,
      1.39,
      1,
      0,
      0,
      -a,
    )
    const depth = 1.49
    const cx = i - 5.5
    const hh = Math.sqrt(6.04 ** 2 - Math.max(0, Math.abs(cx) - 0.5) ** 2)
    block(cx, apse, 1, depth, roseY - hh, roseY + hh)
  }

  const court = new T.Mesh(
    new T.CircleGeometry(7.2, 48),
    new T.MeshStandardMaterial({
      map: plate(low ? 512 : 1024, false),
      roughness: 0.45,
      metalness: 0.2,
    }),
  )
  court.rotation.x = -PI / 2
  court.position.set(0, 0.064, -6)
  group.add(court)

  // Broken flagstones fade into the meadow at the open end of the nave.
  const chips = prng(566)
  const flag = new T.PlaneGeometry()
  for (let i = -9; i <= 9; i++)
    for (let j = -10; j <= 17; j++) {
      const x = 1.54 * i + 0.77 * (j & 1),
        z = j - 6
      if (Math.hypot(x, z + 6) < 6.15 || Math.max(Math.abs(x) * 0.94, z * 1.12) > 7.1 + 7 * chips())
        continue
      const edge = 0.02 + chips() * 0.06
      const y = 0.011 + chips() * 0.016
      add(
        detail,
        flag,
        [0x504850, 0x655b60, 0x544f59, 0x615560][Math.floor(chips() * 4)],
        x,
        y,
        z,
        1.54 - edge,
        1 - edge,
        1,
        -PI / 2,
      )
    }
  for (const s of [-1, 1]) {
    for (let j = -1; j < 5; j++) {
      const x = s * 6.7,
        z = -9 + 4 * j
      ornament(brass, x, 0.034, z, 0.065, 0.01, 3.85)
      add(detail, gem, gilt, x, 0.04, z + 2, 0.16, 0.02, 0.27)
    }
  }

  // Stack bindings and repeat the shelf lips in a single close-range batch.
  const leather = [0x723033, 0x32666a, 0x362742, 0x824325, 0x2c385d, 0xa27446, 0x27504d]
  // Only the top, outer spine and endcaps of a packed volume are exposed.
  const spine = cube.clone()
  spine.setIndex([...cube.index.array.slice(low ? 12 : 0, 18), ...cube.index.array.slice(24, 30)])
  const binding = new T.PlaneGeometry()
  function archive(x, z, yaw, width) {
    const place = (list, color, u, y, v, w, h, d) =>
      add(
        list,
        cube,
        color,
        x + u * cos(yaw) + v * sin(yaw),
        y,
        z - u * sin(yaw) + v * cos(yaw),
        w,
        h,
        d,
        0,
        yaw,
      )
    place(masonry, 0x301e25, 0, 2.41, 0, width, 4.82, 0.49)
    block(x, z, yaw ? 1 : width, yaw ? width : 1, 0, 4.82)
    const rows = 6
    for (let j = 0; j < rows; j++) {
      const bottom = 0.26 + j * 0.72
      place(detail, oak, 0, bottom, 0.21, width + 0.19, 0.132, 0.74)
      place(detail, brass, 0, bottom, 0.59, width + 0.15, 0.03, 0.04)
      let u = -width / 2 + 0.22
      while (u < width / 2 - 0.43) {
        const w = 0.134 + 0.17 * rand(),
          height = 0.41 + rand() * 0.175,
          depth = 0.18 + rand() * 0.09
        const color = leather[Math.floor(rand() * leather.length)]
        const key = u + w / 2
        const front = 0.21 + depth
        add(
          detail,
          spine,
          color,
          x + key * cos(yaw) + (0.21 + depth / 2) * sin(yaw),
          bottom + 0.064 + height / 2,
          z - key * sin(yaw) + (0.21 + depth / 2) * cos(yaw),
          w,
          height,
          depth,
          0,
          yaw,
        )
        if (!low && rand() > 0.4)
          add(
            detail,
            binding,
            brass,
            x + key * cos(yaw) + (front + 0.009) * sin(yaw),
            bottom + height - 0.057,
            z - key * sin(yaw) + (front + 0.009) * cos(yaw),
            w * 0.94,
            0.028,
            1,
            0,
            yaw,
          )
        u += w + 0.017
      }
    }
    for (const side of [-1, 1])
      place(masonry, oak, side * (width / 2 - 0.06), 2.25, 0.21, 0.22, 4.54, 0.78)
    place(masonry, oak, 0, 4.62, 0.21, width + 0.23, 0.29, 0.86)
    place(detail, brass, 0, 4.68, 0.65, width + 0.17, 0.041, 0.04)
  }
  for (const s of [-1, 1]) {
    archive(s * 4.22, apse + 1.05, 0, 3.79)
    archive(s * 10.48, -12.56, (-s * PI) / 2, 5.77)
    archive(s * 10.48, -3.45, (-s * PI) / 2, 5.77)
  }

  const rock = new T.MeshStandardMaterial({
    vertexColors: true,
    map: texture ?? null,
    roughness: 0.94,
  })
  if (texture)
    rock.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv = (position.xz + position.y*vec2(.36,.81))*.23;`,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 granular=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb *= .34+.61*granular.g+.35*granular.r;`,
      )
    }
  const batch = (name, parts, mat) => {
    const mesh = new T.Mesh(assembleStatic(parts, !!mat.map), mat)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  batch('Weathered arcade', masonry, rock)
  const trim = batch(
    'Archive stacks',
    detail,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.24 }),
  )
  const stars = batch(
    'Gilt lamps',
    lights,
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.5, 2.1, 1.8) }),
  )

  const folio = []
  for (const s of [-1, 1]) {
    const a = s * 0.26
    add(folio, cube, 0x862c34, s * 0.66, 0.17, 0, 1.38, 0.14, 1.79, 0, 0, a)
    // Gilt leather corners and a pair of raised tooling lines on the cover.
    for (const end of [-1, 1]) {
      add(folio, cube, brass, s * 1.19, 0.311, end * 0.8, 0.26, 0.155, 0.21, 0, 0, a)
      add(folio, flag, gilt, s * 0.665, 0.088, end * 0.665, 1.15, 0.032, 1, PI / 2, 0, a)
    }
    add(folio, gem, brass, s * 0.66, 0.094, 0, 0.225, 0.036, 0.289, 0, 0, a)
    add(folio, gem, 0x69bbd3, s * 0.66, 0.071, 0, 0.131, 0.031, 0.172, 0, 0, a)
    add(folio, cube, 0xf1ca8d, s * 0.62, 0.32, 0, 1.28, 0.185, 1.675, 0, 0, a)
    add(folio, cube, 0xfff1ba, s * 0.59, 0.47, 0, 1.23, 0.04, 1.61, 0, 0, a + 0.068 * s)
    for (let j = 0; j < 10; j++) {
      const w = 0.56 + 0.33 * rand()
      add(
        folio,
        flag,
        j === 1 ? brass : oak,
        s * 0.59,
        0.499,
        j * 0.145 - 0.63,
        w,
        0.024,
        1,
        -PI / 2,
        0,
        a + 0.068 * s,
      )
    }
  }
  add(folio, cylinder, brass, 0, 0.084, 0, 0.14, 1.83, 0.14, PI / 2)
  add(folio, gem, gilt, 0, 0.082, 0.936, 0.146, 0.142, 0.12)
  const leaf = assembleStatic(folio)
  const books = new T.InstancedMesh(
    leaf,
    new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x351c0b }),
    low ? 5 : 8,
  )
  books.name = 'Unbound folios'
  // Fixed local bounds enclose every orbit so a turn away from the apse
  // can skip the batch without recomputing instance bounds on each frame.
  books.boundingSphere = new T.Sphere(new T.Vector3(0, 5, -8), 8)
  group.add(books)
  const glow =
    tex &&
    new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        opacity: 0.38,
        color: 0xffbd64,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
  if (glow) group.add(glow)

  const pages = new T.InstancedMesh(
    new T.PlaneGeometry(0.25, 0.37),
    new T.MeshBasicMaterial({
      color: new T.Color(2.2, 1.48, 0.6),
      side: T.DoubleSide,
    }),
    low ? 24 : 48,
  )
  pages.name = 'Light script'
  pages.boundingSphere = new T.Sphere(new T.Vector3(0, 7, -12), 7)
  group.add(pages)
  let last = -1,
    charge = 0
  function update(time, eye, awakened = false) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 370 : 354) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 114 : 150) ** 2
    trim.visible = stars.visible = books.visible = court.visible = near
    if (glow) glow.visible = near
    if (!near) {
      pages.visible = false
      return
    }
    if (time === last) {
      pages.visible = charge > 0.01
      return
    }
    const dt = last < 0 || time < last ? 1 : Math.min(time - last, 0.25)
    last = time
    charge += ((awakened ? 1 : 0) - charge) * (1 - Math.exp(-2.1 * dt))
    const beat = 0.03 * sin(time * 2)
    pane.material.color.setScalar(1.48 + 1.08 * charge + beat)
    const height = 2.28 + 0.16 * sin(time * 1.47) + 1.22 * charge
    if (glow) {
      glow.position.set(0, height + 0.42, -9.67)
      glow.scale.setScalar(4.9 + 2 * charge)
    }
    for (let j = 0; j < books.count; j++) {
      if (!j) {
        unit.position.set(0, height, -9)
        unit.rotation.set(0.43, 0.28 * sin(time * 0.62), 0.05 * sin(time), 'YXZ')
        unit.scale.setScalar(1)
      } else {
        const a = ((j - 1) * tau) / (books.count - 1) + 0.21 * time
        unit.position.set(
          5.7 * cos(a),
          5.1 + 2.1 * sin(2 * a + 0.52) + charge,
          -7.9 + 4.85 * sin(a),
        )
        unit.rotation.set(0.5, -a, 0.22 * cos(time + j), 'YXZ')
        unit.scale.setScalar(0.315 + j * 0.021)
      }
      unit.updateMatrix()
      books.setMatrixAt(j, unit.matrix)
    }
    books.instanceMatrix.needsUpdate = true
    pages.visible = charge > 0.01
    if (!pages.visible) return
    for (let i = 0; i < pages.count; i++) {
      const t = (i / pages.count + 0.135 * time) % 1
      const angle = t * tau * 2.4 + time * 0.42
      const r = sin(t * PI) * (2.65 + 0.67 * sin(t * PI))
      unit.position.set(
        r * sin(angle),
        T.MathUtils.lerp(height + 0.4, roseY, t) + r * cos(angle) * 0.57,
        -9 - t * 7,
      )
      unit.rotation.set(angle, time + i, 0.5 * sin(time * 0.93 + i))
      unit.scale.setScalar(charge * (0.31 + 0.69 * sin(PI * t)))
      unit.updateMatrix()
      pages.setMatrixAt(i, unit.matrix)
    }
    pages.instanceMatrix.needsUpdate = true
  }
  return { group, solids, lintels, update }
}
