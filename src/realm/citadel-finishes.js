import * as T from 'three'

// Reproducible weathering. The entire palace uses these tiling finishes.
function weather(slate, low) {
  const n = low ? 128 : 256
  let seed = slate ? 513 : 1121
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  const pixels = new Uint8Array(n * n * 4)
  const columns = slate ? 14 : 6
  const rows = slate ? 18 : 12
  const tiles = Array.from({ length: rows }, () => Array.from({ length: columns }, rand))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (columns * i) / n
      const v = (rows * j) / n
      const row = Math.floor(v)
      const x = (u + (row % 2) / 2) % columns
      const s = x % 1
      const t = v % 1
      const variation = tiles[row][Math.floor(x)]
      const grime = Math.sin((4 * Math.PI * i) / n + 1.7 * Math.sin((2 * Math.PI * j) / n))
      let light = 0.61 + variation * 0.28 + (rand() - 0.5) * 0.16 - 0.05 * grime
      if (slate) {
        light *= 1.17 - t * 0.63
        if (t < 0.12 || s < 0.065) light *= 0.55
      } else {
        if (t < 0.05 || s < 0.025) light *= 0.54
        else if (t < 0.115 || s < 0.05) light *= 1.15
      }
      const p = 4 * (j * n + i)
      pixels[p] = pixels[p + 1] = pixels[p + 2] = Math.min(255, 255 * light)
      pixels[p + 3] = 255
    }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Separate lead, stained glass and stonework in a lancet, painted at a fixed
// scale. Reuse for distant towers, clerestories and the pointed double doors.
function windowMap(door) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const c = canvas.getContext('2d')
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
  if (door) {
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
    for (const x of [108, 148]) {
      c.beginPath()
      c.arc(x, 337, 11, 0, Math.PI * 2)
      c.strokeStyle = '#d89957'
      c.lineWidth = 5
      c.stroke()
    }
  } else {
    const g = c.createLinearGradient(0, 150, 0, 500)
    g.addColorStop(0, '#ff8f38')
    g.addColorStop(0.56, '#ffecab')
    g.addColorStop(1, '#ff8138')
    for (const x of [81, 175]) {
      c.save()
      arch(x, 479, 41, 336, g, 9, '#865038')
      c.clip()
      c.lineWidth = 3
      c.strokeStyle = '#af6935'
      c.beginPath()
      for (let j = 140; j < 610; j += 68) {
        c.moveTo(x - 42, j)
        c.lineTo(x + 42, j - 105)
        c.moveTo(x + 42, j)
        c.lineTo(x - 42, j - 105)
      }
      c.stroke()
      c.fillStyle = '#44212b'
      for (const y of [246, 344, 429]) c.fillRect(x - 42, y, 84, 8)
      c.restore()
    }
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3
      c.fillStyle = '#ffb454'
      c.beginPath()
      c.arc(128 + Math.cos(a) * 29, 119 + Math.sin(a) * 29, 13, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#fff6db'
    c.fillRect(118, 109, 20, 20)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function finishes(low) {
  const wall = (map) => new T.MeshLambertMaterial({ map, vertexColors: true })
  const light = (options) => new T.MeshBasicMaterial({ vertexColors: true, ...options })
  return {
    stone: wall(weather(false, low)),
    roof: wall(weather(true, low)),
    trim: wall(null),
    brass: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.33 }),
    glass: light({ map: windowMap(false), alphaTest: 0.24 }),
    door: light({ map: windowMap(true), alphaTest: 0.24 }),
    glow: light({}),
    cloth: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  }
}
