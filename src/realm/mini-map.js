import { atlasHalfSpan, prepareAtlas } from './atlas.js'
import { bed } from './court-decor.js'
import { districtLookup, localMotion, walkingDial, walkRange } from './district-dial.js'
import { courtResidents } from './court-people.js'
import { door } from './court.js'
import { hasCutting } from './mint-site.js'
import {
  favorColors,
  favorGlyph,
  marketPlan,
  marketSigns,
  onMarketStreet,
  streetBadge,
  streetPilot,
  streetSign,
  streetTarget,
} from './market-plan.js'
import { home, sites } from './valley.js'

// North stays at the top, the same as the atlas. Draw in a 144-unit dial
// at 2x resolution, independently of the resolution of the main renderer.
const half = 72,
  rim = 58,
  hallScale = 2.87,
  tau = 2 * Math.PI
const brass = '#ffcf79',
  ink = '#071527',
  pearl = '#fff4cc'
const lyra = courtResidents.find((r) => r.id === 'guide')
const stations = [...courtResidents, bed, door]

export function hallDestination(departure) {
  if (departure === 'meet') return lyra
  if (departure === 'doors' || departure === 'road') return door
}

export function knownPlace(site, settings) {
  return site === home || settings.places.has(site.id) || settings.found.has(site.id)
}

// Only an actively followed objective can point beyond the edge of the dial.
export function mapPoint(p, site, range, tracked = false) {
  const x = site?.x - p.x,
    y = site?.z - p.z
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  const d = Math.hypot(x, y)
  if (!tracked && d > range) return
  const span = Math.max(range, d)
  return { x: (x / span) * rim, y: (y / span) * rim, edge: d > range }
}

function disk(g, x, y, r, fill, outline, width = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (outline) {
    g.strokeStyle = outline
    g.lineWidth = width
    g.stroke()
  }
}

// Surveyed hall dimensions from courtBlocked(). Keep the whole nave in
// view so the player can read the two wings and the exit in one glance.
function hallPlan() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = half * 4
  const g = sheet.getContext('2d')
  g.setTransform(2, 0, 0, 2, half * 2, half * 2)
  const wash = g.createRadialGradient(0, 0, 6, 0, 0, 70)
  wash.addColorStop(0, '#34496b')
  wash.addColorStop(1, '#0c1931')
  g.fillStyle = wash
  g.fillRect(-half, -half, 144, 144)
  g.scale(hallScale, hallScale)
  g.beginPath()
  for (const sign of [-1, 1]) {
    for (const [x, z] of [
      [9.48, 16.46],
      [9.48, 12],
      [8.55, 12],
      [8.55, 5],
      [9.48, 5],
      [9.48, 3.43],
      [10.38, 3.43],
      [10.38, 4.65],
      [19.1, 4.65],
      [19.1, -4.65],
      [10.38, -4.65],
      [10.38, -3.43],
      [9.48, -3.43],
      [9.48, -5],
      [8.55, -5],
      [8.55, -12],
      [9.48, -12],
      [9.48, -16.46],
    ])
      g.lineTo(sign * x, sign * z)
  }
  g.closePath()
  g.lineJoin = 'round'
  g.lineWidth = 1.6
  g.strokeStyle = '#080f20'
  g.stroke()
  g.fillStyle = '#284d61'
  g.fill()
  g.strokeStyle = '#edc582'
  g.lineWidth = 0.48
  g.stroke()
  for (const x of [-6.6, 6.6])
    for (const z of [-12, -4, 4, 12]) disk(g, x, z, 0.84, ink, '#c6aa76', 0.3)
  g.fillStyle = '#142e4a'
  g.fillRect(-2.86, -16.1, 5.72, 32.55)
  for (const r of [4, 4.75]) disk(g, 0, 0, r, r === 4 ? '#18324b' : null, '#94d9d1aa', 0.22)
  g.fillStyle = brass
  g.fillRect(-2.86, 16.15, 5.72, 1.05)
  return sheet
}

