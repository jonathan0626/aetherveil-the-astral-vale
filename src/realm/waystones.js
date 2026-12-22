import * as T from 'three'
import { gates } from './valley.js'

// One shared, mipmapped dial for the three arrival pads. Its glyphs remain
// readable at oblique angles without drawing dozens of rings as meshes.
export function waystones(scene) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const pen = c.getContext('2d')
  pen.translate(256, 256)
  pen.strokeStyle = '#fff'
  pen.fillStyle = '#fff'
  pen.lineWidth = 3
  for (const r of [62, 84, 169, 176, 219, 226]) {
    pen.beginPath()
    pen.arc(0, 0, r, 0, Math.PI * 2)
    pen.stroke()
  }
  for (let i = 0; i < 48; i++) {
    pen.rotate(Math.PI / 24)
    pen.fillRect(-2, 185, 4, i % 3 ? 15 : 25)
    if (i % 6) continue
    pen.beginPath()
    pen.moveTo(0, 165)
    pen.lineTo(30, 103)
    pen.lineTo(0, 71)
    pen.lineTo(-30, 103)
    pen.closePath()
    pen.stroke()
    pen.beginPath()
    pen.moveTo(0, 42)
    pen.lineTo(-12, 22)
    pen.lineTo(0, 0)
    pen.lineTo(12, 22)
    pen.fill()
  }
  const rune = new T.CanvasTexture(c)
  const disk = new T.PlaneGeometry(6.8, 6.8)
  const pads = gates.map((g) => {
    const m = new T.MeshBasicMaterial({
      map: rune,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      color: g.hue,
    })
    m.forceSinglePass = true
    const pad = new T.Mesh(disk, m)
    pad.position.set(g.x, g.y + 0.042, g.z)
    pad.rotation.x = -Math.PI / 2
    scene.add(pad)
    return pad
  })
  return (time, p) => {
    for (const pad of pads) {
      const d = pad.position.distanceToSquared(p)
      pad.visible = d < 10000
      if (!pad.visible) continue
      pad.rotation.z = 0.08 * time
      pad.material.opacity = (0.79 + 0.17 * Math.cos(time * 2)) * Math.min(1, (10000 - d) / 3500)
    }
  }
}
