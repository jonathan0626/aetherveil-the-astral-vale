import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng, ease } from './valley.js'

const tau = 2 * Math.PI
const { sin, cos, PI } = Math

// A split geode with a seam of luminous quartz. Each lip curls inward
// while leaving the floor open to visitors arriving from either direction.
function spire(hand, scale) {
  const n = 7
  const g = new T.CylinderGeometry(1, 1, 1, n, 5, true)
  const pos = g.attributes.position
  for (let i = 0; i <= 5; i++) {
    const y = [1, 0.89, 0.7, 0.47, 0.14, 0][i]
    const span = [0.014, 0.54, 0.79, 0.97, 1.21, 1.49][i]
    for (let j = 0; j <= n; j++) {
      const a = ((j + 0.22) * tau) / n
      const r = span * (1 + 0.088 * cos(3 * a + y))
      const x = 1.4 * y * y - 4.71 * y ** 4
      pos.setXYZ(
        i * (n + 1) + j,
        hand * x + cos(a) * r,
        y * scale - 0.26 + 0.11 * r * sin(a),
        r * sin(a) + 0.29 * y,
      )
    }
  }
  const result = g.toNonIndexed()
  result.computeVertexNormals()
  return result
}

// Slightly ruffled umbrella bells. The inside rim is brighter than the
// crown and the alternating gill colours read in profile at walking height.
function bonnet(n) {
  const profile = [
    [0, -0.02],
    [0.63, -0.116],
    [1, -0.168],
    [0.95, -0.03],
    [0.71, 0.31],
    [0.34, 0.48],
    [0, 0.53],
  ]
  const g = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    n,
  )
  const p = g.attributes.position
  const colors = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const k = i % profile.length
    const a = Math.floor(i / profile.length)
    const wave = sin((3 * a * tau) / n)
    p.setY(i, p.getY(i) + wave * 0.067 * profile[k][0])
    const light = [1, a % 2 ? 0.57 : 0.99, 1, 0.68, 0.16, 0.44, 0.86][k]
    colors.fill(light, i * 3, i * 3 + 3)
  }
  g.computeVertexNormals()
  return { g, colors }
}

