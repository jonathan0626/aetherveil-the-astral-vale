import * as T from 'three'
import { prng } from './valley.js'

const tau = 2 * Math.PI

function paint(width, height, draw) {
  if (typeof document === 'undefined') return new T.Texture()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  draw(c, width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function lozenge(c, x, y, w, h) {
  c.beginPath()
  c.moveTo(x, y - h)
  c.lineTo(x + w, y)
  c.lineTo(x, y + h)
  c.lineTo(x - w, y)
  c.closePath()
}

// One tile spans the full width of the bridge, with independent slab courses,
// mineral inclusions, chipped edges and a brass inlay along each shoulder.
export function paving(low) {
  const rand = prng(1793)
  const fleck = prng(4461)
  const size = low ? 512 : 1024
  const map = paint(size, size, (c) => {
    c.scale(size / 1024, size / 1024)
    c.fillStyle = '#282b3a'
    c.fillRect(0, 0, 1024, 1024)
    const slate = ['#858482', '#78777a', '#686d77', '#797b7e', '#737a84', '#8c8c8e']
    function slab(x, y, w, h, color) {
      // Each corner has its own bevel, but neighbouring courses share a seam.
      const edge = () => 1 + rand() * 4
      c.beginPath()
      c.moveTo(x + edge(), y)
      c.lineTo(x + w - edge(), y)
      c.lineTo(x + w, y + edge())
      c.lineTo(x + w, y + h - edge())
      c.lineTo(x + w - edge(), y + h)
      c.lineTo(x + edge(), y + h)
      c.lineTo(x, y + h - edge())
      c.lineTo(x, y + edge())
      c.closePath()
      c.fillStyle = color
      c.fill()
      c.strokeStyle = '#212b3c88'
      c.lineWidth = 1.7
      c.stroke()
      c.fillStyle = '#ffe6c872'
      c.fillRect(x + 4, y + 1, w - 8, 1.4)
      c.fillRect(x + 1, y + 3, 1.1, h - 6)
      c.save()
      c.clip()
      // Fine planes of cleavage are aligned within a slab. The softer edges
      // pick up pale mineral seams, while flakes detach along the joints.
      const slope = (fleck() - 0.5) * 0.47
      for (let j = 0; j < 18; j++) {
        const a = x + fleck() * w
        const b = y + fleck() * h
        const l = (fleck() - 0.5) * w
        c.beginPath()
        c.moveTo(a, b)
        c.lineTo(a + l * 0.34, b + l * slope * 0.35 + 2 * fleck())
        c.lineTo(a + l, b + l * slope)
        c.lineTo(a + l * 0.45, b + l * slope * 0.47 + fleck() * 3)
        c.closePath()
        c.fillStyle = j % 2 ? '#d1cfc22b' : '#2a303d35'
        c.fill()
      }
      for (let j = 0; j < 9; j++) {
        const a = x + fleck() * w
        const top = j % 2 ? 1 : -1
        const b = top > 0 ? y : y + h
        const n = fleck() ** 2 * 5
        c.beginPath()
        c.moveTo(a - n * 1.5, b)
        c.lineTo(a, b + n * top)
        c.lineTo(a + n * 1.7, b)
        c.strokeStyle = '#eee5d860'
        c.lineWidth = 0.76
        c.stroke()
        c.fillStyle = '#252c34b0'
        c.fill()
      }
      c.restore()
      if (rand() > 0.83) {
        let a = x + w * (0.3 + 0.4 * rand())
        c.beginPath()
        c.moveTo(a, y)
        for (let i = 1; i < 7; i++) {
          a += 14 * (rand() - 0.48)
          c.lineTo(a, y + (h * i) / 9)
        }
        c.strokeStyle = '#302e3773'
        c.lineWidth = 1
        c.stroke()
      }
    }
    for (let i = 0; i < 16; i++) {
      const y = i * 64
      for (const x of [0, 916]) slab(x + 1, y + 1, 106, 62, '#4b5260')
      let x = 108
      while (x < 916) {
        let w = Math.floor(70 + 85 * rand())
        if (916 - x - w < 65) w = 916 - x
        slab(x + 1, y + 1, w - 2, 62, slate[Math.floor(rand() * slate.length)])
        x += w
      }
    }
    for (const x of [82, 942]) {
      c.fillStyle = '#313745'
      c.fillRect(x - 17, 0, 34, 1024)
      c.fillStyle = '#d5b06c'
      c.strokeStyle = '#c4a263'
      for (const u of [x - 13, x + 11]) c.fillRect(u, 0, 2, 1024)
      for (let i = 0; i < 8; i++) {
        const z = 64 + i * 128
        lozenge(c, x, z, 10, 32)
        c.lineWidth = 2
        c.stroke()
        lozenge(c, x, z, 5, 15)
        c.fill()
        c.fillRect(x - 0.75, z + 32, 1.5, 64)
      }
    }
    // Successive scales of mineral flecks. These also break up specular highlights.
    grain(c, size, rand)
  })
  map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.64,
    metalness: 0.08,
    ...(low ? {} : { bumpMap: map, bumpScale: 0.042 }),
  })
}

