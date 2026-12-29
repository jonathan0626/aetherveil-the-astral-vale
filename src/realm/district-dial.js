import { homeGrid } from './patrol-grid.js'
import { home, sites, tracks, village } from './valley.js'
import { engraving } from './place-sigils.js'
import { stations } from './artisan-stations.js'
import { keeperFor } from './constellations.js'
import { localControls } from './star-route.js'

// A local survey fits in one reusable sheet. At the 32 m departure boundary
// the 18 m dial plus its overscan still fit inside a 56 m half-span.
export const walkRange = 18
const extent = 56, density = 4
const near = homeGrid(sites,96,site => site)
export function districtLookup() {
  let candidate, active
  const centre = { x:Infinity, z:Infinity }
  const visit = site => {
    if ((site.x-centre.x)**2 + (site.z-centre.z)**2 < 31**2) candidate = site
  }
  return (p,s) => {
    if (p.court || p.flying || p.landing || p.gateLocked || s.departure) return active = undefined
    if ((centre.x-p.x)**2 + (centre.z-p.z)**2 > 4**2) {
      centre.x = p.x
      centre.z = p.z
      candidate = undefined
      near(centre,31,visit)
    }
    if (active && (active === home || s.places.has(active.id) || s.found.has(active.id)) &&
        Math.abs(active.y-p.y)<5 &&
        (active.x-p.x)**2 + (active.z-p.z)**2 < 32**2) return active
    active = undefined
    const site = candidate
    if (site && site !== village && Math.abs(site.y-p.y)<4 &&
        (site.x-p.x)**2 + (site.z-p.z)**2 <= 26**2 &&
        (site === home || s.places.has(site.id) || s.found.has(site.id))) active = site
    return active
  }
}

// In short-range mode a moving resident should not keep invalidating a
// stationary player's canvas on subpixel steps. Only read the local crew.
export function localMotion(people, site) {
  let stamp = 0
  for (const a of people) {
    if (a.home !== site || a.activity === 'sleep') continue
    stamp = stamp * 65536 + 1 + (128+Math.round((a.x-site.x)*4))*256 + Math.round((a.z-site.z)*4)
  }
  return stamp
}

const tau = Math.PI*2
let paths
function roads() {
  if (paths) return paths
  paths = new Path2D()
  for (const points of tracks) {
    paths.moveTo(...points[0])
    for (let i=1;i<points.length;i++) paths.lineTo(...points[i])
  }
  return paths
}

// Dimensions in metres from the site builders. These washes distinguish
// water, glass and decking without turning them into impassable walls.
function floor(c, site, hue) {
  const water = '#134362', tile = '#414252', wood = '#635044', brass = '#d9b378'
  const slab = (z,w,h,fill=tile) => {
    c.fillStyle = fill
    c.fillRect(-w/2,z-h/2,w,h)
    c.strokeStyle = brass
    c.strokeRect(-w/2,z-h/2,w,h)
  }
  const oval = (z,w,h,fill) => {
    c.beginPath()
    c.ellipse(0,z,w,h,0,0,tau)
    c.fillStyle = fill
    c.fill()
    c.strokeStyle = hue+'a8'
    c.stroke()
  }
  c.lineWidth = .28
  switch (site.id) {
    case 'home':
      c.fillStyle = water
      c.fillRect(-extent,-extent,2*extent,extent-24)
      slab(-17,9.16,78,wood)
      for (let z=-54;z<22;z+=2) {
        c.fillStyle = '#fff7be44'
        c.fillRect(-4.58,z,9.16,.17)
      }
      break
    case 'lotusmere':
      oval(-80,214.7,142.38,water)
      slab(0,4.2,68,wood)
      slab(-5,13.4,14.7,wood)
      break
    case 'mistfen':
      slab(8.15,7.6,27.5,wood)
      break
    case 'starbay':
      oval(0,12.25,12.25,'#203258')
      for (const r of [5.86,10.2]) oval(0,r,r,'#73c4ff0a')
      slab(17.22,7.84,11.3,wood)
      break
    case 'tidebell':
      oval(-4,19,19,water)
      break
    case 'sunfall':
      oval(-7.98,16.55,10.45,water)
      for (const z of [-13,-18]) slab(z,10,1.7,'#5599ba')
      break
    case 'cloudloom':
      slab(-16.5, 33, 14)
      slab(-6, 6, 15, wood)
      oval(0, 7.5, 4.5, '#236165')
      break
    case 'aqueduct':
      slab(18,6.3,19.8)
      slab(-.2,27.5,18.4)
      for (const {x,z} of localControls(site)) {
        c.beginPath()
        c.moveTo(x-site.x,z-site.z)
        c.lineTo(0,1)
        c.strokeStyle = '#4eddec'
        c.lineWidth = .49
        c.stroke()
      }
      break
    case 'sunpost':
      slab(17.9,12.2,12.8)
      slab(1.7,20.3,22)
      slab(5.77,4.3,14.7,'#7f3742')
      break
    case 'moonsail':
      oval(0,11.98,11.98,'#172b56')
      for (const r of [5,8,10.3]) oval(0,r,r,'#9a95db0d')
      break
    case 'glasshouse':
      oval(-13,8.42,8.42,'#19605099')
      slab(-8.88,4.55,21.28)
      break
    case 'rookery':
      for (const r of [6.4,5.05,3.24]) oval(-13.4,r,r,'#995831')
      break
    case 'harps':
      slab(-15.5,6.2,1.3,wood)
      break
  }
}

