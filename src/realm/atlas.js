import { territories } from './wildlife.js'
import { engraving } from './place-sigils.js'
import { rarityColor } from './rarity.js'
import { chests } from './treasure.js'
import {
  heightAt,
  fenCover,
  springCover, loomCover,
  aqueduct, cloudloom, eyrie, silkFord,
  mistfen,
  moonsail,
  moonCover,
  orchard,
  orchardCover,
  snowCover,
  isClear,
  radius,
  marshRadius,
  noise,
  sites,
  gates,
  tracks,
  prng,
  clamp,
  skyline,
  sunpost,
} from './valley.js'

const half = radius + 14,
  span = 2 * half,
  scale = 1200 / (2 * half)
export { half as atlasHalfSpan }
const tau = Math.PI * 2
const gold = '#dfb66c',
  ivory = '#fff1c6',
  ink = '#07192b'
const polar = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r]
const pins = [...sites, ...gates].map((site) => ({
  x: 0.5 + site.x / span,
  y: 0.5 + site.z / span,
  site,
}))
let parchment, surveyDetail, reliefRaster, innerMap

function sheet() {
  const c = document.createElement('canvas')
  c.width = c.height = 1200
  return c
}

function pen(canvas) {
  const g = canvas.getContext('2d')
  g.setTransform(scale, 0, 0, scale, 600, 600)
  g.lineCap = g.lineJoin = 'round'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  return g
}

function paint(g, fill, stroke, width) {
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = width
    g.stroke()
  }
}

function shape(g, points, fill, stroke, width = 1) {
  g.beginPath()
  for (const [x, y] of points) g.lineTo(x, y)
  if (fill) g.closePath()
  paint(g, fill, stroke, width)
}

function disk(g, x, y, r, fill, stroke, width = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  paint(g, fill, stroke, width)
}

function light(g, x, y, r, color, edge) {
  const wash = g.createRadialGradient(x, y, 0, x, y, r)
  wash.addColorStop(0, color)
  wash.addColorStop(1, edge)
  return wash
}

function star(g, x, y, r, hue) {
  shape(
    g,
    [
      [x, y - r],
      [x + r * 0.21, y - r * 0.2],
      [x + r, y],
      [x + r * 0.2, y + r * 0.2],
      [x, y + r],
      [x - r * 0.2, y + r * 0.2],
      [x - r, y],
      [x - r * 0.2, y - r * 0.2],
    ],
    hue,
  )
}

// Trace 12 m contours from the existing relief samples. Generate only
// the tiles the player actually inspects, then reuse their vector paths.
// Each triangle crosses a particular level on either zero or two edges.
function contourTiles(heights, n, step) {
  const size = 28, width = size * step, columns = Math.ceil((n - 1) / size)
  const cache = []
  const paths = new Path2D()
  for (const line of tracks) {
    paths.moveTo(line[0][0], line[0][1])
    for (let i = 1; i < line.length; i++) paths.lineTo(line[i][0], line[i][1])
  }
  function tile(i, j) {
    const path = new Path2D()
    function triangle(x, z, a, b, c, d) {
      const top = Math.max(a, b, c)
      for (let h = 12 * (1 + Math.floor(Math.min(a, b, c) / 12)); h <= top; h += 12) {
        const ab = (a < h) !== (b < h), ac = (a < h) !== (c < h)
        if (ab) path.moveTo(x + d * (h - a) / (b - a), z)
        if (ac) {
          if (ab) path.lineTo(x, z + d * (h - a) / (c - a))
          else path.moveTo(x, z + d * (h - a) / (c - a))
        }
        if (ab !== ac) {
          const t = (h - b) / (c - b)
          path.lineTo(x + d * (1 - t), z + d * t)
        }
      }
    }
    for (let jz = j * size; jz < Math.min(n - 1, (j + 1) * size); jz++) {
      for (let ix = i * size; ix < Math.min(n - 1, (i + 1) * size); ix++) {
        const k = jz * n + ix, x = (ix + 0.5) * step - half, z = (jz + 0.5) * step - half
        triangle(x, z, heights[k], heights[k + 1], heights[k + n], step)
        triangle(x + step, z + step, heights[k + n + 1], heights[k + n], heights[k + 1], -step)
      }
    }
    return path
  }
  return (g, view, px) => {
    g.save()
    g.beginPath()
    g.arc(0, 0, radius - 5, 0, tau)
    g.clip()
    const low = (v) => Math.max(0, Math.floor((half + v - view.width / 2) / width))
    const high = (v) => Math.min(columns - 1, Math.floor((half + v + view.width / 2) / width))
    g.lineWidth = 0.7 * px
    g.strokeStyle = '#9ce3cf38'
    for (let j = low(view.z); j <= high(view.z); j++)
      for (let i = low(view.x); i <= high(view.x); i++)
        g.stroke(cache[i + j * columns] ??= tile(i, j))
    g.lineWidth = 2.9 * px
    g.strokeStyle = '#0a2330b8'
    g.stroke(paths)
    g.lineWidth = 1.16 * px
    g.strokeStyle = '#f6d594de'
    g.stroke(paths)
    g.restore()
  }
}

