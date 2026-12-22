import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// Each plate is a whole branch with its own leaves, veins and highlights.
// Building the cutouts once keeps the forest independent of external assets.
function paint(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')
  g.scale(size / 512, size / 512)
  g.lineCap = 'round'
  draw(g)
  const image = new CanvasTexture(canvas)
  image.colorSpace = SRGBColorSpace
  return image
}

function stroke(g, x, y, u, v, width, color) {
  g.lineWidth = width
  g.strokeStyle = color
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.stroke()
}

// A folded, pointed blade, with the midrib running from stem to tip.
function leaf(g, x, y, u, v, width, light, shade) {
  const length = Math.hypot(u, v) || 1
  const dx = (width * v) / length
  const dy = (-width * u) / length
  g.fillStyle = shade
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(x + u * 0.2 + dx, y + v * 0.2 + dy, x + u, y + v)
  g.quadraticCurveTo(x + u * 0.5 - dx, y + v * 0.5 - dy, x, y)
  g.fill()
  g.fillStyle = light
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(x + u * 0.3 + dx, y + v * 0.3 + dy, x + u, y + v)
  g.fill()
}

export function crownPlate(random, low) {
  return paint(low ? 256 : 512, (g) => {
    const grey = (tone) => 'rgb(' + tone + ' ' + tone + ' ' + tone + ')'
    function spray(x, y, angle, length, depth) {
      const dx = Math.sin(angle) * length
      const dy = -Math.cos(angle) * length
      stroke(g, x, y, x + dx, y + dy, 1.9 * depth + 1, '#6e6565')
      if (depth) {
        for (const side of [-1, 1, 0]) {
          const k = side ? 0.52 + random() * 0.36 : 1
          const heading = angle + side * (0.47 + random() * 0.54) + random() * 0.2 - 0.1
          spray(x + dx * k, y + dy * k, heading, length * (0.67 + random() * 0.09), depth - 1)
        }
      } else {
        for (let i = 0; i < 10; i++) {
          const k = random()
          const a = angle + (random() - 0.5) * 3.9
          const d = 22 + random() * 26
          const light = Math.floor(114 + random() * 82 + k * 55)
          leaf(
            g,
            x + dx * k,
            y + dy * k,
            Math.sin(a) * d,
            -Math.cos(a) * d,
            d * 0.49,
            grey(light + 18),
            grey(light * 0.8),
          )
        }
      }
    }
    spray(256, 490, 0, 161, 3)
    spray(256, 478, -0.76, 127, 2)
    spray(256, 479, 0.8, 119, 2)
  })
}

// Cascades of wisteria. The wider end of each raceme hangs from the limb.
export function blossomPlate(random) {
  return paint(256, (g) => {
    for (let i = 0; i < 15; i++) {
      const origin = 42 + i * 30
      const count = 12 + Math.floor(18 * random())
      const phase = random() * 6.28
      const crown = 411 + 44 * Math.sin(phase) - 0.19 * Math.abs(origin - 256)
      let x = 256,
        y = 498
      for (let j = 0; j < count; j++) {
        const u = origin + Math.sin(j * 0.3 + phase) * 12
        const v = crown - j * 11
        stroke(g, x, y, u, v, 3, '#817673')
        x = u
        y = v
        const d = 17 * (1.21 - (j * 0.72) / count)
        leaf(
          g,
          x,
          y,
          (j % 2 ? 1 : -1) * d,
          -d * 1.32,
          d * 1.3,
          j % 3 ? '#fdf9ff' : '#d7bbeb',
          j % 4 ? '#bd92b9' : '#fff2c9',
        )
      }
    }
  })
}

