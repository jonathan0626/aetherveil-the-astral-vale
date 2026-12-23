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

// Slate slabs, routed edges and the finer grain of the brass inlays. All
// illumination in this map is baked at construction, including on mobile.
function pavement(c, disk, path, pool, rand) {
  c.fillStyle = ink
  c.fillRect(0, 0, 1024, 2048)
  for (let y = 0; y < 2048; y += 64)
    for (let x = 0; x < 1024; x += 64) {
      const pale = (x + y) % 128 === 0
      const slab = c.createLinearGradient(x, y, x + 42, y + 69)
      slab.addColorStop(0, pale ? '#727489' : '#4b526c')
      slab.addColorStop(0.4, pale ? '#585d76' : '#363e59')
      slab.addColorStop(1, pale ? '#676a83' : '#444765')
      c.fillStyle = slab
      c.fillRect(x + 1, y + 1, 63, 63)
      c.fillStyle = '#071121' + Math.floor(17 + rand() * 42).toString(16)
      c.fillRect(x, y, 64, 64)
      path(
        [
          [x + 2, y + 63],
          [x + 2, y + 2],
          [x + 63, y + 2],
        ],
        null,
        '#dde6ff4b',
        1,
      )
      path(
        [
          [x + 63, y + 2],
          [x + 63, y + 63],
          [x + 2, y + 63],
        ],
        null,
        '#0d122b9e',
        2,
      )
    }
  for (let i = 0; i < 930; i++) {
    const x = rand() * 1024,
      y = rand() * 2048
    const size = rand() * 7 + 1
    const line = []
    for (let j = 0; j < 12; j++) {
      line.push([x + size * j, y + size * (0.61 * j + sin(0.97 * j + i) * 0.42 + rand() * 0.56)])
    }
    path(line, null, i % 2 ? '#dbcab316' : '#10132e24', rand() * 1.95)
  }
  for (let y = 0; y < 2048; y += 64)
    for (let x = 0; x < 1024; x += 64) {
      if ((x + y) % 128) continue
      path(
        [
          [x, y - 6],
          [x - 6, y],
          [x, y + 6],
          [x + 6, y],
        ],
        '#a4834a',
        ink,
        1.3,
      )
      path(
        [
          [x, y - 5],
          [x - 5, y],
          [x, y + 5],
        ],
        '#f6db9d',
      )
    }

  // Dark velvet runner with a narrow herringbone edge. The crossing is
  // physically round even though the rectangular texture uses unequal scales.
  function runner(length) {
    const pile = c.createLinearGradient(-120, 0, 120, 0)
    for (const [stop, color] of [
      [0, '#090e29'],
      [0.22, '#143864'],
      [0.5, '#11254a'],
      [0.78, '#163360'],
      [1, '#080d23'],
    ])
      pile.addColorStop(stop, color)
    c.fillStyle = pile
    c.fillRect(-119, -length, 238, 2 * length)
    for (let y = -length; y < length; y += 3) {
      c.fillStyle = '#c9d0fd11'
      c.fillRect(-119, y, 238, 1)
    }
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      c.fillStyle = '#191a35'
      c.fillRect(118, -length, 23, length * 2)
      for (let y = -length; y < length; y += 9) {
        path(
          [
            [119, y],
            [129, y - 6],
            [140, y],
            [140, y + 8],
            [129, y + 2],
            [119, y + 8],
          ],
          y % 2 ? '#90653e' : '#745234',
        )
        path(
          [
            [119, y],
            [129, y - 6],
            [140, y],
          ],
          null,
          '#d6aa6d',
          1.1,
        )
      }
      for (const [d, w, col] of [
        [141, 2, '#c38e46'],
        [116, 3, gilt],
        [109, 1, pearl],
        [89, 2, gilt],
        [82, 1, pearl],
      ]) {
        c.fillStyle = col
        c.fillRect(d - w / 2, -length, w, length * 2)
      }
      for (let y = -length; y < length; y += 32) {
        path(
          [
            [99, y - 14],
            [93, y],
            [99, y + 14],
            [105, y],
          ],
          '#214875',
          gilt,
          1.5,
        )
        disk(99, y, 2, pearl)
      }
      c.restore()
    }
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, 1024, 1536)
  c.clip()
  c.translate(512, 768)
  c.scale(1, 15 / 17)
  runner(896)
  c.rotate(PI / 2)
  runner(512)
  c.rotate(-PI / 2)
  const enamel = c.createRadialGradient(0, 0, 10, 0, 0, 235)
  enamel.addColorStop(0, '#204c6c')
  enamel.addColorStop(0.6, '#0d2448')
  enamel.addColorStop(1, '#0a1227')
  disk(0, 0, 240, '#130f26', '#b98c5a', 2)
  disk(0, 0, 234, enamel, gilt, 4)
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
  // Inlaid stars in the midnight border and a chain of minute marks.
  for (let i = 0; i < 24; i++) {
    c.rotate(PI / 12)
    disk(0, 165, 5, '#466991', gilt, 1)
    if (i % 2 === 1) {
      path(
        [
          [0, 128],
          [-9, 143],
          [0, 159],
          [9, 143],
        ],
        '#378ea8',
        pearl,
        1,
      )
    }
    path(
      [
        [0, 188],
        [-4, 191],
        [0, 194],
        [4, 191],
      ],
      pearl,
    )
  }
  for (let j = 0; j < 4; j++) {
    for (let y = 270; y < 768; y += 76) {
      path(
        [
          [0, y - 33],
          [-49, y],
          [0, y + 33],
          [49, y],
          [0, y - 33],
        ],
        '#132849',
        '#a888535d',
        1.3,
      )
      path(
        [
          [0, y - 21],
          [-7, y],
          [0, y + 21],
          [7, y],
        ],
        '#bf9e6588',
      )
      for (const s of [-1, 1]) disk(35 * s, y, 3, '#dbc285ab')
    }
    c.rotate(PI / 2)
  }
  // Fan-shaped lamp reflections face the centre aisle. Reapply the
  // contact core last so it stays black beneath each pillar.
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (const z of [-12, -4, 4, 12]) {
      const y = z * 51.2
      pool(338, y, 173, '#0b0921ea')
      pool(254, y, 170, '#ff822b58')
      c.save()
      c.translate(255, y)
      c.scale(1.18, 0.56)
      pool(0, 0, 107, '#ffbd5d80')
      pool(14, 0, 46, '#ffe4a292')
      c.restore()
      pool(338, y, 86, '#080517f9')
      pool(338, y, 59, '#010214ff')
    }
    for (const z of [-8.5, 8.5]) {
      c.save()
      c.translate(476, z * 51.2)
      c.scale(0.39, 1)
      pool(0, 0, 279, '#07071bf2')
      pool(0, 0, 203, '#040719d4')
      c.restore()
    }
    for (const z of [-3.72, 3.72]) pool(504, z * 51.2, 90, '#0b071bf0')
    pool(510, 0, 186, side < 0 ? '#24e9c14a' : '#eb6d543a')
    c.restore()
  }
  pool(402, 745, 147, '#100822ef')
  pool(0, -754, 321, '#249ded5a')
  pool(0, 0, 265, '#fda65f30')
  c.restore()
  // A single brass runner continues from the crossing into each wing.
  // The two ends are reserved for the amber and jade windows.
  c.save()
  c.beginPath()
  c.rect(0, 1536, 1024, 512)
  c.clip()
  c.translate(512, 1792)
  c.scale(1, 41 / 51.2)
  c.rotate(PI / 2)
  runner(512)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(1, s)
    c.translate(0, 286)
    disk(0, 0, 133, ink, gilt, 3)
    disk(0, 0, 122, '#1b344c', pearl, 1.4)
    for (let j = 0; j < 8; j++) {
      c.rotate(PI / 4)
      path(
        [
          [-13, 21],
          [0, 108],
          [13, 21],
          [0, 54],
        ],
        gilt,
        pearl,
        1,
      )
    }
    disk(0, 0, 29, s > 0 ? '#30a491' : '#e3864d', pearl, 2)
    pool(0, 201, 217, s > 0 ? '#60eccb75' : '#f99f5167')
    for (const edge of [-1, 1]) {
      c.save()
      c.translate(edge * 246, -22)
      c.scale(0.31, 1)
      pool(0, 0, 377, '#060b25ea')
      c.restore()
    }
    c.restore()
  }
  c.restore()
  for (let i = 0; i < 4100; i++) {
    c.fillStyle = i % 2 ? '#e5ebff1d' : '#0a0e244f'
    c.fillRect(rand() * 1024, rand() * 2048, 1 + 3 * rand(), 0.8 + rand())
  }
}
function ashlar(c, disk, path, pool, rand) {
  c.fillStyle = '#403d4b'
  c.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 8; y++)
    for (let i = -1; i < 4; i++) {
      const x = i * 64 + (y % 2 ? 32 : 0)
      const tint = 204 + Math.round(rand() * 49)
      const block = c.createLinearGradient(x, y * 32, x + 33, y * 32 + 72)
      block.addColorStop(0, '#f9f5e6')
      block.addColorStop(0.36, 'rgb(' + tint + ',' + tint + ',' + tint + ')')
      block.addColorStop(0.66, '#ccc7ca')
      c.fillStyle = block
      c.fillRect(x, y * 32, 63, 31)
      c.fillStyle = '#1416246a'
      c.fillRect(x + 61, y * 32, 2, 31)
      c.fillStyle = '#ffffff5a'
      c.fillRect(x, y * 32, 61, 2)
      for (let j = 0; j < 4; j++)
        pool(
          x + 60 * rand(),
          y * 32 + 29 * rand(),
          rand() * 11 + 1,
          j % 2 ? '#65587732' : '#fff5b632',
        )
    }
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = i % 2 ? '#fff4cb44' : '#15173833'
    c.fillRect(rand() * 256, rand() * 256, 1 + rand() * 3, rand() * 3)
  }
}

