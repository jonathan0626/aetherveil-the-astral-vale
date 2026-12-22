import * as T from 'three'
import { prng } from './valley.js'

function surfaceMap(pixels, size) {
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Periodic noise in several spatial bands. Long vertical rivulets and shorter
// patches of lichen cross joints, while the pores follow the individual blocks.
function weatherField(size, rand) {
  const field = new Float32Array(size * size)
  for (const [w, h, weight] of [
    [4, 4, 0.49],
    [18, 4, 0.28],
    [16, 16, 0.21],
    [68, 14, 0.15],
    [64, 64, 0.14],
    [128, 128, 0.09],
  ]) {
    const grid = Float32Array.from({ length: w * h }, () => rand() * 2 - 1)
    for (let j = 0; j < size; j++) {
      const b = (j * h) / size,
        y = Math.floor(b) * w,
        next = (y + w) % (w * h)
      const f = b % 1,
        v = f * f * (3 - 2 * f)
      for (let i = 0; i < size; i++) {
        const a = (i * w) / size,
          x = Math.floor(a),
          right = (x + 1) % w
        const k = a % 1,
          u = k * k * (3 - 2 * k)
        const top = grid[y + x] * (1 - u) + grid[y + right] * u
        const bottom = grid[next + x] * (1 - u) + grid[next + right] * u
        field[j * size + i] += weight * (top + (bottom - top) * v)
      }
    }
  }
  return field
}

const finishesCache = new Map()
function weather(slate, low) {
  const n = low ? 192 : slate ? 256 : 512
  const key = n + (slate ? 'slate' : 'stone')
  if (finishesCache.has(key)) return finishesCache.get(key)
  const rand = prng(slate ? 513 : 1121)
  const field = weatherField(n, rand)
  const pixels = new Uint8ClampedArray(n * n * 4)
  const rows = slate ? 20 : 12
  const courses = Array.from({ length: rows }, (_, i) => {
    const count = slate ? 14 : 5 + Math.floor(rand() * 4)
    return {
      offset: slate ? (i % 2) * 0.5 : rand(),
      stones: Array.from({ length: count }, () => [rand(), rand()]),
    }
  })
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = y * n + x,
        stain = field[p],
        grit = rand() - 0.5
      const v = ((y * rows) / n + rows + (slate ? 0 : 0.026 * stain + 0.017 * grit)) % rows
      const { offset, stones } = courses[Math.floor(v)]
      const u = ((x * stones.length) / n + offset + stones.length + 0.013 * stain) % stones.length
      const [value, tone] = stones[Math.floor(u)]
      const s = u % 1,
        t = v % 1
      const distance = Math.min(s * 2, (1 - s) * 2, t, 1 - t)
      let light = 0.71 + 0.34 * value + 0.18 * grit + 0.32 * stain
      if (slate) {
        const rim = t - 0.073 * (2 * s - 1) ** 4
        light *= rim < 0 ? 0.31 : rim < 0.078 ? 1.26 : 1.15 - 0.55 * t
        if (s < 0.04) light *= 0.36
      } else {
        const chip = distance + 0.019 * grit + 0.045 * stain
        if (chip < 0.025) light *= 0.38
        else if (chip < 0.074) light *= t > 0.5 || s > 0.96 ? 1.18 : 0.72
        if (rand() < 0.021) light *= 0.47
      }
      pixels[p * 4] = 232 * light * (0.91 + 0.13 * tone)
      pixels[p * 4 + 1] = 231 * light
      pixels[p * 4 + 2] = 233 * light * (1.06 - 0.13 * tone)
      pixels[p * 4 + 3] = 255
    }
  const map = surfaceMap(new Uint8Array(pixels.buffer), n)
  finishesCache.set(key, map)
  return map
}

function patina(low) {
  const n = low ? 128 : 256,
    rand = prng(1387)
  const data = new Uint8ClampedArray(n * n * 4)
  weatherField(n, rand).forEach((v, i) => {
    const pore = rand() - 0.5
    const tone = 179 + 113 * v + 57 * pore
    data.set([tone - 15 * v, tone, tone + 13 * v, 255], 4 * i)
  })
  return surfaceMap(new Uint8Array(data.buffer), n)
}

// World-space streaks break the regularity of tiled stone even on tall walls.
// Keep this at palace scope so shared village materials remain inexpensive.
export function palaceFinishes(low) {
  const m = finishes(low)
  const marks = patina(low)
  const physical = (map, roughness, strength) =>
    new T.MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness,
      bumpMap: low ? null : map,
      bumpScale: strength,
    })
  if (!low) {
    m.stone = physical(m.stone.map, 0.83, 0.021)
    m.roof = physical(m.roof.map, 0.56, 0.027)
  }
  m.trim = low
    ? new T.MeshLambertMaterial({ map: marks, vertexColors: true })
    : physical(marks, 0.81, 0.012)
  m.brass.metalness = 0.39
  m.brass.roughness = 0.43
  for (const mat of [m.stone, m.trim, m.brass, m.roof]) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.patina = { value: marks }
      shader.vertexShader =
        'varying vec3 courtPosition;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n courtPosition=position;',
        )
      shader.fragmentShader =
        'varying vec3 courtPosition; uniform sampler2D patina;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
          #include <color_fragment>
          vec2 face=vec2(courtPosition.x+courtPosition.z*.67,courtPosition.y+.17*courtPosition.z);
          float age=texture2D(patina,face*vec2(.055,.022)).r;
          float wet=(1.-smoothstep(.0,3.8,courtPosition.y))*(1.1-age);
          diffuseColor.rgb*=(.51+.67*age)*mix(vec3(1.),vec3(.39,.53,.43),wet);
        `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
          vec3 point=vec3(abs(courtPosition.x),courtPosition.y,courtPosition.z);
          vec3 dist1=point-vec3(4.72,2.41,-65.07);
          vec3 dist2=point-vec3(3.94,3.07,-96.3);
          float ds=min(dot(dist1,dist1),dot(dist2,dist2));
          outgoingLight+=diffuseColor.rgb*vec3(1.,.39,.098)*2.9*exp(-ds*.79);
          #include <opaque_fragment>
        `,
          )
    }
  }
  return m
}

// Separate lead, stained glass and stonework in a lancet, painted at a fixed
// scale. Reuse for distant towers, clerestories and the pointed double doors.
function windowMap(door) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = door ? 512 : 256
  canvas.height = door ? 1024 : 512
  const c = canvas.getContext('2d')
  if (door) c.scale(2, 2)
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
