import { districts } from './valley.js'

// Use the cast origin. A successful Starstep ends up to 12m away, and
// blocked steps must never count. Travel and activation are independent.
export function districtAt(settings, p) {
  if (p.flying || p.landing || !p.onGround) return null
  return (
    districts.find(
      (site) =>
        settings.places.has(site.id) &&
        !settings.awakened?.has(site.id) &&
        Math.abs(p.y - site.y) < 1.2 &&
        (p.x - site.x) ** 2 + (p.z - site.z) ** 2 <= 14 ** 2,
    ) ?? null
  )
}

export function awaken(settings, site, kind) {
  if (
    !site ||
    !districts.includes(site) ||
    kind !== site.spell ||
    !settings.places.has(site.id) ||
    settings.awakened?.has(site.id)
  )
    return null
  const complete = districts.every((other) => other === site || settings.awakened?.has(other.id))
  if (complete && settings.progress.shard > 9996) return { full: true }
  settings.awakened ??= new Set()
  settings.awakened.add(site.id)
  if (complete) settings.progress.shard += 3
  return { complete, count: settings.awakened.size }
}
