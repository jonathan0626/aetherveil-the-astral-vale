import * as T from 'three'
import { prng } from './valley.js'
import { sluices } from './prism-springs.js'

const { PI, sin, cos } = Math
const brass = 0xe4b263, copper = 0x8f5638, verdigris = 0x267371, slate = 0x294353
const stone = 0xc2b29a, ivory = 0xf1ddb7, shadow = 0x756e6b
const reach = 10.4, rear = -15.5

// One curved soffit shared by every bay. Leave real apertures at both levels.
function arch(radius, rise, low) {
  const profile = new T.Shape()
  profile.moveTo(-radius, 0)
  profile.absarc(0, 0, radius, PI, 0, true)
  profile.lineTo(radius, rise)
  profile.lineTo(-radius, rise)
  profile.closePath()
  return new T.ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false, curveSegments: low ? 6 : 11 })
}

export function arcade(w, wall) {
  const { form, block, stone: shell, filigree: trim, light, column, gem, low, solid } = w
  const rnd = prng(3281)
  const box = (list, c, x, y, z, a, b, d, roll = 0) =>
    form(list, block, c, x, y, z, a, b, d, 0, 0, roll)
  function course(bays, gap, pier, depth, base, shoulder, height) {
    const r = (gap - pier) * 0.5
    const cap = arch(r, height - shoulder, low)
    const wedges = gap > 7 ? 15 : 9
    const breadth = pier * 0.31
    const thick = breadth * 0.5 + r
    const half = bays * gap * 0.5
    for (let i = 0; i <= bays; i++) {
      const x = i * gap - half
      box(shell, stone, x, (height + base) / 2, rear, pier, height - base, depth)
      for (const [y, h, scale, color] of [
        [base + 0.21, 0.42, 1.34, shadow], [base + 0.55, 0.24, 1.2, ivory],
        [shoulder - 0.35, 0.18, 1.18, shadow], [shoulder - 0.14, 0.28, 1.31, ivory],
      ]) box(shell, color, x, y, rear, pier * scale, h, depth + pier * (scale - 1))
      for (const s of [-1, 1]) {
        const z = rear + s * (depth / 2 + 0.04)
        box(trim, shadow, x, (base + shoulder) / 2, z, pier * 0.6, shoulder - base - 1.4, 0.18)
        box(trim, verdigris, x, (base + shoulder) / 2, z + s * 0.08, pier * 0.45, shoulder - base - 1.54, 0.1)
        form(trim, gem, brass, x, shoulder - 1.2, z + s * 0.14, pier * 0.16, 0.46, 0.14)
      }
      wall(x, rear, pier * 1.15, depth + pier * 0.2, base - 0.02, height)
      if (i === bays) continue
      const mid = x + gap / 2
      form(shell, cap, stone, mid, shoulder, rear - depth / 2, 1, 1, depth)
      // Tiered headroom follows the curve. Flyers can use the top gallery too.
      for (let j = -3; j <= 3; j++) {
        const offset = j * 2 * r / 7
        const edge = Math.min(r, Math.abs(offset) + r / 7)
        wall(mid + offset, rear, 2 * r / 7, depth, shoulder + Math.sqrt(r * r - edge * edge), height)
      }
      for (let j = 0; j < wedges; j++) {
        const a = (j + 0.5) / wedges * PI
        const key = j === (wedges - 1) / 2
        const c = key ? brass : rnd() < 0.43 ? 0xd3bd99 : ivory
        box(trim, c, mid + thick * cos(a), shoulder + thick * sin(a), rear,
          PI * thick / wedges * 0.994, breadth * (key ? 1.6 : 1), depth + (key ? 0.52 : 0.23), a - PI / 2)
      }
    }
    for (const [y, c, width, h] of [
      [height - 0.52, shadow, 0.24, 0.27], [height - 0.26, ivory, 0.56, 0.26],
      [height, verdigris, 0.84, 0.25], [height + 0.14, brass, 0.78, 0.08],
    ]) box(shell, c, 0, y, rear, 2 * half + pier + 0.3, h, depth + width)
    wall(0, rear, 2 * half + pier, depth + 0.78, height - 0.64, height + 0.18)
  }
  course(5, reach, 1.98, 3.1, -0.15, 6.2, 12.25)
  course(10, reach / 2, 1.05, 2.19, 12.35, 15.22, 18.77)

  const dome = new T.LatheGeometry([
    [1.07, 0], [1.09, 0.12], [0.84, 0.27], [0.79, 0.58], [0.63, 0.85],
    [0.35, 1.07], [0.17, 1.28], [0.05, 1.51], [0, 1.53],
  ].map(([r, y]) => new T.Vector2(r, y)), low ? 10 : 18)
  for (const s of [-1, 1]) {
    for (const outer of [false, true]) {
      const x = s * reach * (outer ? 2.5 : 1.5), r = outer ? 1.8 : 2.05
      const crown = outer ? 20.92 : 23.45
      const band = (c, y, h, radius) => form(shell, column, c, x, y, rear, radius * r, h, radius * r)
      band(stone, 9.4, 19.15, 1)
      for (const y of [0.32, 5.98, 12.06, 18.81]) {
        band(shadow, y - 0.24, 0.31, 1.09)
        band(ivory, y, 0.26, 1.17)
        band(verdigris, y + 0.19, 0.14, 1.12)
      }
      // Recessed stone lancets line the visible faces of the octagonal
      // drum. Use its apothem so the brass rim sits flush on every facet.
      for (let k = 0; k < 8; k++) {
        const a = (k + 0.5) * PI / 4
        if (Math.abs(cos(a)) < 0.5) continue
        const face = (g, c, y, w, h, depth, offset) => {
          const radial = r * cos(PI / 8) + offset
          form(trim, g, c, x + radial * sin(a), y, rear + radial * cos(a), w, h, depth, 0, a)
        }
        for (const [y, h] of [[3, 2.14], [8.96, 2.39], [15.43, 2.56]]) {
          face(block, shadow, y, 0.94, h * 1.58, 0.11, 0.01)
          face(block, slate, y, 0.79, h * 1.48, 0.09, 0.04)
          face(gem, brass, y, 0.44, h, 0.095, 0.1)
          face(gem, verdigris, y, 0.345, h * 0.83, 0.095, 0.125)
          face(gem, ivory, y + h * 0.21, 0.135, 0.54, 0.09, 0.178)
        }
      }
      band(slate, (crown + 18.95) / 2, crown - 18.95, 0.8)
      for (let k = 0; k < 8; k++) {
        const a = k * PI / 4
        form(shell, column, ivory, x + r * cos(a) * 0.86, (19 + crown) / 2, rear + r * sin(a) * 0.86,
          0.13, crown - 18.95, 0.13)
        const b = a + PI / 8
        form(light, gem, 0xffbb62, x + r * cos(b) * 0.758, (19 + crown) / 2, rear + r * sin(b) * 0.758,
          0.31, (crown - 19) * 0.42, 0.31)
      }
      band(brass, crown, 0.22, 1.078)
      form(shell, dome, verdigris, x, crown, rear, r, r, r)
      band(brass, crown + r * 0.6, 0.085, 0.795)
      band(brass, crown + r * 1.42, r * 0.48, 0.048)
      form(light, gem, 0xffdfa3, x, crown + r * 1.76, rear, 0.26, 0.62, 0.26)
      solid(x, rear, r * 1.035, crown + 0.18)
      solid(x, rear, r * 0.74, crown + 1.25 * r, crown)
      solid(x, rear, 0.27, crown + 1.76 * r + 0.58, crown + 1.21 * r)
    }
  }
  // Each upper spout sits vertically over its own deep collection pool.
  for (const valve of sluices) {
    const x = Math.sign(valve.x) * reach, z = x ? -12.5 : -12.95
    const lip = x ? 12.04 : 18.65
    box(shell, slate, x, lip - 0.29, z - 0.69, 2.54, 0.55, 2.33)
    box(trim, brass, x, lip - 0.49, z - 0.69, 2.63, 0.12, 2.45)
    for (const s of [-1, 1]) box(shell, ivory, x + s * 1.19, lip, z - 0.72, 0.33, 0.58, 2.41)
    wall(x, z - 0.69, 2.66, 2.39, lip - 0.57, lip + 0.29)
  }
  // A split brass halo frames the spring at the summit. The aqueduct
  // remains recognizable by this silhouette before the fine inlay loads.
  const halo = new T.TorusGeometry(1, 0.059, 5, low ? 24 : 40)
  const crestY = 20.46
  form(shell, halo, brass, 0, crestY, rear + 0.84, 1.91)
  form(trim, halo, verdigris, 0, crestY, rear + 0.86, 1.63)
  form(shell, gem, brass, 0, crestY, rear + 0.84, 0.59, 2.43, 0.32)
  form(light, gem, 0x87dfdb, 0, crestY + 0.02, rear + 0.84, 0.38, 1.53, 0.4)
  for (const s of [-1, 1]) {
    box(shell, copper, s * 2.67, 19.56, rear + 0.85, 2.3, 0.34, 0.66, -s * 0.55)
    box(trim, brass, s * 2.73, 19.73, rear + 0.85, 2.47, 0.079, 0.74, -s * 0.55)
    form(shell, gem, ivory, s * 1.91, crestY, rear + 0.84, 0.48, 0.39, 0.42)
    form(light, gem, 0xffca72, s * 1.91, crestY, rear + 0.84, 0.29, 0.27, 0.46)
    wall(s * 2.75, rear + 0.84, 1.92, 0.58, 18.9, 20.09)
  }
  wall(0, rear + 0.84, 3.83, 0.58, 18.9, 22.43)
  box(shell, shadow, 0, 0.28, -11.66, 25.48, 0.72, 4.82)
  box(shell, ivory, 0, 0.69, -11.66, 25.72, 0.21, 4.98)
  box(shell, verdigris, 0, 0.83, -11.66, 25.4, 0.16, 4.64)
  box(shell, 0x126279, 0, 0.919, -11.66, 24.96, 0.03, 4.26)
  wall(0, -11.66, 25.55, 4.83, -0.18, 0.93)
  wall(0, -11.65, 10.42, 2.04, 0.85, 11.52)
  for (const x of [-1, 1]) {
    w.branch(shell, copper, [x * 2.4, 0.89, -10.21], [0, 6.25, -10.21], 0.3, column)
    w.branch(trim, brass, [x * 2.4, 0.89, -9.94], [0, 6.25, -9.94], 0.057, column)
  }
}