const icons = {
  healer: 'M0 -3.5V3.5M-3.5 0H3.5',
  archivist: 'M0 3Q-2 2 -3.6 2V-3Q-1.8 -3 0 -2Q1.8 -3 3.6 -3V2Q1.6 2 0 3V-2',
  orrery: 'M0 -4Q0 0 4 0Q0 0 0 4Q0 0 -4 0Q0 0 0 -4Z',
  guide: 'M-2.8 3Q0 -1.5 2.8 3M0 -0.7A1.4 1.4 0 1 0 0 -3.5A1.4 1.4 0 0 0 0 -0.7',
  bed: 'M1 -3.5A3.7 3.7 0 1 0 3.5 2A4 4 0 0 1 1 -3.5Z',
  door: 'M-3 3V-0.5a3 3 0 0 1 6 0V3M-4 3H4M0 -3V3',
}

function drawHall(g, plan, focus, route, p) {
  g.drawImage(plan, -half, -half, 144, 144)
  if (route?.length > 1) {
    g.beginPath()
    g.moveTo(p.x * hallScale, p.z * hallScale)
    for (let i = 1; i < route.length; i++) g.lineTo(route[i].x * hallScale, route[i].z * hallScale)
    g.strokeStyle = brass
    g.lineWidth = 2.2
    g.stroke()
    const end = route.at(-1)
    disk(g, end.x * hallScale, end.z * hallScale, 3, pearl, ink)
  }
  for (const mark of stations) {
    if (focus && focus !== mark) continue
    g.save()
    // Hang the gate symbol just outside the sill, clear of the player at spawn.
    g.translate(mark.x * hallScale, mark.z * hallScale + (mark === door ? 9 : 0))
    const active = mark === focus
    disk(g, 0, 0, 6.85, active ? brass : ink, active ? pearl : '#e9c48c', 1.3)
    g.strokeStyle = active ? ink : pearl
    g.lineWidth = 1.5
    g.stroke(icons[mark.id])
    g.restore()
  }
}

// The hall and street use their own plans. Only stroke the next visible
// bends of the outdoor route, clipped before any off-screen backtracking.
function drawTrail(g, p, route, range) {
  if (!route || route.index >= route.points.length) return
  const unit = rim / range
  g.save()
  g.beginPath()
  g.arc(0, 0, rim, 0, tau)
  g.clip()
  g.beginPath()
  g.moveTo(0, 0)
  let x = 0, y = 0
  for (let i = route.index; i < route.points.length; i++) {
    const v = route.points[i]
    const u = (v.x - p.x) * unit, w = (v.z - p.z) * unit
    if (u * u + w * w > rim * rim) {
      // Place the diamond where the actual road leaves the dial, even
      // when the final destination lies on the other side of a hairpin.
      const dx = u - x, dy = w - y, a = dx * dx + dy * dy
      const b = x * dx + y * dy, c = x * x + y * y - rim * rim
      const t = (Math.sqrt(b * b - a * c) - b) / a
      x += dx * t
      y += dy * t
      g.lineTo(x, y)
      break
    }
    x = u
    y = w
    g.lineTo(x, y)
  }
  g.strokeStyle = ink
  g.lineWidth = 5.3
  g.stroke()
  g.strokeStyle = brass
  g.lineWidth = 2.75
  g.stroke()
  g.setLineDash([1.9, 4.52])
  g.strokeStyle = pearl
  g.lineWidth = 1.7
  g.stroke()
  g.restore()
  return { x, y }
}

function drawVale(g, p, settings, target, route) {
  const range = p.flying ? 236 : 132
  const chart = prepareAtlas()
  const scale = chart.width / (2 * atlasHalfSpan)
  const crop = ((range * half) / rim) * scale
  // At the world boundary the source rectangle may extend past the chart.
  // Clearing first prevents the previous location from bleeding through.
  g.fillStyle = ink
  g.fillRect(-half, -half, 144, 144)
  g.drawImage(
    chart,
    (p.x + atlasHalfSpan) * scale - crop,
    (p.z + atlasHalfSpan) * scale - crop,
    2 * crop,
    2 * crop,
    -half,
    -half,
    144,
    144,
  )
  const exit = drawTrail(g, p, route, range)
  for (const site of sites) {
    if (!knownPlace(site, settings) || site === target) continue
    const spot = mapPoint(p, site, range)
    if (!spot) continue
    disk(g, spot.x, spot.y, 4.8, ink, '#a4eadf', 1.4)
    disk(g, spot.x, spot.y, 2, '#b2faec')
  }
  drawTarget(g, exit || mapPoint(p, target, range, true))
}