// The same height field as the walkable ground. The relief is sampled once
// and cached, so turning, moving or changing the selected site is cheap.
function relief(g) {
  const n = 336,
    step = span / n,
    random = prng(319)
  const raster = document.createElement('canvas')
  raster.width = raster.height = n
  const ctx = raster.getContext('2d')
  const pixels = ctx.createImageData(n, n)
  const heights = new Float32Array(n * n)
  for (let k = 0; k < n * n; k++) {
    const x = ((k % n) + 0.5) * step - half,
      z = (Math.floor(k / n) + 0.5) * step - half
    heights[k] = heightAt(x, z)
  }
  for (let k = 0; k < n * n; k++) {
    const x = ((k % n) + 0.5) * step - half,
      z = (Math.floor(k / n) + 0.5) * step - half
    const h = heights[k]
    // Light broad slopes instead of turning individual elevation samples
    // into bright and dark speckles on the small travel chart.
    const slope = k < n || k >= n * (n - 1) ? 0 :
      heights[k + 1] + heights[k + n] - heights[k - 1] - heights[k - n]
    const shade = clamp(0.054 * slope, -1, 1)
    const high = clamp((h - 12) * 0.035, 0, 1)
    const distance = Math.hypot(x, z)
    const spring = springCover(x, z)
    const snow = snowCover(x, z, distance) * (1 - spring)
    const grain = random() * 4 + 7 * noise(x / 78, z / 78)
    pixels.data[4 * k] = 14 + 20 * high + 18 * shade + grain + 31 * snow
    pixels.data[4 * k + 1] = 63 - 7 * high + 24 * shade + grain + 51 * snow
    pixels.data[4 * k + 2] = 69 + 7 * high + 22 * shade + grain + 77 * snow
    if (spring) {
      pixels.data[4 * k + 1] += (33 + 11 * noise(z / 100, x / 194)) * spring
      pixels.data[4 * k + 2] += 12 * spring
    }
    if (x > 1000 && z > 0 && z < 650) {
      const wind = loomCover(x, z)
      pixels.data[4 * k] += (39 + 16 * noise(x / 64, z / 96)) * wind
      pixels.data[4 * k + 1] += 29 * wind
      pixels.data[4 * k + 2] -= 14 * wind
    }
    if (z < -923) {
      const veil = moonCover(x, z)
      pixels.data[4 * k] += 12 * veil
      pixels.data[4 * k + 1] += 18 * veil
      pixels.data[4 * k + 2] += 74 * veil
    }
    if (z > 662 && x < -520) {
      const reed = fenCover(x, z, distance) * clamp((69 - h) / 14, 0, 1)
      pixels.data[4 * k] += 9 * reed
      pixels.data[4 * k + 1] += 45 * reed
      pixels.data[4 * k + 2] += 21 * reed
    }
    if (z > 340 && x > 454) {
      const gold = orchardCover(x, z, distance) * clamp((h - 35) / 32, 0, 1)
      pixels.data[4 * k] += 76 * gold
      pixels.data[4 * k + 1] += 22 * gold
      pixels.data[4 * k + 2] -= 39 * gold
    }
    if (x > 538 && z < -340) {
      const wind = clamp((x - 538) / 153, 0, 1) * clamp((-340 - z) / 205, 0, 1)
      pixels.data[4 * k] += (23 + 12 * noise(x / 48, z / 48)) * wind
      pixels.data[4 * k + 2] -= 19 * wind
    }
    if (z > 880 && h < 46.05 && marshRadius(x, z) < 1.16) {
      pixels.data[4 * k] = 18
      pixels.data[4 * k + 1] = 114 + grain
      pixels.data[4 * k + 2] = 145 + grain
    }
    pixels.data[4 * k + 3] = 255
  }
  surveyDetail = contourTiles(heights, n, step)
  ctx.putImageData(pixels, 0, 0)
  reliefRaster = raster
  g.drawImage(raster, -half, -half, span, span)
  const gridLines = Math.floor(radius / 45)
  for (let i = -gridLines; i <= gridLines; i++) {
    shape(
      g,
      [
        [-half, i * 45],
        [half, i * 45],
      ],
      null,
      '#afdaed20',
      0.6,
    )
    shape(
      g,
      [
        [i * 45, -half],
        [i * 45, half],
      ],
      null,
      '#afdaed20',
      0.6,
    )
  }
  disk(g, 0, 0, radius, light(g, 0, 0, radius, '#01172b00', '#05152d4a'))
}

// Find the lake boundary in polar slices at the rendered water level.
function traceShore() {
  const shore = []
  for (let i = 0; i < 180; i++) {
    let min = 0,
      max = 90
    const a = (i * tau) / 180
    for (let n = 0; n < 9; n++) {
      const r = (min + max) * 0.5
      if (heightAt(...polar(a, r)) < 0) min = r
      else max = r
    }
    shore.push(polar(a, min))
  }
  return shore
}
let lakeOutline
function lake(g) {
  const shore = (lakeOutline ??= traceShore())
  shape(g, shore, light(g, 1, 0, 62, '#053454', '#167696'), '#172a31', 4)
  g.save()
  g.clip()
  for (let i = 1; i <= 3; i++) {
    g.scale(0.93, 0.93)
    shape(g, shore, null, '#8df6fe87', 0.65)
  }
  const rand = prng(23498)
  for (let i = 0; i < 85; i++) {
    const x = (rand() - 0.5) * 158,
      y = (rand() - 0.5) * 91
    shape(
      g,
      [
        [x, y],
        [x + rand() * 10, y],
      ],
      null,
      '#98eeff91',
      0.62,
    )
  }
  g.restore()
  shape(g, [...shore, shore[0]], null, '#e2cf9b', 1.06)
}

function etchings(g) {
  const rand = prng(701)
  const marks = []
  for (let i = 0; i < 440; i++) {
    const a = rand() * tau,
      r = 65 + rand() * (radius - 85),
      [x, y] = polar(a, r)
    const peak = r > 231 && rand() < 0.46
    if (isClear(x, y, 6) || heightAt(x, y) < 2) continue
    const size = peak ? 14 + rand() * 24 : 5 + rand() * 9
    if (marks.some((m) => (x - m.x) ** 2 + (y - m.y) ** 2 < ((m.size + size) * 0.32) ** 2)) continue
    marks.push({ x, y, size, peak })
  }
  for (const { x, y, size, peak } of marks.sort((a, b) => a.y - b.y)) {
    const s = size / 20
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    if (peak) {
      const k = rand() * 7 - 3.5
      const face = [
        [-17, 1],
        [-11, -4],
        [-6 + k * 0.5, -9],
        [-4 + k, -11],
        [k, -20],
        [3 + k, -14],
        [5 + k, -13],
        [10, -5],
        [16, 0],
      ]
      shape(g, [...face, [6, -1], [0, 1], [-6, -2]], '#162c42')
      shape(g, face, null, '#dec9a1', 0.73)
      shape(
        g,
        [
          [k, -20],
          [k - 4, -11],
          [-11, -4],
          [-6, -6],
          [-8, -3],
          [-2 + k, -6],
          [k, -10],
          [k - 1, -11],
        ],
        '#739398',
      )
      shape(
        g,
        [
          [k - 5, -10],
          [k, -20],
          [k + 5, -12],
          [k + 2, -14],
          [k + 2, -10],
          [k - 1, -14],
        ],
        '#e1dfbe',
      )
      for (let j = 0; j < 5; j++) {
        const x = j * 2 + k * 0.8,
          y = -11 + 1.51 * j
        shape(
          g,
          [
            [x, y],
            [x + 2, y + 4],
            [x + 3 + rand() * 3, y + 5 + rand()],
          ],
          null,
          '#55707a',
          0.61,
        )
      }
    } else {
      shape(
        g,
        [
          [-7, 0],
          [-3, -6],
          [-5, -6],
          [-2, -12],
          [-3, -12],
          [0, -20],
          [4, -9],
          [3, -9],
          [6, -5],
          [4, -5],
          [7, 0],
        ],
        '#0b2431',
        '#7fa887',
        0.84,
      )
      shape(
        g,
        [
          [-5, -1],
          [0, -17],
          [0, -3],
        ],
        '#76a68b',
      )
      shape(
        g,
        [
          [0, -4],
          [0, 2],
        ],
        null,
        '#dccba4',
        1,
      )
    }
    g.restore()
  }
}

function roads(g) {
  for (const path of tracks) {
    shape(g, path, null, '#101826', 8)
    shape(g, path, null, '#bd9b5c', 4.6)
    g.setLineDash([2.2, 3.9])
    shape(g, path, null, '#ffe0a0', 1.5)
    g.setLineDash([])
  }
  g.fillStyle = '#152536'
  g.fillRect(-5, -64, 10, 164)
  for (let y = -63; y < 100; y += 3)
    shape(
      g,
      [
        [-4, y],
        [4, y],
      ],
      null,
      '#967c55',
      1.4,
    )
  for (const x of [-4.3, 4.3]) {
    shape(
      g,
      [
        [x, -64],
        [x, 100],
      ],
      null,
      '#ffe5b3',
      1.2,
    )
    for (let y = -60; y < 100; y += 16) disk(g, x, y, 1.55, ivory)
  }
}

