import * as T from 'three'
import { finishes } from './citadel-finishes.js'
import { prng } from './valley.js'

function plate(draw) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  draw(g, prng(419))
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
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

function panes(g, rand) {
  const glow = g.createRadialGradient(260, 320, 8, 260, 320, 328)
  glow.addColorStop(0, '#fffee5')
  glow.addColorStop(0.68, '#ffbc62')
  glow.addColorStop(1, '#b54a26')
  g.fillStyle = glow
  g.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 11; j++)
    for (let i = -1; i <= 5; i++) {
      g.beginPath()
      g.moveTo(96 * i + 48 * (j % 2), j * 62 - 124)
      g.lineTo(96 * i + 48 * (j % 2) + 48, j * 62 - 62)
      g.lineTo(96 * i + 48 * (j % 2), j * 62)
      g.lineTo(96 * i + 48 * (j % 2) - 48, j * 62 - 62)
      g.closePath()
      g.fillStyle = rand() < 0.3 ? '#fff3a929' : '#80292717'
      g.fill()
      g.lineWidth = 4
      g.strokeStyle = '#693c23'
      g.stroke()
    }
  g.fillStyle = '#281517'
  for (const x of [0, 246, 492]) g.fillRect(x, 0, 20, 512)
  for (const y of [0, 143, 494]) g.fillRect(0, y, 512, 18)
}

export function hamletFinishes(low) {
  const m = finishes(low)
  const paving = plate(cobbles)
  m.paving = new T.MeshLambertMaterial({
    map: paving,
    vertexColors: true,
    bumpMap: low ? null : paving,
    bumpScale: 0.012,
  })
  m.wood = new T.MeshLambertMaterial({ map: plate(oak), vertexColors: true })
  m.panes = new T.MeshBasicMaterial({ map: plate(panes), vertexColors: true, side: T.DoubleSide })
  m.shingles = new T.MeshLambertMaterial({
    map: m.roof.map,
    vertexColors: true,
    side: T.DoubleSide,
  })
  return m
}