function drawTarget(g, spot) {
  if (!spot) return
  g.save()
  g.translate(spot.x, spot.y)
  g.rotate(Math.PI / 4)
  g.fillStyle = brass
  g.strokeStyle = ink
  g.lineWidth = 2
  g.fillRect(-5, -5, 10, 10)
  g.strokeRect(-5, -5, 10, 10)
  if (!spot.edge) disk(g, 0, 0, 2.1, ink)
  g.restore()
}

function drawStreet(g, sheet, spot, target, badges) {
  g.drawImage(sheet, -half, -sheet.height / 4 - spot.pan, 144, sheet.height / 2)
  // A full-size tracking diamond would hide the goods and the entrance.
  // Instead, bracket that keeper's sign, with gaps between adjacent signs.
  const focus = marketSigns.find((sign) => sign.host === target)
  if (focus) {
    const { x, y } = streetSign(focus, spot)
    disk(g, x, y, 8.5, null, brass, 2.4)
    for (let a = Math.PI / 4; a < tau; a += Math.PI / 2) {
      g.beginPath()
      g.arc(x, y, 12.4, a - 0.27, a + 0.27)
      g.lineWidth = 4
      g.strokeStyle = ink
      g.stroke()
      g.lineWidth = 2.3
      g.strokeStyle = pearl
      g.stroke()
    }
  }
  const pin = focus ? null : streetTarget(spot, target, rim)
  drawTarget(g, pin)
  for (let i = 0; i < marketSigns.length; i++) {
    const mark = badges[i]
    if (mark === ' ') continue
    const badge = streetBadge(marketSigns[i], spot, pin)
    if (!badge) continue
    const { x, y } = badge
    disk(g, x, y, 7.5, favorColors[mark], ink, 1.8)
    g.strokeStyle = ink
    g.lineWidth = 2.4
    g.beginPath()
    if (mark === '!') {
      g.moveTo(x, y - 4)
      g.lineTo(x, y + 0.5)
      g.stroke()
      disk(g, x, y + 3.9, 1.3, ink)
    } else {
      g.moveTo(x - 3.6, y)
      g.lineTo(x - 1, y + 2.7)
      g.lineTo(x + 3.8, y - 2.7)
      g.stroke()
    }
  }
}

function streetLabel(zh, badges, brewing) {
  const list = []
  for (let i = 0; i < marketSigns.length; i++) {
    const host = marketSigns[i].host
    if (badges[i] === '!') list.push(zh ? host.zh + ' 有委託' : host.en + ' has a favor')
    if (badges[i] === '✓') {
      if (host.id === 'fox' && brewing)
        list.push(zh ? host.zh + ' 可調製補給' : host.en + ' can brew your harvest')
      else list.push(zh ? host.zh + ' 可領謝禮' : host.en + ' has a gift ready')
    }
  }
  return list.join(zh ? '。' : '. ')
}

function pilot(g, p, street) {
  g.save()
  if (p.court) g.translate(p.x * hallScale, p.z * hallScale)
  else if (street) g.translate(street.x, street.y)
  g.rotate(p.yaw)
  g.beginPath()
  g.moveTo(0, 0)
  g.arc(0, 0, 24, -2.12, -1.02)
  g.fillStyle = '#7ffdff56'
  g.fill()
  g.beginPath()
  g.moveTo(0, -9)
  g.lineTo(6.5, 7)
  g.lineTo(0, 4)
  g.lineTo(-6.5, 7)
  g.closePath()
  g.strokeStyle = '#021321'
  g.lineWidth = 3
  g.stroke()
  g.fillStyle = '#7bffee'
  g.fill()
  g.strokeStyle = '#f5ffff'
  g.lineWidth = 1.2
  g.stroke()
  g.restore()
}