function palace(g) {
  g.save()
  g.translate(0, -85)
  shape(
    g,
    [
      [-52, 18],
      [-52, -9],
      [-21, -20],
      [21, -20],
      [52, -9],
      [52, 18],
    ],
    '#203242',
    gold,
    0.9,
  )
  for (const [x, w, h] of [
    [0, 14, 64],
    [-40, 7, 32],
    [40, 7, 32],
    [-22, 8, 46],
    [22, 8, 46],
    [-51, 6, 26],
    [51, 6, 26],
  ]) {
    const a = 17 - h * 0.56
    shape(
      g,
      [
        [x - w, 17],
        [x - w, a],
        [x + w, a],
        [x + w, 17],
      ],
      '#9f875b',
      ink,
      1.4,
    )
    shape(
      g,
      [
        [x, 17],
        [x, a],
        [x + w, a],
        [x + w, 17],
      ],
      '#5d523e',
    )
    shape(
      g,
      [
        [x - w * 1.32, a],
        [x - w * 0.6, a - h * 0.13],
        [x, 17 - h],
        [x + w * 0.6, a - h * 0.13],
        [x + w * 1.32, a],
      ],
      '#24364d',
      gold,
      1.04,
    )
    shape(
      g,
      [
        [x - w * 1.2, a],
        [x, 17 - h],
        [x - w * 0.36, a],
      ],
      '#8eb2c6',
    )
    for (let y = a + 4; y < 15; y += 6) {
      for (const u of [-2, 2])
        shape(
          g,
          [
            [x + u, y],
            [x + u, y + 2],
          ],
          null,
          ivory,
          1.15,
        )
    }
    shape(
      g,
      [
        [x, 17 - h],
        [x, 13 - h],
      ],
      null,
      gold,
      0.83,
    )
    star(g, x, 13 - h, 2.2, ivory)
  }
  shape(
    g,
    [
      [-54, 17],
      [54, 17],
    ],
    null,
    gold,
    1.1,
  )
  g.restore()
}

