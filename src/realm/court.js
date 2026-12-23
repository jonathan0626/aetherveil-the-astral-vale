import { courtTrail } from './court-trail.js'
import { chapelLight } from './chapel-light.js'
import { decorateCourt, bed, bedBlocked } from './court-decor.js'
import { courtSpawn } from './checkpoint.js'
import * as T from 'three'
import { courtBlocked, buildCourt } from './court-interior.js'
import { courtPeople, courtFixtures, courtResidents } from './court-people.js'
import { newPilot, surface } from './valley.js'

export const threshold = { x: 0, z: -93.6, en: 'Astral Court', zh: '星鐘王庭' }
export const door = { id: 'door', x: 0, z: 16.45, zh: '南門', en: 'South doors' }
export function outsideDoor(p) {
  return (
    !p.court &&
    p.onGround &&
    !p.flying &&
    !p.landing &&
    Math.abs(p.x) < 3.85 &&
    p.z <= -92 &&
    p.z >= -98 &&
    Math.abs(p.y - surface(p.x, p.z)) < 0.7
  )
}

export function courtSolid(x, z, r = 0.35) {
  if (courtBlocked(x, z, r) || bedBlocked(x, z, r)) return true
  for (const f of courtFixtures)
    if ((x - f.x) ** 2 + (z - f.z) ** 2 < (f.radius + r) ** 2) return true
  return false
}

export function arriveInCourt(p, pose) {
  const valid =
    pose?.court && Number.isFinite(pose.x) && Number.isFinite(pose.z) && !courtSolid(pose.x, pose.z)
  const { third, front } = p
  Object.assign(p, newPilot(), {
    court: true,
    x: valid ? pose.x : 0,
    y: 0,
    z: valid ? pose.z : courtSpawn.z,
    yaw: valid ? pose.yaw : 0,
    pitch: valid ? pose.pitch : courtSpawn.pitch,
    third: valid ? pose.third : third,
    front: valid ? pose.front : front,
  })
}

export function leaveCourt(p) {
  const { third, front } = p
  Object.assign(p, newPilot(), {
    court: false,
    x: threshold.x,
    y: surface(threshold.x, threshold.z),
    z: threshold.z,
    yaw: Math.PI,
    pitch: 0.04,
    third,
    front,
  })
}

// Match the width of the two doorways and carry movement through the seam.
export function crossThreshold(p) {
  const { x, yaw, pitch, vx, vz, stride, court } = p
  if (court) leaveCourt(p)
  else arriveInCourt(p)
  Object.assign(p, {
    yaw,
    pitch,
    vx,
    vz,
    stride,
    x: court ? x / 0.7 : x * 0.7,
    z: court ? -95.55 : 14.45,
  })
}
export function courtNear(p) {
  if (p.z > 12.65 && (p.x - bed.x) ** 2 + (p.z - bed.z) ** 2 < 3.35 ** 2) return bed
  if (p.z >= 13 && Math.abs(p.x) < 3.05) return door
  for (const spot of courtResidents) {
    const range = spot.id === 'orrery' ? 4.25 : spot.id === 'guide' ? 4.5 : 3.65
    if ((spot.x - p.x) ** 2 + (spot.z - p.z) ** 2 < range * range) return spot
  }
}

export function walkInCourt(p, input, dt) {
  const { forward = 0, right = 0 } = input
  const speed = (input.fast ? 7.4 : 4.35) / Math.max(1, Math.hypot(forward, right))
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw)
  const vx = (forward * sin + right * cos) * speed,
    vz = (right * sin - forward * cos) * speed
  // Substep at the same cadence as the outdoor capsule. Slide along jambs
  // instead of letting the player get stuck on the edge of an arch.
  const count = Math.ceil(Math.min(0.15, dt) * 100)
  if (!count) return
  const tick = Math.min(0.15, dt) / count,
    response = 1 - Math.exp(-16 * tick)
  for (let i = 0; i < count; i++) {
    p.vx += (vx - p.vx) * response
    p.vz += (vz - p.vz) * response
    p.vy -= 18 * tick
    p.y = Math.max(0, p.y + p.vy * tick)
    p.onGround = p.y === 0
    if (p.onGround) p.vy = 0
    p.clearance = p.y
    if (!courtSolid(p.x + p.vx * tick, p.z)) p.x += p.vx * tick
    else p.vx = 0
    if (!courtSolid(p.x, p.z + p.vz * tick)) p.z += p.vz * tick
    else p.vz = 0
  }
  p.stride += Math.hypot(p.vx, p.vz) * dt * 1.8
}

export function courtScene(tex, low, motion = true) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x111b3f)
  scene.fog = new T.FogExp2(0x1c213b, 0.011)
  const hall = buildCourt(tex, low)
  const trail = courtTrail(scene, motion)
  const updateDecor = decorateCourt(hall, tex, low)
  const lighting = chapelLight(hall.group, low, motion)
  const hands = hall.group.children.filter((h) => h.name === 'Astral clock hand')
  const people = courtPeople(tex, low)
  const sun = new T.DirectionalLight(0xffdeb0, 2)
  sun.position.set(-6, 10, 5)
  const fill = new T.HemisphereLight(0xffede1, 0xaca5d0, 1.4)
  scene.add(hall.group, people.group, sun, fill)
  function tick(time, p, night, dusk = night ? 1 : 0, hour = night ? 21 : 9) {
    hall.update(time, p, night)
    people.update(time, p, night)
    updateDecor(time, p, night)
    lighting(time, dusk, hour)
    trail.tick(time, p.conversation, p)
    hands[0].rotation.z = (-hour * Math.PI) / 6
    hands[1].rotation.z = -hour * 2 * Math.PI
    fill.intensity = 1.42 - 0.37 * dusk
    sun.intensity = 2.1 - 0.65 * dusk
  }
  return { scene, tick, trail }
}