export function firPlate(random, low) {
  return paint(low ? 256 : 512, (g) => {
    stroke(g, 256, 502, 256, 40, 7, '#655849')
    for (let tier = 0; tier < 10; tier++) {
      for (const side of [-1, 1]) {
        const length = 208 - tier * 16 + random() * 21
        const start = 491 - 42 * tier - 8 * random()
        const end = start - (138 - tier * 7) * (0.7 + random() * 0.3)
        stroke(g, 256, start, 256 + side * length, end, 3, '#988c6f')
        for (let i = 0; i < 9; i++) {
          const f = i / 9
          const x = 256 + f * length * side
          const y = start + (end - start) * f
          const u = side * (5 + 62 * random()) * (1 - 0.045 * tier)
          const v = -(15 + random() * 68)
          const tone = ['#aaaa97', '#bebeb6', '#7f8076', '#dbdec4'][Math.floor(random() * 4)]
          stroke(g, x, y, x + u, y + v, 3.5, tone)
          for (let j = 0; j < 12; j++) {
            const g1 = j / 12
            const a = (j % 2 ? 1 : -1) * random() * 0.93 + side * 0.5
            const d = 14 + random() * 12
            stroke(
              g,
              x + u * g1,
              y + v * g1,
              x + u * g1 + Math.sin(a) * d,
              y + v * g1 - Math.cos(a) * d,
              2.4,
              j % 3 ? tone : '#eeeece',
            )
          }
        }
      }
    }
  })
}

export function meadowPlate(random, flowers) {
  return paint(256, (g) => {
    for (let i = 0; i < 82; i++) {
      const x = 36 + 440 * random()
      const top = random() * (flowers ? 239 : 313) + Math.abs(x - 254) * 0.52 + (flowers ? 143 : 24)
      const bend = (x - 250) * 0.13 + (random() - 0.36) * 84
      const shade = ['#264338', '#3c6656', '#55824e', '#829b57', '#93a95c'][i % 5]
      g.fillStyle = shade
      g.beginPath()
      g.moveTo(x, 512)
      g.quadraticCurveTo(x, 365, x + bend, top)
      g.quadraticCurveTo(x + 12, 320, x + 17 * random() + 5, 512)
      g.fill()
    }
    if (!flowers) return
    for (let i = 0; i < 14; i++) {
      const x = 22 + random() * 468
      const top = 45 + random() * 193
      const bend = (x - 256) * 0.1 + (random() - 0.5) * 33
      stroke(g, x - bend, 511, x, top, 4, '#87a960')
      for (let k = 0; k < 5; k++) {
        leaf(
          g,
          x - bend * (0.38 + 0.1 * k),
          top + (511 - top) * (0.38 + 0.1 * k),
          (k % 2 ? -1 : 1) * (30 + 50 * random()),
          -47,
          22,
          '#76a656',
          '#48784a',
        )
      }
      const colors = [
        ['#b88aff', '#8455e4'],
        ['#ffe3ff', '#e591fc'],
        ['#8f8bff', '#6856cc'],
        ['#dffbff', '#8dcdf6'],
      ][i % 4]
      // Sprays of small periwinkle bells, brighter at their tips.
      for (let j = 8; j >= 0; j--) {
        const y = top + 13 * j
        const u = (j % 2 ? -1 : 1) * (13 + j * 2)
        leaf(g, x - j * bend * 0.03, y, u, -24, 20, ...colors)
        stroke(g, x, y - 4, x + u * 0.6, y - 19, 3, '#ffebbd')
      }
    }
  })
}

export function barkPlate(random) {
  const map = paint(256, (g) => {
    g.fillStyle = '#816252'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 1100; i++) {
      const x = random() * 512
      const y = random() * 512
      const w = 1 + random() ** 2 * 8
      const h = 12 + random() * 190
      const tone = i % 2 ? '#25193255' : '#ecdca32d'
      for (const v of [y, y - 512]) {
        stroke(g, x, v, x + 6, v + h * 0.36, w, tone)
        stroke(g, x + 6, v + h * 0.36, x - 1, v + h, w * 0.52, tone)
      }
    }
  })
  map.wrapS = map.wrapT = RepeatWrapping
  return map
}

export function glowPlate() {
  return paint(64, (g) => {
    const halo = g.createRadialGradient(256, 256, 0, 256, 256, 256)
    halo.addColorStop(0, '#ffffff')
    halo.addColorStop(0.11, '#ffffee')
    halo.addColorStop(0.24, '#ffef9d88')
    halo.addColorStop(0.5, '#fff6c32a')
    halo.addColorStop(1, '#fff9d100')
    g.fillStyle = halo
    g.fillRect(0, 0, 512, 512)
  })
}