// Small vignettes carry the landmark silhouette underneath its interactive pin.
function landmarks(g, detail = false) {
  const rnd = prng(831)
  for (const site of sites) {
    if (detail && Math.max(Math.abs(site.x), Math.abs(site.z)) > 440) continue
    const color = '#' + (site.hue ?? 0xffeaab).toString(16).padStart(6, '0')
    g.save()
    g.translate(site.x, site.z)
    if (detail) g.scale(.75, .75)
    if (site === cloudloom) {
      disk(g, 0, 0, 81, light(g, 0, 0, 81, color + '98', color + '00'))
      shape(g, [[0, 14], [-9, 28], [9, 38], [0, 54]], null, gold, 6)
      for (const side of [-1, 1]) {
        shape(g, [[0, -42], [side * 53, -12], [side * 25, 9], [0, 22]], ink, ivory, 5)
        shape(g, [[0, -23], [side * 35, -11], [0, 5]], color, null, 0)
      }
      disk(g, 0, -9, 8, ivory, gold, 3)
    } else if (site === aqueduct) {
      disk(g, 0, 0, 85, light(g, 0, 0, 85, color + 'a2', color + '00'))
      for (const offset of [-36, 0, 36]) {
        g.beginPath()
        g.moveTo(offset - 16, 19)
        g.lineTo(offset - 16, -6)
        g.arc(offset, -6, 16, Math.PI, 2 * Math.PI)
        g.lineTo(offset + 16, 19)
        paint(g, null, ivory, 7)
      }
      shape(g, [[-58, -32], [58, -32]], null, gold, 7)
      for (const dx of [-36, 36]) shape(g, [[dx, -31], [dx, 33]], null, color, 6)
      shape(g, [[-53, 29], [53, 29]], null, color, 6)
      disk(g, 0, 4, 24, ink, gold, 4)
      for (let k = 0; k < 8; k++) shape(g, [[0, 4], [23 * Math.cos(k * tau / 8), 4 + 23 * Math.sin(k * tau / 8)]], null, gold, 2)
    } else if (site === moonsail) {
      disk(g, 0, 0, 76, light(g, 0, 0, 76, color + '9e', color + '00'))
      disk(g, 0, 0, 39, '#142d4e', gold, 3)
      disk(g, 0, 0, 30, null, color, 2)
      shape(g, [[-19, 27], [0, -1], [19, 27]], null, ivory, 4)
      g.rotate(-0.58)
      shape(g, [[-35, -11], [24, -13], [24, 2], [-35, -3]], '#61afcb', ivory, 2)
      shape(g, [[14, -18], [34, -18], [34, 7], [14, 7]], gold, ink, 2)
      disk(g, 0, 0, 7, gold, ink, 2)
      shape(g, [[54,-19],[57,-9],[67,-6],[57,-3],[54,7],[51,-3],[41,-6],[51,-9]], ivory)
    } else if (site === orchard) {
      disk(g, 0, 0, 73, light(g, 0, 0, 73, color + '85', color + '00'))
      shape(g, [[0, -19], [2, -37], [10, -50]], null, gold, 5)
      for (const side of [-1, 1]) {
        g.save()
        g.scale(side, 1)
        g.beginPath()
        g.moveTo(1, -29)
        g.quadraticCurveTo(9, -51, 38, -48)
        g.quadraticCurveTo(28, -30, 1, -29)
        paint(g, '#78994c', ivory, 2)
        shape(g, [[37, 22], [53, 6], [59, -20]], null, gold, 3)
        disk(g, 59, -20, 4, ivory, ink, 1)
        g.restore()
      }
      g.beginPath()
      g.moveTo(0, -18)
      g.bezierCurveTo(52, -45, 40, 39, 0, 33)
      g.bezierCurveTo(-40, 39, -52, -45, 0, -18)
      paint(g, '#be5524', ivory, 3.2)
      disk(g, -17, -8, 5.5, color)
    } else if (site === mistfen) {
      disk(g, 0, 0, 70, light(g, 0, 0, 70, color + '92', color + '00'))
      for (const side of [-1, 1]) {
        g.save()
        g.scale(side, 1)
        shape(g, [[10, 31], [34, 16], [44, -26]], null, gold, 3)
        shape(g, [[45, -18], [43, -36], [52, -53], [54, -32]], ivory, ink, 2)
        shape(g, [[28, 24], [44, 4], [63, -3], [49, 16]], '#458b75', gold, 2.4)
        g.restore()
      }
      disk(g, 0, -32, 7, ink, gold, 3)
      disk(g, 0, 21, 7, gold, ink, 2)
      shape(g, [[-28, 15], [-19, 2], [-16, -18], [0, -29], [16, -18], [19, 2], [28, 15]], '#257c79', ivory, 3)
      shape(g, [[-25, 37], [0, 41], [25, 37]], null, color, 3)
    } else if (site === sunpost) {
      disk(g, 0, 0, 65, light(g, 0, 0, 65, color + '70', color + '00'))
      for (const side of [-1, 1]) {
        g.save()
        g.scale(side, 1)
        for (let i = 0; i < 3; i++) {
          g.beginPath()
          g.moveTo(23, -14 + 11 * i)
          g.quadraticCurveTo(37, -14 + 12 * i, 62 - 7 * i, -37 + 19 * i)
          g.quadraticCurveTo(49 - 4 * i, -10 + 13 * i, 23, 3 + 9 * i)
          g.closePath()
          paint(g, i ? gold : ivory, ink, 2.4)
        }
        g.restore()
      }
      shape(g, [[-31, -23], [31, -23], [31, 23], [-31, 23]], '#1e5557', gold, 3)
      shape(g, [[-31, 23], [0, -3], [31, 23]], '#40887d', gold, 2.4)
      shape(g, [[-31, -23], [0, 4], [31, -23]], ivory, gold, 2.4)
    } else if (skyline.includes(site)) {
      disk(g, 0, 0, 56, light(g, 0, 0, 56, color + '70', color + '00'))
      if (site.id === 'skyport') {
        g.rotate(-0.33)
        shape(
          g,
          [
            [-41, -23],
            [-28, -4],
            [-41, 6],
            [5, -8],
          ],
          gold,
          ink,
          3,
        )
        g.beginPath()
        g.ellipse(0, -12, 37, 17, 0, 0, tau)
        paint(g, color, ink, 3)
        shape(
          g,
          [
            [-34, -11],
            [0, -20],
            [34, -11],
            [0, -4],
          ],
          ink,
          gold,
          2,
        )
        shape(
          g,
          [
            [-21, 5],
            [22, 5],
            [12, 16],
            [-13, 16],
          ],
          gold,
          ink,
          2,
        )
      } else if (site.id === 'frostveil') {
        for (const side of [-1, 1]) {
          g.save()
          g.scale(side, 1)
          g.beginPath()
          g.moveTo(0, -4)
          g.bezierCurveTo(10, -26, 35, -33, 44, -33)
          g.quadraticCurveTo(43, -1, 22, 3)
          g.quadraticCurveTo(40, 17, 19, 37)
          g.quadraticCurveTo(20, 14, 3, 9)
          g.closePath()
          paint(g, color, ink, 3.4)
          disk(g, 24, -12, 7, ink, gold, 2)
          star(g, 24, -12, 4, ivory)
          shape(g, [[3, 2], [13, -5], [19, 1]], null, '#317388', 2)
          g.restore()
        }
        shape(g, [[0, -16], [5, 1], [0, 21], [-5, 1]], gold, ink, 2.5)
      } else if (site.id === 'lotusmere') {
        for (const side of [-1, 1]) {
          shape(
            g,
            [
              [0, 18],
              [side * 23, 17],
              [side * 39, -4],
              [side * 17, 0],
            ],
            color,
            ink,
            3,
          )
        }
        shape(
          g,
          [
            [0, -33],
            [14, -6],
            [0, 18],
            [-14, -6],
          ],
          ivory,
          ink,
          3,
        )
        shape(
          g,
          [
            [-32, 26],
            [32, 26],
          ],
          null,
          gold,
          3,
        )
      } else if (site.id === 'sunfall') {
        // Split waterfall under a sun wheel.
        for (const s of [-1, 1]) {
          shape(
            g,
            [
              [s * 8, -14],
              [s * 27, -9],
              [s * 31, 16],
              [s * 40, 25],
              [s * 12, 22],
            ],
            '#54c9c4',
            ink,
            3,
          )
          shape(
            g,
            [
              [s * 19, -8],
              [s * 20, 11],
              [s * 27, 20],
            ],
            ivory,
            null,
            0,
          )
        }
        disk(g, 0, -14, 23, ink, gold, 3)
        star(g, 0, -14, 19, color)
        disk(g, 0, -14, 7, ivory)
      } else if (site.id === 'starbay') {
        // A split tail flaring above the brass centre pin.
        for (const side of [-1, 1]) {
          g.save()
          g.scale(side, 1)
          g.beginPath()
          g.moveTo(-2, 12)
          g.bezierCurveTo(-2, -25, 20, -15, 45, -39)
          g.bezierCurveTo(42, -6, 22, -13, 8, 12)
          g.closePath()
          paint(g, color, ink, 3)
          g.beginPath()
          g.moveTo(6, -3)
          g.quadraticCurveTo(11, -13, 31, -20)
          paint(g, null, ivory, 2)
          star(g, 23, -34, 5, gold)
          g.restore()
        }
        star(g, 0, -38, 11, ivory)
      } else if (site.id === 'carillon') {
        // Split belfry and twin pinnacles flank the interactive centre pin.
        for (const side of [-1, 1]) {
          g.save()
          g.scale(side, 1)
          shape(
            g,
            [
              [12, 16],
              [12, -18],
              [26, -45],
              [35, -18],
              [35, 16],
            ],
            ink,
            gold,
            3,
          )
          shape(
            g,
            [
              [18, -17],
              [25, -30],
              [30, -17],
              [30, 5],
              [18, 5],
            ],
            color,
          )
          star(g, 26, -45, 8, ivory)
          g.restore()
        }
        shape(
          g,
          [
            [-17, -19],
            [0, -31],
            [17, -19],
          ],
          null,
          gold,
          3,
        )
        star(g, 0, -24, 7, ivory)
        shape(
          g,
          [
            [-39, 17],
            [39, 17],
          ],
          null,
          gold,
          4,
        )
      } else if (site.id === 'moonroot') {
        shape(
          g,
          [
            [-26, 19],
            [-5, 5],
            [0, -29],
            [7, 6],
            [25, 19],
          ],
          gold,
          ink,
          3,
        )
        for (const [x, y] of [
          [-22, -11],
          [21, -15],
          [0, -23],
        ])
          disk(g, x, y, 17, color, ink, 3)
        star(g, 0, -23, 16, ivory)
      } else {
        disk(g, 0, -30, 8, gold, ink, 3)
        disk(g, 0, 14, 9, gold, ink, 3)
        shape(
          g,
          [
            [-29, 12],
            [-21, 0],
            [-16, -23],
            [0, -29],
            [16, -23],
            [21, 0],
            [29, 12],
          ],
          color,
          ink,
          3,
        )
        star(g, 0, -14, 13, ivory)
      }
    } else if (site.spell) {
      disk(g, 0, 0, 51, light(g, 0, 0, 51, color + '6e', color + '00'))
      if (site.id === 'library') {
        for (const sign of [-1, 1]) {
          shape(
            g,
            [
              [0, -17],
              [sign * 12, -29],
              [sign * 34, -34],
              [sign * 34, 9],
              [sign * 14, 13],
              [0, 23],
              [0, -17],
            ],
            '#272849',
            color,
            2,
          )
          for (let i = -15; i <= 5; i += 6)
            shape(
              g,
              [
                [sign * 14, i],
                [sign * 28, i - 5],
              ],
              null,
              gold,
              1.7,
            )
        }
        star(g, 0, -31, 7, ivory)
      } else if (site.id === 'mill') {
        g.save()
        g.rotate(-0.65)
        for (let i = 0; i < 4; i++) {
          shape(
            g,
            [
              [0, 0],
              [0, -40],
              [13, -37],
              [6, -14],
              [0, -14],
            ],
            '#76512d',
            color,
            2,
          )
          g.rotate(Math.PI / 2)
        }
        g.restore()
      } else {
        for (let i = -1; i <= 1; i++) {
          const x = i * 22
          const top = i === 0 ? -35 : -20
          shape(
            g,
            [
              [x - 8, top],
              [x + 7, top],
              [x + 10, 9],
              [x + 15, 16],
              [x - 13, 16],
              [x - 7, 4],
              [x - 8, top],
            ],
            '#125378',
            color,
            1.6,
          )
          shape(
            g,
            [
              [x, top],
              [x + 1, 3],
              [x + 7, 13],
            ],
            null,
            ivory,
            2,
          )
        }
        shape(
          g,
          [
            [-38, 21],
            [38, 21],
          ],
          null,
          color,
          2,
        )
      }
    } else if (site.id === 'rookery' || site.id === 'glasshouse') {
      disk(g, 0, 0, 48, light(g, 0, 0, 48, color + '64', color + '00'))
      for (const side of [-1, 1]) {
        if (site.id === 'rookery') {
          for (let i = 0; i < 3; i++) {
            const x = side * (38 - i * 3),
              y = -31 + i * 12
            shape(
              g,
              [
                [side * 6, 1 + i * 4],
                [x * 0.63, y * 0.55],
                [x, y],
                [x * 0.78, y * 0.65 + 5],
                [side * 10, i * 5 + 5],
              ],
              i === 0 ? color : '#ba7b48',
              gold,
              1,
            )
          }
        } else {
          g.beginPath()
          g.moveTo(side * 31, 10)
          g.bezierCurveTo(side * 31, -18, side * 12, -26, 0, -30)
          g.quadraticCurveTo(side * 17, -18, side * 14, 11)
          paint(g, '#2da19385', color, 1.8)
          shape(
            g,
            [
              [0, -14],
              [side * 29, -5],
              [side * 29, 14],
              [0, 19],
            ],
            null,
            gold,
            1.8,
          )
        }
      }
      star(g, 0, -30, 6, ivory)
    } else if (site.id === 'vesper' || site.id === 'harps') {
      disk(g, 0, 0, 44, light(g, 0, 0, 44, color + '67', color + '00'))
      if (site.id === 'vesper') {
        g.beginPath()
        g.arc(0, 0, 23, Math.PI, Math.PI * 2)
        paint(g, null, color, 3)
        for (const side of [-1, 1])
          shape(
            g,
            [
              [22 * side, 1],
              [22 * side, 12],
              [28 * side, 12],
            ],
            null,
            gold,
            3,
          )
        star(g, 0, -26, 6, ivory)
      } else {
        for (let i = -2; i <= 2; i++) {
          const x = i * 9,
            h = 17 + 12 * Math.cos(i * 1.6)
          shape(
            g,
            [
              [x, 8],
              [x, -h],
            ],
            null,
            color,
            2,
          )
          disk(g, x, -h, 2, ivory)
        }
        shape(
          g,
          [
            [-23, 6],
            [0, 14],
            [23, 6],
          ],
          null,
          gold,
          3,
        )
      }
    } else if (site.species) {
      disk(g, 0, 0, 70, light(g, 0, 0, 70, color + '56', color + '00'))
      if (site.id === 'canopy') {
        for (const side of [-1, 1])
          for (let j = 0; j < 3; j++) {
            const x = side * (26 - j * 8),
              y = -10 - j * 10
            shape(
              g,
              [
                [0, 10],
                [x, y],
              ],
              null,
              gold,
              2,
            )
            disk(g, x, y, 10 + j, '#154d48', color, 1.5)
          }
      } else {
        for (const side of [-1, 1])
          for (let j = 0; j < 3; j++) {
            const x = side * (34 - j * 11),
              h = (j + 1) * 10
            shape(
              g,
              [
                [x - 6, 5],
                [x - 6, -h + 5],
                [x, -h - 8],
                [x + 6, -h + 5],
                [x + 6, 5],
              ],
              ink,
              color,
              1.5,
            )
            shape(
              g,
              [
                [x - 5, -h + 6],
                [x, -h - 7],
                [x, 3],
              ],
              color,
            )
          }
        if (site.id === 'kiln') disk(g, 0, -14, 20, null, color, 3)
        else star(g, 0, -31, 8, ivory)
      }
    } else if (site.id === 'village') {
      for (const [x, y] of [
        [-12, -20],
        [12, -21],
        [0, -31],
      ]) {
        shape(
          g,
          [
            [x - 7, y],
            [x + 7, y],
            [x + 7, y + 14],
            [x - 7, y + 14],
          ],
          '#604633',
          gold,
          1,
        )
        shape(
          g,
          [
            [x - 10, y],
            [x, y - 10],
            [x + 10, y],
          ],
          '#79372a',
          gold,
          1,
        )
        disk(g, x, y + 7, 2.65, '#ffda8f')
      }
    } else if (site.id === 'falls') {
      for (let i = -3; i <= 3; i++) {
        const x = i * 5
        shape(
          g,
          [
            [x * 1.2, -30],
            [x, -26],
            [x * 0.85, -9],
            [x * 1.4, -4],
          ],
          null,
          i % 2 ? '#70d1d9' : '#d1ffff',
          3,
        )
        disk(g, x * 1.5, -4, 4, '#7cd5dc')
      }
    } else if (site.id === 'grove') {
      for (const side of [-1, 1]) {
        shape(
          g,
          [
            [0, 4],
            [side * 14, -16],
            [side * 31, -24],
          ],
          null,
          ink,
          5,
        )
        shape(
          g,
          [
            [0, 4],
            [side * 14, -16],
            [side * 31, -24],
          ],
          null,
          gold,
          1,
        )
      }
      for (let j = 0; j < 72; j++) {
        const x = rnd() * 73 - 36,
          y = -30 + 0.011 * x * x + rnd() * 8 - 6
        shape(
          g,
          [
            [x, y],
            [x, y + rnd() * 23],
          ],
          null,
          '#dc91d998',
          0.84,
        )
        disk(g, x, y, 2 + rnd() * 4, j % 2 ? '#9d6eb2' : '#673e83', '#e3c3e8', 0.5)
      }
    } else if (site.id === 'rift') {
      for (let i = -3; i <= 3; i++) {
        g.save()
        g.rotate(0.39 * i)
        const y = -29 + 3 * Math.abs(i)
        shape(
          g,
          [
            [-5, -4],
            [-5, y + 8],
            [0, y],
            [5, y + 8],
            [5, -4],
          ],
          '#276292',
          color,
          0.85,
        )
        shape(
          g,
          [
            [-5, y + 8],
            [0, y],
            [0, -5],
          ],
          '#b7e2ff',
        )
        star(g, 0, y, 2, ivory)
        g.restore()
      }
    } else if (site.id === 'abbey') {
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = sign * (13 + j * 7),
            y = j === 1 ? -20 : -12
          g.fillStyle = '#87acab'
          g.fillRect(x - 2, y, 4, 14 - y)
          g.fillStyle = ink
          g.fillRect(x - 3, y, 6, 2)
          shape(
            g,
            [
              [x - 5, y],
              [x, y - 12],
              [x + 5, y],
            ],
            '#183554',
            gold,
            0.83,
          )
          star(g, x, y - 12, 2.4, ivory)
        }
        shape(
          g,
          [
            [sign * 33, 12],
            [sign * 12, 12],
          ],
          null,
          gold,
          1.77,
        )
        shape(
          g,
          [
            [sign * 35, 15],
            [sign * 10, 15],
          ],
          null,
          color,
          0.93,
        )
      }
    } else if (site.id === 'observatory') {
      for (let i = 0; i < 3; i++) {
        g.rotate(tau / 3)
        g.beginPath()
        g.ellipse(0, 0, 31, 15, 0, 0, tau)
        paint(g, null, color, 1.2)
        disk(g, 31, 0, 2.5, ivory)
      }
    }
    g.restore()
  }
}

