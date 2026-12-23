import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { ease, surface } from './valley.js'

const x = -118,
  z = 388
const pi = Math.PI
const enamel = 0x153553,
  brass = 0xc18a42,
  gold = 0xffd484,
  shale = 0x333441
const stones = [
  [3, 0],
  [0, 3],
  [-3, 0],
  [0, -3],
]

// The wandering clock is outside the atlas. Its plates light independently,
// in any order, and remember their state only for this play session.
export function secretOrrery(scene, low) {
  const site = new T.Group()
  site.name = 'Wandering clock'
  site.position.set(x, surface(x, z), z)
  site.visible = false
  scene.add(site)

  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    color: new T.Color(1.7, 1.65, 1.6),
    metalness: 0.17,
    roughness: 0.37,
  })
  const light = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.6, 2.3, 2.1) })
  const parts = []
  const put = (g, color, px = 0, py = 0, pz = 0) =>
    parts.push({ g, color: new T.Color(color), offset: [px, py, pz] })
  function finish(parent, material, name) {
    const mesh = new T.Mesh(assembleStatic(parts), material)
    mesh.name = name
    parent.add(mesh)
    parts.length = 0
    return mesh
  }
  const torus = (r, w) => new T.TorusGeometry(r, w, low ? 4 : 6, low ? 32 : 56).rotateX(pi / 2)
  const sphere = (r) => new T.SphereGeometry(r, low ? 12 : 20, low ? 8 : 14)
  // Short, sunk bases leave the whole circle walkable. The quarter markers
  // and the landing stones line up, so a player can read the puzzle on foot.
  put(new T.CylinderGeometry(1.13, 1.28, 0.5, 16), shale, 0, -0.18)
  put(new T.CylinderGeometry(1.01, 1.09, 0.065, 24), brass, 0, 0.1)
  put(new T.CylinderGeometry(0.96, 0.99, 0.035, 32), enamel, 0, 0.143)
  put(torus(0.68, 0.018), gold, 0, 0.164)
  put(torus(0.21, 0.022), brass, 0, 0.177)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    const ray = new T.OctahedronGeometry(1).scale(0.069, 0.025, i % 2 ? 0.119 : 0.19)
    put(ray.rotateY(a), i % 2 ? brass : gold, 0.42 * Math.sin(a), 0.174, 0.42 * Math.cos(a))
  }
  put(new T.OctahedronGeometry(1).scale(0.166, 0.097, 0.166), 0x11bbd0, 0, 0.17)
  for (let i = 0; i < 48; i++) {
    const a = (i * pi) / 24
    const major = i % 6 === 0
    const hand = new T.BoxGeometry(major ? 0.042 : 0.022, 0.016, major ? 0.17 : 0.073)
    put(hand.rotateY(a), gold, 0.82 * Math.sin(a), 0.164, 0.82 * Math.cos(a))
  }
  const stone = new T.CylinderGeometry(0.58, 0.7, 0.42, 8)
  const inlay = new T.CylinderGeometry(0.46, 0.51, 0.03, 8)
  const rim = new T.CylinderGeometry(0.52, 0.53, 0.024, 8)
  for (const [dx, dz] of stones) {
    put(stone, shale, dx, -0.16, dz)
    put(rim, brass, dx, 0.06, dz)
    put(inlay, enamel, dx, 0.081, dz)
  }
  finish(site, metal, 'Compass and stones')

  // Bake four identical sets of star-shaped enamel lines into one draw.
  // Touching a plate changes only its span of the small RGB buffer.
  const dormant = 0xff8914
  const active = new T.Color(0x00cdff)
  const diamond = new T.OctahedronGeometry(1).scale(0.12, 0.042, 0.35)
  const cross = diamond.clone().rotateY(pi / 2)
  const bead = new T.OctahedronGeometry(0.048)
  for (const [dx, dz] of stones) {
    put(diamond, dormant, dx, 0.108, dz)
    put(cross, dormant, dx, 0.108, dz)
    for (const r of [0.55, 0.63, 0.71]) put(bead, dormant, dx * r, 0.05, dz * r)
    put(bead, dormant, dx * 0.38, 0.087, dz * 0.38)
  }
  const plates = finish(site, light, 'Quarter stars')
  const lights = plates.geometry.attributes.color
  const span = lights.count / stones.length
  let lit = 0,
    dawn
  function activate(i, time) {
    lit |= 1 << i
    for (let j = span * i; j < span * (i + 1); j++) lights.setXYZ(j, active.r, active.g, active.b)
    lights.needsUpdate = true
    if (lit === 15) dawn = time
  }

  const sky = new T.Group()
  site.add(sky)
  const core = sphere(0.25)
  put(core, 0xffb339)
  put(torus(0.32, 0.009).rotateX(0.42), 0xffe1a6)
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4
    put(
      new T.OctahedronGeometry(1).scale(0.025, 0.024, 0.066).rotateY(a),
      0xffd586,
      0.386 * Math.sin(a),
      0,
      0.386 * Math.cos(a),
    )
  }
  const sun = finish(sky, light, 'Sun')
  const tones = sun.geometry.attributes.color
  const fire = new T.Color(0xff500a),
    noon = new T.Color(0xffffac),
    tint = new T.Color()
  for (let i = 0; i < core.attributes.position.count; i++) {
    const t = ease(-0.17, 0.2, core.attributes.position.getY(i))
    tint.lerpColors(fire, noon, t)
    tones.setXYZ(i, tint.r, tint.g, tint.b)
  }
  // Inclination and orbital phase live on different axes. Each orbit,
  // including satellites and planetary rings, costs a single draw call.
  function orbit(radius, inclination, color, size, name) {
    const axis = new T.Group()
    axis.rotation.x = inclination
    sky.add(axis)
    put(torus(radius, 0.018), gold)
    put(sphere(size), color, radius)
    put(new T.OctahedronGeometry(0.043), gold, -radius)
    if (name === 'Tide') {
      put(torus(size * 1.6, 0.008).rotateX(-0.85), brass, radius)
      put(sphere(0.042), 0xffefcc, radius + size * 1.6)
    }
    if (name === 'Crown') {
      const rings = new T.RingGeometry(size * 1.23, size * 1.87, low ? 24 : 48)
      put(rings.rotateX(-1.13), gold, radius)
      put(rings.clone().rotateX(pi), gold, radius)
      put(torus(size * 2.1, 0.009).rotateX(0.44), brass, radius)
    }
    return finish(axis, metal, name)
  }
  const tide = orbit(0.66, 0.41, 0x43cbd3, 0.134, 'Tide')
  const dusk = orbit(0.96, -0.48, 0xf67750, 0.1, 'Dusk')
  const crown = orbit(1.39, 0.65, 0xf2b269, 0.18, 'Crown')

  // A constellation in the shape of a diving swallow. Each line is a
  // thin prism, so small screens don't depend on platform line widths.
  const stars = [
    [0, 0.37],
    [-0.24, 0.14],
    [-0.77, 0.33],
    [-1.34, 0.8],
    [-0.85, -0.02],
    [-0.24, -0.19],
    [0, -0.37],
    [-0.37, -0.78],
    [0, -0.55],
  ]
  for (const sign of [-1, 1]) {
    const path = stars.map(([a, b]) => new T.Vector3(a * sign, b, 0))
    path.forEach((p, i) => {
      if (p.x || sign === 1) {
        const h = i === 0 || i === 3 ? 0.076 : 0.045
        put(
          new T.OctahedronGeometry(h).scale(0.72, 1.44, 0.72),
          i % 2 ? 0xffe596 : 0x85efff,
          p.x,
          p.y,
        )
      }
      if (i) put(new T.TubeGeometry(new T.LineCurve3(path[i - 1], p), 1, 0.009, 4), 0x60cbe9)
    })
  }
  const swallow = finish(site, light, 'Swallow')
  swallow.visible = crown.visible = false

  function update(time, player) {
    const dx = player.x - x,
      dz = player.z - z,
      dy = player.y - site.position.y
    const d2 = dx * dx + dz * dz + dy * dy
    site.visible = d2 < 115 ** 2
    if (!site.visible) return
    // Beyond the approach only the stonework and a single amber spark show.
    const close = d2 < 48 ** 2
    plates.visible = tide.visible = dusk.visible = close
    const open = 1 - ease(5, 25, Math.sqrt(d2))
    sky.position.y = 0.71 + 1.51 * open + 0.96 * (1 - ease(0, 4, dx * dx + dz * dz))
    sky.scale.setScalar(0.55 + 0.45 * open)
    if (!close) {
      crown.visible = swallow.visible = false
      return
    }
    sky.rotation.y = time * 0.23
    sun.rotation.y = time * 0.51
    tide.rotation.y = time * 0.84
    dusk.rotation.y = -time * 0.55
    if (
      dawn === undefined &&
      d2 < 16 &&
      Math.abs(dy) < 0.4 &&
      !player.flying &&
      player.onGround !== false
    ) {
      for (let i = 0; i < stones.length; i++) {
        const [a, b] = stones[i]
        if (!(lit & (1 << i)) && (dx - a) ** 2 + (dz - b) ** 2 < 0.8 ** 2) activate(i, time)
      }
    }
    if (dawn === undefined) return
    crown.visible = swallow.visible = true
    const rise = ease(0, 1.7, time - dawn)
    crown.rotation.y = (time - dawn) * 0.36
    crown.scale.setScalar(0.01 + 0.99 * rise)
    swallow.position.y = sky.position.y + 0.85 + rise + 0.13 * Math.sin(1.7 * time)
    swallow.scale.setScalar(0.01 + 0.99 * rise)
    swallow.rotation.y = Math.atan2(dx, dz)
    swallow.rotation.z = Math.sin(time * 1.3) * 0.13
  }
  return { update }
}
