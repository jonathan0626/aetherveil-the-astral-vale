import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const gold = 0xf4b966,
  plum = 0x66304c,
  wood = 0x834830,
  dark = 0x39232b,
  teal = 0x19666b,
  cream = 0xffdeac
const { PI, sin, cos } = Math
export function wagonCamp(site, low, texture, tex) {
  const group = new T.Group(),
    solids = [],
    lintels = []
  group.position.set(site.x, site.y, site.z)
  group.name = 'The wandering astronomer'
  const cube = new T.BoxGeometry(),
    drum = new T.CylinderGeometry(1, 1, 1, low ? 10 : 16)
  const hoop = new T.TorusGeometry(0.91, 0.094, low ? 4 : 5, low ? 12 : 18),
    jewel = new T.OctahedronGeometry()
  const random = prng(584),
    v = new T.Object3D()
  const camp = [],
    trim = [],
    glow = [],
    stars = []
  function put(batch, g, c, x, y, z, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    v.position.set(x, y, z)
    v.rotation.set(rx, ry, rz, 'YXZ')
    v.scale.set(w, h, d)
    v.updateMatrix()
    batch.push({ g, matrix: v.matrix.clone(), color: new T.Color(c) })
  }
  const block = (batch, c, ...args) => put(batch, cube, c, ...args)
  function solid(x, z, r, h) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + h })
  }
  function lintel(x, z, w, d, bottom, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w, d, bottom: site.y + bottom, top: site.y + top })
  }
  function light(x, y, z) {
    put(glow, drum, 0xffb957, x, y, z, 0.16, 0.47, 0.16)
    for (const a of [-1, 1]) put(trim, drum, gold, x, y + 0.24 * a, z, 0.198, 0.082, 0.198)
    if (y > 2) block(trim, dark, x, y + 0.4, z, 0.05, 0.29, 0.046)
    for (const s of [-1, 1]) block(trim, dark, x + 0.11 * s, y, z + 0.132, 0.028, 0.49, 0.025)
  }
  // Curved roof, rolled hems and the bronze bands of a wheeled reading room.
  const roof = new T.CylinderGeometry(2.02, 2.02, 7.52, 18, 1, false, 0, PI)
  put(camp, roof, plum, -4.91, 3.82, -9, 0.61, 1, 1, 0, 0, PI / 2)
  for (const x of [-8.51, -7, -5.02, -3, -1.34]) {
    const rib = new T.TorusGeometry(2.04, 0.049, 4, low ? 10 : 16, PI)
    put(trim, rib, gold, x, 3.82, -9, 1, 0.61, 1, 0, PI / 2)
  }
  block(camp, teal, -4.92, 2.44, -9, 6.89, 2.97, 3.28)
  lintel(-4.92, -9, 6.96, 3.41, 0.01, 4.76)
  for (const a of [-1, 1]) {
    const z = -9 + 1.72 * a
    for (const y of [1.07, 1.49, 3.6, 3.81]) {
      block(camp, y > 3 ? gold : wood, -4.91, y, z, 7.26, 0.137, 0.25)
    }
    for (const x of [-8.3, -6.08, -3.9, -1.56]) block(trim, wood, x, 2.52, z, 0.176, 2.88, 0.21)
    for (const x of [-7.19, -2.79]) {
      put(camp, drum, dark, x, 2.61, z, 0.84, 0.26, 0.84, PI / 2)
      put(glow, drum, 0xffbb70, x, 2.61, z + 0.148 * a, 0.683, 0.06, 0.683, PI / 2)
      put(trim, hoop, gold, x, 2.61, z + 0.177 * a, 0.74)
      for (const angle of [0, PI / 3, -PI / 3])
        block(trim, wood, x, 2.61, z + 0.215 * a, 0.05, 1.35, 0.06, 0, 0, angle)
      put(trim, hoop, gold, x, 1.0, z, 0.982)
      put(camp, hoop, dark, x, 1.0, z, 1.085)
      for (let j = 0; j < 7; j++) block(trim, wood, x, 1, z, 0.077, 1.88, 0.131, 0, 0, (j * PI) / 7)
      put(trim, drum, gold, x, 1, z, 0.235, 0.492, 0.235, PI / 2)
      solid(x, z, 0.236, 1.85)
    }
  }
  block(trim, dark, -5, 2.36, -7.2, 1.64, 2.4, 0.11)
  for (let j = -2; j <= 2; j++) block(trim, wood, -5 + j * 0.28, 2.3, -7.12, 0.26, 2.21, 0.073)
  put(trim, jewel, gold, -5, 2.78, -7.03, 0.38, 0.53, 0.07)
  put(trim, jewel, teal, -5, 2.78, -6.97, 0.27, 0.39, 0.06)
  for (let j = 0; j < 4; j++) {
    block(camp, wood, -5, 0.16 + 0.3 * j, -5.64 - 0.38 * j, 1.78, 0.34, 0.404)
    lintel(-5, -5.64 - 0.38 * j, 1.78, 0.404, 0, 0.33 + 0.3 * j)
  }
  // A scalloped reading canopy and laundry drying behind the caravan.
  for (let j = 0; j < 9; j++) {
    const x = -7.46 + j * 0.614,
      c = j % 2 ? 0x9d3935 : cream
    put(camp, cube, c, x, 3.44, -5.68, 0.62, 0.071, 3.16, 0.25)
    block(trim, c, x, 2.966, -4.17, 0.617, 0.245, 0.06)
    put(trim, drum, c, x, 2.88, -4.17, 0.306, 0.082, 0.201, PI / 2)
  }
  lintel(-5, -5.66, 5.52, 3.06, 2.97, 3.8)
  for (const x of [-7.46, -2.54]) {
    block(camp, wood, x, 1.53, -4.6, 0.12, 3.2, 0.12)
    solid(x, -4.6, 0.092, 3.15)
    put(trim, drum, gold, x, 0.07, -4.6, 0.147, 0.155, 0.147)
    light(x, 2.49, -4.16)
  }
  for (const x of [1, 8]) {
    block(camp, wood, x, 1.75, -12, 0.13, 3.57, 0.13)
    solid(x, -12, 0.102, 3.57)
  }
  block(trim, dark, 4.5, 3.13, -12, 7, 0.05, 0.05)
  for (let i = 0; i < 6; i++) {
    const h = 0.65 + random() * 0.87
    const xx = 1.72 + i * 1.09
    put(
      trim,
      cube,
      [plum, cream, teal, 0xa44236][i % 4],
      xx,
      3.13 - h * 0.5,
      -11.94,
      0.73,
      h,
      0.055,
      0.08,
    )
    for (const dir of [-1, 1]) block(trim, gold, xx + dir * 0.24, 3.14, -11.83, 0.041, 0.143, 0.068)
    if (i % 2 === 0) put(trim, jewel, gold, xx, 3.13 - h * 0.5, -11.86, 0.186, 0.31, 0.053)
    block(trim, gold, xx, 3.26 - h, -11.92, 0.681, 0.027, 0.042)
  }
  // An indigo runner woven with compass diamonds and gilt borders.
  block(trim, 0x383653, 5.09, 0.001, -5.82, 6.16, 0.014, 3.44)
  for (const s of [-1, 1]) {
    block(trim, 0xb96b3f, 5.09, 0.011, -5.82 + s * 1.58, 6.11, 0.006, 0.21)
    block(trim, gold, 5.09, 0.016, -5.82 + s * 1.58, 6.11, 0.005, 0.039)
    for (let j = 0; j < 11; j++) {
      block(trim, cream, 5.09 + s * 3.13, 0.016, -7.35 + 0.3 * j, 0.19, 0.015, 0.042)
      put(trim, jewel, 0xcd8769, 2.46 + j * 0.53, 0.013, -5.82 + s * 1.24, 0.196, 0.009, 0.159)
    }
  }
  for (let i = 0; i < 3; i++)
    put(
      trim,
      hoop,
      [gold, 0x837079, cream][i],
      3.42,
      0.013,
      -6.22,
      0.83 + i * 0.09,
      0.83 + i * 0.09,
      0.047,
      PI / 2,
    )
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    put(
      trim,
      jewel,
      cream,
      3.42 + 0.34 * sin(a),
      0.018,
      -6.22 + 0.34 * cos(a),
      0.089,
      0.018,
      0.313,
      0,
      a,
    )
  }
  // Telescope, leather-bound star atlases and a map desk.
  const aim = Math.PI * 0.23
  for (const [d, r, len, c] of [
    [0, 0.22, 2.63, wood],
    [0.48, 0.275, 1.38, gold],
    [1.09, 0.326, 0.72, teal],
    [1.47, 0.365, 0.12, gold],
    [-1.34, 0.129, 0.36, gold],
    [-1.57, 0.153, 0.099, dark],
  ]) {
    put(
      camp,
      drum,
      c,
      3.42 + d * cos(aim),
      2.26 + d * sin(aim),
      -6.22,
      r,
      len,
      r,
      0,
      0,
      aim - PI / 2,
    )
  }
  for (const d of [-1.18, -0.96, 0.02, 0.79, 1.02, 1.25]) {
    const r = d < 0 ? 0.241 : d < 0.79 ? 0.313 : 0.349
    put(
      trim,
      drum,
      d < 0 ? gold : dark,
      3.42 + d * cos(aim),
      2.26 + d * sin(aim),
      -6.22,
      r,
      0.061,
      r,
      0,
      0,
      aim - PI / 2,
    )
  }
  put(
    glow,
    drum,
    0x5bb7da,
    3.42 + 1.53 * cos(aim),
    2.26 + 1.53 * sin(aim),
    -6.22,
    0.306,
    0.02,
    0.306,
    0,
    0,
    aim - PI / 2,
  )
  for (let j = 0; j < 3; j++) {
    const a = (j * PI * 2) / 3
    put(
      trim,
      cube,
      wood,
      3.42 + sin(a) * 0.36,
      1,
      -6.22 + cos(a) * 0.36,
      0.129,
      2.21,
      0.129,
      -0.32,
      a,
    )
  }
  put(camp, drum, gold, 3.42, 2.08, -6.22, 0.269, 0.35, 0.269)
  solid(3.42, -6.22, 0.43, 2.53)
  block(camp, wood, 6.48, 1, -5.27, 2.66, 0.14, 1.32)
  for (const d of [-1, 1]) block(trim, dark, 6.48 + d * 0.97, 0.48, -5.27, 0.18, 1.01, 1.16)
  lintel(6.48, -5.27, 2.68, 1.37, 0, 1.11)
  block(trim, cream, 6.38, 1.088, -5.24, 1.31, 0.029, 0.82, 0, 0.18)
  for (let j = 0; j < 4; j++) {
    const color = [teal, plum, dark, wood][j]
    for (const a of [-1, 1])
      block(trim, color, 7.4, 1.16 + j * 0.195 + 0.071 * a, -5.27, 0.61, 0.039, 0.858, 0, 0.123 * j)
    block(trim, cream, 7.4, 1.16 + j * 0.195, -5.27, 0.56, 0.117, 0.819, 0, 0.123 * j)
  }
  light(5.54, 1.38, -5.27)
  for (let s = 0; s < 2; s++)
    put(trim, hoop, teal, 6.41, 1.111, -5.24, 0.27 + s * 0.078, 0.27 + s * 0.078, 0.018, PI / 2)
  for (let j = 0; j < 7; j++)
    put(
      trim,
      jewel,
      plum,
      6.41 + 0.212 * sin(j * 2),
      1.113,
      -5.24 + 0.206 * cos(j * 2),
      0.032,
      0.014,
      0.038,
    )
  for (const s of [-1, 1])
    put(
      trim,
      drum,
      cream,
      6.38 + s * 0.597,
      1.138,
      -5.24 - s * 0.106,
      0.064,
      0.861,
      0.064,
      PI / 2,
      0.18,
    )
  for (let j = 0; j < 3; j++) {
    const x = -8.58 - j * 0.72,
      z = -5.71 - j * 0.46
    put(trim, drum, wood, x, 0.48, z, 0.538, 1, 0.538)
    for (const h of [0.13, 0.83]) put(trim, drum, dark, x, h, z, 0.56, 0.076, 0.56)
    solid(x, z, 0.53, 1.02)
  }
  // Folded camping stool and a satchel under the desk.
  block(camp, wood, 6.58, 0.53, -4.12, 0.91, 0.13, 0.67)
  for (const dir of [-1, 1])
    block(trim, dark, 6.58, 0.26, -4.12, 0.091, 0.81, 0.601, 0, 0, dir * 0.92)
  lintel(6.58, -4.12, 0.94, 0.69, 0, 0.59)
  block(trim, 0x964427, 7.06, 0.32, -5.17, 0.63, 0.51, 0.57)
  block(trim, 0x612d1e, 7.06, 0.55, -5.01, 0.66, 0.18, 0.326)
  put(trim, jewel, gold, 7.06, 0.423, -4.879, 0.097, 0.13, 0.045)
  // The astronomer's cat has claimed the spare cushion. Its eyes share
  // the lantern batch so the silhouette remains legible at twilight.
  const puff = new T.IcosahedronGeometry(1, low ? 0 : 1)
  block(trim, wood, -1.66, 0.26, -5.47, 1.34, 0.56, 0.92)
  for (const s of [-1, 1]) {
    block(trim, gold, -1.66 + s * 0.48, 0.279, -5.47, 0.066, 0.583, 0.953)
    put(trim, jewel, teal, -1.66 + s * 0.25, 0.3, -5, 0.103, 0.19, 0.04)
  }
  put(trim, puff, plum, -1.66, 0.58, -5.47, 0.72, 0.17, 0.56)
  put(trim, puff, dark, -1.66, 0.84, -5.48, 0.52, 0.267, 0.338)
  put(trim, puff, 0xa76138, -1.48, 0.786, -5.32, 0.221, 0.184, 0.19)
  put(trim, puff, dark, -1.43, 1.131, -5.4, 0.283, 0.249, 0.229)
  for (const s of [-1, 1]) {
    put(trim, jewel, dark, -1.43 + s * 0.19, 1.301, -5.4, 0.102, 0.191, 0.086, 0, 0, -s * 0.29)
    put(glow, jewel, 0x8defbd, -1.43 + s * 0.111, 1.14, -5.186, 0.043, 0.037, 0.029)
    put(trim, jewel, cream, -1.45 + s * 0.116, 0.726, -5.16, 0.076, 0.056, 0.063)
  }
  const tail = new T.TorusGeometry(0.21, 0.054, 4, 10, PI * 1.46)
  put(trim, tail, dark, -2.122, 1.04, -5.52, 1, 1, 1, 0, 0, -1.44)
  lintel(-1.66, -5.47, 1.34, 0.92, 0, 1.15)
  // Fire and the miniature constellation that gathers as the visitor approaches.
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    put(
      camp,
      cube,
      i % 2 ? 0x76605b : 0x625353,
      0.88 * sin(a),
      0.14,
      -7.61 + 0.88 * cos(a),
      0.439,
      0.32 + random() * 0.14,
      0.34,
      0,
      a,
    )
  }
  for (let j = 0; j < 4; j++)
    block(trim, dark, 0, 0.195 + j * 0.058, -7.61, 1.51, 0.204, 0.21, 0, j * 1.26)
  for (let j = 0; j < 11; j++) {
    const h = 0.33 + 0.68 * random()
    put(
      glow,
      jewel,
      j % 2 ? 0xff7a22 : 0xffc536,
      random() - 0.5,
      0.38 + h * 0.45,
      -8.1 + random(),
      0.24,
      h,
      0.2,
      0,
      0,
      random() - 0.5,
    )
  }
  solid(0, -7.61, 1.03, 0.48)
  for (let j = 0; j < 5; j++) {
    const a = PI * j * 0.4,
      x = cos(a) * 1.46,
      z = sin(a) * 1.46,
      y = 0.76 * sin(3 * a)
    put(stars, jewel, 0xffc95d, x, y, z, 0.166, 0.37, 0.166)
    put(stars, jewel, cream, x, y, z, 0.32, 0.113, 0.15)
    put(stars, hoop, 0x53dbf5, x, y, z, 0.29, 0.09, 0.19, 0.36, a)
  }
  const m = new T.MeshStandardMaterial({
    map: texture ?? null,
    vertexColors: true,
    roughness: 0.73,
  })
  const polished = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.53,
    metalness: 0.16,
  })
  const lamp = new T.MeshBasicMaterial({ color: new T.Color(2.42, 1.82, 1.28), vertexColors: true })
  function batch(parts, finish, name) {
    const obj = new T.Mesh(assembleStatic(parts, finish === m), finish)
    obj.name = name
    group.add(obj)
    return obj
  }
  batch(camp, m, 'Caravan')
  const dress = batch(trim, polished, 'Journal and luggage')
  batch(glow, lamp, 'Hearth')
  const celestial = new T.MeshBasicMaterial({ vertexColors: true })
  const sprites = batch(stars, celestial, 'Wandering lights')
  const halo = new T.Mesh(
    new T.PlaneGeometry(5.2, 5.2).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: { strength: { value: 1 } },
      vertexShader:
        'varying vec2 spot;void main(){ spot=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying vec2 spot; uniform float strength;void main(){float light=max(0.,1.-length(spot)); gl_FragColor=vec4(1.,.27,.022,light*light*strength);}',
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  halo.position.set(0, 0.026, -7.61)
  group.add(halo)
  const geo = new T.BufferGeometry()
  const points = []
  for (let i = 0; i < (low ? 53 : 116); i++)
    points.push(random() - 0.5, random() * 4, random() - 0.5)
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const sparks = new T.Points(
    geo,
    new T.PointsMaterial({
      map: tex ?? null,
      size: tex ? 0.26 : 0.059,
      color: 0xffaa32,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  group.add(sparks)
  let last = -1
  function update(time, eye, dusk = 1) {
    const d = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d < (group.visible ? 210 : 194) ** 2
    if (!group.visible) return
    dress.visible = d < (low ? 65 : 95) ** 2
    halo.visible = dress.visible
    halo.material.uniforms.strength.value = (0.69 + 0.41 * dusk) * (0.89 + 0.11 * sin(time * 11.76))
    sparks.visible = d < 54 ** 2
    const magic = 1 - T.MathUtils.smoothstep(d + ((eye.y ?? site.y) - site.y) ** 2, 8 ** 2, 24 ** 2)
    sprites.visible = magic > 0
    if (sprites.visible) {
      sprites.scale.setScalar(magic * (0.61 + 0.39 * dusk))
      celestial.color.setRGB(1.11 + 2.8 * dusk, 0.95 + 2.55 * dusk, 0.83 + 2.27 * dusk)
      sprites.rotation.y = time * 0.58
      sprites.position.set(0, 2.51 + 0.21 * sin(2.3 * time), -7.61)
      sprites.rotation.z = 0.22 * sin(time * 0.79)
    }
    if (sparks.visible && time !== last) {
      const delta = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last))
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + delta * (1.4 + 0.3 * sin(i))) % 4)
      p.needsUpdate = true
      sparks.position.set(0, 0.53, -7.61)
      sparks.rotation.y = time * 0.51
    }
    lamp.color.r = 2.36 + 0.21 * sin(time * 12)
    last = time
  }
  update(0, site)
  return { group, solids, lintels, update }
}
