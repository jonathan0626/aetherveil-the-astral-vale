import * as T from 'three'
import { sites } from './valley.js'
import { keeperFor } from './constellations.js'
import { homeGrid } from './patrol-grid.js'

// A bearing from each landing, in degrees east of north. Frame the open
// side of a tower, not the very centre of its roof. Both the automatic look
// and the photograph see the same fixed point in the world.
const bearings = {
  home: [81,36], spire: [56,83], grove: [173,37], observatory: [95,43], abbey: [102,57],
  rift: [-87,57], village: [5,68], falls: [151,31], spirefall: [172,36], canopy: [-105,37],
  kiln: [175,35], vesper: [33,36], harps: [-19,32], rookery: [-35,37], glasshouse: [154,31],
  library: [-90,56], basin: [52,32], mill: [-46,41], skyport: [31,44], tidebell: [-155,34],
  moonroot: [61,33], carillon: [-135,39], starbay: [-6,38], sunfall: [178,36], lotusmere: [179,32],
  frostveil: [156,32], sunpost: [-36,47], mistfen: [-137,33], orchard: [-38,33],
  moonsail: [153,32], aqueduct: [49,56],
}
const zeniths = sites.filter(keeperFor).map(home => {
  const [bearing, height] = bearings[home.id]
  const angle = bearing * Math.PI / 180
  return { home, keeper: keeperFor(home), x: home.x + Math.sin(angle) * 52, y: home.y + height,
    z: home.z - Math.cos(angle) * 52 }
})
export const starPoint = site => zeniths.find(s => s.home === site)
const near = homeGrid(zeniths, 128)

// Only one translucent plate is ever resident. Repaint on changing
// constellations, not on camera motion, time changes or photo tiles.
function paint(c, k, lights) {
  const hue = '#' + k.hue.toString(16).padStart(6, '0')
  c.setTransform(c.canvas.width / 108, 0, 0, c.canvas.height / 72, 0, 0)
  c.clearRect(0, 0, 108, 72)
  c.translate(4,4)
  if (lights) {
    const veil = c.createRadialGradient(50,32,8,50,32,54)
    veil.addColorStop(0,'#061531ca')
    veil.addColorStop(.7,'#0f254ea0')
    veil.addColorStop(1,'#09173300')
    c.save()
    c.translate(0,9.6)
    c.scale(1,.7)
    c.fillStyle = veil
    c.fillRect(-4,-18,108,100)
    c.restore()
  }
  c.lineCap = c.lineJoin = 'round'
  c.beginPath()
  for (const line of k.lines) {
    c.moveTo(...line[0])
    for (let i = 1; i < line.length; i++) c.lineTo(...line[i])
  }
  if (lights) {
    c.lineWidth = 2.1
    c.strokeStyle = '#122443c0'
    c.stroke()
  }
  c.shadowColor = hue
  c.shadowBlur = 11
  c.lineWidth = 0.88
  c.strokeStyle = hue + '77'
  c.stroke()
  c.shadowBlur = 0
  c.lineWidth = lights ? 0.7 : 0.24
  c.strokeStyle = '#fff6da'
  c.stroke()
  for (const line of k.lines) {
    for (const [x, y] of line) {
      c.beginPath()
      c.fillStyle = '#fffbe4'
      c.arc(x, y, 0.53, 0, Math.PI * 2)
      c.fill()
    }
  }
  // Wisps of stardust around the tips. A deterministic pattern stays
  // identical across quality presets, return visits and photographs.
  for (let j = 0; j < 35; j++) {
    const [x, y] = k.lights[j % k.lights.length]
    const radius = 3 + (j * 3.13) % 9
    const px = x + Math.cos(j * 2.4) * radius, py = y + Math.sin(j * 2.4) * radius
    if (px < 0 || py < 0 || px > 100 || py > 64) continue
    c.fillStyle = j % 3 ? hue + 'b0' : '#fff8dd'
    c.beginPath()
    c.arc(px,py,j % 3 ? 0.22 : 0.39,0,Math.PI*2)
    c.fill()
  }
  for (const [i,[x,y]] of k.lights.entries()) {
    if (lights && !lights[i]) {
      c.beginPath()
      c.arc(x,y,2.85,0,Math.PI * 2)
      c.fillStyle = '#091930'
      c.fill()
      c.lineWidth = 1.08
      c.strokeStyle = '#fff5cc'
      c.stroke()
      continue
    }
    const halo = c.createRadialGradient(x,y,0,x,y,9)
    halo.addColorStop(0, '#fffcdd')
    halo.addColorStop(0.12, hue + 'e0')
    halo.addColorStop(0.26, hue + '77')
    halo.addColorStop(0.51, hue + '24')
    halo.addColorStop(1, hue + '00')
    c.fillStyle = halo
    c.fillRect(x-9,y-9,18,18)
    c.beginPath()
    c.moveTo(x,y-4.5)
    c.quadraticCurveTo(x + 0.37,y - 0.38,x + 3.25,y)
    c.quadraticCurveTo(x + 0.37,y + 0.38,x,y+4.5)
    c.quadraticCurveTo(x - 0.37,y + 0.38,x - 3.25,y)
    c.quadraticCurveTo(x - 0.37,y - 0.38,x,y-4.5)
    c.fillStyle = '#fffce6'
    c.fill()
  }
}

