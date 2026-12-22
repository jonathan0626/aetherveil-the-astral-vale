import * as T from 'three'
import { mix, clamp, surface } from './valley.js'

// Two alternating footfalls on the lake, and ribbons sampled along the
// actual flight path. No objects are added or removed by the frame loop.
export function traces(scene, texture) {
  const ring = new T.RingGeometry(0.963, 1, 64).rotateX(-Math.PI / 2)
  const wakes = Array.from({ length: 5 }, () => {
    const mesh = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        color: 0x87fafb,
        depthWrite: false,
      }),
    )
    mesh.visible = false
    scene.add(mesh)
    return { mesh, age: 2 }
  })
  // A soft elliptical contact patch, separate from the four-point star
  // used for magic. Keep the same texture through jumps and dismounts.
  const pixels = new Uint8Array(48 * 48 * 4)
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const r = ((x - 23.5) ** 2 + (y - 23.5) ** 2) / (24 * 24)
      pixels.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 3], 4 * (y * 48 + x))
    }
  const shade = new T.DataTexture(pixels, 48, 48)
  shade.magFilter = shade.minFilter = T.LinearFilter
  shade.needsUpdate = true
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.41, 1.07).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: shade,
      color: 0x0f1025,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.visible = false
  scene.add(shadow)
  const pulse = new T.Mesh(
    ring,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0x8effe9,
    }),
  )
  scene.add(pulse)
  pulse.visible = false
  let landed = 0
  const history = Array.from({ length: 32 }, () => new T.Vector3())
  const geo = new T.BufferGeometry()
  const count = 156
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const gold = new T.Color(0xffd383),
    aqua = new T.Color(0x7bfffc)
  for (let i = 0; i < count; i++) {
    const u = (i % 52) / 52
    const color = i >= 104 ? gold : aqua
    colors.setXYZ(i, color.r * (1 - u), color.g * (1 - u), color.b * (1 - u))
  }
  geo.setAttribute('position', pos)
  geo.setAttribute('color', colors)
  const dust = new T.Points(
    geo,
    new T.PointsMaterial({
      map: texture,
      vertexColors: true,
      size: 0.155,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  dust.frustumCulled = false
  dust.visible = false
  scene.add(dust)
  // A single burst at contact reuses the trail's point sprite. The taller
  // filaments reach the bottom of the first-person view during touchdown.
  const rays = 28
  const embers = new T.BufferAttribute(new Float32Array(rays * 3), 3)
  const spray = new T.Points(
    new T.BufferGeometry().setAttribute('position', embers),
    new T.PointsMaterial({
      map: texture,
      color: 0xffdc94,
      size: 0.132,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  spray.frustumCulled = false
  spray.visible = false
  scene.add(spray)
  let index = 0,
    step = -1,
    previous = 0,
    trailing = false
  const tail = new T.Vector3()
  const node = new T.Vector3()
  return (p, time, visible, speed, contact = false) => {
    const dt = time - previous
    if (contact) {
      landed = 1
      pulse.position.set(p.x, p.y + 0.064, p.z)
    }
    pulse.visible = spray.visible = landed > 0
    if (pulse.visible) {
      const u = 1 - landed
      pulse.material.opacity = landed * 0.7
      pulse.scale.setScalar(0.26 + 1.5 * u)
      spray.position.copy(pulse.position)
      spray.material.opacity = landed
      for (let i = 0; i < rays; i++) {
        const angle = i * 2.4 + 0.28 * u
        const radius = 0.24 + (1.16 + 0.105 * (i % 7)) * u
        const rise = 0.76 + 0.152 * (i % 5)
        embers.setXYZ(i, radius * Math.cos(angle), 4 * u * landed * rise, radius * Math.sin(angle))
      }
      embers.needsUpdate = true
      landed = Math.max(0, landed - 1.64 * dt)
    }
    const beat = Math.floor(p.stride / Math.PI)
    if (!p.flying && p.onGround && p.y === 0.12 && step !== beat) {
      const item = wakes[index++ % wakes.length]
      item.mesh.position.set(p.x + (beat % 2 ? 0.16 : -0.16), 0.035, p.z)
      item.age = 0
    }
    step = beat
    for (const item of wakes) {
      const { mesh } = item
      item.age += time - previous
      mesh.visible = item.age < 1
      if (mesh.visible) {
        mesh.scale.setScalar(0.15 + item.age * 1.22)
        mesh.material.opacity = 0.67 * (1 - item.age) ** 2
      }
    }
    const ground = p.onGround ? p.y : p.flying || p.landing ? p.y - p.clearance : surface(p.x, p.z)
    shadow.visible = visible && p.y - ground < 7
    if (shadow.visible) {
      const height = clamp((p.y - ground) / 7, 0, 1)
      shadow.position.set(p.x, ground + 0.042, p.z)
      shadow.scale.setScalar(1 + height * 1.45 + (p.flying ? 0.4 : 0))
      shadow.rotation.y = -p.yaw
      shadow.material.opacity = 0.76 * (1 - height)
    }
    tail.set(p.x - 1.02 * Math.sin(p.yaw), p.y + 0.78, p.z + 1.02 * Math.cos(p.yaw))
    previous = time
    if (!visible || !(p.flying || p.landing)) {
      trailing = dust.visible = false
      return
    }
    if (!trailing || speed < 1.5 || history[0].distanceToSquared(tail) > 81) {
      trailing = speed >= 1.5
      for (const v of history) v.copy(tail)
      dust.visible = false
      return
    }
    // Shift the trail by elapsed time to keep its lifetime independent of FPS.
    const shift = clamp(dt * 68, 0, history.length)
    for (let i = history.length - 1; i >= 0; i--) {
      const from = i - shift
      if (from < 0) history[i].lerpVectors(tail, history[0], i / shift)
      else history[i].lerpVectors(history[Math.floor(from)], history[Math.ceil(from)], from % 1)
    }
    dust.visible = true
    dust.material.opacity = clamp(speed / 12, 0, 0.85)
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw)
    for (let i = 0; i < count; i++) {
      const u = (i % 52) / 52
      const at = u * 30
      const angle = u * 9 + time * 4 + Math.floor(i / 52) * 2.094
      const side = Math.cos(angle) * (0.085 + 0.82 * u)
      node.lerpVectors(history[Math.floor(at)], history[Math.ceil(at)], at % 1)
      pos.setXYZ(
        i,
        node.x + side * cos,
        node.y + Math.sin(angle) * (0.08 + 0.4 * u) - mix(0.06, 1.75, u),
        node.z + side * sin,
      )
    }
    pos.needsUpdate = true
  }
}
