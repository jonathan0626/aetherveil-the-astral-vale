import * as T from 'three'
import { halo } from './sanctuaries.js'
import { echoes, range } from './journey.js'
import { spellEffects } from './spell-effects.js'

// Undiscovered chimes give off a few motes. The full tuning fork and
// orbiting filaments only appear while a pulse is active.
export function resonance(engine, quest, settings) {
  const { scene, tex, low } = engine
  const effects = spellEffects(scene, tex, low)
  const metal = new T.MeshStandardMaterial({
    color: 0xffde89,
    metalness: 0.56,
    roughness: 0.25,
    emissive: 0xb77320,
  })
  const glass = new T.MeshStandardMaterial({
    color: 0x76f3ff,
    emissive: 0x49cdff,
    emissiveIntensity: 1.8,
  })
  const crystal = new T.OctahedronGeometry(0.19)
  const hoop = new T.TorusGeometry(0.43, 0.018, 7, 36)
  const bell = new T.CylinderGeometry(0.024, 0.043, 0.56, 8)
  const bodies = echoes.map((s) => {
    const root = new T.Group()
    root.position.set(s.x, s.y + 1.46, s.z)
    const a = halo(tex, 0x67eaff, 2.6)
    const center = new T.Mesh(crystal, glass)
    center.scale.y = 1.84
    const ring = new T.Mesh(hoop, metal)
    ring.scale.y = 1.23
    root.add(a, center, ring)
    for (const side of [-1, 1]) {
      const bar = new T.Mesh(bell, metal)
      bar.position.set(side * 0.27, -0.33, 0)
      bar.scale.y = side > 0 ? 0.93 : 1.15
      root.add(bar)
    }
    scene.add(root)
    return root
  })
  const count = echoes.length * 14
  const points = new T.BufferGeometry()
  const data = new T.BufferAttribute(new Float32Array(count * 3), 3)
  points.setAttribute('position', data)
  const trail = new T.Points(
    points,
    new T.PointsMaterial({
      map: tex,
      size: 0.21,
      color: 0xa4f9ff,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  trail.frustumCulled = false
  scene.add(trail)
  const shimmer = new T.PointLight(0x70edff, 0, 11, 1.65)
  scene.add(shimmer)
  let delay = 0
  return {
    emit(kind, x, y, z, yaw) {
      effects.emit(kind, x, y, z, yaw)
      shimmer.position.set(x, y + 1.2, z)
      shimmer.color.set(kind === 'bloom' ? 0xff75bf : kind === 'collect' ? 0xffd279 : 0x57cfff)
      delay = 1
    },
    update(time, dt, p) {
      delay = Math.max(0, delay - dt * 0.92)
      shimmer.intensity = delay * delay * 18
      effects.update(time, dt, p)
      let n = 0
      echoes.forEach((s, i) => {
        const root = bodies[i]
        root.visible = quest.visible(s)
        if (settings.chimes.has(s.id) || range(p, s) > 30) return
        root.rotation.y = time * 1.42
        root.position.y = s.y + 1.46 + 0.12 * Math.sin(time * 2.8 + i)
        for (let k = 0; k < 14; k++) {
          const angle = time * 0.9 + k * 2.39
          data.setXYZ(
            n++,
            s.x + Math.cos(angle) * 0.66,
            s.y + 0.42 + ((time * 0.5 + k * 0.618) % 1) * 1.68,
            s.z + Math.sin(angle) * 0.66,
          )
        }
      })
      points.setDrawRange(0, n)
      data.needsUpdate = true
    },
  }
}
