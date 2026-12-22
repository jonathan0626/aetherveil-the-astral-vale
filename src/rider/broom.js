import * as T from 'three'
import { parts } from './shapes.js'

// The original park's twisted willow brush, with its neutral seat at y = 0.
export function buildBroom(parent) {
  const batch = parts(parent)
  const oak = '#854128',
    gold = '#ffc356',
    brass = '#be7027',
    sea = '#10999a',
    ink = '#123848'
  function add(g, tint) {
    batch.add(g.translate(0, -0.8, 0), tint, tint === gold || tint === brass ? 'metal' : 'wool')
  }
  // Vary the radius along each lock instead of ending all the twigs at a
  // common plane. The brush is fuller on its upper (windward) edge.
  function sweep(rows, color, n = 9) {
    const pos = [],
      idx = []
    for (const [i, [x, y, z, r, h = r]] of rows.entries()) {
      for (let j = 0; j < n; j++) {
        const a = (j * Math.PI * 2) / n
        pos.push(x + r * Math.cos(a), y + h * Math.sin(a), z)
        if (i === 0) continue
        const k = (i - 1) * n + j,
          l = (i - 1) * n + ((j + 1) % n)
        idx.push(k, l, k + n, k + n, l, l + n)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(g, color)
  }
  function gem(x, y, z, w, h, d, color) {
    add(new T.SphereGeometry(1, 10, 6).scale(w, h, d).translate(x, y, z), color)
  }
  function cord(points, r, color) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        points.length * 2,
        r,
        7,
      ),
      color,
    )
  }
  sweep(
    [
      [0, 0.935, -1.33, 0.001],
      [0, 0.85, -1.14, 0.14],
      [0, 0.802, -0.95, 0.185, 0.2],
      [0, 0.8, -0.76, 0.165],
      [0, 0.8, -0.54, 0.086],
      [0, 0.8, -0.43, 0.032],
    ],
    '#67331e',
    14,
  )
  const shades = ['#a55a34', '#ce8941', '#723923', '#af6a33', '#915029', '#d69241']
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9,
      twist = 0.18 * Math.sin(i * 1.63),
      len = 0.12 * Math.cos(i * 2.43)
    const row = (z, y, d, r, t = 0) => [Math.cos(a + t) * d, y + Math.sin(a + t) * d * 1.12, z, r]
    sweep(
      [
        row(-1.38 + len, 0.97, 0.135, 0.002, twist),
        row(-1.2 + len * 0.45, 0.878, 0.16, 0.034, twist * 0.65),
        row(-0.995, 0.819, 0.191, 0.044, twist * 0.33),
        row(-0.82, 0.799, 0.173, 0.048),
        row(-0.63, 0.8, 0.117, 0.034),
        row(-0.53, 0.8, 0.064, 0.016),
      ],
      shades[i % 6],
      6,
    )
  }
  // Bronze ferrule with enamel centre, then a polished walnut crook.
  // Stray reed tips soften the central bundle in the chase camera.
  for (let i = 0; i < 86; i++) {
    const a = i * 2.39996
    const taper = (i % 5) * 0.031
    const strand = (z, h, r, w, t) => [r * Math.cos(a + t), h + r * Math.sin(a + t), z, w]
    sweep(
      [
        strand(
          -1.397 + 0.079 * Math.sin(1.43 * i),
          0.946 + 0.04 * Math.sin(i),
          0.171 - taper,
          0.001,
          0.39,
        ),
        strand(-1.32, 0.902, 0.185 - taper * 0.62, 0.011, 0.26),
        strand(-1.127, 0.863, 0.211 - taper * 0.38, 0.016, 0.18),
        strand(-0.908, 0.812, 0.215 - taper * 0.32, 0.013, 0.06),
        strand(-0.657, 0.8, 0.152, 0.008, 0),
      ],
      shades[i % 6],
      4,
    )
  }
  function ferrule(z0, z1, a, b, material) {
    const bevel = Math.min(0.008, (z1 - z0) * 0.19)
    sweep(
      [
        [0, 0.8, z0, 0.028],
        [0, 0.8, z0 + bevel, a],
        [0, 0.8, z1 - bevel, b],
        [0, 0.8, z1, 0.028],
      ],
      material,
      16,
    )
  }
  ferrule(-0.68, -0.398, 0.173, 0.046, ink)
  ferrule(-0.682, -0.634, 0.18, 0.162, gold)
  ferrule(-0.617, -0.514, 0.154, 0.105, sea)
  ferrule(-0.535, -0.487, 0.122, 0.097, gold)
  ferrule(-0.443, -0.398, 0.077, 0.059, brass)
  for (const s of [-1, 1]) {
    gem(s * 0.141, 0.8, -0.58, 0.012, 0.042, 0.042, gold)
    gem(s * 0.151, 0.8, -0.58, 0.009, 0.028, 0.028, '#62fcde')
  }
  cord(
    [
      [0, 0.8, -0.49],
      [0, 0.8, -0.17],
      [0, 0.8, 0.05],
      [0, 0.836, 0.156],
      [0, 1.03, 0.32],
    ],
    0.035,
    oak,
  )
  cord(
    [
      [0, 1.165, 0.62],
      [0, 1.228, 0.84],
      [0, 1.255, 0.932],
      [0, 1.325, 1.01],
    ],
    0.034,
    oak,
  )
  gem(0, 0.793, -0.012, 0.092, 0.052, 0.19, brass)
  gem(0, 0.81, -0.012, 0.095, 0.041, 0.189, ink)
  for (const z of [-0.288, -0.237, 0.073]) ferrule(z - 0.013, z + 0.013, 0.045, 0.045, gold)
  const grip = (from, to, r, color) => {
    const length = (to - from) * Math.hypot(1, 0.45),
      z = (from + to) / 2
    add(
      new T.CylinderGeometry(r, r, length, 12)
        .rotateX(Math.atan2(1, 0.45))
        .translate(0, 1.075 + 0.45 * (z - 0.42), z),
      color,
    )
  }
  grip(0.318, 0.62, 0.024, sea)
  for (const z of [0.318, 0.557, 0.608]) grip(z - 0.012, z + 0.012, 0.037, gold)
  for (const [y, z, r] of [
    [1.23, 0.84, 0.056],
    [1.274, 0.956, 0.054],
    [1.325, 1.01, 0.069],
  ]) {
    gem(0, y, z, r, r, r, gold)
  }
  gem(0, 1.36, 1.05, 0.049, 0.071, 0.064, '#63ffda')
  batch.glint([0, 0.571, 1.1], 0.045, '#97fff5')
  batch.finish()
}