function grain(c, size, rand, height = size) {
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'overlay'
  for (const n of [size / 32, size / 16, size / 4, size]) {
    const noise = document.createElement('canvas')
    noise.width = noise.height = n
    const ctx = noise.getContext('2d')
    const pixels = ctx.createImageData(n, n)
    for (let k = 0; k < pixels.data.length; k += 4) {
      const value = rand() * 255
      pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = value
      pixels.data[k + 3] = n === size ? 73 : 39
    }
    ctx.putImageData(pixels, 0, 0)
    c.drawImage(noise, 0, 0, size, height)
  }
  c.restore()
}

// Shared limestone courses, laid out in metres on each face of the batch.
export function limestone() {
  const rand = prng(1224)
  const map = paint(512, 512, (c) => {
    c.fillStyle = '#9297a4'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 5; j++) {
        const x = j * 128 - (i % 2) * 64
        const y = i * 64
        const v = Math.floor(209 + rand() * 40)
        c.fillStyle = `rgb(${v},${v},${v})`
        c.fillRect(x + 1, y + 1, 126, 62)
        c.fillStyle = '#ffffef'
        c.fillRect(x + 3, y + 1, 122, 2)
        c.fillRect(x + 1, y + 3, 2, 56)
      }
    }
    grain(c, 512, rand)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export function dressStone(g, parts) {
  const { position: p, normal: n } = g.attributes
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  let i = 0
  for (const { g: part } of parts) {
    const round = part.isLatheGeometry || part.type === 'LatheGeometry'
    for (let j = 0; j < part.attributes.position.count; j++, i++) {
      const y = p.getY(i)
      if (round) {
        uv.setXY(i, part.attributes.uv.getX(j), y / 3.2)
      } else {
        const z = p.getZ(i)
        const flat = Math.abs(n.getY(i)) > 0.7
        const u = Math.abs(n.getX(i)) > 0.7 ? z : p.getX(i)
        uv.setXY(i, u / 3.2, (flat ? z : y) / 3.2)
      }
    }
  }
  g.setAttribute('uv', uv)
}

export function glass() {
  const texture = paint(128, 256, (c) => {
    const g = c.createRadialGradient(64, 106, 9, 64, 123, 139)
    g.addColorStop(0, '#ffffef')
    g.addColorStop(0.36, '#ffdc81')
    g.addColorStop(0.69, '#d78432')
    g.addColorStop(1, '#633121')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 256)
    // Small air bubbles and lead-came reflections in the cast panels.
    const glassRandom = prng(428)
    grain(c, 128, glassRandom, 256)
    for (let i = 0; i < 84; i++) {
      const x = glassRandom() * 128,
        y = glassRandom() * 256
      c.fillStyle = '#54240d44'
      c.fillRect(x, y, 1.2, 2.3)
      c.fillStyle = '#fff6c98a'
      c.fillRect(x + 1, y, 1, 1.8)
    }
    c.strokeStyle = '#33180d'
    c.lineWidth = 7
    for (const off of [0, 17]) {
      c.beginPath()
      c.moveTo(0, 145)
      c.quadraticCurveTo(0, 53 + off, 64, 5 + off)
      c.quadraticCurveTo(128, 53 + off, 128, 145)
      c.stroke()
      lozenge(c, 64, 272 - off, 77, 74)
      c.stroke()
    }
    c.lineWidth = 3
    lozenge(c, 64, 114, 27, 64)
    c.stroke()
    c.strokeStyle = '#66301974'
    c.beginPath()
    c.arc(64, 114, 34, 0, tau)
    c.stroke()
    c.strokeStyle = '#fffbde6d'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(12, 123)
    c.quadraticCurveTo(14, 59, 63, 30)
    c.stroke()
  })
  texture.wrapS = T.RepeatWrapping
  texture.repeat.x = 6
  return new T.MeshBasicMaterial({ map: texture, color: new T.Color(2.43, 1.82, 1.01) })
}

