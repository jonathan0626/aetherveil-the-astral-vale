import * as T from 'three'
import { createTrail } from './trail.js'

const tau = Math.PI * 2
const cream = new T.Color(0xfff4ac),
  amber = new T.Color(0xffbe4c),
  mint = new T.Color(0x87fff5)
const solid = () => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })

// Bake the gold bevels and reflected glints into one mesh. The ring is
// always presented to the camera, so no reflection map or light pass is needed.
function metal() {
  const pos = [],
    tint = [],
    index = []
  const paint = new T.Color()
  function vertex(x, y, z, hex, l = 1) {
    paint.setHex(hex).multiplyScalar(l)
    tint.push(paint.r, paint.g, paint.b)
    pos.push(x, y, z)
  }
  function turn(profile) {
    const sides = 88
    for (const [j, [r, z, color]] of profile.entries()) {
      const base = pos.length / 3
      for (let i = 0; i < sides; i++) {
        const a = (i * tau) / sides,
          c = Math.cos(a),
          s = Math.sin(a)
        const shine = 0.84 + 0.16 * s + 0.27 * Math.cos(a * 4 + 0.7) ** 10
        vertex(c * r, s * r, z, color, shine)
        if (j) {
          const k = base + i,
            q = base + ((i + 1) % sides)
          index.push(k - sides, q - sides, k, k, q - sides, q)
        }
      }
    }
  }
  turn([
    [1.17, -0.055, 0xa14f15],
    [1.17, 0.036, 0xfb8c21],
    [1.195, 0.09, 0xffe16b],
    [1.222, 0.114, 0xfffcdb],
    [1.263, 0.13, 0xffb32a],
    [1.288, 0.142, 0xffdc51],
    [1.311, 0.143, 0xfffccc],
    [1.335, 0.12, 0xffffdf],
    [1.367, 0.09, 0xffcc46],
    [1.4, 0.03, 0xec8521],
    [1.4, -0.05, 0xa55424],
  ])
  turn([
    [1.126, 0, 0xffcc64],
    [1.146, 0, 0xffed9a],
  ])
  turn([
    [1.518, 0, 0xf5a947],
    [1.534, 0.008, 0xffffd2],
    [1.549, 0, 0xffcd59],
  ])
  return geometry(pos, tint, index)
}
function geometry(pos, tint, index) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.setIndex(index)
  return g
}

// The twelve jewels orbit together. Their spokes and inlays share one batch.
function jewels() {
  const pos = [],
    tint = [],
    index = []
  const paint = new T.Color()
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      c = Math.cos(a),
      s = Math.sin(a),
      large = i % 3 === 0
    const size = large ? 0.194 : 0.105
    const diamond = (width, height, z, colors) => {
      const base = pos.length / 3
      for (const [j, [u, v, d]] of [
        [0, 0, 0.07],
        [0, height, 0],
        [width, 0, 0],
        [0, -height, 0],
        [-width, 0, 0],
      ].entries()) {
        const r = 1.535 + v
        pos.push(c * r - s * u, s * r + c * u, z + d)
        paint.setHex(colors[j])
        tint.push(paint.r, paint.g, paint.b)
      }
      for (let k = 0; k < 4; k++) index.push(base, base + 1 + k, base + 1 + ((k + 1) % 4))
    }
    diamond(size * 0.7, size, 0.1, [0xffffeb, 0xffe386, 0xde7819, 0xffb029, 0xfff5bc])
    if (large) diamond(0.058, 0.094, 0.178, [0xebfffd, 0x76fff4, 0x128e91, 0x33ddd3, 0x00a9a2])
  }
  return geometry(pos, tint, index)
}