function rim(g) {
  disk(g, 0, 0, radius, null, '#a98951', 1.1)
  disk(g, 0, 0, radius + 8, null, '#e4cc8f94', 0.72)
  for (let i = 0; i < 180; i++) {
    const a = (i * tau) / 180
    shape(
      g,
      [polar(a, radius + 1), polar(a, radius + (i % 5 ? 3 : 7))],
      null,
      i % 5 ? '#c39f6e8a' : gold,
      0.82,
    )
  }
  for (let i = 0; i < 8; i++) {
    const [x, y] = polar((i * tau) / 8, radius + 3.5)
    disk(g, x, y, 5.2, ink)
    star(g, x, y, 5.1, ivory)
  }
  g.save()
  g.translate(355, -351)
  disk(g, 0, 0, 25, null, gold, 0.7)
  disk(g, 0, 0, 20, null, '#cda365b3', 0.5)
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 21 : 33
    shape(
      g,
      [
        [0, 0],
        [-6, -6],
        [0, -r],
        [6, -6],
      ],
      ink,
      ivory,
      0.86,
    )
    shape(
      g,
      [
        [0, 0],
        [-6, -6],
        [0, -r],
      ],
      gold,
    )
    g.rotate(Math.PI / 4)
  }
  disk(g, 0, 0, 3.9, ivory)
  g.fillStyle = ivory
  g.font = 'bold 16px Georgia,serif'
  g.fillText('N', 0, -41)
  g.restore()
  g.fillStyle = ivory
  g.font = 'bold 15px Georgia,serif'
  g.save()
  g.translate(-145, 145)
  g.fillText('50 m', -210, 213)
  shape(
    g,
    [
      [-235, 225],
      [-235, 230],
      [-185, 230],
      [-185, 225],
    ],
    null,
    gold,
    1.61,
  )
  disk(g, -210, 230, 2, ivory)
  g.restore()
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      star(g, side * (311 - 17 * i), side * (277 + 17 * i), i === 1 ? 9 : 3.5, gold)
    }
  }
}

