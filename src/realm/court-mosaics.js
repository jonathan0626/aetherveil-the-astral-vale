import * as T from 'three'
import { prng } from './valley.js'

const { PI, cos, sin } = Math
const ink = '#0d172e',
  gilt = '#e9b45e',
  pearl = '#fff1bc'

// The glazier works in normalized coordinates so the low preset preserves every
// facet and line in the same place, using a quarter of the texture memory.
function paint(width, height, low, draw) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const size = low ? 0.5 : 1
  canvas.width = width * size
  canvas.height = height * size
  const c = canvas.getContext('2d')
  c.scale(size, size)
  const finish = (color, outline, weight) => {
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    if (outline) {
      c.strokeStyle = outline
      c.lineWidth = weight
      c.stroke()
    }
  }
  function disk(x, y, r, color, outline, weight = 3) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * PI)
    finish(color, outline, weight)
  }
  function path(points, color, outline, weight = 3) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (color) c.closePath()
    finish(color, outline, weight)
  }
  function pool(x, y, r, color) {
    const fill = c.createRadialGradient(x, y, 0, x, y, r)
    fill.addColorStop(0, color)
    fill.addColorStop(1, color.slice(0, 7) + '00')
    disk(x, y, r, fill)
  }
  draw(c, disk, path, pool, prng(3932))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = low ? 2 : 4
  return map
}

function rose(c, disk, path, pool) {
  c.translate(384, 384)
  disk(0, 0, 383, ink, gilt, 2)
  disk(0, 0, 366, null, gilt)
  disk(0, 0, 306, '#153456', gilt, 6)
  for (let i = 0; i < 60; i++) {
    c.rotate(PI / 30)
    path(
      [
        [0, 358],
        [0, i % 5 ? 346 : 325],
      ],
      null,
      pearl,
      i % 5 ? 3 : 6,
    )
    if (i % 5) continue
    disk(0, 315, 11, '#40dcee', ink, 5)
    const dye = c.createLinearGradient(0, 62, 0, 299)
    dye.addColorStop(0, '#ee8757')
    dye.addColorStop(0.42, pearl)
    dye.addColorStop(0.71, '#7ae9ff')
    dye.addColorStop(1, '#1d71d6')
    c.beginPath()
    c.moveTo(0, 76)
    c.bezierCurveTo(35, 155, 92, 243, 0, 299)
    c.bezierCurveTo(-92, 243, -35, 155, 0, 76)
    c.fillStyle = dye
    c.fill()
    for (const [w, col] of [
      [12, ink],
      [4, gilt],
    ]) {
      c.strokeStyle = col
      c.lineWidth = w
      c.stroke()
    }
    path(
      [
        [0, 94],
        [27, 204],
        [0, 271],
        [-27, 204],
      ],
      i % 10 ? '#2884ce' : '#13b3dc',
      ink,
      4,
    )
    path(
      [
        [0, 115],
        [10, 204],
        [0, 256],
        [-10, 204],
      ],
      pearl,
    )
    c.rotate(PI / 12)
    disk(0, 279, 25, '#076398', ink, 6)
    disk(0, 279, 12, '#ffda66', pearl)
    path(
      [
        [0, 105],
        [18, 215],
        [0, 247],
        [-18, 215],
      ],
      '#5376de',
      ink,
    )
    c.rotate(-PI / 12)
  }
  disk(0, 0, 98, ink, gilt, 6)
  for (let i = 0; i < 8; i++) {
    c.rotate(PI / 4)
    path(
      [
        [-27, 26],
        [0, i % 2 ? 132 : 88],
        [27, 26],
      ],
      pearl,
      gilt,
    )
  }
  disk(0, 0, 47, pearl, gilt, 6)
  pool(0, 0, 180, '#ffbf5b80')
}

function lancet(c, disk, path, pool, rand) {
  c.beginPath()
  c.moveTo(12, 500)
  c.lineTo(12, 175)
  c.quadraticCurveTo(12, 83, 128, 8)
  c.quadraticCurveTo(244, 83, 244, 175)
  c.lineTo(244, 500)
  c.closePath()
  c.strokeStyle = ink
  c.lineWidth = 18
  c.stroke()
  c.strokeStyle = gilt
  c.lineWidth = 4
  c.stroke()
  c.clip()
  const light = c.createLinearGradient(0, 50, 0, 504)
  light.addColorStop(0, '#3776c8')
  light.addColorStop(0.47, '#85d6ff')
  light.addColorStop(0.84, '#ffdda0')
  light.addColorStop(1, '#c1683d')
  c.fillStyle = light
  c.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 13; j++) {
      const x = i * 44 + (j % 2 ? 22 : 0),
        y = j * 46
      path(
        [
          [x, y - 46],
          [x - 22, y],
          [x, y + 46],
          [x + 22, y],
        ],
        rand() < 0.5 ? '#31298930' : '#fff8ab49',
        ink,
        2,
      )
    }
  pool(120, 280, 180, '#fff7e589')
  for (const x of [67, 189]) {
    c.beginPath()
    c.moveTo(x - 61, 508)
    c.lineTo(x - 61, 258)
    c.quadraticCurveTo(x - 59, 178, x, 127)
    c.quadraticCurveTo(x + 59, 178, x + 61, 258)
    c.lineTo(x + 61, 508)
    c.strokeStyle = ink
    c.lineWidth = 18
    c.stroke()
    c.strokeStyle = gilt
    c.lineWidth = 3
    c.stroke()
  }
  disk(128, 104, 50, ink, gilt)
  c.translate(128, 104)
  for (let i = 0; i < 8; i++) {
    path(
      [
        [-9, 8],
        [0, 43],
        [9, 8],
      ],
      pearl,
    )
    c.rotate(PI / 4)
  }
  disk(0, 0, 15, '#4accff')
}