// Twelve double-bevelled collectibles share one geometry and one draw.
function collectibles(world) {
  const pos = [0, 0, 0.16],
    tint = [1, 1, 0.9],
    index = []
  const paint = new T.Color()
  for (const [j, [factor, z, hex]] of [
    [0.8, 0.1, 0xffec73],
    [1, 0.048, 0xffbb20],
    [1, -0.044, 0xc96112],
  ].entries()) {
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 ? 0.235 : 0.48) * factor,
        a = (i * Math.PI) / 5
      pos.push(Math.sin(a) * r, Math.cos(a) * r, z)
      paint.setHex(hex).multiplyScalar(1 + Math.cos(a - 0.8) * 0.3)
      tint.push(paint.r, paint.g, paint.b)
      const k = 1 + j * 10 + i,
        l = 1 + j * 10 + ((i + 1) % 10)
      if (j) index.push(k - 10, l - 10, k, k, l - 10, l)
      else index.push(0, k, l)
    }
  }
  const stars = new T.InstancedMesh(geometry(pos, tint, index), solid(), 12)
  stars.name = 'Star hunt'
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  stars.frustumCulled = false
  world.add(stars)
  const obj = new T.Object3D()
  return function update(f, camera, t, emit) {
    let n = 0
    if (f)
      for (let i = 0; i < f.stars.length; i++) {
        const s = f.stars[i]
        if (s.collected) continue
        obj.position.set(s.x, s.y + 0.115 * Math.sin(t * 2 + i), s.z)
        obj.quaternion.copy(camera.quaternion)
        obj.rotateY(Math.sin(t * 2 + i) * 0.62)
        obj.updateMatrix()
        stars.setMatrixAt(n++, obj.matrix)
        emit(
          s.x - 0.065,
          obj.position.y + 0.19,
          s.z + 0.13,
          26,
          cream,
          0.66 + 0.3 * Math.sin(i + t * 3),
        )
      }
    stars.visible = n > 0
    stars.count = n
    if (n) stars.instanceMatrix.needsUpdate = true
  }
}

