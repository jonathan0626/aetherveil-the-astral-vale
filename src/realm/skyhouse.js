import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { cos, sin, PI } = Math
const tau = PI * 2
const brass = 0xd1944a,
  gold = 0xf7ce7e,
  ice = 0x6ff8ff,
  slate = 0x27324c,
  brassShadow = 0x835338
const apothem = 11.6,
  bay = tau / 12,
  span = 2 * apothem * Math.tan(bay / 2)
const axis = -4.65,
  lensY = 2.42
const ridge = 9.7,
  domeR = 12.65,
  domeH = 9.8,
  aperture = 0.38

// Bake the constellations, scattered light and mosaic joints once. All
// eleven bays share the same glass and differ in their bronze phase masks.
function chart(low, glass) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = glass ? (low ? 256 : 512) : low ? 512 : 1024
  const g = canvas.getContext('2d')
  const rand = prng(51908)
  g.scale(canvas.width / 1000, canvas.height / 1000)
  g.translate(500, 500)
  function trace(points, color, weight = 0) {
    g.beginPath()
    for (const [x, y] of points) g.lineTo(x, y)
    if (weight) {
      g.lineWidth = weight
      g.strokeStyle = color
      g.stroke()
    } else {
      g.fillStyle = color
      g.fill()
    }
  }
  function ring(x, y, r, color, w = 0) {
    g.beginPath()
    g.arc(x, y, r, 0, tau)
    if (w) {
      g.strokeStyle = color
      g.lineWidth = w
      g.stroke()
    } else {
      g.fillStyle = color
      g.fill()
    }
  }
  function glow(x, y, r, color) {
    const grad = g.createRadialGradient(x, y, 1, x, y, r)
    grad.addColorStop(0, color)
    grad.addColorStop(1, color.slice(0, 7) + '00')
    ring(x, y, r, grad)
  }
  const ink = '#08182d',
    gilt = '#f1c171'
  if (glass) {
    const sky = g.createLinearGradient(0, -500, 0, 500)
    for (const [k, c] of [
      [0, '#18173a'],
      [0.38, '#214f80'],
      [0.66, '#3ccadf'],
      [0.82, '#f79273'],
      [1, '#7a467a'],
    ])
      sky.addColorStop(k, c)
    g.fillStyle = sky
    g.fillRect(-500, -500, 1000, 1000)
    for (let i = 0; i < 135; i++)
      ring(rand() * 1000 - 500, rand() * 610 - 500, rand() * 2.6 + 1, '#fff7d3')
    // Hand-cut facets above the ridgeline.
    for (let i = -7; i <= 7; i++) {
      const x = i * 85
      trace(
        [
          [x - 220, -500],
          [x, 195],
          [x + 220, -500],
        ],
        '#242547ba',
        5,
      )
    }
    glow(0, -160, 300, '#63d8ff93')
    ring(0, -160, 200, gilt, 4)
    ring(0, -160, 189, ink, 9)
    ring(0, -160, 184, '#17306a88')
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24
      ring(163 * cos(a), 163 * sin(a) - 160, j % 4 ? 3 : 6, gilt)
    }
    for (let j = 0; j < 8; j++) {
      g.save()
      g.translate(0, -160)
      g.rotate((j * PI) / 4)
      trace(
        [
          [-15, 0],
          [0, j % 2 ? 82 : 143],
          [15, 0],
        ],
        j % 2 ? '#fcab5e' : '#ffedaf',
      )
      g.restore()
    }
    glow(0, -160, 104, '#a6f9ffba')
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 7; i++) {
        const x = -560 + i * 180,
          y = j * 120 + 100 + rand() * 150
        trace(
          [
            [x - 190, 510],
            [x, y - 140],
            [x + 225, 510],
          ],
          ['#897fc0', '#28406c', '#152344'][j],
        )
        trace(
          [
            [x - 190, 510],
            [x, y - 140],
            [x - 35, y + 70],
          ],
          ['#d5efff', '#62a8d5', '#516798'][j],
        )
      }
    }
    for (const x of [-302, 302]) ring(x, -160, 38, gilt, 5)
    for (const s of [-1, 1]) {
      trace(
        [
          [-330 * s, 500],
          [-330 * s, -44],
          [-236 * s, -316],
          [0, -491],
        ],
        ink,
        15,
      )
      trace(
        [
          [-314 * s, 500],
          [-314 * s, -44],
          [-220 * s, -316],
          [0, -475],
        ],
        gilt,
        3,
      )
    }
    for (let j = 0; j < 3; j++)
      trace(
        [
          [-500, 480 - j * 16],
          [500, 480 - j * 16],
        ],
        gilt,
        4,
      )
  } else {
    g.fillStyle = ink
    g.fillRect(-500, -500, 1000, 1000)
    for (let j = 0; j < 11; j++) {
      const n = 6 + 6 * j
      for (let i = 0; i < n; i++) {
        const theta = (tau * (i + 0.5 * (j % 2))) / n
        g.beginPath()
        g.arc(0, 0, 46 * j + 1, theta + 0.002, theta + tau / n - 0.002)
        g.arc(0, 0, 46 * j + 45, theta + tau / n - 0.002, theta + 0.002, true)
        g.fillStyle = ['#1c2b45', '#233754', '#2e445d', '#192f50'][Math.floor(rand() * 4)]
        g.fill()
      }
    }
    glow(0, 0, 335, '#568fcaae')
    for (let j = 0; j < 12; j++) {
      g.rotate(bay)
      if (j !== 11) glow(0, 390, 134, j % 3 ? '#36aee38a' : '#8c9affb0')
      if (j === 0 || j === 10) glow(0, 408, 100, '#ffa63ccb')
      for (let k = 0; k < 10; k++) {
        trace(
          [
            [0, 327],
            [0, k === 0 ? 371 : k === 5 ? 354 : 338],
          ],
          gilt,
          k === 0 ? 5 : 2,
        )
        g.rotate(bay / 10)
      }
      g.rotate(-bay)
      trace(
        [
          [0, 274],
          [34, 306],
          [0, 320],
          [-34, 306],
        ],
        gilt,
      )
      trace(
        [
          [0, 286],
          [22, 305],
          [0, 313],
          [-22, 305],
        ],
        ink,
      )
    }
    for (const r of [65, 143, 220, 265, 314, 324, 376, 382, 480]) ring(0, 0, r, gilt, r % 2 ? 4 : 2)
    for (let i = 0; i < 16; i++) {
      g.rotate(tau / 16)
      const tip = i % 4 === 0 ? 277 : i % 2 === 0 ? 213 : 138
      trace(
        [
          [0, 37],
          [0, tip],
          [32, 57],
        ],
        '#fff2bf',
      )
      trace(
        [
          [0, 37],
          [0, tip],
          [-32, 57],
        ],
        '#bb6b3c',
      )
    }
    ring(0, 0, 45, ink)
    ring(0, 0, 40, gilt, 4)
    ring(0, 0, 24, '#5fd9f5')
    glow(0, -190, 98, '#0b0919f7')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// A view-dependent pearl with bands beneath the surface. This is one small
// opaque sphere, without a transmission buffer or an extra scene render.
function opal(low) {
  const material = new T.ShaderMaterial({
    uniforms: { beat: { value: 0 }, charge: { value: 0 } },
    vertexShader: `varying vec3 n,p,look;
  void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    look=-v.xyz;n=normalMatrix*normal;p=position;
    gl_Position=projectionMatrix*v;
  }`,
    fragmentShader: `varying vec3 n,p,look;
  uniform float beat,charge;
  void main(){
    float facing=clamp(dot(normalize(n),normalize(look)),0.,1.);
    float ribbon=sin(6.*p.x+sin(7.*p.y+beat)+2.7*p.z+beat*.3);
    float strata=.5+.5*cos(ribbon*3.+sin(beat-9.*p.y)+beat*.4);
    vec3 color=mix(vec3(.009,.022,.14),vec3(.004,.53,.72),strata*strata);
    color+=vec3(.2,.015,.07)*(.5+.5*ribbon)+vec3(.18,.37,.64)*pow(facing,13.);
    color+=vec3(.37,1.18,1.26)*pow(1.-facing,2.);
    float gleam=max(.0,1.-abs(p.x*p.y)*155.);
    color+=vec3(1.,.9,.56)*gleam*pow(facing,28.);
    color+=vec3(.97,.82,.66)*pow(max(dot(normalize(n),normalize(vec3(-.46,.53,.8))),0.),60.);
    gl_FragColor=vec4(color*(.76+charge*.36),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
  const pearl = new T.Mesh(new T.SphereGeometry(0.91, low ? 24 : 40, low ? 16 : 24), material)
  pearl.name = 'Meridian opal'
  pearl.position.set(0, lensY, axis)
  return pearl
}

export function skyhouse(site, low, texture, gleam) {
  const group = new T.Group()
  group.name = site.en ?? 'Skyhouse'
  group.position.set(site.x, site.y, site.z)
  const solids = [],
    lintels = [],
    shell = [],
    trim = [],
    lit = [],
    glass = [],
    gyre = [],
    whale = []
  const cube = new T.BoxGeometry(),
    faceted = new T.OctahedronGeometry()
  const drum = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const tube = new T.TorusGeometry(1, 0.025, low ? 4 : 6, low ? 28 : 46)
  const node = new T.Object3D()
  function add(batch, g, c, x, y, z, w = 1, h = w, d = w, ry = 0, rx = 0, rz = 0) {
    node.position.set(x, y, z)
    node.rotation.set(rx, ry, rz, 'YXZ')
    node.scale.set(w, h, d)
    node.updateMatrix()
    batch.push({ g, color: new T.Color(c), matrix: node.matrix.clone() })
  }
  function block(x, z, w, d, bottom, top) {
    lintels.push({ x: x + site.x, z: z + site.z, w, d, bottom: site.y + bottom, top: site.y + top })
  }
  function obstacle(x, z, r, top) {
    solids.push({ x: x + site.x, z: z + site.z, r, top: site.y + top })
  }
  function draw(name, parts, mat) {
    const mesh = new T.Mesh(assembleStatic(parts, !!mat.map), mat)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  // Faceted bays stand on a flush, continuous floor. The two faces of a
  // pane share their UVs, so the same mountain range reads on both sides.
  const pane = new T.PlaneGeometry()
  const post = new T.LatheGeometry(
    [
      [0.67, -0.17],
      [0.68, 0.34],
      [0.54, 0.63],
      [0.48, 0.83],
      [0.38, 7.5],
      [0.54, 8.02],
      [0.67, 8.34],
      [0.69, ridge],
    ].map(([x, y]) => new T.Vector2(x, y)),
    low ? 8 : 12,
  )
  const opening = new T.Shape()
  opening.moveTo(-span / 2, 0)
  opening.lineTo(-span / 2, 3.21)
  opening.lineTo(span / 2, 3.21)
  opening.lineTo(span / 2, 0)
  opening.lineTo(2.52, 0)
  opening.absarc(0, 0, 2.52, 0, PI, false)
  opening.closePath()
  const arch = new T.ExtrudeGeometry(opening, {
    depth: 1.04,
    bevelEnabled: false,
    curveSegments: low ? 9 : 16,
  })
  const molding = new T.TorusGeometry(2.52, 0.115, low ? 5 : 8, low ? 20 : 30, PI)
  const rib = new T.SphereGeometry(
    1,
    low ? 36 : 60,
    low ? 8 : 14,
    0,
    tau,
    aperture,
    PI / 2 - aperture,
  )
  add(shell, rib, 0x204461, 0, ridge, 0, domeR, domeH, domeR)
  // Fit the collision bands to the dome's actual cross sections, leaving a
  // clear oculus. They are independent of the preset's tessellation.
  for (let i = 0; i < 9; i++) {
    const t0 = aperture + (i * (PI / 2 - aperture)) / 9,
      t1 = aperture + ((i + 1) * (PI / 2 - aperture)) / 9
    const a = domeR * sin(t0),
      b = domeR * sin(t1)
    const n = Math.ceil((tau * b) / 1.25)
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n
      const thick = b - a + 0.12
      block(
        (a + b) * 0.5 * sin(t),
        (a + b) * 0.5 * cos(t),
        Math.abs(cos(t)) * 1.32 + thick * Math.abs(sin(t)),
        Math.abs(sin(t)) * 1.32 + thick * Math.abs(cos(t)),
        ridge + domeH * cos(t1) - 0.11,
        ridge + domeH * cos(t0) + 0.12,
      )
    }
  }
  const crownY = ridge + domeH * cos(aperture)
  const rim = domeR * sin(aperture)
  for (const [r, y, t, c] of [
    [domeR, ridge, 0.22, brass],
    [domeR - 0.43, ridge - 0.55, 0.13, gold],
    [rim, crownY, 0.28, brass],
    [rim, crownY + 0.36, 0.083, ice],
  ]) {
    add(
      c === ice ? lit : shell,
      new T.TorusGeometry(r, t, low ? 5 : 7, low ? 36 : 60),
      c,
      0,
      y,
      0,
      1,
      1,
      1,
      0,
      PI / 2,
    )
  }
  const curve = new T.Curve()
  curve.getPoint = (t) => {
    const a = aperture + t * (PI / 2 - aperture)
    return new T.Vector3(0, ridge + domeH * cos(a), domeR * sin(a))
  }
  const seam = new T.TubeGeometry(curve, low ? 9 : 16, 0.142, low ? 4 : 6)
  // Metal studs just inside the fabric of the dome. Keep the outside
  // clean so the brass meridians read clearly against the skyline.
  const rand = prng(621)
  for (let j = 0; j < (low ? 98 : 236); j++) {
    const lat = aperture + 0.04 + rand() * (PI / 2 - aperture - 0.1)
    const lon = rand() * tau,
      r = (domeR - 0.16) * sin(lat)
    const w = 0.012 + 0.035 * rand()
    add(
      lit,
      faceted,
      j % 4 ? ice : gold,
      r * sin(lon),
      ridge + (domeH - 0.16) * cos(lat),
      r * cos(lon),
      w,
      w * 1.7,
      w,
    )
  }
  const tint = [0x70abff, 0xa7c1e7, 0xd6a3fa, 0x65d9e1, 0xffd4c2]
  for (let i = 0; i < 12; i++) {
    const a = i * bay,
      b = a + bay / 2,
      x = sin(b) * 12,
      z = cos(b) * 12
    const face = (parts, geo, c, offset, y, r, w, h, d) =>
      add(parts, geo, c, r * sin(a) + offset * cos(a), y, r * cos(a) - offset * sin(a), w, h, d, a)
    add(shell, post, 0x757888, x, 0, z)
    obstacle(x, z, 0.61, ridge)
    add(trim, seam, brass, 0, 0, 0, 1, 1, 1, b)
    for (const y of [0.76, 7.55, 8.2])
      add(trim, drum, brass, x, y, z, y === 7.55 ? 0.53 : 0.68, 0.17, y === 7.55 ? 0.53 : 0.68)
    for (let j = 0; j < 6; j++) {
      const u = (j * tau) / 6
      add(
        trim,
        cube,
        brassShadow,
        x + 0.411 * sin(u),
        4.25,
        z + 0.411 * cos(u),
        0.115,
        6.45,
        0.085,
        u,
      )
    }
    for (const y of [ridge - 0.74, ridge - 0.17])
      face(
        shell,
        cube,
        y === ridge - 0.17 ? brass : slate,
        0,
        y,
        apothem,
        span + 0.28,
        y === ridge - 0.17 ? 0.33 : 0.92,
        1.14,
      )
    if (!i) {
      for (const z of [apothem + 0.56, apothem - 0.56]) add(trim, molding, brass, 0, 5.4, z)
      for (const side of [-1, 1]) {
        add(shell, cube, slate, side * 2.84, 2.7, apothem, 0.62, 5.4, 1.04)
        for (const z of [apothem + 0.56, apothem - 0.56]) {
          add(trim, cube, brass, side * 2.6, 2.7, z, 0.19, 5.4, 0.16)
          for (const y of [0.5, 4.88, 5.24])
            add(trim, cube, gold, side * 2.79, y, z, 0.7, 0.13, 0.29)
        }
        block(side * 2.84, apothem, 0.62, 1.04, 0, 6.05)
        for (let j = 0; j < 9; j++) {
          const edge = ((j + 1) * 2.52) / 9
          block(
            side * (edge - 0.14),
            apothem,
            0.28,
            1.04,
            5.4 + Math.sqrt(Math.max(0, 2.52 ** 2 - edge ** 2)),
            ridge,
          )
        }
      }
      add(shell, arch, slate, 0, 5.4, apothem - 0.52)
      add(lit, faceted, gold, 0, 8.35, apothem + 0.68, 0.37, 0.56, 0.18)
      continue
    }
    face(shell, cube, slate, 0, 0.78, apothem, span, 1.89, 0.86)
    face(shell, cube, slate, 0, 8.04, apothem, span, 1.37, 0.86)
    // The north bay's velvet backing keeps the projected whale legible.
    face(
      glass,
      pane,
      i === 6 ? 0x30416c : tint[Math.min(i, 12 - i) - 1],
      0,
      4.55,
      apothem,
      span,
      5.72,
      1,
    )
    for (const y of [1.73, 7.38]) face(trim, cube, brass, 0, y, apothem, span, 0.19, 1)
    for (const side of [-1, 1]) {
      face(trim, cube, brass, side * 1.93, 4.55, apothem, 0.14, 5.72, 0.32)
    }
    // A row of waxing and waning moons cut precisely at the terminator.
    // Leave the zenith clear for the final projection.
    if (i !== 6) {
      face(trim, tube, gold, 0, 8.06, apothem - 0.45, 0.49, 0.49, 1)
      const terminator = new T.Shape()
      const direction = i < 6 ? 1 : -1
      const phase = cos(i * bay)
      for (let j = 0; j <= 16; j++) {
        const angle = (j * PI) / 16
        const x = direction * 0.405 * sin(angle),
          y = -0.405 * cos(angle)
        if (!j) terminator.moveTo(x, y)
        else terminator.lineTo(x, y)
      }
      for (let j = 15; j > 0; j--) {
        const angle = (j * PI) / 16
        terminator.lineTo(direction * 0.405 * sin(angle) * phase, -0.405 * cos(angle))
      }
      face(lit, new T.ShapeGeometry(terminator), gold, 0, 8.06, apothem - 0.45, 1, 1, 1)
    }
    for (const side of [-1, 1]) {
      face(trim, cube, brass, 1.62 * side, 8.06, apothem - 0.45, 1.98, 0.047, 0.053)
      face(trim, cube, brass, 0, 0.38, apothem + side * 0.45, span, 0.095, 0.056)
      face(trim, cube, brass, 0, 1.39, apothem + side * 0.45, span, 0.06, 0.056)
      for (let j = -3; j <= 3; j++)
        face(trim, faceted, brassShadow, j * 0.82, 0.87, apothem + side * 0.45, 0.14, 0.32, 0.08)
    }
    for (let j = 0; j < 8; j++) {
      const u = span * ((j + 0.5) / 8 - 0.5)
      block(
        apothem * sin(a) + u * cos(a),
        apothem * cos(a) - u * sin(a),
        (Math.abs(cos(a)) * span) / 8 + Math.abs(sin(a)) * 0.88,
        (Math.abs(sin(a)) * span) / 8 + Math.abs(cos(a)) * 0.88,
        0,
        ridge,
      )
    }
  }

  const metallic = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.39,
    metalness: 0.26,
    side: T.DoubleSide,
    emissive: 0x180e0b,
  })
  const stone = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    side: T.DoubleSide,
    map: texture ?? null,
  })
  if (texture)
    stone.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
   #include <uv_vertex>
   vMapUv = vec2(position.x+.68*position.z,position.y+.24*position.x)*.17;`,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   vec3 grain=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb*=.46+.54*grain.r+.31*grain.g;`,
      )
    }
  draw('Meridian dome', shell, stone)
  const windows = draw(
    'The winter sky',
    glass,
    new T.MeshBasicMaterial({ side: T.DoubleSide, map: chart(low, true), vertexColors: true }),
  )
  const floor = new T.Mesh(
    new T.CircleGeometry(11.98, 72),
    new T.MeshBasicMaterial({ map: chart(low, false), color: 0xbdb5bc }),
  )
  floor.name = 'Compass mosaic'
  floor.rotation.x = -PI / 2
  floor.position.y = 0.035
  group.add(floor)
  // Brass reading stands either side of the instrument. The lesser dials
  // mirror the angle of the great wheel and carry raised hour divisions.
  const reader = new T.CylinderGeometry(1, 1, 1, low ? 18 : 28)
  for (const side of [-1, 1]) {
    const x = 5.18 * side,
      z = -2.65
    block(x, z, 1.9, 1.86, 0, 1.64)
    add(trim, drum, slate, x, 0.36, z, 0.61, 0.74, 0.61)
    add(trim, drum, brass, x, 0.11, z, 0.93, 0.22, 0.93)
    add(trim, drum, brass, x, 0.8, z, 0.73, 0.18, 0.73)
    add(trim, reader, brassShadow, x, 1.08, z, 1.04, 0.32, 1.04, 0, 0.4)
    add(trim, reader, slate, x, 1.22, z + 0.064, 0.93, 0.14, 0.93, 0, 0.4)
    const ticks = low ? 12 : 24
    for (let j = 0; j < ticks; j++) {
      const a = (j * tau) / ticks
      const u = 0.782 * cos(a)
      add(
        lit,
        faceted,
        j % 2 ? gold : ice,
        x + 0.782 * sin(a),
        1.3 - u * sin(0.4),
        z + 0.1 + u * cos(0.4),
        0.037,
        0.04,
        j % 2 ? 0.087 : 0.132,
        0,
        0.4,
      )
    }
    add(trim, faceted, gold, x, 1.36, z + 0.1, 0.13, 0.071, 0.64, side * 0.49, 0.4)
    // Gate lamps are visible through the entrance from both sides.
    for (const row of [8.35, 14.4]) {
      const u = side * 3.46
      block(u, row, 1.04, 1.02, 0, 2.53)
      add(trim, drum, slate, u, 0.62, row, 0.39, 1.27, 0.39)
      for (const y of [0.13, 1.27, 2.17]) add(trim, drum, brass, u, y, row, 0.57, 0.22, 0.57)
      add(lit, drum, gold, u, 1.72, row, 0.36, 0.78, 0.36)
      add(trim, faceted, brassShadow, u, 2.22, row, 0.71, 0.41, 0.71)
      for (let i = 0; i < 4; i++)
        add(
          trim,
          drum,
          brass,
          u + 0.29 * (i % 2 ? -1 : 1),
          1.7,
          row + 0.29 * (i < 2 ? -1 : 1),
          0.06,
          0.82,
          0.06,
        )
    }
  }

  const pedestal = new T.LatheGeometry(
    [
      [1.31, 0],
      [1.31, 0.17],
      [1.1, 0.25],
      [1.1, 0.34],
      [0.7, 0.68],
      [0.7, 0.74],
      [0.01, 0.74],
    ].map(([x, y]) => new T.Vector2(x, y)),
    low ? 20 : 36,
  )
  add(trim, pedestal, slate, 0, 0, axis)
  for (const [y, r] of [
    [0.17, 1.31],
    [0.36, 1.13],
    [0.68, 0.72],
  ])
    add(trim, reader, brass, 0, y, axis, r, 0.056, r)
  block(0, axis, 2.62, 2.62, 0, 0.74)
  block(0, axis, 3.36, 1.9, 0.74, 4.16)
  for (const side of [-1, 1]) {
    block(1.74 * side, axis, 0.49, 0.8, 0, 2.7)
    add(trim, drum, brassShadow, 1.72 * side, 1.17, axis, 0.17, 2.34, 0.17)
    add(trim, faceted, brass, 1.72 * side, lensY, axis, 0.28, 0.41, 0.32)
    add(lit, faceted, ice, 1.72 * side, lensY, axis + 0.29, 0.105, 0.202, 0.082)
  }
  add(trim, tube, brass, 0, lensY, axis, 1.63)
  add(trim, tube, gold, 0, lensY, axis, 1.58)
  const nHoles = low ? 32 : 64
  for (let i = 0; i < nHoles; i++) {
    const a = (i * tau) / nHoles
    add(
      trim,
      cube,
      gold,
      1.51 * sin(a),
      lensY + 1.51 * cos(a),
      axis,
      0.037,
      i % 4 ? 0.083 : 0.196,
      0.097,
      0,
      0,
      -a,
    )
  }
  // The moving assembly rotates about its own spindle, not the world origin.
  add(gyre, tube, gold, 0, 0, 0, 1.33, 1.33, 2.44)
  add(gyre, tube, brass, 0, 0, 0, 1.03, 1.03, 1.8, 0, 0.69)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    add(
      gyre,
      faceted,
      gold,
      1.33 * sin(a),
      1.33 * cos(a),
      0,
      0.075,
      i % 2 ? 0.128 : 0.19,
      0.092,
      0,
      0,
      -a,
    )
  }
  const dial = draw('Sidereal wheel', gyre, metallic)
  dial.position.set(0, lensY, axis)
  const pearl = opal(low)
  group.add(pearl)
  const trimMesh = draw('Brass furniture', trim, metallic)
  const wick = draw(
    'Gate lanterns',
    lit,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      color: new T.Color(2.55, 2.09, 1.85),
    }),
  )

  // A sky whale drawn with stars is projected only after the last alignment.
  // The separate paths trace its flank, pectoral fin and descending flukes.
  function stars(path) {
    for (let j = 0; j < path.length; j++) {
      const [x, y] = path[j]
      const r = j % 3 ? 0.055 : 0.091
      add(whale, faceted, j % 3 ? ice : gold, x, y, 0, r, r * 1.75, r)
      if (!j) continue
      const [a, b] = path[j - 1]
      add(
        whale,
        cube,
        ice,
        (a + x) / 2,
        (b + y) / 2,
        0,
        Math.hypot(x - a, y - b),
        0.027,
        0.027,
        0,
        0,
        Math.atan2(y - b, x - a),
      )
    }
  }
  stars([
    [-2.43, 0.03],
    [-2.25, 0.51],
    [-1.14, 0.77],
    [0.07, 0.55],
    [1.05, -0.03],
    [1.94, 0.09],
    [2.01, 0.61],
    [2.62, 1.04],
    [2.56, 0.35],
    [2.34, 0.03],
    [2.94, -0.15],
    [3.22, -0.77],
    [2.44, -0.6],
    [1.82, -0.23],
    [0.19, -0.57],
    [-1.52, -0.55],
    [-2.1, -0.34],
    [-2.43, 0.03],
  ])
  stars([
    [-0.86, -0.19],
    [-0.42, -0.9],
    [0.4, -1.11],
    [0.1, -0.42],
  ])
  stars([[-1.87, 0.16]])
  const constellation = draw(
    'Whale of the meridian',
    whale,
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2, 2.5, 3.8) }),
  )
  constellation.visible = false

  // Sheer, narrow bands of blue light beneath the oculus. Their additive
  // gradient vanishes at the edges and base without a volumetric pass.
  const beams = []
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.91
    add(
      beams,
      pane,
      i % 2 ? 0xffd379 : 0x72cfff,
      x,
      9.61,
      -1.83 + 0.24 * i,
      i % 2 ? 0.86 : 2.32,
      19.7,
      1,
      0,
      0.162,
      0.065,
    )
  }
  const light = draw(
    'Sky rays',
    beams,
    new T.MeshBasicMaterial({
      map: gleam ?? null,
      opacity: 0.115,
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  light.material.forceSinglePass = true
  const close = [trimMesh, wick, floor, dial, pearl, light]
  function update(time, eye, progress = 0, dusk = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 330 : 312) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 98 : 138) ** 2
    for (const mesh of close) mesh.visible = near
    constellation.visible = near && progress >= 2
    if (!near) return
    const power = progress > 0 ? 1 : 0
    dial.rotation.set(
      0.18 + 0.54 * sin(time * 0.54),
      0.29 * cos(time * 0.42),
      time * (power ? 0.39 : 0.09),
    )
    pearl.material.uniforms.beat.value = time * 0.74
    pearl.material.uniforms.charge.value = progress
    windows.material.color.setScalar(0.73 + 0.24 * dusk)
    light.material.opacity = 0.1 + 0.022 * sin(time * 0.67) + power * 0.058
    if (constellation.visible) {
      constellation.position.set(
        -0.35 + 0.46 * sin(time * 0.43),
        5.61 + 0.19 * sin(time * 0.92),
        axis - 2.4,
      )
      constellation.rotation.y = 0.22 * sin(time * 0.38)
    }
  }
  return { group, solids, lintels, update }
}
