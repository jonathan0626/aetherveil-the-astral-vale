import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { hallRoads } from './high-road.js'
import { skylineLights } from './skyline-lights.js'
import { blossom, scope } from './hall-quests.js'
import { halls, surface, ease, prng } from './valley.js'

const tau = Math.PI * 2
// Follow each lane from its fork. The glass shades match the interior,
// so players can navigate without unlocking a destination in the atlas.
function waylights(scene, low, path, site) {
  const body = [],
    glass = []
  const column = new T.CylinderGeometry(1, 1.18, 1, 8)
  const cap = new T.ConeGeometry(1, 1, 8)
  const drop = new T.OctahedronGeometry()
  const transform = new T.Object3D()
  const gold = 0xd4a654,
    slate = 0x333347
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1],
      [x1, z1] = path[i]
    const dx = x1 - x0,
      dz = z1 - z0,
      d = Math.hypot(dx, dz)
    const count = Math.ceil(d / (low ? 30 : 21))
    for (let j = 0; j < count; j++) {
      const t = (j + 0.21) / count
      const side = (i + j) % 2 ? -2.9 : 2.9
      const x = x0 + t * dx + (side * dz) / d,
        z = z0 + t * dz - (side * dx) / d
      if ((x - blossom.x) ** 2 + (z - blossom.z) ** 2 < 3 ** 2) continue
      const floor = surface(x, z)
      function part(list, g, y, r, h, c) {
        transform.position.set(x, floor + y, z)
        transform.scale.set(r, h, r)
        transform.updateMatrix()
        list.push({ g, matrix: transform.matrix.clone(), color: new T.Color(c) })
      }
      const tall = j === 0 ? 1.72 : 1.14
      part(body, column, 0.05, 0.27, 0.55, slate)
      part(body, column, tall / 2, 0.116, tall, slate)
      part(body, column, tall - 0.16, 0.22, 0.12, gold)
      part(glass, column, tall + 0.12, 0.165, 0.42, site.hue)
      part(body, cap, tall + 0.43, 0.32, 0.27, slate)
      part(body, drop, tall + 0.65, 0.084, 0.15, gold)
      if (!low) {
        part(body, column, tall + 0.314, 0.25, 0.05, gold)
        part(glass, column, 0.365, 0.172, 0.037, site.hue)
      }
    }
  }
  const iron = new T.Mesh(
    assembleStatic(body),
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.36, roughness: 0.51 }),
  )
  const bulb = new T.Mesh(assembleStatic(glass), new T.MeshBasicMaterial({ vertexColors: true }))
  scene.add(iron, bulb)
  const center = iron.geometry
  center.computeBoundingSphere()
  const c = center.boundingSphere
  return (eye, dusk) => {
    const d = c.center.distanceToSquared(eye)
    iron.visible = bulb.visible = d < (c.radius + 185) ** 2
    if (bulb.visible) bulb.material.color.setScalar(1.42 + 2.58 * dusk)
  }
}

// Thin petal ribbons turn back towards the light like the folds of blown glass.
function lily(scene, low) {
  const group = new T.Group()
  group.position.set(blossom.x, blossom.y, blossom.z)
  group.name = 'Ember lily'
  scene.add(group)
  const shape = new T.PlaneGeometry(1, 1, 4, low ? 6 : 10)
  const pos = shape.attributes.position
  for (let k = 0; k < pos.count; k++) {
    const u = pos.getX(k),
      v = pos.getY(k) + 0.5
    const width = Math.sin(v * Math.PI) ** 0.7
    pos.setXYZ(
      k,
      u * width * 0.51,
      0.66 * v + 0.16 * Math.sin(5 * v) + u * u * width * 0.38,
      0.09 + 0.72 * v * v,
    )
  }
  shape.computeVertexNormals()
  const parts = [],
    obj = new T.Object3D()
  for (let i = 0; i < 23; i++) {
    const lower = i < 8
    const leaf = i >= 16
    obj.position.y = leaf ? 0.26 : 0.44
    obj.scale.setScalar(leaf ? 1.41 : lower ? 1 : 0.88)
    obj.rotation.set(
      leaf ? 0.38 : lower ? 0.12 : -0.45,
      (i * tau) / (leaf ? 7 : 8) + (lower ? 0 : 0.35),
      0.14 * Math.cos(i * 4),
      'YXZ',
    )
    obj.updateMatrix()
    parts.push({
      g: shape,
      color: new T.Color(leaf ? 0x1f9274 : lower ? 0xe54620 : 0xffad40),
      matrix: obj.matrix.clone(),
    })
  }
  const petals = new T.Mesh(
    assembleStatic(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.32,
      metalness: 0.12,
    }),
  )
  group.add(petals)
  const stem = new T.Mesh(
    new T.CylinderGeometry(0.06, 0.14, 0.6, 8),
    new T.MeshStandardMaterial({ color: 0x27745b }),
  )
  stem.position.y = 0.21
  const ember = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.84, 0.54) }),
  )
  ember.scale.set(0.17, 0.38, 0.17)
  group.add(ember, stem)
  return (time, eye, s) => {
    group.visible = eye.distanceToSquared(group.position) < 92 ** 2
    if (!group.visible) return
    const active = s?.halls?.glassworks === 1 && !s.ember
    ember.visible = active
    ember.position.y = 1.68 + 0.17 * Math.sin(2.7 * time)
    ember.rotation.y = time
    petals.material.color.setScalar(active ? 1.38 + 0.18 * Math.sin(time * 3) : 0.93)
    petals.material.emissive.setRGB(active ? 0.26 : 0.04, active ? 0.04 : 0.01, 0.008)
    petals.scale.y = active ? 1.24 : 0.8
  }
}