// A single pool of point sprites handles guide lights, the flight trail,
// portrait glitter and pickups. CSS sizes are converted to device pixels once.
function stardust() {
  const geo = new T.BufferGeometry()
  const dynamic = (n) =>
    new T.BufferAttribute(new Float32Array(96 * n), n).setUsage(T.DynamicDrawUsage)
  const positions = dynamic(3),
    colors = dynamic(4),
    sizes = dynamic(1)
  geo.setAttribute('position', positions)
  geo.setAttribute('tint', colors)
  geo.setAttribute('diameter', sizes)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ratio: { value: 1 } },
    vertexShader: `
  attribute vec4 tint;
  attribute float diameter;
  uniform float ratio;
  varying vec4 shade;
  void main(){
    shade=tint;
    gl_PointSize=diameter*ratio;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
    fragmentShader: `
  varying vec4 shade;
  void main(){
    vec2 p=abs(gl_PointCoord*2.-1.);
    float r=dot(p,p);
    float rays=max(p.x,p.y)+4.*min(p.x,p.y)+p.x*p.y*6.;
    float star=1.-smoothstep(.55,1.,rays);
    float halo=1.-smoothstep(.0,.9,r);
    gl_FragColor=vec4(shade.rgb,shade.a*min(1.,star+.37*halo*halo));
    #include <colorspace_fragment>
  }`,
  })
  const cloud = new T.Points(geo, material)
  cloud.name = 'Stardust'
  cloud.frustumCulled = false
  cloud.renderOrder = 3
  let n = 0
  return {
    emit(x, y, z, size, color, alpha) {
      positions.setXYZ(n, x, y, z)
      colors.setXYZW(n, color.r, color.g, color.b, alpha)
      sizes.setX(n++, size)
    },
    finish(parent, dpr) {
      if (cloud.parent !== parent) parent.add(cloud)
      cloud.visible = n > 0
      material.uniforms.ratio.value = dpr
      positions.needsUpdate = colors.needsUpdate = sizes.needsUpdate = true
      geo.setDrawRange(0, n)
      n = 0
    },
  }
}
function shadowMesh() {
  const plane = new T.PlaneGeometry(2.2, 1.45, 10, 10)
  const pos = plane.attributes.position,
    tint = []
  for (let i = 0; i < pos.count; i++) {
    const r = pos.getX(i) ** 2 + (1.5 * pos.getY(i)) ** 2
    tint.push(1, 1, 1, Math.max(0, 1 - r) ** 2)
  }
  plane.setAttribute('color', new T.Float32BufferAttribute(tint, 4))
  const shadow = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({
      color: 0x191339,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

export function effects(world, preview) {
  const hoop = new T.Group()
  hoop.name = 'Star gate'
  const gems = new T.Mesh(jewels(), solid())
  hoop.add(new T.Mesh(metal(), solid()), gems)

  const shadow = shadowMesh()
  world.add(shadow)
  const trail = createTrail(world)
  const stars = collectibles(world)
  const dust = stardust()
  const emit = dust.emit
  const hit = new T.Vector3()
  const sparks = [cream, amber, cream, mint]
  let age = 1
  function guide(f, t) {
    const goal = f.target
    if (!goal || f.landed) return
    if (f.course) {
      hoop.position.set(goal.x, goal.y + 0.18, goal.z)
      hoop.scale.setScalar(1 + 0.02 * Math.sin(t * 3))
    }
    const d = Math.hypot(goal.x - f.x, goal.z - f.z)
    const stop = f.course ? 1.38 : 0.51
    const pitch = Math.max(0.66, d / 26)
    for (let i = 0; i < 26; i++) {
      const u = (i + ((t * 2) % 1)) * pitch + 0.57
      if (u > d - stop) break
      const k = u / d
      const intensity = Math.min(1, (d - u - stop) * 1.6, (u - 0.57) * 2)
      emit(
        f.x + (goal.x - f.x) * k,
        f.y + 0.11 + (goal.y - f.y) * k,
        f.z + (goal.z - f.z) * k,
        16 + 5 * intensity,
        cream,
        intensity,
      )
    }
  }
  function burst() {
    if (age >= 0.77) return
    const u = age / 0.77
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4
      const r = (1 - (1 - u) ** 3) * (0.65 + (i % 6) * 0.26)
      const y = age * (1.45 + (i % 4)) - 5.1 * age * age
      emit(
        hit.x + r * Math.cos(a),
        hit.y + y,
        hit.z + r * Math.sin(a),
        (1 - u * 0.7) * (16 + (i % 11)),
        sparks[i % 4],
        1 - u * u,
      )
    }
  }
  return {
    pickup(f) {
      hit.set(f.x, f.y, f.z)
      age = 0
    },
    reset() {
      age = 1
      trail.reset()
    },
    update(f, camera, t, dt, hero, dpr, reduced = false) {
      if (reduced) t = 0
      shadow.visible = !!f
      const parent = f ? world : preview
      if (hoop.parent !== parent) parent.add(hoop)
      hoop.visible = !f || !!(f.course && f.target)
      if (!f) {
        hoop.scale.setScalar(1.03)
        hoop.position.set(hero.x + 0.09, hero.y + 0.47, -2)
        hoop.rotation.set(0.02, 0.52, 0.2)
        for (let i = 0; i < 36; i++) {
          const a = i * 2.4 + t * 0.1,
            r = 1.4 + Math.sin(i * 3.4) * 0.29
          emit(
            hero.x + Math.cos(a) * r * 0.94,
            hero.y + 0.4 + Math.sin(a) * r,
            0.2 + Math.cos(i),
            13 + (i % 12),
            cream,
            0.64 + 0.31 * Math.sin(3 * t + i),
          )
        }
      } else {
        shadow.position.set(f.x, 0.1, f.z)
        shadow.material.opacity = 0.46 / (1 + 0.25 * f.y)
        if (hoop.visible) {
          hoop.quaternion.copy(camera.quaternion)
          hoop.rotateY(0.26)
        }
        guide(f, t)
        trail.update(f, camera, emit, reduced)
        age += dt
        if (!reduced) burst()
      }
      stars(f, camera, t, emit)
      dust.finish(parent, dpr)
      gems.rotation.z = t * 0.28
    },
  }
}
