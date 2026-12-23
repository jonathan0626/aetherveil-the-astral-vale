import { havens } from './valley.js'

// One duet per journey. Arrivals unlock travel, casting on foot tunes the site.
export function playHaven(s, p) {
  if (p.flying || p.landing || !p.onGround) return null
  const site = havens.find(
    (h) =>
      s.places.has(h.id) &&
      Math.abs(p.y - h.y) <= 1.2 &&
      (h.x - p.x) ** 2 + (h.z - p.z) ** 2 <= 14 ** 2,
  )
  if (!site || s.voices?.has(site.id)) return null
  const next = havens.find((h) => h !== site && !s.voices?.has(h.id))
  if (!next && s.progress.shard > 9997) return { site, full: true }
  s.voices ??= new Set()
  s.voices.add(site.id)
  if (!next) s.progress.shard += 2
  return { site, next }
}
