import { ascension, gild } from './ascension.js'
import * as T from 'three'
import { drakeMaterial } from './drake-finish.js'

export const vec = ([x, y, z]) => new T.Vector3(x, y, z)
export const metal = 1,
  light = 2,
  lens = 3,
  sail = 4,
  pinion = 5,
  leafVeins = 6,
  scales = 7

// Assemble in model space. Two influences per vertex are enough to
// bend the tail and fold the wing spar without separating its membrane.
function batch() {
  const xyz = [],
    norm = [],
    colour = [],
    surface = [],
    index = [],
    joints = [],
    weights = []
  function add(g, color, finish, bind, uv = g.attributes.uv) {
    const offset = xyz.length / 3
    const tone = new T.Color(color)
    const { position: p, normal: n, color: vertex } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const [a, b = 0, w = 0] = typeof bind === 'function' ? bind(x, y, z) : [bind]
      xyz.push(x, y, z)
      norm.push(n.getX(i), n.getY(i), n.getZ(i))
      if (vertex) colour.push(vertex.getX(i), vertex.getY(i), vertex.getZ(i))
      else colour.push(tone.r, tone.g, tone.b)
      surface.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0, finish)
      joints.push(a, b, 0, 0)
      weights.push(1 - w, w, 0, 0)
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      index.push(offset + (g.index ? g.index.getX(i) : i))
  }
  function finish(root, rig, glow, gaze, web = false) {
    if (!index.length) return
    const g = new T.BufferGeometry()
    for (const [name, values] of Object.entries({
      position: xyz,
      normal: norm,
      color: colour,
      surface,
    }))
      g.setAttribute(name, new T.Float32BufferAttribute(values, 3))
    g.setAttribute('skinIndex', new T.Uint8BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    g.setIndex(index)
    const mesh = new T.SkinnedMesh(g, drakeMaterial(glow, gaze, web))
    mesh.name = web ? 'Starlit sails' : 'Starborn'
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), 1.14)
    root.add(mesh)
    mesh.bind(rig, new T.Matrix4())
  }
  return { add, finish }
}

export function creatureRig(low, name) {
  const root = new T.Group()
  root.name = name
  const boneList = [],
    origins = []
  function bone(name, parent, origin) {
    const j = new T.Bone()
    j.name = name
    j.position.copy(vec(origin))
    if (parent != null) j.position.sub(origins[parent])
    const owner = boneList[parent] || root
    owner.add(j)
    origins.push(vec(origin))
    return boneList.push(j) - 1
  }
  const skin = batch(),
    web = batch()
  function oval(bind, c, center, r, finish = 0, angle = 0, n = 8) {
    const size = low ? n : Math.ceil(1.5 * n)
    const g = new T.SphereGeometry(1, size, Math.ceil(size * 0.66))
    const lensUV = finish === lens ? g.attributes.position.clone() : null
    g.scale(...r)
      .rotateY(angle)
      .translate(...center)
    skin.add(g, c, finish, bind, lensUV || g.attributes.uv)
  }
  function gem(bind, c, p, r, finish = metal) {
    skin.add(new T.OctahedronGeometry(1).scale(...r).translate(...p), c, finish, bind)
  }
  function tube(bind, c, pts, sizes, finish = 0, sides = 5) {
    const steps = (pts.length - 1) * (low ? 2 : 4)
    const path = new T.CatmullRomCurve3(pts.map(vec))
    const g = new T.TubeGeometry(path, steps, 1, low ? sides : sides + 2)
    const p = g.attributes.position,
      n = g.attributes.normal
    for (let i = 0; i <= steps; i++) {
      const center = path.getPointAt(i / steps)
      const s = (i * (sizes.length - 1)) / steps,
        k = Math.min(sizes.length - 2, Math.floor(s))
      const radius = T.MathUtils.lerp(sizes[k], sizes[k + 1], s - k)
      for (let j = 0; j <= g.parameters.radialSegments; j++) {
        const id = i * (g.parameters.radialSegments + 1) + j
        p.setXYZ(
          id,
          center.x + radius * n.getX(id),
          center.y + radius * n.getY(id),
          center.z + radius * n.getZ(id),
        )
      }
    }
    skin.add(g, c, finish, bind)
  }
  const blend = (a, b, v, l, h) => [a, b, T.MathUtils.smoothstep(v, l, h)]

  function bind(pupilAspect = 1, finalForm = null) {
    const animate = finalForm ? ascension(finalForm, low, { bone, skin, boneList }) : null
    // Bind at the origin; the owner is free to reparent and scale the root.
    root.updateMatrixWorld(true)
    const rig = new T.Skeleton(boneList)
    const glow = { value: new T.Color() }

    const gaze = { value: new T.Vector4(0, 0, 0.5, pupilAspect) }
    skin.finish(root, rig, glow, gaze)
    web.finish(root, rig, glow, gaze, true)
    if (finalForm)
      for (const mesh of root.children) {
        if (mesh.isSkinnedMesh) gild(finalForm, mesh.geometry.attributes)
      }

    // Move the two irises together without rotating the lids or their reflections.
    // Hold each glance briefly, and constrict the pupils during a skill flash.
    return function illuminate(tint, intensity, time, lean, burst) {
      animate?.(time, burst)
      glow.value.set(tint).multiplyScalar(intensity)
      const idle = 1 - Math.min(1, Math.abs(lean) + burst)
      const glance = T.MathUtils.clamp(Math.sin(1.67 * time) * 3, -1, 1)
      gaze.value.set(
        0.095 * glance * idle + 0.14 * lean,
        0.041 * Math.cos(2.38 * time) * idle + 0.038 * burst,
        0.546 + 0.024 * Math.sin(2.7 * time) - 0.112 * burst,
        pupilAspect,
      )
    }
  }
  return { root, bone, boneList, skin, web, oval, gem, tube, blend, bind }
}