export function createMiniMap({ p, settings, openMap, streetLife, getWorld }) {
  const district = districtLookup(), survey = walkingDial()
  let sheet, motion, opened
  const button = document.createElement('button')
  button.id = 'miniMap'
  button.type = 'button'
  button.innerHTML = '<canvas aria-hidden="true"></canvas><span aria-hidden="true">N</span>'
  const canvas = button.firstElementChild
  canvas.width = canvas.height = half * 4
  const g = canvas.getContext('2d')
  g.setTransform(2, 0, 0, 2, half * 2, half * 2)
  g.lineCap = g.lineJoin = 'round'
  for (const key of Object.keys(icons)) icons[key] = new Path2D(icons[key])
  document.getElementById('hud').append(button)
  button.onclick = () => {
    if (!p.court) openMap()
  }

  let plan,
    market,
    street = false,
    route,
    indoors,
    zh,
    elapsed = 0,
    dirty = true
  let x, z, yaw, tx, tz, departure, flying, found, places, badges, brewing, path, leg
  return {
    trace(points) {
      route = points
      dirty = true
    },
    update(dt, target, trail) {
      elapsed += dt
      const changed = indoors !== !!p.court || zh !== settings.zh
      // Independent of render FPS. Avoid canvas work entirely while stationary.
      if (!dirty && !changed && elapsed < 1 / 15) return
      elapsed = 0
      const local = onMarketStreet(p, street)
      const here = !local && streetLife && district(p,settings)
      const sheetChanged = sheet !== here
      const moved = here && localMotion(streetLife.present,here)
      const taken = here && settings.opened?.size
      if (sheetChanged || motion !== moved || opened !== taken) {
        sheet = here
        motion = moved
        opened = taken
        dirty = true
      }
      // Talking or forging can change a favor without moving the player.
      // Only invalidate the dial when the visible marks actually change.
      let marks = ''
      if (local) {
        for (const sign of marketSigns) marks += favorGlyph(settings, sign.host.id) || ' '
      }
      const harvest = local && hasCutting(settings)
      if (changed || sheetChanged || street !== local || badges !== marks || brewing !== harvest) {
        badges = marks
        brewing = harvest
        indoors = !!p.court
        street = local
        zh = settings.zh
        button.disabled = indoors
        if (indoors) button.title = zh ? '星鐘大殿平面圖' : 'Starclock Hall floor plan'
        else {
          const label = zh ? '開啟世界地圖' : 'Open world map'
          const district = zh ? '開啟暮燈市集街道圖' : 'Open Lamplight street plan'
          const title = sheet && (zh ? sheet.zh + '近圖' : sheet.en + ' detail')
          button.title = street ? district : title ? title + ' · ' + label : label
        }
        const hints = street && streetLabel(zh, badges, brewing)
        button.setAttribute('aria-label', hints ? button.title + ' · ' + hints : button.title)
        dirty = true
      }
      if (
        !dirty &&
        x === p.x &&
        z === p.z &&
        yaw === p.yaw &&
        flying === p.flying &&
        tx === target?.x &&
        tz === target?.z &&
        departure === settings.departure &&
        found === settings.found.size &&
        places === settings.places.size &&
        path === trail && leg === trail?.index
      )
        return
      dirty = false
      x = p.x
      z = p.z
      yaw = p.yaw
      tx = target?.x
      tz = target?.z
      departure = settings.departure
      flying = p.flying
      found = settings.found.size
      places = settings.places.size
      path = trail
      leg = trail?.index
      let spot
      if (indoors) drawHall(g, (plan ??= hallPlan()), hallDestination(departure), route, p)
      else if (street) {
        market ??= marketPlan()
        spot = streetPilot(p)
        drawStreet(g, market, spot, target, badges)
      } else if (sheet) {
        survey(g, p, sheet, getWorld(), streetLife.present, opened, rim / walkRange)
        const exit = drawTrail(g, p, trail, walkRange)
        drawTarget(g, exit || mapPoint(p, target, walkRange, true))
      } else drawVale(g, p, settings, target, trail)
      pilot(g, p, spot)
    },
  }
}
