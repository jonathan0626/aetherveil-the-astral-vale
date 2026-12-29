import * as T from 'three'
import { canTravel, padRadius } from './journey.js'
import { gates, landmarks, newPilot, travel } from './valley.js'
import { engraving } from './place-sigils.js'
import { lit } from './star-trails.js'
import { homeGrid } from './patrol-grid.js'

// The large ring and up to 48 small engravings occupy a single mipmapped
// page. Two pairs of triangles, one material, no extra pass for the emblem.
const stops = [...gates, ...landmarks]
const tileX = i => (i < 16 ? 4 + i % 4 : (i - 16) % 8) * 128
const tileY = i => (i < 16 ? Math.floor(i / 4) : 4 + Math.floor((i - 16) / 8)) * 128
function engravingPage() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const pen = c.getContext('2d')
  for (const [i, site] of stops.entries())
    engraving(pen, site.id, tileX(i) + 64, tileY(i) + 64, 4.4, '#fff', 1.35)
  pen.translate(256,256)
  pen.strokeStyle = pen.fillStyle = '#fff'
  pen.lineWidth = 3
  for (const r of [91, 97, 169, 176, 219, 226]) {
    pen.beginPath()
    pen.arc(0,0,r,0,Math.PI*2)
    pen.stroke()
  }
  for (let i = 0; i < 48; i++) {
    pen.rotate(Math.PI / 24)
    pen.fillRect(-2,185,4,i % 3 ? 15 : 25)
    if (i % 6 === 3) {
      pen.beginPath()
      pen.moveTo(0,108)
      pen.lineTo(-6,124)
      pen.lineTo(0,151)
      pen.lineTo(6,124)
      pen.fill()
    }
    if (i % 6) continue
    pen.beginPath()
    pen.moveTo(0,165)
    pen.lineTo(28,122)
    pen.lineTo(0,99)
    pen.lineTo(-28,122)
    pen.closePath()
    pen.stroke()
  }
  return new T.CanvasTexture(c)
}

function face(i) {
  const u = tileX(i)/1024, v = 1 - tileY(i)/1024
  const r = padRadius, q = r * 0.31
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([
    -r,r,0, -r,-r,0, r,-r,0, r,r,0, -q,q,0, -q,-q,0, q,-q,0, q,q,0,
  ], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([
    0,1, 0,0.5, 0.5,0.5, 0.5,1, u,v, u,v-0.125, u+0.125,v-0.125, u+0.125,v,
  ], 2))
  g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  return g
}

export function waystones(scene, settings) {
  const rune = engravingPage()
  const pads = stops.map((site, i) => {
    const m = new T.MeshBasicMaterial({
      map: rune, transparent: true, blending: T.AdditiveBlending,
      depthWrite: false, side: T.DoubleSide, color: site.hue,
    })
    m.forceSinglePass = true
    const pad = new T.Mesh(face(i), m)
    const arrival = newPilot()
    travel(arrival, site)
    const lift = site.padHeight ? site.padHeight + 0.022 : 0.042
    pad.position.set(arrival.x, arrival.y + lift, arrival.z)
    pad.rotation.x = -Math.PI / 2
    pad.visible = false
    scene.add(pad)
    return { pad, site, gold: false, gate: gates.includes(site) }
  })
  const query = homeGrid(pads, 128, item => item.pad.position)
  const centre = { x: Infinity, z: Infinity }, nearby = []
  const collect = item => nearby.push(item)
  const gold = new T.Color(0xffcb69)
  return (time, p) => {
    if ((p.x-centre.x) ** 2 + (p.z-centre.z) ** 2 >= 12 ** 2) {
      for (const item of nearby) item.pad.visible = false
      centre.x = p.x
      centre.z = p.z
      nearby.length = 0
      query(p,112,collect)
    }
    for (const item of nearby) {
      const { pad, site } = item
      const d = pad.position.distanceToSquared(p)
      pad.visible = d < 10000
      if (!pad.visible) continue
      const unlocked = !settings || canTravel(settings,site)
      const complete = !!(settings && unlocked && (item.gate ? settings.victories?.has(site.id) : lit(settings,site)))
      if (complete !== item.gold) {
        pad.material.color.setHex(site.hue)
        if (complete) pad.material.color.lerp(gold,0.55)
        item.gold = complete
      }
      // The engraving rocks slightly, keeping the pictogram upright.
      pad.rotation.z = unlocked ? Math.sin(time * 0.8) * 0.045 : 0
      pad.material.opacity =
        (unlocked ? 0.79 + 0.17 * Math.cos(time * 2) : 0.21) * Math.min(1, (10000 - d) / 3500)
    }
  }
}
