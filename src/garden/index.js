import * as T from 'three'
import { paintCourt } from './court.js'
import { assembleStatic } from './static-batch.js'
import { gardenSites, parkLamps, parkGate } from './layout.js'
import { buildMoonGrove } from './grove.js'
import { buildGardenMagic } from './magic.js'
import { buildCloister } from './cloister.js'
import { createParkFixtures, paintLampPool } from './fixtures.js'
import { buildCatFountain } from './fountain.js'
import { buildEdges } from './edge.js'
import { ParkStarlight } from './starlight.js'

const noPilot = { x: 1000, z: 1000 }

// One immutable batch per finish. Only animated subjects and translucent
// layers keep their own draw calls. The scene lights belong to the caller.
export function createGarden(scene, { night = false, low = false } = {}) {
  const root = new T.Group(),
    batches = new Map()
  scene.add(root)
  root.name = 'The Celestial Garden / cloister, wisteria and moonstone'
  let placement = null
  const material = (color, roughness = 0.82, extra = {}) =>
    roughness < 0.5 || extra.metalness
      ? new T.MeshStandardMaterial({ color, roughness, ...extra })
      : new T.MeshLambertMaterial({ color, ...extra })
  const matte = new T.MeshLambertMaterial({ vertexColors: true })
  const m = {
    paper: material('#f4e4c7'),
    edge: material('#c1a989'),
    grass: material('#548779'),
    oak: material('#9b6241'),
    oakLight: material('#d6a270'),
    dark: material('#174752', 0.56),
    brass: material('#d6a653', 0.37, {
      metalness: 0.38,
      emissive: '#b77821',
      emissiveIntensity: 0.14,
    }),
    leaf: material('#146667'),
    leaf2: material('#3da69a'),
    leaf3: material('#98cfac'),
    bark: material('#6c4940'),
    cream: material('#f2e9d7'),
    ink: material('#142c39'),
    pink: material('#fe7d88'),
    flower: material('#ffbd4a'),
  }
  const templates = new Map()
  const axis = new T.Vector3(),
    euler = new T.Euler(),
    quaternion = new T.Quaternion(),
    stretch = new T.Vector3()
  function add(g, ma, p, rot, scale) {
    // Keep mapped, luminous and metallic finishes separate. Stonework,
    // ironwork, unlit petals and trim can share one vertex-coloured draw.
    const color =
      ma.isMeshLambertMaterial &&
      !ma.map &&
      ma.emissive.r === 0 &&
      ma.emissive.g === 0 &&
      ma.emissive.b === 0
        ? ma.color
        : null
    const finish = color ? matte : ma
    let parts = batches.get(finish)
    if (!parts) {
      parts = []
      batches.set(finish, parts)
    }
    if (!placement && !scale && !rot) {
      parts.push({ g, offset: p, color })
      return
    }
    axis.fromArray(p)
    rot ? euler.set(...rot) : euler.set(0, 0, 0)
    scale ? stretch.fromArray(scale) : stretch.set(1, 1, 1)
    const matrix = new T.Matrix4().compose(axis, quaternion.setFromEuler(euler), stretch)
    if (placement) matrix.premultiply(placement)
    parts.push({ g, matrix, color })
  }
  function place(p) {
    placement = p
      ? new T.Matrix4().compose(
          new T.Vector3(p.x, 0, p.z),
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), p.face || 0),
          new T.Vector3(1, 1, 1),
        )
      : null
  }
  function box(w, h, d, p, ma = m.oak) {
    const key = [w, h, d].join('/')
    if (!templates.has(key)) templates.set(key, new T.BoxGeometry(w, h, d))
    add(templates.get(key), ma, p)
  }
  function cyl(r, h, p, ma, rt = r) {
    const key = [r, h, rt].join('/')
    if (!templates.has(key)) templates.set(key, new T.CylinderGeometry(rt, r, h, low ? 6 : 9))
    add(templates.get(key), ma, p)
  }
  function tube(points, r, ma, steps = 24) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        Math.ceil(steps * (low ? 0.5 : 0.79)),
        r,
        low ? 3 : 4,
        false,
      ),
      ma,
    )
  }
  function canvas(w, h, paint) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    paint(c.getContext('2d'), w, h)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  const grain = canvas(512, 512, (c) => {
    c.fillStyle = '#fff9ec'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 180; i++) {
      c.strokeStyle = i % 4 ? '#6b50221b' : '#ffffff65'
      c.lineWidth = i % 3 === 0 ? 1.1 : 0.5
      c.beginPath()
      const y = i * 3.1
      for (let x = 0; x <= 512; x += 8) {
        const yy = y + 2.4 * Math.sin(x * 0.012 + i * 0.7) + 0.8 * Math.sin(x * 0.042 + i)
        x ? c.lineTo(x, yy) : c.moveTo(x, yy)
      }
      c.stroke()
    }
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  m.oak.map = grain
  m.oakLight.map = grain
  const resolution = low ? 1024 : 2048
  const groundMap = canvas(resolution, resolution, paintCourt)
  // The floating garden has a dark bevel, a narrow brass reveal and an
  // ivory cap. All three share the existing static hardware materials.
  box(26.2, 0.22, 26.2, [0, -0.495, 0], m.dark)
  box(26.43, 0.063, 26.43, [0, -0.374, 0], m.brass)
  box(26.5, 0.215, 26.5, [0, -0.24, 0], m.dark)
  box(26.56, 0.052, 26.56, [0, -0.136, 0], m.brass)
  box(26.49, 0.085, 26.49, [0, -0.068, 0], m.paper)
  const ground = new T.Mesh(
    new T.PlaneGeometry(26, 26),
    material('#ffffff', 0.98, { map: groundMap }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.018
  ground.receiveShadow = true
  ground.name = 'Star court and winding garden paths'
  root.add(ground)
  const glass = material('#eee0b9', 0.32, { emissive: '#ffcf8e', emissiveIntensity: 0 })
  buildCloister({ add, place, m, glass })
  const grove = buildMoonGrove({ add, box, cyl, tube, place, material, m, glass, low })
  const magic = buildGardenMagic({
    root,
    add,
    place,
    material,
    canvas,
    m,
    glass,
    low,
    lights: grove.lights,
  })
  buildEdges({ add, m, material, glass, low, lights: grove.lights })
  const fixtures = createParkFixtures({ add, m, glass })
  const poolMap = canvas(128, 128, paintLampPool)
  const poolMaterial = new T.MeshBasicMaterial({
    map: poolMap,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  })
  for (const [x, z] of parkLamps) {
    fixtures.lantern(x, z)
  }
  const poolPlane = new T.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2)
  // Trim the southern half of the gate glow at the edge of the island.
  const gateSpan = 3.32,
    gateZ = parkGate.z + 0.41,
    visible = 13 - gateZ + gateSpan / 2
  const gatePool = new T.PlaneGeometry(gateSpan, visible).rotateX(-Math.PI / 2)
  const gateUV = gatePool.attributes.uv
  for (let i = 0; i < gateUV.count; i++)
    gateUV.setY(i, 1 - ((1 - gateUV.getY(i)) * visible) / gateSpan)
  const pools = new T.Mesh(
    assembleStatic(
      [
        ...parkLamps.map(([x, z]) => ({ g: poolPlane, offset: [x, -0.011, z] })),
        ...[-1, 1].map((side) => ({
          g: gatePool,
          offset: [parkGate.x + side * 1.61, -0.011, 13 - visible / 2],
        })),
      ],
      true,
    ),
    poolMaterial,
  )
  pools.name = 'Lantern pools'
  pools.visible = false
  root.add(pools)
  for (const [ma, parts] of batches) {
    const mesh = new T.Mesh(assembleStatic(parts, !!ma.map), ma)
    mesh.userData.gardenStatic = true
    mesh.receiveShadow = mesh.castShadow = !low
    mesh.matrixAutoUpdate = false
    root.add(mesh)
  }
  batches.clear()
  templates.clear()
  const fountain = buildCatFountain(low)
  root.add(fountain.root)
  const stars = new ParkStarlight(root, { groveLights: grove.lights }, low)
  let darkness = 0,
    active = null,
    wave = 0
  function setNight(value) {
    darkness = T.MathUtils.clamp(Number(value), 0, 1)
    magic.setNight(darkness)
    grove.setNight(darkness)
    fountain.setNight(darkness)
    glass.emissiveIntensity = 2.2 * darkness
    pools.visible = darkness > 0
    poolMaterial.opacity = 0.83 * darkness
    stars.uniforms.night.value = darkness
  }
  function update(time, dt, pilot = noPilot) {
    const step = Math.max(0, Math.min(0.1, dt))
    const site = gardenSites.find((s) => Math.hypot(pilot.x - s.x, pilot.z - s.z) <= s.r + 0.6)
    if (site && site !== active) magic.cast(site)
    active = site
    const aboveWater = Math.hypot(pilot.x, pilot.z) < 2.5
    if (aboveWater && !wasAboveWater) wave = 2.1
    wasAboveWater = aboveWater
    if (wave > 0) {
      wave = Math.max(0, wave - step)
      fountain.setWish(2.1 - wave)
    }
    magic.update(step, false)
    fountain.update(step)
    stars.update(step, darkness, pilot)
  }
  let wasAboveWater = false
  setNight(night)
  return { root, ground, update, setNight }
}