function background() {
  const canvas = sheet(),
    g = pen(canvas)
  g.fillStyle = ink
  g.fillRect(-half, -half, span, span)
  g.save()
  disk(g, 0, 0, radius, ink)
  g.clip()
  relief(g)
  etchings(g)
  lake(g)
  roads(g)
  palace(g)
  landmarks(g)
  g.restore()
  rim(g)
  return canvas
}

function marker(g, site, found, target, compact, unit) {
  const lit = found || site.id === 'home'
  const hue = lit ? '#' + (site.hue ?? 0xffeaab).toString(16).padStart(6, '0') : '#a4b6ca'
  g.save()
  g.translate(site.x, site.z)
  if (target) {
    const magnify = unit ? unit * 0.43 : compact ? 3.1 : 2.05
    g.scale(magnify, magnify)
  } else if (unit) {
    const size = Math.max(0.8, unit * (Math.abs(site.x) + Math.abs(site.z) < 360 ? 0.154 : 0.248))
    g.scale(size, size)
  } else if (compact) g.scale(1.42, 1.42)
  if (lit) disk(g, 0, 0, 32, light(g, 0, 0, 32, hue + 'cb', hue + '00'))
  if (target) {
    disk(g, 0, 0, 22, '#643f22', gold, 2.6)
    for (let i = 0; i < 4; i++) star(g, ...polar((tau * i) / 4, 22), 6, ivory)
  }
  disk(g, 0, 0, 16, ink, lit ? gold : hue, 1.8)
  disk(g, 0, 0, 12, lit ? hue : '#102337', hue, 1.24)
  if (target && typeof Path2D !== 'undefined') {
    engraving(g, site.id, 0, 0, 0.88, lit ? ink : ivory, 2.3)
  } else if (found && site.id !== 'home') {
    shape(
      g,
      [
        [-6, 0],
        [-2, 4],
        [6, -5],
      ],
      null,
      ink,
      3,
    )
  } else if (site.id === 'home') {
    shape(
      g,
      [
        [-6, 7],
        [-6, 0],
        [-8, 0],
        [0, -7],
        [8, 0],
        [6, 0],
        [6, 7],
        [2, 7],
        [2, 2],
        [-2, 2],
        [-2, 7],
      ],
      ink,
    )
  } else {
    shape(
      g,
      [
        [0, -9],
        [6, 0],
        [0, 9],
        [-6, 0],
      ],
      hue,
    )
    shape(
      g,
      [
        [0, -7],
        [4, 0],
        [0, 6],
      ],
      '#19274372',
    )
    star(g, -2, -2, 2.3, ivory)
  }
  g.restore()
}

// Keep pin hit-testing and the chart transform in one coordinate system.
// The close view stays inside the parchment even at the northernmost site.
export function chartCenter(x, z) {
  const width = span / 4, limit = half - width / 2
  return { x: clamp(x, -limit, limit), z: clamp(z, -limit, limit), width }
}