// The nave and wings share one draw. Map from metres instead of repeating
// the main compass and its column shadows in the two smaller rooms.
export function alignPavement(geometry) {
  const { position, uv } = geometry.attributes
  if (!uv) return
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    const wing = Math.abs(x) >= 9.999 && Math.abs(z) <= 6.001
    const u = wing ? (x - Math.sign(x) * 10) / 20 + 0.5 : x / 20 + 0.5
    const row = wing ? 1792 + z * 41 : (z / 34 + 0.5) * 1536
    uv.setXY(i, u, 1 - row / 2048)
  }
}
export function courtMaps(low) {
  const stone = paint(256, 256, false, ashlar)
  const floor = paint(1024, 2048, low, pavement)
  if (floor && !low) floor.anisotropy = 8
  if (stone) stone.wrapS = stone.wrapT = T.RepeatWrapping
  return {
    stone,
    rose: paint(768, 768, low, rose),
    lancet: paint(256, 512, low, lancet),
    floor,
  }
}

// The same embroiderer's pattern is visible on the nave pennants, bed rug
// and coverlet. Highlights follow the warp so a flat card reads as fabric.
function embroidery(c, disk, path, pool, rand) {
  c.translate(128, 256)
  const field = c.createLinearGradient(0, -256, 0, 256)
  field.addColorStop(0, '#11203f')
  field.addColorStop(0.6, '#194477')
  field.addColorStop(1, '#090e23')
  c.fillStyle = field
  c.fillRect(-128, -256, 256, 512)
  for (const x of [122, 115, 98, 94])
    for (const s of [-1, 1]) {
      c.fillStyle = x === 115 ? pearl : gilt
      c.fillRect(s * x - 1, -256, 2, 512)
    }
  for (const y of [-244, -237, -220, -216])
    for (const s of [-1, 1]) {
      c.fillStyle = gilt
      c.fillRect(-115, s * y - 1, 230, 2)
    }
  for (let i = 0; i < 20; i++)
    for (const s of [-1, 1]) {
      const x = s * 106,
        y = i * 22 - 209
      path(
        [
          [x, y - 8],
          [x + 5, y],
          [x, y + 8],
          [x - 5, y],
        ],
        i % 2 ? gilt : pearl,
      )
    }
  for (let i = 0; i < 180; i++)
    disk(rand() * 180 - 90, rand() * 426 - 213, rand() * 1.15 + 0.44, '#fff8dba5')
  for (const s of [-1, 1]) {
    path(
      [
        [-68, s * 83],
        [0, s * 194],
        [68, s * 83],
        [0, s * 151],
        [-68, s * 83],
      ],
      '#234671',
      gilt,
      3,
    )
    path(
      [
        [0, s * 90],
        [-13, s * 132],
        [0, s * 169],
        [13, s * 132],
      ],
      gilt,
    )
    disk(0, s * 197, 6, pearl)
    for (const side of [-1, 1]) {
      const x = side * 86
      path(
        [
          [x, s * 208],
          [x, s * 132],
          [side * 49, s * 184],
          [side * 27, s * 208],
          [x, s * 208],
        ],
        '#857042',
        gilt,
        1,
      )
      disk(side * 70, s * 189, 6, ink, gilt, 2)
    }
  }
  disk(0, 0, 83, '#081736', gilt, 3)
  disk(0, 0, 73, '#245793', pearl, 1)
  for (let i = 0; i < 16; i++) {
    c.rotate(PI / 8)
    path(
      [
        [0, 0],
        [-13, 22],
        [0, i % 2 ? 52 : 72],
        [13, 22],
      ],
      i % 2 ? '#cd884f' : gilt,
      ink,
      2,
    )
    if (i % 2 === 0)
      path(
        [
          [0, 18],
          [0, 69],
          [9, 26],
        ],
        pearl,
      )
  }
  disk(0, 0, 24, '#97edff', gilt, 4)
  disk(0, 0, 14, ink)
  for (let i = -256; i < 256; i += 2) {
    c.fillStyle = '#fff5dc13'
    c.fillRect(-128, i, 256, 1)
  }
  for (let x = -128; x < 128; x++) {
    const a = 0.5 + 0.5 * sin(0.114 * x + sin(0.06 * x))
    c.fillStyle = 'rgba(0,3,15,' + 0.29 * a + ')'
    c.fillRect(x, -256, 1, 512)
  }
}