export function fairyRing(site, low, texture, tex) {
  const group = new T.Group()
  group.name = 'Gloaming bells'
  group.position.set(site.x, site.y, site.z)
  const east = site.x > 0
  const rand = prng(east ? 1545 : 7538)
  const tint = east ? 0xff8770 : 0x5fcef1
  const bud = east ? 0xffcc68 : 0xb39bfd
  const crystal = east ? 0xe25f46 : 0x537cc3
  const moss = east ? 0x506743 : 0x33665e
  const solids = [],
    stone = [],
    velvet = [],
    light = [],
    bells = [],
    caps = [],
    halos = []
  const o = new T.Object3D()
  function add(parts, g, c, x, y, z, w, h = w, d = w, yaw = 0, roll = 0) {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0, yaw, roll, 'YXZ')
    o.updateMatrix()
    parts.push({ g, matrix: o.matrix.clone(), color: new T.Color(c) })
  }
  function block(x, z, r, top, bottom) {
    solids.push({
      x: site.x + x,
      z: site.z + z,
      r,
      top: site.y + top,
      bottom: bottom === undefined ? undefined : site.y + bottom,
    })
  }
  const pebble = new T.IcosahedronGeometry()
  const teardrop = new T.OctahedronGeometry()
  const grass = new T.ConeGeometry(0.12, 1, 4, 1, true)
  const stem = new T.CylinderGeometry(0.074, 0.153, 1, low ? 5 : 7, 1, true)
  const tendril = new T.TubeGeometry(
    new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.18, 0.36, 0.13),
      new T.Vector3(-0.21, 0.78, 0.19),
      new T.Vector3(-0.12, 1, 0.12),
    ]),
    low ? 4 : 7,
    0.028,
    4,
    false,
  )
  const { g: cap, colors } = bonnet(low ? 7 : 11)
  function cluster(x, y, z, scale, accent) {
    const tilt = (rand() - 0.5) * 0.44
    const shade = new T.Color(accent ? bud : tint).lerp(
      new T.Color(crystal),
      0.3 * (1 + sin(7 * x + 3 * z)),
    )
    const r = scale * (0.67 + 0.16 * sin(z + x))
    add(
      bells,
      stem,
      east ? 0xd88d74 : 0x749ba4,
      x,
      y + scale * 0.46,
      z,
      scale,
      scale * 1.14,
      scale,
      0,
      tilt,
    )
    const tx = x - 0.51 * scale * sin(tilt)
    add(caps, cap, shade, tx, y + scale, z, r, r, r, 0, tilt)
    if (scale > 0.6) halos.push(tx, y + scale - 0.04, z)
    for (let i = 0; i < (low ? 3 : 7); i++) {
      const a = i * 2.4
      const d = i % 2 ? 0.36 : 0.58
      const l = r * d
      const px = l * cos(a),
        py = r * (0.61 - 0.44 * d)
      add(
        light,
        teardrop,
        0xfffae8,
        tx + px * cos(tilt) - py * sin(tilt),
        y + scale + py * cos(tilt) + px * sin(tilt),
        z + l * sin(a),
        r * 0.084,
        r * 0.037,
        r * 0.089,
      )
    }
  }
  for (const side of [-1, 1]) {
    const h = side === (east ? 1 : -1) ? 8.75 : 7.05
    const rear = side * -0.56
    const x0 = side * 4.87
    const rock = spire(side, h)
    add(stone, rock, 0x455167, x0, 0, rear, 1)
    add(stone, rock, 0x294155, x0 + side * 2.18, 0, rear - 0.8, 0.87, 0.72, 0.94, side * 0.36)
    add(stone, rock, 0x58647b, x0 + side * 0.77, 0, rear - 1.65, 0.73, 0.68, 0.83, -side * 0.54)
    block(x0, rear, 1.28, h * 0.84)
    block(x0 + 0.75 * side, rear - 1.65, 0.85, h * 0.64)
    block(x0 + 2.1 * side, rear - 0.8, 1.02, h * 0.69)
    block(x0 - side * 1.21, rear, 0.74, h * 0.95, h * 0.74)
    block(x0 - side * 2.46, rear, 0.54, h - 0.1, h * 0.88)
    for (let j = 0; j < 6; j++) {
      const y = h * (0.62 + 0.054 * j)
      const u = (y + 0.26) / h
      const x = x0 + side * (1.4 * u * u - 4.71 * u ** 4)
      add(velvet, pebble, moss, x, y, rear + 0.28, 0.97 - j * 0.08, 0.61, 0.87 - j * 0.042)
      for (let i = 0; i < 3; i++)
        add(
          velvet,
          grass,
          moss,
          x + 0.08 * i,
          y - 0.2,
          rear + 0.62,
          0.85,
          0.66 + i * 0.4,
          0.82,
          j * 0.83,
          PI,
        )
      add(
        light,
        teardrop,
        crystal,
        x,
        y - 0.46,
        rear + 0.82 - j * 0.036,
        0.107,
        0.58 + 0.21 * cos(j * 5),
        0.118,
        0,
        -side * 0.14,
      )
    }
    // Drooping tendrils tie each shard back to its mossy roots.
    for (let j = 0; j < 5; j++) {
      const x = x0 + side * (0.43 - 0.49 * j)
      const y = h * (0.57 + 0.075 * j)
      const u = 0.67 * j + 0.31 * side
      const len = 1.14 + 0.62 * cos(j * 3.7)
      add(velvet, tendril, moss, x, y, 1.02 + rear, 1, len, 1, u, PI)
      const tx = x + 0.12 * (cos(u) + sin(u)),
        tz = 1.02 + rear + 0.12 * (cos(u) - sin(u))
      add(light, teardrop, j % 2 ? bud : tint, tx, y - len, tz, 0.08, 0.17, 0.08)
      add(velvet, teardrop, 0x659c79, tx + 0.073, y - len + 0.27, tz, 0.081, 0.24, 0.23, u, -0.83)
    }
    for (let j = 0; j < 7; j++) {
      const x = side * (4.16 + 0.43 * (j % 3) + 0.57 * cos(j * 4)),
        z = rear - 5.7 + 1.84 * j
      const r = 0.86 + 0.37 * rand()
      add(stone, pebble, 0x465565, x, 0.06, z, 1.24 * r, r * 0.91, r, rand())
      add(velvet, pebble, moss, x, r * 0.64, z, r * 0.97, 0.32 * r, 0.87 * r)
      block(x, z, r * 0.87, r * 0.85)
      if (j % 2 === 0) cluster(x, r * 0.77, z, j === 4 ? 1.85 : 0.67 + 0.38 * rand(), false)
      if (j !== 3) {
        cluster(x - side * 1.04, 0.03, z + 0.57, 0.31 + rand() * 0.43, true)
        cluster(x - side * 1.21, 0.04, z - 0.21, 0.29 + rand() * 0.28, false)
      }
      for (let i = 0; i < (low ? 4 : 9); i++) {
        const a = i * 2.4
        add(
          velvet,
          grass,
          i % 2 ? moss : 0x79996d,
          x + 1.12 * cos(a),
          0.2,
          z + 1.12 * sin(a),
          1,
          0.43 + 0.52 * sin(a * 3) ** 2,
          1,
          -a,
          -0.57,
        )
      }
    }
  }
  function batch(parts, name, material, uv = false) {
    const mesh = new T.Mesh(assembleStatic(parts, uv), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    map: texture ?? null,
  })
  material.color.setScalar(texture ? 1.94 : 1)
  batch(stone, 'Split stone', material, !!texture)
  const leaves = batch(velvet, 'Velvet moss', new T.MeshLambertMaterial({ vertexColors: true }))
  const glow = new T.MeshBasicMaterial({ vertexColors: true })
  const stars = batch(light, 'Glimmering dew', glow)
  const mushrooms = batch(
    [...bells, ...caps],
    'Luminous bells',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
  const c = mushrooms.geometry.attributes.color
  for (let i = bells.length * stem.attributes.position.count; i < c.count; i++) {
    const k = (i - bells.length * stem.attributes.position.count) % cap.attributes.position.count
    const shade = colors[k * 3]
    c.setXYZ(i, c.getX(i) * shade, c.getY(i) * shade, c.getZ(i) * shade)
  }
  // One shared gleam plate softens the lamp-like silhouettes and the swarm.
  if (tex) {
    const haloGeo = new T.BufferGeometry()
    haloGeo.setAttribute('position', new T.Float32BufferAttribute(halos, 3))
    const aura = new T.Points(
      haloGeo,
      new T.PointsMaterial({
        color: tint,
        opacity: 0.57,
        map: tex,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        size: 5.4,
      }),
    )
    aura.name = 'Aureoles'
    group.add(aura)
  }
  const halo = group.getObjectByName('Aureoles')
  const particles = new T.BufferGeometry()
  const dots = new T.BufferAttribute(new Float32Array((low ? 21 : 43) * 3), 3)
  particles.setAttribute('position', dots)
  particles.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 10)
  const swarm = new T.Points(
    particles,
    new T.PointsMaterial({
      color: bud,
      map: tex ?? null,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      size: tex ? 0.38 : 0.072,
    }),
  )
  swarm.name = 'Lantern swarm'
  group.add(swarm)
  let previous
  function update(time, eye) {
    const x = eye.x - site.x,
      z = eye.z - site.z,
      y = (eye.y ?? site.y) - site.y
    const d = x * x + y * y + z * z
    group.visible = d < (group.visible ? 160 : 149) ** 2
    if (!group.visible) return
    swarm.visible = stars.visible = d < 58 ** 2
    if (halo) halo.visible = swarm.visible
    leaves.visible = d < 88 ** 2
    if (!swarm.visible) {
      if (previous !== undefined) mushrooms.material.color.setScalar(1)
      previous = undefined
      return
    }
    if (previous === time) return
    previous = time
    const attraction = 1 - ease(3, 13, Math.sqrt(d))
    const bell = 1.02 + attraction * (0.51 + 0.19 * sin(time * 2.35))
    if (halo) halo.material.opacity = 0.35 + 0.53 * attraction
    mushrooms.material.color.setScalar(bell)
    glow.color.setScalar(bell * 1.53)
    const follow = 0.51 * attraction
    for (let i = 0; i < dots.count; i++) {
      const angle = i * 2.399 + time * (i % 2 ? -0.54 : 0.78)
      const radius = 3.75 + 1.24 * sin(i * 31 + time * 0.67)
      dots.setXYZ(
        i,
        x * follow + cos(angle) * radius * (1 - follow),
        2.75 + 1.25 * sin(i * 5.3 + time * 1.09) + follow * (Math.min(6, y) - 2.75),
        z * follow + sin(angle) * radius * 1.27 * (1 - follow),
      )
    }
    dots.needsUpdate = true
  }
  return { group, solids, update }
}