export function localSky(scene, s, low) {
  let mesh, ink, current, nearest, best
  const origin = { x: Infinity, z: Infinity }
  function consider(point) {
    const d = (point.home.x - origin.x) ** 2 + (point.home.z - origin.z) ** 2
    if (d < best) {
      best = d
      nearest = point
    }
  }
  function prepare() {
    const plate = document.createElement('canvas')
    plate.width = low ? 384 : 768
    plate.height = low ? 256 : 512
    ink = plate.getContext('2d')
    const map = new T.CanvasTexture(plate)
    map.colorSpace = T.SRGBColorSpace
    mesh = new T.Mesh(new T.PlaneGeometry(24, 16), new T.MeshBasicMaterial({
      transparent: true, map, depthWrite: false, fog: false, toneMapped: false,
    }))
    mesh.name = 'Star trail'
    scene.add(mesh)
  }
  return (camera, dusk, time, hidden, preview, strength) => {
    if (mesh) mesh.visible = false
    if (hidden) return
    if (preview) {
      if (!mesh) prepare()
      if (current !== preview) {
        current = preview
        paint(ink, preview.keeper, preview.lights)
        mesh.material.map.needsUpdate = true
      }
      mesh.scale.setScalar(.049)
      mesh.position.copy(preview)
      mesh.quaternion.copy(camera.quaternion)
      mesh.material.opacity = strength
      mesh.visible = true
      return
    }
    if (!s?.skies?.size) return
    const p = camera.position
    if ((origin.x - p.x) ** 2 + (origin.z - p.z) ** 2 > 36) {
      origin.x = p.x
      origin.z = p.z
      best = 45 ** 2
      nearest = null
      near(p, 45, consider)
    }
    if (!nearest || !s.skies.has(nearest.keeper.id)) return
    const { home, keeper } = nearest
    const d = Math.hypot(p.x - home.x, p.y - home.y, p.z - home.z)
    if (d >= 38 || p.y > home.y + 23) return
    if (!mesh) prepare()
    if (current !== keeper) {
      current = keeper
      paint(ink, keeper)
      mesh.material.map.needsUpdate = true
    }
    mesh.scale.setScalar(Math.max(1, (nearest.y - home.y) / 54))
    mesh.position.copy(nearest)
    mesh.quaternion.copy(camera.quaternion)
    mesh.material.opacity = Math.min(1, (38 - d) / 12, (home.y + 23 - p.y) / 6) *
      (0.82 + 0.12 * dusk + 0.05 * Math.sin(time * 1.38))
    mesh.visible = true
  }
}
