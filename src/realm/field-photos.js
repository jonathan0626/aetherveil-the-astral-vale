import { Vector3 } from 'three'
import { sanctuaries } from './valley.js'

// Photo mode freezes the scene. Project the animated animal's current body,
// not a fixed marker in the middle of the landmark. Only sample on reframing.
export function framedSubject(camera, subjects, settings, world) {
  const point = new Vector3()
  const ray = new Vector3()
  for (const { site, object } of subjects) {
    if (!settings.places.has(site.id) || !object.visible || !object.parent?.visible) continue
    object.getWorldPosition(point)
    const distance = point.distanceTo(camera.position)
    if (distance < 2 || distance > 32) continue
    ray.subVectors(point, camera.position).normalize()
    point.project(camera)
    if (Math.abs(point.x) > 0.78 || Math.abs(point.y) > 0.68 || Math.abs(point.z) > 1) continue
    let blocked = false
    for (let d = 0.5; d < distance - 0.4; d += 0.45) {
      point.copy(camera.position).addScaledVector(ray, d)
      if (world.blocked(point.x, point.y, point.z, 0)) {
        blocked = true
        break
      }
    }
    if (!blocked) return site
  }
  return null
}

// The exported PNG stays on the device. The journal remembers two IDs only.
export function recordPhoto(s, site) {
  if (!sanctuaries.includes(site) || !s.places.has(site.id) || s.photos?.has(site.id)) return false
  s.photos ??= new Set()
  s.photos.add(site.id)
  return true
}
