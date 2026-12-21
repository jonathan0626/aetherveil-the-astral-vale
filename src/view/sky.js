import * as T from 'three'

// Paint a distant paper-cut skyline once per palette change. Gameplay draws
// a single background texture, independent of the view's zoom and rotation.
export function sky(night) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1280
  const g = c.getContext('2d'),
    w = c.width,
    h = c.height
  let seed = 1551
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grad = g.createLinearGradient(0, 0, 0, h)
  const palette = night
    ? ['#151345', '#322978', '#6961aa', '#455193', '#182b64']
    : ['#3477b7', '#6bbbe5', '#ffdeae', '#afabc9', '#4988b4']
  palette.forEach((col, i) => grad.addColorStop([0, 0.23, 0.47, 0.69, 1][i], col))
  g.fillStyle = grad
  g.fillRect(0, 0, w, h)
  const glow = (x, y, r, a, b) => {
    const light = g.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, a)
    light.addColorStop(1, b)
    g.fillStyle = light
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const orb = (x, y, r, color) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  glow(1320, 285, 780, night ? '#6ca4eb60' : '#fff1bbad', '#ffffff00')
  for (let i = 0; i < (night ? 650 : 145); i++) {
    const x = rand() * w,
      y = rand() * h * 0.77,
      r = rand() * 2
    orb(x, y, r, rand() > 0.4 ? '#fffcdfcc' : '#bcffffaa')
    if (i % 13 === 0) {
      g.fillStyle = '#ffffd4cc'
      g.fillRect(x - r * 3, y - 0.8, 6 * r, 1.6)
      g.fillRect(x - 0.8, y - r * 4, 1.6, 8 * r)
    }
  }
  if (night) {
    glow(1045, 165, 204, '#ffebba55', '#ffebba00')
    // Both arcs share their ends. The bite leaves the actual stars and sky exposed.
    g.beginPath()
    g.arc(1045, 165, 71, -1.65, 2.92)
    g.bezierCurveTo(1066, 210, 1082, 140, 1039, 94)
    g.fillStyle = '#fff4cd'
    g.fill()
  }
  for (let i = 0; i < 80; i++) {
    const x = rand() * w,
      y = rand() * h * 0.8 + 165,
      size = rand() * 210 + 18
    g.save()
    g.translate(x, y)
    g.scale(1, 0.12 + rand() * 0.17)
    glow(0, 0, size * 2, night ? '#7d74bf55' : '#fffbefbb', '#ffffff00')
    g.restore()
  }
  function island(x, y, r, shade) {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    g.fillStyle = shade
    g.beginPath()
    g.moveTo(-1, 0)
    g.quadraticCurveTo(0, -0.17, 1, 0)
    for (let j = 0; j <= 17; j++) {
      const u = 1 - (2 * j) / 17
      g.lineTo(u, 0.02 + (1 - Math.abs(u)) * (0.36 + rand() * 0.49))
    }
    g.closePath()
    g.fill()
    for (let j = 0; j < 24; j++) {
      const u = rand() * 1.7 - 0.85
      g.fillStyle = shade
      g.beginPath()
      g.moveTo(u - 0.08, 0)
      g.lineTo(u, -0.08 - rand() * 0.27)
      g.lineTo(u + 0.08, 0)
      g.fill()
    }
    for (let j = 0; j < 4; j++) {
      const u = rand() * 0.9 - 0.45,
        v = rand() * 0.6 + 0.26
      g.fillRect(u - 0.09, -v, 0.18, v)
      g.beginPath()
      g.moveTo(u - 0.14, -v)
      g.lineTo(u, -v * 1.55)
      g.lineTo(u + 0.14, -v)
      g.fill()
      g.fillStyle = '#ffe5ab'
      g.fillRect(u, -v + 0.07, 0.024, 0.067)
      g.fillStyle = shade
    }
    g.restore()
  }
  island(82, 390, 188, night ? '#292662' : '#698fb4')
  island(1050, 448, 106, night ? '#38306c' : '#89a5be')
  island(1940, 365, 148, night ? '#312967' : '#6d8fb1')
  island(1828, 812, 65, night ? '#39336b' : '#7e90ba')
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 12; i++) {
      const x = rand() * w,
        y = 465 + layer * 310 + rand() * 120,
        r = 65 + rand() * 115
      const cg = g.createLinearGradient(0, y - r, 0, y + r * 0.54)
      cg.addColorStop(0, night ? '#9887c9a8' : '#fff7e5eb')
      cg.addColorStop(0.55, night ? '#605baf75' : '#ffdfdaaf')
      cg.addColorStop(1, night ? '#24246200' : '#f8d4ef00')
      g.beginPath()
      g.moveTo(x - 2.8 * r, y + r * 0.6)
      for (let j = -5; j <= 5; j++) {
        const v = (1 - Math.abs(j) * 0.14) * (0.5 + rand() * 0.65) * r,
          offset = x + j * 0.47 * r
        g.bezierCurveTo(
          offset - 0.42 * r,
          y - v * 0.89,
          offset - 0.17 * r,
          y - v * 1.12,
          offset + 0.24 * r,
          y - v * 0.58,
        )
      }
      g.lineTo(x + 2.91 * r, y + r * 0.7)
      g.closePath()
      g.fillStyle = cg
      g.fill()
    }
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}
