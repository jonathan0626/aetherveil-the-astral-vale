import * as T from 'three'
import { halo } from './sanctuaries.js'
import { clamp, ease, mix, surface } from './valley.js'

// A moving guide, anchored to the world, not an on-screen arrow. Its trail
// samples past positions so it always points away from the casting hand.
export function guidingLight(scene, texture) {
  const light = halo(texture, 0xffdc85, 2.5, 1)
  const count = 186
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', pos)
  const material = new T.PointsMaterial({
    color: 0xffd988,
    size: 0.32,
    map: texture,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const sparks = new T.Points(geo, material)
  sparks.frustumCulled = false
  scene.add(light, sparks)
  let age = 10,
    origin,
    goal,
    burst,
    span
  light.visible = sparks.visible = false
  function cast(p, site, awaken) {
    const f = Math.sin(p.yaw),
      r = Math.cos(p.yaw)
    age = 0
    origin = { x: p.x + 0.43 * r + f, y: p.y + 1.33, z: p.z + 0.43 * f - r }
    goal = site
    burst = awaken
    span = Math.hypot(site.x - origin.x, site.y - origin.y, site.z - origin.z)
    material.color.set(awaken ? site.hue : 0xffdb7e)
  }
  function dismiss() {
    age = 10
    light.visible = sparks.visible = false
  }
  function update(dt) {
    age += dt
    if (age > 2.75) return dismiss()
    light.visible = sparks.visible = true
    const fade = 1 - ease(1.85, 2.75, age)
    light.material.opacity = material.opacity = fade
    for (let i = 0; i < count; i++) {
      const k = i / count
      const t = clamp((age - k * 1.4) * 0.52, 0, 1)
      const u = burst ? 1 : Math.min(1, 30 / Math.max(span, 1)) * t
      const a = k * 88 + age * 4
      const radius = burst ? Math.sin(t * 2.6) * 4.5 : k * 0.77
      const x = mix(origin.x, goal.x, u) + Math.cos(a) * radius
      const z = mix(origin.z, goal.z, u) + Math.sin(a) * radius
      const y = burst
        ? goal.y + 1 + 6 * t * k
        : Math.max(
            surface(x, z) + 1.3,
            mix(origin.y, goal.y + 2, u) + 1.2 * Math.sin(t * 2.83) + Math.sin(a * 1.8) * radius,
          )
      if (!i) light.position.set(x, y, z)
      pos.setXYZ(i, x, y, z)
    }
    pos.needsUpdate = true
  }
  return { cast, update, dismiss }
}
