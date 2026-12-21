import { CanvasTexture, LinearFilter, SRGBColorSpace } from 'three'

// Draw the whole distant world once. The camera scrolls a small margin of the
// texture, so distant islands move more slowly than the academy in the foreground.
export function sky(night, portrait = false, low = false) {
  const canvas = document.createElement('canvas')
  const w = portrait ? 1080 : 1920,
    h = portrait ? 1800 : 1200
  const scale = low ? 0.75 : 1
  canvas.width = w * scale
  canvas.height = h * scale
  const g = canvas.getContext('2d', { alpha: false })
  g.scale(scale, scale)
  let seed = 81813
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function gradient(y1, y2, colors) {
    const brush = g.createLinearGradient(0, y1, 0, y2)
    colors.forEach(([k, c]) => brush.addColorStop(k, c))
    return brush
  }
  function dot(x, y, r, brush) {
    g.fillStyle = brush
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  function bloom(x, y, r, color) {
    const light = g.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    g.fillStyle = light
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }

  g.fillStyle = gradient(
    0,
    h,
    night
      ? [
          [0, '#090f37'],
          [0.2, '#22256e'],
          [0.4, '#6750a4'],
          [0.55, '#cb83b2'],
          [0.68, '#676bc3'],
          [1, '#12173f'],
        ]
      : [
          [0, '#2460ac'],
          [0.25, '#56bbec'],
          [0.45, '#ffefbe'],
          [0.61, '#f5b88a'],
          [0.83, '#bca2ce'],
          [1, '#498bc1'],
        ],
  )
  g.fillRect(0, 0, w, h)
  // High wisps of aurora. Short strokes with related control points produce
  // layered folds without any animated fullscreen shader or extra draw call.
  if (night) {
    g.save()
    g.globalCompositeOperation = 'screen'
    for (let i = 0; i < 3; i++) {
      const base = (0.22 + i * 0.081) * h
      const color = ['#56bdcb', '#8a7cd4', '#ea8bb8'][i]
      for (let n = 0; n <= 95; n++) {
        const f = n / 95,
          y = base - f * f * h * 0.19
        g.beginPath()
        g.moveTo(0, y - 110)
        g.bezierCurveTo(w * 0.32, y + 140, w * 0.64, y - 330 + f * 107, w, y + 4)
        g.strokeStyle = color
        g.globalAlpha = (1 - f) * 0.009
        g.lineWidth = 6 + f * 3
        g.stroke()
      }
    }
    g.restore()
  }
  const moonX = w * (portrait ? 0.187 : 0.508),
    moonY = h * (portrait ? 0.212 : 0.16)
  const r = portrait ? 47 : 59
  bloom(moonX, moonY, r * 5, night ? '#bccaff77' : '#fffbcfef')
  bloom(moonX, moonY, r * 2, night ? '#ffd8aa63' : '#ffedb588')
  if (night) {
    for (let i = 0; i < 1250; i++) {
      const x = random() * w,
        y = random() * h
      if (Math.hypot(x - moonX, y - moonY) < r * 1.13) continue
      const size = 0.65 + random() ** 4 * 1.55
      dot(x, y, size, random() > 0.55 ? '#ffffffbd' : '#b7e9ff96')
      if (i % 17 === 0) {
        bloom(x, y, 14, '#ffe8b887')
        g.fillStyle = '#fff9c8'
        g.fillRect(x - size * 3, y - 0.69, 6 * size, 1.38)
        g.fillRect(x - 0.69, y - size * 4, 1.38, 8 * size)
      }
    }
    g.save()
    g.translate(moonX, moonY)
    g.rotate(0.19)
    g.beginPath()
    g.arc(0, 0, r, -1.68, 2.9)
    g.bezierCurveTo(0.43 * r, 0.48 * r, 0.61 * r, -0.57 * r, -0.11 * r, -0.99 * r)
    g.fillStyle = gradient(-r, r, [
      [0, '#fffdf0'],
      [0.65, '#fff7cb'],
      [1, '#ffd783'],
    ])
    g.fill()
    g.restore()
    for (const [x, y, s] of [
      [0.36, 0.125, 60],
      [0.837, 0.236, 78],
      [0.145, 0.34, 48],
    ]) {
      const px = x * w,
        py = y * h
      const streak = g.createLinearGradient(px, py, px + s, py - s * 0.49)
      streak.addColorStop(0, '#fff2c8cc')
      streak.addColorStop(1, '#ffe5ed00')
      g.strokeStyle = streak
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(px, py)
      g.lineTo(px + s, py - 0.49 * s)
      g.stroke()
      bloom(px, py, 9, '#fff4addd')
    }
  } else dot(moonX, moonY, r * 0.92, '#fffce0')

  // Backlit cloud banks. Each bank has one outline and a colour wash,
  // so translucent lobes don't leave a string of overlapping scallops.
  function clouds(y, spread, top, base) {
    const c = gradient(y - 1.6 * spread, y + 1.5 * spread, [
      [0, top],
      [0.39, base],
      [1, base.slice(0, 7) + '00'],
    ])
    g.beginPath()
    g.moveTo(-100, y)
    let x = -100,
      cy = y
    while (x < w + 100) {
      const len = spread * (0.25 + random() * 0.95),
        next = y + spread * (Math.sin(x * 0.009) * 0.28 + 0.41 * random())
      g.bezierCurveTo(
        x + len * 0.17,
        cy - 0.55 * len,
        x + 0.86 * len,
        next - 0.78 * len,
        x + len,
        next,
      )
      cy = next
      x += len
    }
    g.lineTo(x, h + 10)
    g.lineTo(-100, h + 10)
    g.fillStyle = c
    g.fill()
  }
  function island(x, y, r, far = false) {
    const color = night ? (far ? '#504994' : '#292858') : far ? '#89a8ca' : '#577fa8'
    g.save()
    g.translate(x, y)
    g.scale(r / 140, r / 140)
    // Suspended masonry and two thin waterfalls.
    for (const xx of [-36, 57]) {
      g.fillStyle = gradient(0, 260, [
        [0, night ? '#9fceebcc' : '#fff8f0cd'],
        [1, '#b9cbff00'],
      ])
      g.fillRect(xx, 0, 5, 270)
      g.fillRect(xx + 8, 20, 1, 240)
    }
    g.fillStyle = color
    g.beginPath()
    g.moveTo(-140, -1)
    g.quadraticCurveTo(0, -20, 140, 0)
    for (let j = 0; j <= 20; j++) {
      const v = 1 - j * 0.1
      g.lineTo(v * 140, 4 + (1 - Math.abs(v)) * (38 + random() * 55))
    }
    g.closePath()
    g.fill()
    for (let i = 0; i < 30; i++) {
      const px = random() * 246 - 123,
        s = 13 + random() * 32
      for (let k = 0; k < 3; k++) {
        const y = -s + (k * s) / 3,
          a = s * (0.13 + 0.055 * k)
        g.beginPath()
        g.moveTo(px - a, y + s * 0.47)
        g.lineTo(px, y - 0.27 * s)
        g.lineTo(px + a, y + s * 0.47)
        g.fill()
      }
    }
    function tower(px, tall, width) {
      g.fillStyle = color
      g.fillRect(px - width / 2, -tall, width, tall)
      g.beginPath()
      g.moveTo(px - width * 0.7, -tall)
      g.lineTo(px, -tall - width * 1.55)
      g.lineTo(px + width * 0.7, -tall)
      g.fill()
      g.fillRect(px - 0.75, -tall - width * 1.55 - 12, 1.5, 15)
      g.fillStyle = night ? '#ffde9a' : '#e5e2cb'
      for (let i = 0; i < 2; i++) g.fillRect(px + width * (i - 0.58) * 0.34, -tall + 6, 2.6, 6)
      g.fillStyle = color
    }
    tower(-43, 53, 22)
    tower(8, 68, 44)
    tower(36, 103, 23)
    tower(62, 48, 15)
    g.restore()
  }
  clouds(h * 0.37, 85, night ? '#cd9cdabb' : '#fff9ee', '#a4b1d355')
  island(0.025 * w, 0.315 * h, 143)
  island(0.933 * w, 0.343 * h, 173)
  island(0.475 * w, 0.385 * h, 93, true)
  clouds(0.44 * h, 130, night ? '#eab5ce' : '#fffef7', night ? '#816bbaa8' : '#ffdebabc')
  clouds(0.54 * h, 95, night ? '#ae92d3' : '#fff9e3', night ? '#5d60acc0' : '#ffd7caba')
  island(0.12 * w, 0.664 * h, 57, true)
  island(0.881 * w, 0.743 * h, 74, true)
  for (const [y, s] of [
    [0.72, 135],
    [0.86, 155],
    [0.989, 120],
  ]) {
    clouds(h * y, s, night ? '#b69bce' : '#fff4da', night ? '#484b96cf' : '#a9b8e1cf')
  }
  for (let i = 0; i < 130; i++) {
    const x = random() * w,
      y = (0.34 + random() * 0.66) * h,
      len = 35 + random() * 190
    g.save()
    g.translate(x, y)
    g.scale(1, 0.07 + random() * 0.14)
    bloom(0, 0, len, night ? '#cfcfff2f' : '#ffffff6d')
    g.restore()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = LinearFilter
  return texture
}
