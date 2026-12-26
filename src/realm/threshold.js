// Same physical opening, two save-coordinate origins. The hall floor reaches
// the outer lip of the stone sill. Only the origin changes across it.
export const gate = Object.freeze({
  north: -96.9,
  south: 17,
  terrace: 8,
  half: 3.54,
  height: 6.98,
  walk: 2.86,
})
export const offsetZ = gate.south - gate.north
export function gateOpening(p) {
  if (!p || p.flying || p.landing || p.gateLocked) return 0
  const distance = Math.hypot(
    p.x,
    p.z - (p.court ? gate.south : gate.north),
    Math.max(0, (p.y ?? 0) - (p.court ? 0 : gate.terrace)),
  )
  // Both tips clear a sprinting player before they reach the swing radius.
  if (!(distance < 11)) return 0
  const t = Math.min(p.court ? (p.doorLift ?? 1) : 1, (11 - distance) / 5)
  return t * t * (3 - 2 * t)
}
export function crossesCourtDoor(p) {
  if (p.court && p.doorLift < 0.86) return false
  if (Math.abs(p.x) > gate.walk || !p.onGround || p.flying || p.landing || p.gateLocked)
    return false
  return p.court
    ? p.z >= gate.south && p.z < gate.south + 1.5
    : p.z >= -98 && p.z < gate.north && Math.abs(p.y - gate.terrace) < 0.7
}
export function crossThreshold(p) {
  const sign = p.court ? -1 : 1
  p.z += sign * offsetZ
  p.y -= sign * gate.terrace
  p.court = !p.court
}
// The hinges are fixed. The two leaves swing out towards the terrace.
// Resolve the swept body against each leaf in its own local frame.
export function leafAngle(p) {
  return gateOpening(p) * Math.PI * 0.495
}
export function touchesLeaf(x, z, angle, padding) {
  const dx = gate.half - Math.abs(x)
  const dz = z - gate.north - 0.12
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const along = dx * c + dz * s
  return (
    along > -padding && along < gate.half + padding && Math.abs(dz * c - dx * s) < padding + 0.19
  )
}

export function slideAtGate(p, previous) {
  if (
    Math.abs(p.x) > 4.5 ||
    p.z > gate.north + 4.5 ||
    p.z < gate.north - 1.3 ||
    p.y >= gate.terrace + gate.height
  )
    return
  if (p.flying || p.landing || p.gateLocked) {
    if (Math.abs(p.x) < gate.half && p.z < gate.north + 0.67) {
      p.z = gate.north + 0.67
      p.vz = Math.max(0, p.vz)
    }
    return
  }
  // Full extension starts before the player can reach either tip.
  if (touchesLeaf(p.x, p.z, leafAngle(p), 0.29)) {
    const sign = Math.sign(previous.x) || 1
    const side = Math.abs(previous.x) > gate.half ? 1 : -1
    p.x = sign * (gate.half + side * 0.55)
    p.vx = 0
  }
  if (p.z < gate.north && Math.abs(p.x) > gate.walk && Math.abs(p.x) < gate.half) {
    p.z = gate.north
    p.vz = Math.max(0, p.vz)
  }
}
