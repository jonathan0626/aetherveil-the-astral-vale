import { marketGlass } from './market-glass.js'
import * as T from 'three'
import { finishes } from './citadel-finishes.js'
import { guildDial } from './market-dial.js'
import { prng } from './valley.js'

function plate(draw, size = 512, columns = 1) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = size * columns
  c.height = size
  const g = c.getContext('2d')
  g.scale(c.width / 512, c.height / 512)
  draw(g, prng(419))
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Painted timber arches belong to the market. The palace has moving leaves.
function shopDoor(c) {
  c.scale(2, 1)
  function arch(x, y, w, h, fill, line, stroke) {
    c.beginPath()
    c.moveTo(x - w, y)
    c.lineTo(x - w, y - h + 1.46 * w)
    c.quadraticCurveTo(x - w, y - h + 0.67 * w, x, y - h)
    c.quadraticCurveTo(x + w, y - h + 0.67 * w, x + w, y - h + 1.46 * w)
    c.lineTo(x + w, y)
    c.closePath()
    c.fillStyle = fill
    c.fill()
    c.lineWidth = line
    c.strokeStyle = stroke
    c.stroke()
  }
  arch(128, 503, 119, 493, '#151420', 12, '#493c40')
  arch(128, 494, 106, 466, '#251925', 5, '#d6a869')

  arch(128, 489, 98, 450, '#382630', 5, '#926843')
  c.clip()
  for (let i = 0; i < 18; i++) {
    c.fillStyle = i % 2 ? '#422a24' : '#49302e'
    c.fillRect(30 + i * 11, 30, 10, 460)
  }
  c.fillStyle = '#170f14'
  c.fillRect(126, 30, 4, 480)
  for (const x of [79, 177]) {
    for (const y of [158, 329]) {
      arch(x, y + 118, 33, 136, '#22171a', 3, '#ae794c')
      arch(x, y + 113, 29, 123, '#422b2d', 2, '#674435')
    }
  }
  for (const y of [120, 286, 455]) {
    c.fillStyle = '#151720'
    c.fillRect(0, y, 256, 22)
    c.fillStyle = '#f2bc71'
    c.fillRect(0, y + 2, 256, 2)
    for (let x = 12; x < 256; x += 16) c.fillRect(x, y + 9, 4, 4)
  }
  const random = prng(539)
  for (let i = 0; i < 2800; i++) {
    const x = 30 + random() * 197,
      y = 45 + random() * 449
    c.lineWidth = 0.1 + random() * 0.88
    c.strokeStyle = i % 2 ? '#160c0e50' : '#e4a0672e'
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + (random() - 0.5) * 2.2, y + 18, x, y + 23 + random() * 53)
    c.stroke()
  }
}
function cobbles(g, rand) {
  g.fillStyle = '#433d45'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 16; i++)
    for (let j = -1; j < 12; j++) {
      const x = ((j + (i % 2) * 0.5) * 512) / 12,
        y = i * 32,
        v = 132 + rand() * 85
      const stone = g.createLinearGradient(x, y, x + 6, y + 31)
      stone.addColorStop(0, 'rgb(' + v + ',' + v * 0.97 + ',' + v * 0.92 + ')')
      stone.addColorStop(0.82, 'rgb(' + v * 0.93 + ',' + v * 0.91 + ',' + v * 0.89 + ')')
      stone.addColorStop(1, 'rgb(' + v * 0.74 + ',' + v * 0.72 + ',' + v * 0.69 + ')')
      g.fillStyle = stone
      g.strokeStyle = '#60585b'
      g.beginPath()
      g.roundRect(x + 1, y + 1, 40.8, 30, 3 + rand() * 6)
      g.fill()
      g.stroke()
      g.fillStyle = '#ffffff48'
      g.fillRect(x + 6, y + 2, 30, 1.8)
      for (let k = 0; k < 80; k++) {
        g.fillStyle = k % 2 ? '#fefae226' : '#2a263129'
        g.fillRect(x + 42 * rand(), y + 32 * rand(), 0.6 + rand() * 3, 0.5 + rand() * 2)
      }
    }
}

function oak(g, rand) {
  g.fillStyle = '#e8cbb3'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 630; i++) {
    const x = rand() * 512,
      y = rand() * 512
    g.lineWidth = 1 + rand() * 6
    g.strokeStyle = i % 2 ? '#37131630' : '#fff8cb54'
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + rand() * 10 - 5, y + 52, x, y + 120 * rand())
    g.stroke()
  }
}

export function hamletFinishes(low) {
  const m = finishes(low)
  m.door = new T.MeshBasicMaterial({ map: plate(shopDoor), vertexColors: true, alphaTest: 0.24 })
  const dial = plate(guildDial, low ? 512 : 1024)
  m.dial = new T.MeshLambertMaterial({
    map: dial,
    emissiveMap: dial,
    emissive: 0x5d6073,
    alphaTest: 0.5,
  })
  const paving = plate(cobbles)
  m.paving = new T.MeshLambertMaterial({
    map: paving,
    vertexColors: true,
    bumpMap: low ? null : paving,
    bumpScale: 0.012,
  })
  m.wood = new T.MeshLambertMaterial({ map: plate(oak), vertexColors: true })
  m.panes = new T.MeshBasicMaterial({
    map: plate(marketGlass, low ? 256 : 512, 2),
    vertexColors: true,
    side: T.DoubleSide,
  })
  m.shingles = new T.MeshLambertMaterial({
    map: m.roof.map,
    vertexColors: true,
    side: T.DoubleSide,
  })
  return m
}
