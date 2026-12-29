import * as T from 'three'
import { addFinishes, keeperMaterial } from './keeper-art.js'
import { assembleStatic } from './static-batch.js'

// Each piece is authored in rest space and assigned to one joint. The folded
// letter, flowers and moving parts of the outfits share the character draw.
export function townAtelier(low) {
  const ball = new T.SphereGeometry(1, low ? 12 : 20, low ? 8 : 12)
  const oval = new T.SphereGeometry(1, low ? 8 : 12, low ? 5 : 8)
  const button = new T.SphereGeometry(1, low ? 6 : 8, low ? 4 : 5)
  const diamond = new T.OctahedronGeometry()
  const cube = new T.BoxGeometry()
  const hoop = new T.TorusGeometry(1, 0.09, low ? 4 : 6, low ? 12 : 20)
  const spool = new T.Object3D()
  const material = keeperMaterial()
  // The wick and glass are self-lit even under the inn's eaves. No point
  // light or additional transparent pass follows the carrier.
  const finish = material.onBeforeCompile
  material.customProgramCacheKey = () => 'town-outfits'
  material.onBeforeCompile = (shader, renderer) => {
    finish.call(material, shader, renderer)
    // Each outfit vertex follows exactly one joint. Keep Three's bind-space
    // transforms but avoid three unused bone-texture reads per vertex.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <skinbase_vertex>',
      `#ifdef USE_SKINNING
        mat4 boneMatX = getBoneMatrix(skinIndex.x);
        const mat4 boneMatY = mat4(0.), boneMatZ = mat4(0.), boneMatW = mat4(0.);
       #endif`,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `if(grain.z>7.5) outgoingLight+=diffuseColor.rgb*(1.8+3.0*grain.y);
       #include <opaque_fragment>`,
    )
  }
  const parts = [],
    joints = []
  let current

  function bind(joint) {
    current = joints.indexOf(joint)
    if (current < 0) current = joints.push(joint) - 1
  }
  function place(g, color, finish, x, y, z, w, h, d, roll = 0, pitch = 0, yaw = 0) {
    spool.position.set(x, y, z)
    spool.scale.set(w, h, d)
    spool.rotation.set(pitch, yaw, roll, 'ZXY')
    spool.updateMatrix()
    parts.push({
      g,
      color: new T.Color(color),
      finish,
      matrix: spool.matrix.clone(),
      joint: current,
    })
  }
  function form(color, kind, x, y, z, w, h, d, ...angles) {
    const size = Math.max(w, h, d)
    place(
      size > 0.26 ? ball : size > 0.085 ? oval : button,
      color,
      kind,
      x,
      y,
      z,
      w,
      h,
      d,
      ...angles,
    )
  }
  function box(...args) {
    place(cube, ...args)
  }
  function lens(...args) {
    place(oval, ...args)
  }
  function gem(...args) {
    place(diamond, ...args)
  }
  function ring(...args) {
    place(hoop, ...args)
  }
  function vessel(color, kind, x, y, z, profile, depth = 1) {
    const g = new T.LatheGeometry(
      profile.map(([v, r]) => new T.Vector2(r, v)),
      low ? 12 : 20,
    )
    place(g, color, kind, x, y, z, 1, 1, depth)
  }
  function cord(color, kind, points, r) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const tube = new T.TubeGeometry(curve, (points.length - 1) * (low ? 2 : 3), r, low ? 4 : 6)
    place(tube, color, kind, 0, 0, 0, 1, 1, 1)
  }
  // A continuous skin around the bend keeps a narrow tail connected
  // even at its upward tip. Pip's darker bands follow the same surface.
  function brush(panda) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0, 0.54, -0.184),
      new T.Vector3(-0.08, 0.356, -0.418),
      new T.Vector3(-0.17, 0.338, -0.658),
      new T.Vector3(-0.266, 0.486, -0.805),
      new T.Vector3(-0.286, 0.598, -0.872),
    ])
    const steps = low ? 14 : 28,
      n = low ? 8 : 12
    const g = new T.TubeGeometry(path, steps, 1, n, false)
    const { position, normal } = g.attributes
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const p = path.getPointAt(u)
      const r =
        (panda ? 0.1 + 0.046 * Math.sin(u * Math.PI) : 0.113 - 0.082 * u) *
        Math.sqrt(Math.min(1, (1 - u) * 7))
      for (let j = i * (n + 1); j < (i + 1) * (n + 1); j++)
        position.setXYZ(
          j,
          p.x + r * normal.getX(j),
          p.y + r * normal.getY(j),
          p.z + r * normal.getZ(j),
        )
    }
    g.computeVertexNormals()
    place(g, panda ? 0xf68337 : 0x354675, 4, 0, 0, 0, 1, 1, 1)
    if (panda) parts[parts.length - 1].stripeWidth = ((n + 1) * steps) / 7
  }
  function build(root) {
    const g = addFinishes(assembleStatic(parts, true), parts)
    const indices = new Uint8Array(g.attributes.position.count * 4)
    const weights = new Uint8Array(indices.length)
    let i = 0
    for (const p of parts) {
      const end = i + p.g.attributes.position.count * 4
      if (p.stripeWidth) {
        const colors = g.attributes.color.array
        for (let j = 0; j < p.g.attributes.position.count; j++) {
          if (Math.floor(j / p.stripeWidth) % 2 === 0) continue
          const k = (i / 4 + j) * 3
          colors[k] *= 0.44
          colors[k + 1] *= 0.17
          colors[k + 2] *= 0.48
        }
      }
      for (; i < end; i += 4) {
        indices[i] = p.joint
        weights[i] = 1
      }
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(indices, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    const actor = new T.SkinnedMesh(g, material)
    actor.name = 'Walking resident'
    actor.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.26)
    root.add(actor)
    root.updateMatrixWorld(true)
    actor.bind(new T.Skeleton(joints.slice()))
    parts.length = joints.length = 0
  }
  return { low, bind, form, lens, box, gem, ring, vessel, cord, brush, build }
}
