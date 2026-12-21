import * as T from 'three'
const tau = Math.PI * 2
function canvasMap(draw) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  g.translate(64, 64)
  draw(g)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function spark(g) {
  const glow = g.createRadialGradient(0, 0, 5, 0, 0, 62)
  glow.addColorStop(0, '#ffffffe6')
  glow.addColorStop(0.3, '#fff2b744')
  glow.addColorStop(1, '#ffb05e00')
  g.fillStyle = glow
  g.fillRect(-64, -64, 128, 128)
  g.fillStyle = '#fff'
  g.beginPath()
  g.moveTo(0, -50)
  for (let i = 0; i < 4; i++) {
    g.quadraticCurveTo(4, -5, 50, 0)
    g.rotate(Math.PI / 2)
  }
  g.fill()
}
export function effects(world, preview) {
  const flat = (color, props = {}) => new T.MeshBasicMaterial({ color, ...props })
  const add = (parent, geo, mat) => {
    const obj = new T.Mesh(geo, mat)
    parent.add(obj)
    return obj
  }
  const paint = canvasMap(spark)
  const hoop = new T.Group()
  const ring = (r, width, color, opacity = 1) =>
    add(
      hoop,
      new T.TorusGeometry(r, width, 10, 90),
      flat(color, { transparent: opacity < 1, opacity, depthWrite: opacity === 1 }),
    )
  ring(1.29, 0.105, 0xc36b18)
  ring(1.29, 0.076, 0xffd024).position.z = 0.067
  ring(1.29, 0.035, 0xfff6ba).position.z = 0.118
  ring(1.54, 0.018, 0xffeda0)
  ring(1.18, 0.026, 0xffd446)
  ring(1.33, 0.21, 0xffd66e, 0.14)
  const gems = new T.Group()
  hoop.add(gems)
  const crystal = new T.OctahedronGeometry(0.12)
  const gemMat = flat(0xfff2a3)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      obj = add(gems, crystal, gemMat)
    obj.position.set(1.55 * Math.sin(a), 1.55 * Math.cos(a), 0)
    obj.scale.y = i % 3 === 0 ? 2 : 1
    obj.rotation.z = -a
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.2, 1.4),
    flat(0x1b173f, {
      map: canvasMap((g) => {
        const v = g.createRadialGradient(0, 0, 9, 0, 0, 64)
        v.addColorStop(0, '#fff')
        v.addColorStop(1, '#fff0')
        g.fillStyle = v
        g.fillRect(-64, -64, 128, 128)
      }),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  world.add(shadow)
  const starShape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.22 : 0.45
    const x = r * Math.sin((i * Math.PI) / 5),
      y = r * Math.cos((i * Math.PI) / 5)
    if (i) starShape.lineTo(x, y)
    else starShape.moveTo(x, y)
  }
  starShape.closePath()
  const starMesh = new T.ExtrudeGeometry(starShape, {
    depth: 0.08,
    bevelSize: 0.03,
    bevelThickness: 0.04,
    bevelSegments: 2,
  })
  const stars = Array.from({ length: 12 }, () => {
    const star = add(
      world,
      starMesh,
      new T.MeshStandardMaterial({ color: 0xffde58, emissive: 0xffa32b, emissiveIntensity: 0.8 }),
    )
    const gleam = new T.Sprite(
      new T.SpriteMaterial({ map: paint, color: 0xfff7cc, depthWrite: false }),
    )
    gleam.scale.setScalar(0.8)
    gleam.position.set(0.08, 0.12, 0.14)
    star.add(gleam)
    return star
  })
  // A fixed particle pool for the guiding lights, broom trail and pickup bursts.
  const make = (parent, count, size) => {
    const geo = new T.BufferGeometry(),
      arr = new Float32Array(count * 3)
    geo.setAttribute('position', new T.BufferAttribute(arr, 3).setUsage(T.DynamicDrawUsage))
    const particles = new T.Points(
      geo,
      new T.PointsMaterial({
        size,
        map: paint,
        depthWrite: false,
        transparent: true,
        color: 0xfff6b9,
        sizeAttenuation: false,
      }),
    )
    particles.frustumCulled = false
    parent.add(particles)
    return {
      at: (i, x, y, z) => geo.attributes.position.setXYZ(i, x, y, z),
      end: (n) => {
        geo.attributes.position.needsUpdate = true
        geo.setDrawRange(0, n)
      },
      particles,
    }
  }
  const path = make(world, 25, 22),
    trail = make(world, 52, 20),
    burst = make(world, 44, 30),
    glitter = make(preview, 40, 25)
  const recent = Array.from({ length: 52 }, () => new T.Vector3())
  const hit = new T.Vector3()
  let age = 10,
    cursor = 0
  return {
    pickup(f) {
      hit.set(f.x, f.y, f.z)
      age = 0
    },
    reset() {
      age = 10
      recent.forEach((v) => v.set(0, -100, 0))
    },
    update(f, camera, t, dt, hero, dpr) {
      const home = !f
      shadow.visible = !home
      glitter.particles.visible = home
      burst.particles.visible = trail.particles.visible = path.particles.visible = !home
      if (home) {
        if (hoop.parent !== preview) preview.add(hoop)
        hoop.visible = true
        hoop.scale.setScalar(1.03)
        hoop.position.set(hero.x + 0.09, hero.y + 0.47, -2)
        hoop.rotation.set(0.02, 0.52, 0.2)
        for (let i = 0; i < 40; i++) {
          const a = i * 2.4 + t * 0.1,
            r = 1.35 + Math.sin(i * 3.4) * 0.34
          glitter.at(
            i,
            hero.x + Math.cos(a) * r * 0.94,
            hero.y + 0.4 + Math.sin(a) * r,
            0.2 + Math.cos(i),
          )
        }
        glitter.end(40)
      } else {
        shadow.position.set(f.x, 0.1, f.z)
        shadow.material.opacity = 0.52 / (1 + 0.25 * f.y)
        const goal = f.target
        if (hoop.parent !== world) world.add(hoop)
        hoop.visible = !!(goal && f.course)
        let n = 0
        if (goal) {
          hoop.position.set(goal.x, goal.y + 0.18, goal.z)
          hoop.quaternion.copy(camera.quaternion)
          hoop.rotateY(0.26)
          hoop.scale.setScalar(1 + 0.03 * Math.sin(t * 3))
          const d = Math.hypot(goal.x - f.x, goal.z - f.z)
          for (let i = 0; i < d - 0.85 && n < 25; i += 0.62) {
            const k = (i + 0.55 + ((t * 1.4) % 0.62)) / d
            if (k > 0.94) break
            path.at(
              n++,
              f.x + (goal.x - f.x) * k,
              f.y + 0.04 + (goal.y - f.y) * k,
              f.z + (goal.z - f.z) * k,
            )
          }
        }
        path.end(n)
        recent[cursor].set(f.x - Math.sin(f.yaw) * 1.15, f.y + 0.15, f.z - Math.cos(f.yaw) * 1.15)
        cursor = (cursor + 1) % recent.length
        n = 0
        if (f.speed > 0.12)
          for (let i = 0; i < (f.boosting ? 48 : 23); i++) {
            const v = recent[(cursor + 51 - i) % recent.length]
            trail.at(
              n++,
              v.x + i * 0.008 * Math.cos(i),
              v.y - 0.013 * i + 0.066 * Math.sin(i * t),
              v.z + i * 0.004 * Math.sin(i),
            )
          }
        trail.particles.material.color.set(f.boosting ? 0x6afff0 : 0xffd156)
        trail.end(n)
        age += dt
        n = 0
        if (age < 0.76) {
          for (let i = 0; i < 44; i++) {
            const a = i * 2.4,
              r = age * ((i % 7) + 2)
            burst.at(
              n++,
              hit.x + r * Math.cos(a),
              hit.y + age * (i % 6) - 4 * age * age,
              hit.z + r * Math.sin(a),
            )
          }
          burst.particles.material.opacity = 1 - age / 0.76
        }
        burst.end(n)
      }
      path.particles.material.size = 18 * dpr
      trail.particles.material.size = 16 * dpr
      burst.particles.material.size = 32 * dpr
      for (let i = 0; i < stars.length; i++) {
        const s = f?.stars[i],
          obj = stars[i]
        obj.visible = !!s && !s.collected
        if (obj.visible) {
          obj.position.set(s.x, s.y + 0.12 * Math.sin(t * 2 + i), s.z)
          obj.quaternion.copy(camera.quaternion)
          obj.rotateY(Math.sin(t * 2 + i) * 0.71)
        }
      }
      gems.rotation.z = t * 0.32
    },
  }
}
