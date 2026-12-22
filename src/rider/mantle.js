import * as T from 'three'
import { joint, parts, honey } from './shapes.js'

// The cape spreads behind the two shoulders. The inner folds fall lower,
// leaving a split over the broom and a narrower corner by the casting elbow.
export function mantle(parent) {
  const cape = joint(parent, 'Star chart', [0, 0.416, -0.127])
  const { add, thread, glint, finish } = parts(cape)
  function point(u, v, offset = 0) {
    const pleat = Math.cos(u * 11 + v * 0.68)
    return [
      u * (0.274 + 0.153 * v) + 0.044 * v * v,
      0.018 - 0.41 * v + 0.053 * u * u * v + 0.052 * v ** 4 * Math.cos(u * 6),
      -0.118 - 0.316 * v + 0.126 * u * u - 0.032 * pleat * (v + 0.46) - offset,
    ]
  }
  const cols = 32
  const bands = [0, 0.24, 0.49, 0.69, 0.78, 0.79, 0.84, 0.855, 0.925, 0.96, 1]
  const shades = [
    '#251d48',
    '#303164',
    '#33457e',
    '#414998',
    '#f4af58',
    '#133850',
    '#e2b776',
    '#178386',
    '#e3ad4e',
    '#162445',
  ]
  for (let j = 1; j < bands.length; j++) {
    const positions = [],
      indices = []
    for (let i = 0; i <= cols; i++) {
      const u = (2 * i) / cols - 1
      for (const v of [bands[j - 1], bands[j]]) positions.push(...point(u, v))
      if (i) indices.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    add(geo, shades[j - 1])
  }
  const stars = [
    [-0.87, 0.68],
    [-0.71, 0.51],
    [-0.48, 0.59],
    [-0.32, 0.39],
    [-0.16, 0.49],
    [0.02, 0.36],
    [0.19, 0.62],
    [0.37, 0.46],
    [0.64, 0.6],
    [0.81, 0.39],
  ]
  // Piecewise stitch paths keep the thread resting on top of each fold.
  for (let i = 0; i < stars.length; i++) {
    const [u, v] = stars[i]
    const p = point(u, v, 0.012)
    glint(p, i % 3 ? 0.016 : 0.029, '#ffdb88')
    if (!i) continue
    const [a, b] = stars[i - 1]
    thread(
      '#d1a366',
      Array.from({ length: 6 }, (_, k) =>
        point(a + (u - a) * k * 0.2, b + (v - b) * k * 0.2, 0.008),
      ),
      0.0028,
      'wool',
      3,
    )
  }
  for (const s of [-1, 1]) {
    thread(
      honey,
      bands.map((v) => point(s, v, 0.004)),
      0.006,
      'wool',
      4,
    )
  }
  finish()
  return flutter(cape)
}

// Store rest positions once. Move the piping, trim and embroidery together
// with the silk, with a pinned collar and a travelling wave towards the tips.
export function flutter(cloth) {
  const layers = cloth.children.map(({ geometry }) => {
    const attr = geometry.attributes.position
    attr.setUsage(T.DynamicDrawUsage)
    return { attr, rest: attr.array.slice() }
  })
  const ribbon = cloth.name === 'Silk'
  return (clock, drive, bank) => {
    for (const { attr, rest } of layers) {
      const p = attr.array
      for (let i = 0; i < p.length; i += 3) {
        const x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2]
        const u = Math.min(1, ribbon ? -z * 1.25 : Math.max(0, -y * 2.6))
        const wave = Math.sin(clock * 6.2 - 5.1 * u + 4 * x)
        p[i] = x + u * u * (0.32 * bank + 0.034 * wave)
        p[i + 1] = y + u * u * (0.079 * drive + 0.029 * wave)
        p[i + 2] = z - u * (0.085 * drive + 0.028 * Math.cos(clock * 4.5 - 4.9 * u + 2 * x))
      }
      attr.needsUpdate = true
    }
  }
}