// This entire assembly rotates on one axle, including the scoops and rivets.
export function millWheel(w) {
  const { form, block, rotor, column, gem, low } = w
  const rim = new T.TorusGeometry(1, 0.037, 5, low ? 36 : 64)
  const band = (r, z, c) => form(rotor, rim, c, 0, 0, z, r, r, r)
  const hub = (r, z, d, c) => form(rotor, column, c, 0, 0, z, r, d, r, PI / 2)
  for (const s of [-1, 1]) {
    band(4.85, s * 0.67, copper)
    band(4.39, s * 0.67, brass)
  }
  band(2.73, 0.27, brass)
  hub(0.66, 0, 1.77, copper)
  hub(0.46, 0.82, 1.51, brass)
  hub(0.8, 1.76, 0.45, verdigris)
  band(0.78, 2, brass)
  form(rotor, gem, 0x6be1db, 0, 0, 2.06, 0.62, 0.62, 0.49)
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12
    const spoke = (c, r, z, width, length, d, roll) =>
      form(rotor, block, c, -sin(a) * r, cos(a) * r, z, width, length, d, 0, 0, a + roll)
    spoke(i % 2 ? verdigris : slate, 4.83, 0, 0.15, 0.94, 1.88, -0.38)
    if (i % 2) continue
    spoke(copper, 2.45, 0.19, 0.24, 4.48, 0.72, 0)
    spoke(brass, 2.45, 0.57, 0.044, 4.4, 0.06, 0)
    form(rotor, gem, brass, -sin(a) * 4.83, cos(a) * 4.83, 0.867, 0.15, 0.15, 0.21)
    for (const s of [-1, 1]) {
      const b = a + s * PI / 12
      w.branch(rotor, verdigris, [-sin(a) * 2.72, cos(a) * 2.72, 0.15],
        [-sin(b) * 4.42, cos(b) * 4.42, 0.15], 0.09, column)
    }
  }
}