export function chartFrame(target, zoom, center = target) {
  const { x, z, width } = zoom ? chartCenter(center.x, center.z) : { x: 0, z: 0, width: span }
  const marks = zoom
    ? pins.map(({ site }) => ({
        site, x: 0.5 + (site.x - x) / width, y: 0.5 + (site.z - z) / width,
      })).filter((p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1)
    : pins
  return { x, z, width, marks }
}

function itinerary(g, path, px) {
  if (!path || path.points.length < 2) return
  g.save()
  g.beginPath()
  for (const point of path.points) g.lineTo(point.x, point.z)
  paint(g, null, '#03131fdb', px * 5)
  paint(g, null, '#ffbc58', px * 2.7)
  g.setLineDash([3.6 * px, 6 * px])
  paint(g, null, '#fff7cf', px * 1.55)
  g.restore()
}

// A single readable label replaces the overlapping tiny place names.
// Keep it in the bounds of the interactive dial and clear of its controls.
function caption(g, site, frame, zh, px) {
  const text = zh ? site.zh : site.en
  g.save()
  g.translate(frame.x, frame.z)
  g.scale(px, px)
  const edge = frame.width / (2 * px)
  g.font = '750 ' + (edge < 195 ? 12 : 14) + 'px Nunito,"Microsoft JhengHei",sans-serif'
  const w = Math.ceil(g.measureText(text).width) / 2 + 11
  const x = clamp((site.x - frame.x) / px, w + 5 - edge, edge - w - 5)
  const y = (site.z - frame.z) / px
  const z = y > 44 - edge ? y - 31 : y + 31
  g.beginPath()
  g.roundRect(x - w, z - 12, w * 2, 24, 5)
  paint(g, '#071529ec', '#f1cc87', 1)
  g.fillStyle = ivory
  g.fillText(text, x, z + 1)
  g.restore()
}

function pilot(g, p, unit) {
  g.save()
  g.translate(p.x, p.z)
  if (unit) g.scale(unit * 0.53, unit * 0.53)
  g.rotate(p.yaw)
  const hue = '#5dfff4'
  g.beginPath()
  g.moveTo(0, 0)
  g.arc(0, 0, 44, -2.11, -1.03)
  g.closePath()
  paint(g, light(g, 0, 0, 44, hue + 'dc', hue + '00'))
  shape(
    g,
    [
      [0, -13],
      [-9, 9],
      [0, 5],
      [9, 9],
    ],
    hue,
    ink,
    3.5,
  )
  shape(
    g,
    [
      [0, -13],
      [-9, 9],
      [0, 5],
      [9, 9],
    ],
    null,
    '#ffffff',
    1.45,
  )
  g.restore()
}

export function prepareAtlas() {
  parchment ??= background()
  return parchment
}
// A fixed survey per district keeps neighbours still under the pointer.
// The mill anchors the eastern approach but is not a travel destination.
const eastern = site => site.id === eyrie.id || site.gate === eyrie.id || site === silkFord
export function localFrame(points, target = points[0]) {
  const east = eastern(target)
  const local = points.filter(site => eastern(site) === east)
  const bounds = east ? [eyrie, silkFord] : local
  const xs = bounds.map(v => v.x), zs = bounds.map(v => v.z)
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...zs), bottom = Math.max(...zs)
  const x = (left+right)/2, z = (top+bottom)/2
  const width = Math.max(420, Math.ceil(Math.max(right-left, bottom-top) * 1.32))
  const marks = local.map(site => ({
    site, x: 0.5 + (site.x-x)/width, y: 0.5 + (site.z-z)/width,
  }))
  return { x, z, width, marks, east }
}
const gateFrame = localFrame(gates), lootFrame = localFrame(chests)
const insetByTarget = new Map()
for (const frame of [gateFrame, lootFrame, localFrame(gates, eyrie), localFrame(chests, eyrie)]) {
  for (const { site } of frame.marks) insetByTarget.set(site, frame)
}
// Draw this inset once, at its own resolution. Enlarging the 1200 px map
// would leave the bridge and village only a few source pixels wide.
const innerSpan = 2 * Math.ceil(Math.max(...[gateFrame, lootFrame].map(
  f => Math.max(Math.abs(f.x), Math.abs(f.z)) + f.width/2,
)))
function innerSurvey() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d'), zoom = c.width / innerSpan
  g.setTransform(zoom,0,0,zoom,c.width/2,c.height/2)
  g.lineCap = g.lineJoin = 'round'
  g.drawImage(reliefRaster, -half, -half, span, span)
  lake(g)
  roads(g)
  surveyDetail(g, { x:0, z:0, width:innerSpan }, 0.84)
  palace(g)
  landmarks(g, true)
  return c
}
function insetTerrain(g, frame, unit) {
  if (frame.east) {
    // The mill and eyrie are far outside the valley inset. Reuse the
    // relief and cached contour tiles, keeping the paths sharp at any DPI.
    g.drawImage(reliefRaster, -half, -half, span, span)
    surveyDetail(g, frame, unit)
  } else {
    g.drawImage(innerMap ??= innerSurvey(), -innerSpan/2, -innerSpan/2, innerSpan, innerSpan)
  }
  g.fillStyle = light(g, frame.x, frame.z, frame.width * .67, '#06152815', '#061121ab')
  g.fillRect(-half, -half, span, span)
}

function localPilot(g, p, view, px) {
  const dx = p.x-view.x, dz = p.z-view.z
  const r = view.width/2 - 12*px, d = Math.max(Math.abs(dx),Math.abs(dz))
  if (d <= r) return pilot(g,p,px)
  g.save()
  g.translate(view.x + r*dx/d, view.z + r*dz/d)
  g.rotate(Math.atan2(dx,-dz))
  g.scale(px,px)
  disk(g,0,0,10,ink,'#65e3db',1.3)
  shape(g,[[-4,4],[0,-6],[4,4],[0,2]],'#65e3db')
  g.restore()
}
// Coordinates returned to the UI deliberately ignore display resolution.
export function drawAtlas(
  canvas,
  p,
  found,
  target,
  zh,
  opened = null,
  pursuit = null,
  victories = null,
  path = null,
  focus = null,
  fullWatch = false,
) {
  if (canvas.width !== 1200 || canvas.height !== 1200) canvas.width = canvas.height = 1200
  const g = pen(canvas)
  parchment ??= background()
  const inset = opened || (gates.includes(target) && !fullWatch) ? insetByTarget.get(target) : null
  const frame = inset || (sites.includes(target) ? chartFrame(target, !!focus, focus || target) : null)
  const pixels = canvas.clientWidth || 490
  const unit = frame && frame.width / pixels
  if (inset || (frame && focus)) {
    g.scale(span / frame.width, span / frame.width)
    g.translate(-frame.x, -frame.z)
  }
  if (inset) {
    insetTerrain(g, frame, unit)
  } else {
    g.drawImage(parchment, -half, -half, span, span)
    if (frame && focus) surveyDetail(g, frame, unit)
  }
  if (frame) itinerary(g, path, unit)
  if (opened) {
    localPilot(g,p,frame,unit)
    // Draw the selected icon last, even on the compact phone sheet.
    for (const { site: c } of [...frame.marks.filter(mark => mark.site !== target), {site:target}]) {
      const selected = target === c,
        taken = opened.has(c.id)
      const tint = taken ? '#93ccb9' : rarityColor(c.tier)
      g.save()
      g.translate(c.x, c.z)
      const size = unit * (selected ? 0.62 : Math.min(0.51, pixels / 720))
      g.scale(size,size)
      if (selected) disk(g, 0, 0, 24, '#18122694', ivory, 2)
      disk(g, 0, 0, 17, ink, tint, 2)
      g.strokeStyle = tint
      g.lineWidth = 2.5
      if (taken) {
        g.beginPath()
        g.moveTo(-8, 0)
        g.lineTo(-2, 6)
        g.lineTo(9, -6)
        g.stroke()
      } else {
        g.beginPath()
        g.roundRect(-10, -7, 20, 15, [4, 4, 1, 1])
        g.moveTo(-10, 0)
        g.lineTo(10, 0)
        g.stroke()
        g.fillStyle = tint
        g.fillRect(-2, -2, 4, 6)
      }
      g.restore()
    }
    return frame.marks
  }
  if (gates.includes(target)) {
    // Wildlife is found on foot. Keep these smaller than travel destinations.
    for (const h of territories) {
      g.save()
      g.translate(h.x, h.z)
      const print = inset ? Math.min(1, unit * 0.62) : 1
      g.scale(print,print)
      const color = h.hue ? '#' + h.hue.toString(16).padStart(6, '0') : '#cc966b'
      disk(g, 0, 0, h.species && h.species !== h.gate.id ? 10 : 8.35, ink, color, 1.3)
      disk(g, 0, 2.15, 3.1, color)
      for (const side of [-1, 1]) {
        disk(g, 4.2 * side, -1.2, 1.2, ivory)
        disk(g, 1.65 * side, -3.8, 1.36, ivory)
      }
      g.restore()
    }
  }
  for (const s of gates) {
    const selected = s === target,
      visited = found.has(s.id),
      cleared = victories?.has(s.id),
      color = cleared ? '#90f6cd' : visited ? '#ffb779' : '#abbdd1'
    g.save()
    g.translate(s.x, s.z)
    if (inset) {
      const size = unit * Math.min(pixels / 243, selected ? 0.96 : 0.8)
      g.scale(size, size)
    }
    if (selected) disk(g, 0, 0, 22, '#36122996', ivory, 2)
    disk(g, 0, 0, 15, ink, color, 1.9)
    if (inset) engraving(g, s.id, 0, 0, 1, selected ? ivory : color, 1.85)
    else for (const sign of [-1, 1]) {
      shape(
        g,
        [
          [-8 * sign, -9],
          [-4 * sign, -8],
          [8 * sign, 8],
          [6 * sign, 9],
          [-8 * sign, -5],
        ],
        color,
      )
      shape(
        g,
        [
          [1 * sign, 8],
          [8 * sign, 1],
        ],
        null,
        color,
        2,
      )
    }
    // Clearing the fight and reaching the travel pad are distinct. Show
    // the lock even if a ranged attack has already cleared the encounter.
    if (!visited) {
      disk(g, 11, 10, 8.5, ink, ivory, 1)
      g.beginPath()
      g.arc(11, 9, 3, Math.PI, tau)
      paint(g, null, ivory, 1.7)
      g.fillStyle = ivory
      g.fillRect(6.6, 9, 8.8, 6)
    } else if (cleared) {
      disk(g, 11, 10, 8, color, ink, 1)
      shape(
        g,
        [
          [7, 10],
          [10, 13],
          [15, 7],
        ],
        null,
        ink,
        2.5,
      )
    }
    g.restore()
  }
  if (inset) {
    localPilot(g,p,inset,unit)
    if (pixels > 225) caption(g, target, frame, zh, unit)
    return frame.marks
  }
  const compact = (canvas.clientWidth || 1200) < 400
  for (const site of sites) {
    if (site !== target) marker(g, site, found.has(site.id), false, compact, unit)
  }
  if (frame) marker(g, target, found.has(target.id), true, compact, unit)
  if (pursuit) {
    const { x, z } = pursuit
    disk(g, x, z, 10, ink, '#ffde9f', 1)
    g.save()
    g.translate(x, z)
    shape(
      g,
      [
        [0, -9],
        [2, -2],
        [8, 0],
        [2, 2],
        [0, 9],
        [-2, 2],
        [-8, 0],
        [-2, -2],
      ],
      '#ffde9f',
    )
    g.restore()
  }
  pilot(g, p, unit)
  if (!frame) return pins
  if (frame.marks.some((pin) => pin.site === target)) caption(g, target, frame, zh, unit)
  return frame.marks
}