// Neutral stone veins sampled in world coordinates by the carved trim.
function marble(c, disk, path, pool, rand) {
  c.fillStyle = '#f0ede9'
  c.fillRect(0, 0, 256, 256)
  // Tiled ribbons vary in width and split into translucent calcite veins.
  // Repeat the path at the wrap so the fluting has no hard horizontal seam.
  for (let j = 0; j < 17; j++) {
    const line = [],
      branch = []
    for (let y = 0; y <= 256; y += 2) {
      const t = (y * PI) / 128
      const wobble = 8 * sin(t * 2 + j) + 7 * sin(t * 3 + j * 0.6) + 1.8 * sin(11 * t + j)
      const x = j * 15.45 + wobble + 0.43 * sin(t * 23 + j) + (rand() - 0.5) * sin(t / 2)
      line.push([x, y])
      branch.push([x + 5 * sin(t * 2 + j * 0.43), y])
    }
    for (const shift of [-256, 0, 256]) {
      c.save()
      c.translate(shift, 0)
      path(line, null, '#71658910', 3 + (j % 5))
      path(line, null, j % 3 ? '#93735e40' : '#5549664f', j % 3 ? 0.8 : 1.24)
      path(branch, null, '#6d506134', 0.63)
      c.restore()
    }
  }
  for (let j = 0; j < 5800; j++) {
    c.fillStyle = j % 2 ? '#40273a36' : '#ffffffb0'
    c.fillRect(rand() * 256, rand() * 256, rand() * 1.6, 0.48 + rand() * 1.18)
  }
}
export function courtFinishes(low) {
  const vein = paint(256, 256, low, marble)
  if (vein) vein.wrapS = vein.wrapT = T.RepeatWrapping
  return { vein, fabric: paint(256, 512, low, embroidery) }
}