// A bronze compass set flush with the paving between the two gate lamps.
export function windRose() {
  const map = paint(512, 512, (c) => {
    c.translate(256, 256)
    c.fillStyle = '#324357'
    c.fillRect(-256, -256, 512, 512)
    c.strokeStyle = '#ecc176'
    for (const [r, w] of [
      [249, 7],
      [236, 2],
      [201, 3],
      [192, 2],
      [119, 5],
      [114, 1],
    ]) {
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.lineWidth = w
      c.stroke()
    }
    for (let i = 0; i < 64; i++) {
      c.fillStyle = '#dfb376'
      if (i % 8 === 0) {
        lozenge(c, 0, 218, 9, 14)
        c.fill()
      } else c.fillRect(-1, 208, 2, i % 4 ? 11 : 21)
      c.rotate(tau / 64)
    }
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? (i % 4 ? 156 : 190) : 110
      const w = i % 2 === 0 ? 26 : 9
      c.save()
      c.rotate((tau * i) / 16)
      c.fillStyle = '#ffda8f'
      lozenge(c, 0, r / 2 + 8, w, r / 2 - 8)
      c.fill()
      c.fillStyle = '#ac7844'
      c.beginPath()
      c.moveTo(0, 16)
      c.lineTo(-w, r / 2 + 8)
      c.lineTo(0, r)
      c.fill()
      c.restore()
    }
    c.beginPath()
    c.arc(0, 0, 24, 0, tau)
    c.lineWidth = 6
    c.fillStyle = '#54a3b4'
    c.fill()
    c.stroke()
    const rub = prng(436)
    // Scuffs are short in the traffic direction. Oxide sits in the engraving.
    for (let i = 0; i < 1100; i++) {
      const x = rub() * 492 - 246,
        y = rub() * 492 - 246
      c.fillStyle = i % 4 ? '#18192955' : '#bdc9cd4d'
      c.fillRect(x, y, 0.82, 1 + rub() ** 4 * 17)
    }
    grain(c, 512, rub)
  })
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.6,
    bumpMap: map,
    bumpScale: 0.009,
    metalness: 0.19,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
}

export function pennant() {
  const map = paint(256, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#173352')
    g.addColorStop(0.52, '#376990')
    g.addColorStop(1, '#2a1b56')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = '#ffda8a'
    c.strokeStyle = '#ecc77c'
    for (const [pad, width] of [
      [9, 6],
      [21, 2],
    ]) {
      c.lineWidth = width
      c.strokeRect(pad, pad, 256 - pad * 2, 512 - pad * 2)
    }
    for (let i = 0; i < 8; i++) {
      c.beginPath()
      c.arc(128, 205, 77 + i * 3, (i * tau) / 8, ((i + 1.9) * tau) / 8)
      c.stroke()
    }
    c.lineWidth = 5
    lozenge(c, 128, 205, 64, 151)
    c.stroke()
    c.save()
    c.translate(128, 205)
    for (let i = 0; i < 8; i++) {
      lozenge(c, 0, -41, 10, i % 2 ? 18 : 46)
      c.fill()
      c.rotate(tau / 8)
    }
    c.restore()
    for (let i = 0; i < 3; i++) {
      lozenge(c, 128, 384 + i * 38, 9 - 2 * i, 15)
      c.fill()
    }
    c.fillStyle = '#fff2d41f'
    for (let y = 0; y < 512; y += 3) c.fillRect(0, y, 256, 1)
  })
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 1 })
}

export function softLight() {
  return paint(128, 128, (c) => {
    const light = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    light.addColorStop(0, '#ffffff')
    light.addColorStop(0.14, '#ffffffb8')
    light.addColorStop(0.35, '#ffffff52')
    light.addColorStop(0.68, '#ffffff12')
    light.addColorStop(1, '#ffffff00')
    c.fillStyle = light
    c.fillRect(0, 0, 128, 128)
  })
}
