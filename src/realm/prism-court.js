import * as T from 'three'
import { prng } from './valley.js'
import { sluices } from './prism-springs.js'

const { sin, cos, PI } = Math
const jade = 0x316a6b, slate = 0x2c4354, brass = 0xe9b55f, cream = 0xead8b8

// Overlapping sprays twist around a narrow cypress crown. Offset each
// layer's tips so the individual plants don't read as stacked spheres.
function spray(low) {
  const count = low ? 9 : 16
  const points = [], faces = []
  const profile = [[0.38, 0.06], [0.88, 0], [1, 0.29], [0.78, 0.62], [0.47, 0.87], [0, 1]]
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j]
    for (let i = 0; i < count; i++) {
      const a = i * 2 * PI / count + 0.064 * j
      const tip = sin(5 * a + 0.4) * 0.14 + sin(3 * a) * 0.07
      const span = r * (1 + tip)
      points.push(span * sin(a), y + tip * r * 0.57, span * cos(a))
      if (!j) continue
      const at = j * count + i, next = j * count + (i + 1) % count
      faces.push(at - count, next - count, at)
      if (j < profile.length - 1) faces.push(next - count, next, at)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Inlaid paving stays below the arrival rune and has no invisible step.
export function court(w, wall) {
  const { form, stone, filigree: detail, light, solid, column, block, gem, rock, low } = w
  const rnd = prng(61983)
  const disk = new T.CylinderGeometry(1, 1, 1, low ? 20 : 40)
  const rim = new T.TorusGeometry(1, 0.028, 4, low ? 24 : 40)
  const floorRing = (c, x, z, r, y = 0.052) =>
    form(detail, rim, c, x, y, z, r, r, 0.23, PI / 2)
  const edge = (c, x, z, width, length) =>
    form(detail, block, c, x, 0.046, z, width, 0.009, length)
  form(stone, block, 0xafa595, 0, -0.044, -0.2, 27.5, 0.156, 18.4)
  form(stone, block, 0xcbbda5, 0, -0.05, 18, 6.3, 0.144, 19.8)
  form(stone, disk, slate, 0, 0.027, 23, 3.72, 0.045, 3.72)
  floorRing(brass, 0, 23, 3.55)
  for (const s of [-1, 1]) {
    edge(jade, 13.22 * s, -0.2, 0.58, 18.38)
    edge(brass, 12.86 * s, -0.2, 0.046, 18.36)
    edge(jade, 2.82 * s, 18.28, 0.51, 18.35)
    edge(brass, 2.46 * s, 18.27, 0.048, 18.34)
    for (let i = 0; i < 10; i++) {
      form(detail, block, cream, s * 2.82, 0.054, 9.5 + i, 0.24, 0.01, 0.24, 0, PI / 4)
    }
    edge(slate, s * 8.08, 8.55, 9.92, 0.5)
  }

  // The waterwheel's spoke pattern repeats on the paving, with a narrow
  // radial mosaic at the foot of each control and a central compass rose.
  form(stone, disk, slate, 0, 0.025, 1, 3.16, 0.04, 3.16)
  for (const r of [0.48, 2.29, 2.93]) floorRing(brass, 0, 1, r, 0.06)
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8
    form(detail, gem, i % 2 ? 0x52abaf : cream, sin(a) * 1.36, 0.058, 1 + cos(a) * 1.36,
      0.29, 0.011, i % 2 ? 0.67 : 1.16, 0, a)
    form(detail, gem, brass, sin(a) * 2.66, 0.056, 1 + cos(a) * 2.66,
      0.11, 0.008, 0.19, 0, a)
  }

  const handle = new T.TorusGeometry(0.48, 0.052, 6, low ? 18 : 32)
  const drop = new T.LatheGeometry([
    [0, -0.25], [0.13, -0.2], [0.18, -0.08], [0.17, 0.025], [0.08, 0.19], [0, 0.34],
  ].map(([r, y]) => new T.Vector2(r, y)), low ? 6 : 10)
  for (const { x, z, tint } of sluices) {
    const length = z + 9.15
    const lane = z - length / 2
    edge(jade, x, lane, 0.45, length)
    for (const s of [-1, 1]) edge(brass, x + s * 0.28, lane, 0.055, length)
    for (let i = 1; i < length - 0.86; i++)
      form(light, gem, tint, x, 0.061, z - i, 0.085, 0.014, 0.22)
    floorRing(jade, x, z, 1.63)
    floorRing(brass, x, z, 1.47)
    for (const [r, h, y, c] of [
      [0.8, 0.16, 0.1, slate], [0.65, 0.15, 0.235, brass], [0.55, 0.48, 0.54, jade],
      [0.62, 0.11, 0.84, cream], [0.49, 0.1, 0.935, brass], [0.28, 0.73, 1.26, slate],
    ]) form(stone, column, c, x, y, z, r, h, r)
    form(detail, column, brass, x, 1.27, z + 0.29, 0.14, 0.52, 0.14, PI / 2)
    form(stone, handle, brass, x, 1.27, z + 0.47, 1)
    for (let i = 0; i < 6; i++) {
      const a = PI * i / 3
      form(detail, block, brass, x + sin(a) * 0.247, 1.27 + cos(a) * 0.247, z + 0.47,
        0.052, 0.48, 0.054, 0, 0, -a)
      form(detail, gem, cream, x + sin(a) * 0.48, 1.27 + cos(a) * 0.48, z + 0.47, 0.069)
    }
    form(light, gem, tint, x, 1.27, z + 0.55, 0.155)
    form(light, drop, tint, x, 2.25, z, 1.28)
    solid(x, z, 0.7, 1.77)
  }

  // Bronze lanterns alternate with cypress beds. Keep a wide approach on
  // the east and west so a traveller can enter without going round the site.
  const leaves = [0x255c4f, 0x337354, 0x50875f, 0x789855]
  const foliage = spray(low)
  for (const s of [-1, 1]) {
    for (const [dx, z, h] of [[4.7, 17.7, 4.4], [11.8, 12.4, 6], [17.5, -3.8, 8.4], [26, -7.8, 6.7], [19, -23, 10.1], [9, -26.5, 6.2]]) {
      const x = dx * s, r = 0.9 + h * 0.058
      form(stone, column, slate, x, 0.2, z, r, 0.51, r)
      form(stone, column, cream, x, 0.52, z, r * 1.04, 0.15, r * 1.04)
      form(stone, column, 0x594737, x, 0.95, z, 0.17, 1.03, 0.17)
      for (let j = 0; j < 6; j++) {
        const f = j / 5, span = r * (0.82 - f * f * 0.49)
        form(stone, foliage, leaves[Math.round(f * 3)], x + 0.071 * sin(h + j), 1.22 + f * 0.69 * h,
          z + (rnd() - 0.5) * 0.16, span, (0.42 - f * 0.11) * h, span, 0, rnd() * 2 * PI)
      }
      for (let j = 0; j < (low ? 7 : 14); j++) {
        const a = rnd() * 2 * PI
        const dx = x + cos(a) * r * 0.68, dz = z + sin(a) * r * 0.68
        form(detail, rock, leaves[j % 4], dx, 0.72, dz, 0.41, 0.27, 0.38)
        form(detail, gem, j % 3 ? 0xe08a83 : 0xffce65, dx, 0.96, dz, 0.13)
      }
      solid(x, z, r * 0.86, 1.26 + h)
    }
    for (const [dx, z] of [[4.8, 23], [6.6, 9.72], [14.32, -7.66], [14.32, 6.1]]) {
      const x = dx * s
      form(stone, column, slate, x, 0.71, z, 0.34, 1.51, 0.34)
      form(stone, column, brass, x, 1.46, z, 0.44, 0.18, 0.44)
      form(light, gem, 0xffbd55, x, 1.99, z, 0.3, 0.57, 0.3)
      form(detail, w.spike, jade, x, 2.62, z, 0.45, 0.44, 0.45)
      for (const f of [-1, 1]) form(detail, column, brass, x + f * 0.335, 1.99, z, 0.039, 0.95, 0.039)
      solid(x, z, 0.41, 2.8)
    }
    // Overgrown return walls lead the eye round the ends of the arcade.
    for (let j = 0; j < 5; j++) {
      const x = (28.7 + 1.9 * j) * s, z = -15.5
      const h = 12 * (1 - j / 5) ** 1.67 + 0.3
      form(stone, block, 0xa59e91, x, h / 2 - 0.1, z, 1.93, h + 0.2, 3.15)
      wall(x, z, 1.91, 3.15, -0.2, h)
      for (let k = 0; k < 6; k++)
        form(detail, rock, leaves[k % 4], x + (rnd() - 0.5) * 1.78, h + 0.2 - rnd() * 0.6,
          z + 1.1 + rnd(), 0.56, 0.6 + rnd(), 0.51)
    }
  }
}