function pavement(c, disk, path, pool, rand) {
  c.fillStyle = ink
  c.fillRect(0, 0, 1024, 1536)
  for (let y = 0; y < 1536; y += 64)
    for (let x = 0; x < 1024; x += 64) {
      const color = (x + y) % 128 ? '#5e6980' : '#45506c'
      c.fillStyle = color
      c.fillRect(x + 1, y + 1, 63, 63)
      c.fillStyle = '#cfdfed28'
      c.fillRect(x + 2, y + 2, 62, 1)
      c.fillStyle = '#051025' + Math.floor(17 + rand() * 43).toString(16)
      c.fillRect(x, y, 64, 64)
      path(
        [
          [x, y - 5],
          [x - 5, y],
          [x, y + 5],
          [x + 5, y],
        ],
        gilt,
        ink,
        1,
      )
    }
  for (let i = 0; i < 1450; i++) {
    const x = rand() * 1024,
      y = rand() * 1536,
      r = rand() * 78
    path(
      [
        [x, y],
        [x + r * 0.54, y + r * 0.26],
        [x + r, y + r * 0.27],
      ],
      null,
      '#ece7d40b',
      rand() * 3,
    )
  }
  // Indigo runner, pinstripes, and the radial clock inset into the crossing.
  c.translate(512, 768)
  for (let j = 0; j < 2; j++) {
    c.fillStyle = '#111e3b'
    c.fillRect(-119, -768, 238, 1536)
    for (const s of [-1, 1]) {
      for (const [d, w, col] of [
        [116, 3, gilt],
        [108, 1, pearl],
        [88, 2, gilt],
        [82, 1, pearl],
      ]) {
        c.fillStyle = col
        c.fillRect(s * d - w / 2, -768, w, 1536)
      }
      for (let y = -768; y < 768; y += 32) {
        const x = s * 98
        path(
          [
            [x, y - 14],
            [x - 6, y],
            [x, y + 14],
            [x + 6, y],
          ],
          '#214875',
          gilt,
          1.5,
        )
        disk(x, y, 2, pearl)
      }
    }
    c.rotate(PI / 2)
  }
  disk(0, 0, 234, ink, gilt, 4)
  for (const r of [226, 196, 182, 110, 69]) disk(0, 0, r, null, gilt, r === 182 ? 4 : 2)
  for (let i = 0; i < 48; i++) {
    c.rotate(PI / 24)
    path(
      [
        [0, 223],
        [0, i % 4 ? 212 : 199],
      ],
      null,
      pearl,
      3,
    )
    if (i % 3) continue
    const r = i % 6 ? 112 : 178
    path(
      [
        [0, 0],
        [-27, 50],
        [0, r],
      ],
      '#aa7235',
      pearl,
      1.3,
    )
    path(
      [
        [0, 0],
        [27, 50],
        [0, r],
      ],
      '#ecd38d',
      gilt,
      1.3,
    )
  }
  disk(0, 0, 30, '#305d83', gilt, 6)
  // Contact darkening and pools of amber cast by paired lanterns.
  c.scale(-1, -1)
  for (const s of [-1, 1]) {
    for (const z of [-12, -4, 4, 12]) {
      pool(s * 338, z * 45.18, 137, '#09081aca')
      pool(s * 338, z * 45.18, 80, '#080419ee')
      pool(s * 235, z * 45.18, 143, '#ff992e48')
    }
    pool(s * 510, 0, 220, s > 0 ? '#24e9c14a' : '#eb6d543a')
  }
  pool(0, 609, 296, '#249ded71')
  pool(0, 0, 270, '#fda65f2f')
}

function ashlar(c, disk, path, pool, rand) {
  c.fillStyle = '#403d4b'
  c.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 8; y++)
    for (let i = -1; i < 4; i++) {
      const x = i * 64 + (y % 2 ? 32 : 0)
      const tint = 204 + Math.round(rand() * 49)
      c.fillStyle = 'rgb(' + tint + ',' + tint + ',' + tint + ')'
      c.fillRect(x, y * 32, 63, 31)
      c.fillStyle = '#1416246a'
      c.fillRect(x + 61, y * 32, 2, 31)
      c.fillStyle = '#ffffff5a'
      c.fillRect(x, y * 32, 61, 2)
    }
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = i % 2 ? '#fff4cb44' : '#15173833'
    c.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, rand() * 3)
  }
}

export function courtMaps(low) {
  const stone = paint(256, 256, false, ashlar)
  if (stone) stone.wrapS = stone.wrapT = T.RepeatWrapping
  return {
    stone,
    rose: paint(768, 768, low, rose),
    lancet: paint(256, 512, low, lancet),
    floor: paint(1024, 1536, low, pavement),
  }
}