function raster(sheet,site,world) {
  const c = sheet.getContext('2d')
  const hue = '#' + (site.hue ?? 0x8bdcf8).toString(16).padStart(6,'0')
  c.setTransform(density,0,0,density,sheet.width/2,sheet.height/2)
  c.fillStyle = '#0e2438'
  c.fillRect(-extent,-extent,2*extent,2*extent)
  const glow = c.createRadialGradient(0,0,2,0,0,42)
  glow.addColorStop(0,hue+'54')
  glow.addColorStop(1,hue+'00')
  c.fillStyle = glow
  c.fillRect(-42,-42,84,84)
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = '#f1e1b222'
  c.lineWidth = .18
  for (let i=5;i<=50;i+=5) {
    c.beginPath()
    c.arc(0,0,i,0,tau)
    c.stroke()
  }
  c.save()
  c.translate(-site.x,-site.z)
  c.lineWidth = 4.1
  c.strokeStyle = '#ba9c6466'
  c.stroke(roads())
  c.lineWidth = .36
  c.setLineDash([.6,1])
  c.strokeStyle = '#ffdda89e'
  c.stroke(roads())
  c.restore()
  floor(c,site,hue)
  if (site.entry) {
    c.strokeStyle = hue+'77'
    c.fillStyle = hue+'21'
    c.strokeRect(-2.46,0,4.92,site.entry)
    c.fillRect(-2.46,0,4.92,site.entry)
    c.beginPath()
    c.arc(0,site.entry,2.08,0,tau)
    c.stroke()
  }

  // Use actual ground-level columns, walls and rails. Leave doorways open.
  c.fillStyle = '#071421'
  c.strokeStyle = '#8cacc8ac'
  c.lineWidth = .21
  for (const b of world.footprints(site,extent)) {
    const x = b.x-site.x, z = b.z-site.z
    c.beginPath()
    if (b.r != null) c.arc(x,z,b.r,0,tau)
    else c.rect(x-b.w/2,z-b.d/2,b.w,b.d)
    c.fill()
    c.stroke()
  }
  c.beginPath()
  c.arc(0,0,3.1,0,tau)
  c.fillStyle = '#132437ec'
  c.fill()
  c.strokeStyle = hue
  c.lineWidth = .33
  c.stroke()
  engraving(c,site.id,0,0,.205,hue,1.8)
}

export function walkingDial() {
  let sheet, baked, treasure
  return (g,p,site,world,people,opened,scale) => {
    if (!sheet) {
      sheet = document.createElement('canvas')
      sheet.height = sheet.width = 2*extent*density
    }
    if (baked !== site || treasure !== opened) {
      raster(sheet,site,world)
      baked = site
      treasure = opened
    }
    const d = 72 / scale
    g.drawImage(sheet,(p.x-site.x+extent-d)*density,(p.z-site.z+extent-d)*density,
      d*2*density,d*2*density,-72,-72,144,144)
    // A small gem stands for a usable control. A hollow diamond marks
    // the artisan's workbench. Faces follow actual on-duty positions.
    g.lineWidth = 1.5
    for (const node of localControls(site)) {
      const x = (node.x-p.x)*scale, y = (node.z-p.z)*scale
      g.beginPath()
      g.arc(x,y,3.35,0,tau)
      g.fillStyle = '#fcdb8b'
      g.strokeStyle = '#101326'
      g.fill()
      g.stroke()
    }
    const desk = stations.get(keeperFor(site))
    if (desk?.keeper.home === site) {
      const x = (desk.x-p.x)*scale, y = (desk.z-p.z)*scale
      g.beginPath()
      g.moveTo(x,y-6)
      g.lineTo(x+4.7,y)
      g.lineTo(x,y+6)
      g.lineTo(x-4.7,y)
      g.closePath()
      g.fillStyle = '#171d3a'
      g.strokeStyle = '#ffdf9c'
      g.fill()
      g.stroke()
    }
    for (const a of people) {
      if (a.home !== site || a.activity === 'sleep') continue
      let x = (a.x-p.x)*scale, y = (a.z-p.z)*scale
      // When a worker stands at their own tool, use a tiny leader line
      // instead of covering the workbench glyph or displacing either action.
      if (a.keeper && desk) {
        const dx = (a.x-desk.x)*scale, dy = (a.z-desk.z)*scale
        const distance = Math.hypot(dx,dy)
        if (distance > .1 && distance < 12) {
          g.beginPath()
          g.moveTo(x,y)
          x += dx*(12/distance-1)
          y += dy*(12/distance-1)
          g.lineTo(x,y)
          g.strokeStyle = '#a4f5db'
          g.stroke()
        }
      }
      if (x*x+y*y < 9*9) continue
      g.beginPath()
      g.arc(x,y,5.45,0,tau)
      g.fillStyle = '#07162c'
      g.strokeStyle = '#82f9e9'
      g.fill()
      g.stroke()
      g.beginPath()
      g.arc(x,y-1.55,1.6,0,tau)
      g.fillStyle = '#d6fffa'
      g.fill()
      g.beginPath()
      g.arc(x,y+3.1,2.32,Math.PI,tau)
      g.fill()
    }
  }
}