// Only public landmarks set the frame. Accepting a trial replaces a rumor
// with its next step without moving the other tap targets on the map.
export function spiritFrame(entries, p) {
  const chosen = entries.find((e) => e.selected)
  const frame = localFrame(entries.map((e) => e.site.area), chosen.site.area)
  frame.marks = entries.filter((e) => eastern(e.site.area) === frame.east).map((entry) => {
    const { site, point } = entry
    // Keep the pilot visible. Hit testing must use the shifted badge too.
    const offset = Math.hypot(p.x - point.x, p.z - point.z) < 42
      ? (point.x > frame.x ? -52 : 52) : 0
    return {
      site, entry, offset,
      x: 0.5 + (point.x + offset - frame.x) / frame.width,
      y: 0.5 + (point.z - frame.z) / frame.width,
    }
  })
  return frame
}

export function paintSpiritMap(canvas, p, entries) {
  if (canvas.width !== 1200 || canvas.height !== 1200) canvas.width = canvas.height = 1200
  const g = pen(canvas)
  parchment ??= background()
  const frame = spiritFrame(entries, p)
  const unit = frame.width / clamp(canvas.clientWidth || 490, 360, 540)
  g.scale(span / frame.width, span / frame.width)
  g.translate(-frame.x, -frame.z)
  insetTerrain(g, frame, unit)
  const chosen = entries.find((e) => e.selected)
  if (!chosen.owned) {
    const { x, z } = chosen.point
    const length = Math.hypot(x - p.x, z - p.z)
    g.save()
    g.translate(p.x, p.z)
    g.rotate(Math.atan2(z - p.z, x - p.x))
    g.shadowBlur = 7
    g.shadowColor = ink
    // Skip the off-map portion when the traveller is in another district.
    const skip = Math.max(0, Math.floor((length - 1.5 * frame.width) / 40))
    for (let i = 16 + 40 * skip; i < length - 23; i += 10) {
      disk(g, i, 0, 2.1, chosen.tint, ink, 0.6)
      if (i % 40 === 16) star(g, i, 0, 5, ivory)
    }
    g.restore()
  }
  for (const { entry, offset } of frame.marks) {
    const { point, selected, tint, label, hidden, owned, glyph } = entry
    const { x, z } = point
    if (offset) shape(g, [[x, z], [x + offset, z]], null, tint, 1.2)
    const radius = selected ? 23 : 18
    g.save()
    g.translate(x + offset, z)
    g.scale(unit, unit)
    if (selected) {
      disk(g, 0, 0, 50, light(g, 0, 0, 50, tint + '99', tint + '00'))
      disk(g, 0, 0, 29, null, tint, 1.3)
      for (let i = 0; i < 4; i++) {
        star(g, 29, 0, 5, ivory)
        g.rotate(Math.PI / 2)
      }
    }
    if (hidden) {
      g.setLineDash([2, 6])
      disk(g, 0, 0, 39, '#ffdf8e17', gold, 1.5)
      g.setLineDash([])
    }
    disk(g, 0, 0, radius, ink, tint, selected ? 2.4 : 1.7)
    g.save()
    g.scale(radius / 18, radius / 18)
    g.translate(-16, -16)
    g.strokeStyle = tint
    g.lineWidth = 1.85
    g.stroke(new Path2D(glyph))
    g.restore()
    if (owned) {
      disk(g, 13, 13, 7, '#96edcf', ink, 1)
      shape(
        g,
        [
          [10, 13],
          [12, 15],
          [16, 10],
        ],
        null,
        ink,
        2,
      )
    }
    const y = z > frame.z + frame.width * 0.27 ? -radius - 11 : radius + 22
    g.font = 'bold 19px Nunito,"Microsoft JhengHei",sans-serif'
    g.lineWidth = 5
    g.strokeStyle = ink
    g.strokeText(label, 0, y)
    g.fillStyle = selected ? tint : ivory
    g.fillText(label, 0, y)
    g.restore()
  }
  localPilot(g, p, frame, unit)
  return frame.marks
}