// The final constellation is a tiny sailing ship. Lines, stars and wake
// share a local frame, so the bow and the rigging move as one.
function nightShip(scene, low) {
  const hull = [
    [-4, 0],
    [-1, -0.5],
    [2, -0.51],
    [4.45, 0.6],
    [2.6, -1.2],
    [-2.2, -1.24],
    [-4, 0],
  ]
  const rig = [
    [0, -0.46],
    [0, 4.2],
    [1.8, 3.43],
    [3.1, 0.24],
    [0, 0.12],
    [0, 4.2],
    [-2.4, 1.51],
    [-3, 0.12],
    [-0.46, 0.4],
    [0, 4.2],
    [1, 4.52],
    [1.5, 4.23],
  ]
  const paths = [
    hull,
    rig,
    [
      [-4.1, -1.8],
      [-0.62, -1.56],
      [2.5, -1.94],
      [5, -1.5],
    ],
  ]
  const points = [],
    wires = []
  for (const path of paths) {
    let prev
    for (const [x, y] of path) {
      const v = new T.Vector3(x, y, 0.49 * Math.cos(x))
      if (prev) wires.push(prev, v)
      points.push(v)
      prev = v
    }
  }
  const group = new T.Group()
  group.name = 'The far shore'
  const line = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(wires),
    new T.LineBasicMaterial({ color: 0xffdf95, transparent: true, opacity: 0.88 }),
  )
  group.add(line)
  const random = prng(402)
  const star = new T.OctahedronGeometry()
  const gems = points.map((p, i) => {
    const a = i % 3 === 0 ? 0.13 : 0.072
    return { g: star, matrix: new T.Matrix4().makeScale(a, a * 1.45, a).setPosition(p) }
  })
  const guide = new T.Mesh(
    assembleStatic(gems),
    new T.MeshBasicMaterial({ color: new T.Color(2.9, 2.28, 1.12) }),
  )
  group.add(guide)
  const wake = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: low ? 45 : 96 },
        () => new T.Vector3(-4 - random() * 8, (random() - 0.5) * 2.3, -random() * 2),
      ),
    ),
    new T.PointsMaterial({ color: 0x97e3ff, size: 0.087 }),
  )
  group.add(wake)
  scene.add(group)
  return (time, eye, s, dusk) => {
    group.visible =
      !!s?.constellation && dusk > 0.45 && (eye.x - scope.x) ** 2 + (eye.z - scope.z) ** 2 < 84 ** 2
    if (!group.visible) return
    group.position.set(
      scope.x - 4 + Math.sin(0.36 * time) * 1.4,
      scope.y + 10.5 + 0.6 * Math.sin(0.58 * time),
      scope.z - 15,
    )
    group.rotation.set(0.04, 0.32 * Math.sin(0.34 * time), 0.048 * Math.sin(0.58 * time))
    group.scale.setScalar(ease(0.45, 0.93, dusk))
    wake.rotation.x = time * 0.35
  }
}

export function lanternPaths(scene, low) {
  const trails = hallRoads.map((path, i) => waylights(scene, low, path, halls[i]))
  const ridge = skylineLights(scene, low)
  const flower = lily(scene, low)
  const boat = nightShip(scene, low)
  return (time, eye, s, dusk) => {
    for (const path of trails) path(eye, dusk)
    ridge(eye, dusk)
    flower(time, eye, s)
    boat(time, eye, s, dusk)
  }
}
