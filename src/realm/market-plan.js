import { hosts } from './journey.js'
import { stalls } from './market-stalls.js'
import { village } from './valley.js'

const scale = 3.04
const innkeeper = hosts.find((host) => host.id === 'owl')

// Follow the cross-shaped paving from both arches to the shopfronts and
// through the inn. A small exit margin keeps a jump or sidestep from
// toggling the dial. Brooms and the roofs above the streets use the atlas.
export function onMarketStreet(p, active = false) {
  if (p.court || p.flying || p.landing || (!active && p.onGround === false)) return false
  const dx = Math.abs(p.x - village.x)
  const dz = Math.abs(p.z - village.z)
  const margin = active ? 1.25 : 0
  return (
    Math.abs(p.y - village.y) < (active ? 3.5 : 2) &&
    ((dx <= 16 + margin && dz <= 6.5 + margin) ||
      (dx <= 6.4 + margin && dz <= 25.8 + margin))
  )
}

// Scroll only along the high street. Both counters and Rowan's inn stay
// in view, even when approaching from the north or south gate.
export function streetPilot(p) {
  const z = (p.z - village.z) * scale
  const pan = z * 0.44
  return { x: (p.x - village.x) * scale, y: z - pan, pan }
}

export function streetTarget(pilot, site, rim) {
  const x = (site?.x - village.x) * scale
  const y = (site?.z - village.z) * scale - pilot.pan
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  if (x * x + y * y <= rim * rim) return { x, y, edge: false }

  // The player is off centre. Intersect their sightline with the circle
  // so a distant objective keeps the same bearing when switching maps.
  const dx = x - pilot.x
  const dy = y - pilot.y
  const length = Math.hypot(dx, dy)
  const u = dx / length
  const v = dy / length
  const along = pilot.x * u + pilot.y * v
  const across = pilot.x * v - pilot.y * u
  const t = Math.sqrt(rim * rim - across * across) - along
  return { x: pilot.x + t * u, y: pilot.y + t * v, edge: true }
}

const signs = {
  herb: 'M-2 -5H2 M-1.35 -5V-2.3A3.7 3.7 0 1 0 1.35 -2.3V-5 M-3.3 1H3.3',
  gem: 'M-5 -1.5L-2.6 -4H2.6L5 -1.5 0 4.5Z M-5 -1.5H5 M-1.8 -1.5L0 4.5 1.8 -1.5',
  inn: 'M1 -4.5A4.6 4.6 0 1 0 4.5 2A4.4 4.4 0 0 1 1 -4.5Z M3 -3V-1M2 -2H4',
}

// The parchment, façades and signs are one 2x sheet, painted just once on
// entering town. The extra height covers the scroll at either end.
export function marketPlan() {
  const sheet = document.createElement('canvas')
  sheet.width = 288
  sheet.height = 448
  const g = sheet.getContext('2d')
  g.setTransform(2 * scale, 0, 0, 2 * scale, sheet.width / 2, sheet.height / 2)
  g.lineJoin = g.lineCap = 'round'
  const sky = g.createRadialGradient(0, 0, 2, 0, 0, 32)
  sky.addColorStop(0, '#284e5b')
  sky.addColorStop(1, '#09172b')
  g.fillStyle = sky
  g.fillRect(-24, -37, 48, 74)

  const line = (path, color, width) => {
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke(new Path2D(path))
  }
  const circle = (x, z, r, ink) => {
    g.beginPath()
    g.arc(x, z, r, 0, Math.PI * 2)
    g.fillStyle = ink
    g.fill()
  }
  const sign = (x, z, id, color) => {
    g.save()
    g.translate(x, z)
    g.scale(1 / scale, 1 / scale)
    circle(0, 0, 9.9, '#051426')
    circle(0, 0, 8.7, '#ffe2a7')
    circle(0, 0, 7.5, color)
    line(signs[id], '#fff9e2', 1.7)
    g.restore()
  }

  // Main walk, transverse plaza and narrow lanes between the houses.
  g.fillStyle = '#416477'
  g.fillRect(-5.8, -28, 11.6, 56)
  g.fillRect(-16, -7, 32, 14)
  for (const side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    g.fillStyle = '#314d61'
    g.fillRect(12.3, -17.5, 3.2, 35)
    line('M3.74 -28V28', '#c5b483', 0.25)
    for (const dir of [-1, 1]) {
      g.save()
      g.scale(1, dir)
      for (const [x, z, w, d] of [
        [5.65, 7.08, 6.81, 6.79],
        [5.97, 15.61, 6.32, 7.08],
        [16, 7.22, 6.87, 7.46],
      ]) {
        g.fillStyle = '#102339'
        g.fillRect(x, z, w, d)
        g.strokeStyle = '#ad885e'
        g.lineWidth = 0.28
        g.strokeRect(x, z, w, d)
        g.fillStyle = '#25364a'
        g.fillRect(x + 0.3, z + 0.3, w - 0.6, d / 2 - 0.3)
      }
      circle(4.05, 24.5, 1.25, '#192539')
      circle(4.05, 24.5, 0.73, '#ffcf79')
      g.restore()
    }
    g.restore()
  }
  line('M0 -25.6V25.6', '#763948', 4.1)
  line('M-2 -25.6V25.6 M2 -25.6V25.6', '#d8b16d', 0.26)
  line('M-4 -24.5H4 M-4 24.5H4', '#ffdc8c', 0.45)
  circle(0, 0, 3.9, '#ebbb78')
  circle(0, 0, 3.5, '#16253e')
  line('M0 -3L0.8 -0.8 3 0 0.8 0.8 0 3 -0.8 0.8 -3 0 -0.8 -0.8Z', '#edc17e', 0.37)

  // Open west doorway and serving counter inside the eastern inn.
  g.fillStyle = '#503b39'
  g.fillRect(8.5, -5.65, 9.5, 11.3)
  line('M8.5 -1.8V-5.65H18V5.65H8.5V1.8', '#eec381', 0.45)
  line('M8.5 0H14.5', '#b66151', 2.5)
  sign(innkeeper.x - village.x + 2.55, innkeeper.z - village.z, 'inn', '#564577')
  for (const stall of stalls) {
    const color = '#' + stall.hue.toString(16).padStart(6, '0')
    g.fillStyle = color
    g.fillRect(stall.x - 4.5, stall.z - 2.5, 4.5, 5)
    line(`M${stall.x} ${stall.z - 2.4}v4.8`, '#fae6bb', 0.6)
    sign(stall.x - 3.45, stall.z, stall.id, color)
  }
  return sheet
}
