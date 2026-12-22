import { groundRelic } from './ground-relics.js'
import * as T from 'three'

// Coordinates in metres. The spine points along +Z; the sole is at y = 0.
// The two vertex labels drive the rig and select fur, horn or luminous inlay.
const BODY = 0,
  HEAD = 1,
  JAW = 2,
  TAIL = 3,
  LEG = 4
const FUR = 0,
  HORN = 1,
  FIRE = 2,
  IRIS = 3,
  GILT = 4,
  CAVITY = 5,
  ICE = 8
const dark = 0x15101c,
  bone = 0xffecc6,
  gold = 0xd79943
const coats = {
  briar: {
    pelt: 0x412a28,
    back: 0x211b21,
    collar: 0x0c3a36,
    bib: 0xe9cd99,
    guard: 0x218668,
    stone: 0x66ffc7,
  },
  frost: {
    pelt: 0x67829c,
    back: 0x284159,
    collar: 0x294166,
    bib: 0xe1edf1,
    guard: 0x46a2d4,
    stone: 0x82edff,
  },
  storm: {
    pelt: 0x695147,
    back: 0x211a27,
    collar: 0x382236,
    bib: 0xdcb583,
    guard: 0xa16434,
    stone: 0xffdc73,
  },
  crown: {
    pelt: 0x3c345e,
    back: 0x161733,
    collar: 0x241740,
    bib: 0xd1bce9,
    guard: 0x604778,
    stone: 0xda8bff,
  },
  ember: {
    pelt: 0x312533,
    back: 0x1a1017,
    collar: 0x4d1f1c,
    bib: 0x8e392e,
    guard: 0x491a1a,
    stone: 0xff8232,
  },
}

function surface(low) {
  const xyz = [],
    rgb = [],
    tags = [],
    indices = []
  const col = new T.Color(),
    tangent = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3()
  const ring = low ? 7 : 10
  // Loft sections along a spine. A row is [x,y,z,halfWidth,halfHeight,colour?].
  // Each cross-section uses the adjacent tangents so tapered horns, fur tufts
  // and the hock all curve continuously with very few vertices.
  function sweep(part, color, rows, n = ring, finish = FUR) {
    const [x, y, z] = rows[0],
      last = rows.at(-1)
    const sideways = Math.abs(last[0] - x) > Math.hypot(last[1] - y, last[2] - z)
    // A single tip on a lock, tooth or gem replaces a ring of almost
    // coincident points. Spend those triangles on the animal's silhouette.
    let previous = -1
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i],
        before = rows[i - 1] || v,
        after = rows[i + 1] || v
      tangent.set(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize()
      right.set(sideways ? 0 : 1, 0, sideways ? 1 : 0)
      up.crossVectors(tangent, right).normalize()
      right.crossVectors(up, tangent)
      const start = xyz.length / 3
      col.setHex(v[5] ?? color)
      const pole = v[3] <= 0.005 && (i === 0 || i === rows.length - 1)
      const count = pole ? 1 : n
      for (let j = 0; j < count; j++) {
        const angle = (j * 2 * Math.PI) / n
        const a = pole ? 0 : Math.cos(angle) * v[3],
          b = pole ? 0 : Math.sin(angle) * (v[4] ?? v[3])
        const shade = 0.8 + 0.2 * (Math.cos(angle) * right.y + Math.sin(angle) * up.y)
        xyz.push(
          v[0] + a * right.x + b * up.x,
          v[1] + a * right.y + b * up.y,
          v[2] + a * right.z + b * up.z,
        )
        rgb.push(
          Math.round(col.r * shade * 255),
          Math.round(col.g * shade * 255),
          Math.round(col.b * shade * 255),
        )
        tags.push(part, finish)
      }
      if (i) {
        const cap = start - previous === 1
        for (let j = 0; j < n; j++) {
          const next = (j + 1) % n
          if (!cap) indices.push(previous + j, previous + next, pole ? start : start + next)
          if (!pole) indices.push(cap ? previous : previous + j, start + next, start + j)
        }
      }
      previous = start
    }
  }
  function thorn(part, color, base, bend, tip, r, finish = FUR) {
    sweep(
      part,
      color,
      [
        [...base, r, r * 0.82],
        [...bend, r * 0.76, r * 0.57],
        [...tip, 0.001, 0.001],
      ],
      low ? 4 : 5,
      finish,
    )
  }
  function stone(part, color, x, y, z, w, h, d, finish = HORN) {
    sweep(
      part,
      color,
      [
        [x, y, z - d, 0.001],
        [x, y, z, w, h],
        [x, y, z + d, 0.001],
      ],
      low ? 5 : 8,
      finish,
    )
  }
  function geometry() {
    const g = new T.BufferGeometry()
    // Bake contact darkening where coat layers fold into each other. The
    // weights move with each rig segment and cost nothing in the frame loop.
    for (let i = 0; i < tags.length / 2; i++) {
      const part = tags[i * 2]
      if (tags[i * 2 + 1] === FIRE) continue
      const x = Math.abs(xyz[i * 3]),
        y = xyz[i * 3 + 1],
        z = xyz[i * 3 + 2]
      const smooth = T.MathUtils.smoothstep
      let light = 0.68 + 0.32 * smooth(y, 0, 0.22)
      if (part >= LEG) {
        light *= 0.62 + 0.38 * smooth(x, 0.09, 0.32)
        light *= 1 - 0.23 * smooth(y, 0.87, 1.21)
      } else if (part === BODY) {
        light *= 0.81 + 0.19 * smooth(y, 0.68, 1.14)
        light *=
          1 -
          0.31 *
            (1 - smooth(Math.abs(Math.abs(z) - 0.65), 0.11, 0.345)) *
            (1 - smooth(y, 1.06, 1.39))
      } else if (part === HEAD) {
        light *= 0.68 + 0.32 * smooth(z, 0.76, 1.11)
        light *= 1 - 0.28 * smooth(z, 1.13, 1.32) * (1 - smooth(x, 0.074, 0.235))
      } else if (part === JAW) light *= 0.64
      else light *= 0.73 + 0.27 * smooth(-z, 0.91, 1.3)
      for (let j = i * 3; j < i * 3 + 3; j++) rgb[j] = Math.round(rgb[j] * light)
    }
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Uint8BufferAttribute(rgb, 3, true))
    g.setAttribute('rig', new T.Uint8BufferAttribute(tags, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return { sweep, thorn, stone, geometry, geometryCount: () => indices.length }
}

// External bones, frost scales, quills and antler tines share the same
// skeleton as the body. Keep the identifiable outlines in the far mesh.
function silhouette({ sweep, thorn, stone }, species, low, head) {
  const { stone: glow, back, guard, collar } = coats[species]
  for (const s of [-1, 1]) {
    if (species === 'briar') {
      // An irregular outer rack grows up from a pale face shield. Tiny
      // hanging seed pods carry the same mint light as the stag's eyes.
      const h = head
      sweep(
        HEAD,
        0xa87b4f,
        [
          [s * 0.231, h + 0.375, 1.013, 0.051],
          [s * 0.501, h + 0.531, 0.828, 0.083],
          [s * 0.772, h + 0.561, 0.609, 0.056],
          [s * 0.971, h + 0.834, 0.436, 0.04, 0.035, bone],
          [s * 0.921, h + 1.083, 0.416, 0.002],
        ],
        low ? 5 : 7,
        HORN,
      )
      thorn(
        HEAD,
        0x796447,
        [s * 0.785, h + 0.558, 0.62],
        [s * 1.029, h + 0.65, 0.55],
        [s * 1.188, h + 0.84, 0.456],
        0.056,
        HORN,
      )
      thorn(
        HEAD,
        bone,
        [s * 0.752, h + 0.562, 0.612],
        [s * 0.723, h + 0.818, 0.396],
        [s * 0.552, h + 1.092, 0.294],
        0.042,
        HORN,
      )
      thorn(
        HEAD,
        bone,
        [s * 0.189, h + 0.168, 1.097],
        [s * 0.121, h + 0.166, 1.262],
        [s * 0.023, h - 0.005, 1.389],
        0.089,
        HORN,
      )
      thorn(
        HEAD,
        bone,
        [s * 0.071, h + 0.202, 1.243],
        [s * 0.062, h + 0.02, 1.35],
        [s * 0.022, h - 0.091, 1.559],
        0.061,
        HORN,
      )
      for (let i = 0; i < 3; i++) {
        const x = s * (0.721 + i * 0.119),
          y = h + 0.542 + i * 0.059,
          z = 0.592 - i * 0.06
        const drop = 0.194 + 0.15 * Math.sin(1.8 * i)
        sweep(
          HEAD,
          collar,
          [
            [x, y, z, 0.018],
            [x * 0.981, y - drop * 0.66, z, 0.012],
            [x, y - drop, z, 0.011],
          ],
          low ? 3 : 4,
        )
        stone(HEAD, glow, x, y - drop - 0.026, z, 0.026, 0.063, 0.03, FIRE)
      }
      for (let i = 0; i < (low ? 3 : 7); i++) {
        const f = i / (low ? 3 : 7),
          x = s * (0.167 + 0.343 * f),
          z = 0.97 - 0.256 * f
        thorn(
          HEAD,
          i % 2 ? guard : collar,
          [x, h + 0.294, z],
          [x + s * 0.05, h + 0.409, z + 0.056],
          [x + s * 0.116, h + 0.631 + 0.061 * Math.sin(i), z + 0.079],
          0.087,
          HORN,
        )
      }
    } else if (species === 'storm') {
      // Second, forward-pointing horns frame the jaw. Dorsal thunder
      // plates flare above the wool, tilted back from the neck.
      sweep(
        HEAD,
        back,
        [
          [s * 0.289, head + 0.06, 0.856, 0.113],
          [s * 0.433, head - 0.174, 0.964, 0.117, 0.116, guard],
          [s * 0.42, head - 0.212, 1.256, 0.082, 0.075, gold],
          [s * 0.369, head - 0.106, 1.487, 0.056, 0.048, bone],
          [s * 0.345, head + 0.052, 1.522, 0.003],
        ],
        low ? 5 : 8,
        HORN,
      )
      for (let i = 0; i < 4; i++) {
        const z = 0.615 - 0.21 * i,
          h = 1.574 - 0.04 * i
        thorn(
          BODY,
          i % 2 ? collar : guard,
          [s * 0.13, h - 0.268, z],
          [s * 0.234, h, z - 0.104],
          [s * (0.317 + 0.02 * i), h + 0.184 - i * 0.06, z - 0.287],
          0.167,
          HORN,
        )
        thorn(
          BODY,
          gold,
          [s * 0.168, h - 0.12, z],
          [s * 0.321, h - 0.017, z - 0.117],
          [s * (0.317 + 0.02 * i), h + 0.184 - i * 0.06, z - 0.287],
          0.062,
          GILT,
        )
      }
      thorn(
        HEAD,
        gold,
        [s * 0.193, head + 0.25, 1.146],
        [s * 0.094, head + 0.174, 1.282],
        [s * 0.036, head - 0.013, 1.35],
        0.068,
        GILT,
      )
    } else if (species === 'ember') {
      // Soot-black scutes separate over a molten dorsal seam.
      for (let i = 0; i < 5; i++) {
        const z = 0.655 - i * 0.229,
          y = 1.564 - 0.041 * i
        thorn(
          BODY,
          back,
          [s * 0.087, y - 0.281, z],
          [s * 0.186, y, z - 0.124],
          [s * 0.222, y + 0.267 - i * 0.03, z - 0.338],
          0.153,
          HORN,
        )
        thorn(
          BODY,
          glow,
          [s * 0.147, y - 0.18, z + 0.008],
          [s * 0.288, y, z - 0.108],
          [s * 0.222, y + 0.235 - i * 0.031, z - 0.311],
          0.046,
          FIRE,
        )
      }
      thorn(
        HEAD,
        back,
        [s * 0.244, head - 0.077, 1.064],
        [s * 0.552, head + 0.047, 0.913],
        [s * 0.792, head + 0.278, 0.504],
        0.162,
        HORN,
      )
      thorn(
        HEAD,
        glow,
        [s * 0.315, head - 0.036, 1.141],
        [s * 0.599, head + 0.058, 0.976],
        [s * 0.792, head + 0.278, 0.504],
        0.038,
        FIRE,
      )
      thorn(
        HEAD,
        0xffeed2,
        [s * 0.132, head - 0.089, 1.438],
        [s * 0.168, head - 0.229, 1.427],
        [s * 0.119, head - 0.368, 1.361],
        0.048,
        HORN,
      )
      thorn(
        TAIL,
        0xf15e23,
        [0.1 + s * 0.066, 0.786, -1.805],
        [0.223 + s * 0.038, 0.927, -2.07],
        [0.143 + s * 0.111, 1.231, -2.202],
        0.098,
        FIRE,
      )
    } else if (species === 'frost') {
      // Long ice lamellae change orientation from the throat to the mane.
      for (let i = 0; i < 6; i++) {
        const a = i * 0.391
        const x = s * (0.084 + 0.287 * Math.sin(a)),
          y = head + 0.241 * Math.cos(a)
        const end = [s * (0.266 + 0.515 * Math.sin(a)), y + 0.383 * Math.cos(a), 0.017 + i * 0.055]
        sweep(
          HEAD,
          collar,
          [
            [x * 0.78, y - 0.13, 0.85, 0.085],
            [x, y, 0.644, 0.166, 0.125, guard],
            [x * 1.28, y + 0.164 * Math.cos(a), 0.37, 0.103, 0.068, 0x9ae1fb],
            [...end, 0.002, 0.002, 0xe9ffff],
          ],
          low ? 5 : 7,
          ICE,
        )
        if (i % 2 || !low)
          thorn(
            HEAD,
            0xc6f8ff,
            [x, y - 0.068, 0.661],
            [x + s * 0.146, y + 0.07 * Math.cos(a), 0.427],
            end,
            0.041,
            FIRE,
          )
      }
      thorn(
        HEAD,
        guard,
        [s * 0.125, head + 0.173, 1.194],
        [s * 0.105, head + 0.321, 1.097],
        [s * 0.095, head + 0.424, 0.942],
        0.078,
        ICE,
      )
    } else {
      // Forked tail streamers and upward crescents keep the crouching
      // cat readable against dark trunks at a distance.
      sweep(
        HEAD,
        0x917699,
        [
          [s * 0.209, head + 0.192, 0.987, 0.077],
          [s * 0.423, head + 0.32, 0.852, 0.094],
          [s * 0.474, head + 0.539, 0.749, 0.067, 0.062, 0xdbbbeb],
          [s * 0.409, head + 0.715, 0.771, 0.039, 0.037, 0xffe7ce],
          [s * 0.286, head + 0.806, 0.818, 0.001],
        ],
        low ? 6 : 8,
        GILT,
      )
      for (let j = 0; j < 3; j++) {
        const x = s * (0.267 + 0.057 * j),
          y = head - 0.02 - 0.062 * j
        const tip = [s * (0.702 - j * 0.054), y + 0.208 - 0.162 * j, 0.374 - 0.092 * j]
        thorn(
          HEAD,
          j ? collar : back,
          [x * 0.61, y, 1.06],
          [x + s * 0.161, y + 0.05 - j * 0.037, 0.806],
          tip,
          0.128,
          HORN,
        )
        thorn(
          HEAD,
          j === 1 ? bone : glow,
          [x * 0.83, y + 0.03, 1.047],
          [x + s * 0.208, y + 0.11 - j * 0.041, 0.86],
          tip,
          0.03,
          j === 1 ? GILT : FIRE,
        )
      }
      for (let j = 0; j < 2; j++) {
        const x = s * (0.12 + 0.092 * j),
          y = 1.29 - 0.157 * j
        sweep(
          TAIL,
          j ? guard : collar,
          [
            [0, 1.145, -1.108, 0.074],
            [x, y, -1.301, 0.111],
            [x * 1.48, y + 0.161, -1.456, 0.081, 0.052, guard],
            [x * 1.346, y + 0.323, -1.626, 0.059, 0.041, 0xd2abf8],
            [x * 0.8, y + 0.397, -1.903, 0.002],
          ],
          low ? 5 : 8,
          HORN,
        )
        thorn(
          TAIL,
          glow,
          [x, y + 0.052, -1.368],
          [x * 1.83, y + 0.222, -1.541],
          [x * 0.8, y + 0.397, -1.903],
          0.022,
          FIRE,
        )
      }
    }
  }
}

export function groundBeast(species, low) {
  const api = surface(low)
  if (!Object.hasOwn(coats, species)) return groundRelic(api, species, low)
  const { sweep, thorn, stone, geometry, geometryCount } = api
  const stag = species === 'briar',
    hound = species === 'ember',
    lynx = species === 'crown',
    ram = species === 'storm',
    hoofed = ram || stag
  const { pelt, back, collar, bib, guard, stone: glow } = coats[species]
  const width = ram ? 0.469 : lynx ? 0.343 : hound ? 0.401 : stag ? 0.288 : 0.34
  const head = ram ? 1.54 : lynx ? 1.396 : stag ? 1.765 : hound ? 1.31 : 1.49
  const brisket = stag ? 0.306 : lynx ? 0.312 : hound ? 0.486 : ram ? 0.464 : 0.391
  const haunch = stag ? 0.29 : ram ? 0.427 : lynx ? 0.34 : 0.32
  // Continuous tapered rib cage, tucked flanks, raised withers and haunch.
  sweep(
    BODY,
    pelt,
    [
      [0, 1, -1.01, 0.003],
      [0, 1.07, -0.93, 0.21, 0.22],
      [0, 1.08, -0.71, width, haunch],
      [0, 1.09, -0.51, width * 0.92, haunch * 0.91],
      [0, 1.091, -0.29, width * (ram ? 0.92 : 0.76), haunch * 0.76],
      [0, 1.063, -0.04, width * 0.94, brisket * 0.81],
      [0, 1.035, 0.26, width * 1.11, brisket],
      [0, 1.058, 0.5, width * 1.15, brisket * 1.07],
      [0, 1.088, 0.702, width, brisket],
      [0, 1.13, 0.82, 0.21, 0.29],
      [0, 1.16, 0.9, 0.001],
    ],
    low ? 9 : 16,
  )
  sweep(BODY, back, [
    [0, 1.22, -0.96, 0.01],
    [0, 1.32, -0.68, 0.23, 0.1],
    [0, 1.29, -0.23, width * 0.5, 0.097],
    [0, 1.32, 0.15, 0.21, 0.1],
    [0, 1.38, 0.47, 0.265, 0.112],
    [0, 1.43, 0.67, 0.08, 0.07],
  ])
  sweep(HEAD, collar, [
    [0, 1, 0.38, 0.08],
    [0, 1.19, 0.53, 0.33, 0.36],
    [0, (1.24 + head) / 2, 0.72, width, 0.38],
    [0, head, 0.93, 0.27, 0.28],
    [0, head, 0.99, 0.14],
  ])
  sweep(HEAD, bib, [
    [0, head - 0.05, 1.05, 0.12],
    [0, head - 0.19, 0.942, 0.234, 0.137],
    [0, (head + 0.87) * 0.5, 0.868, 0.253, 0.142],
    [0, 1.06, 0.83, 0.21, 0.15],
    [0, 0.69, 0.73, 0.006],
  ])
  if (lynx) {
    // Short, upturned bobtail with a black brush.
    sweep(TAIL, pelt, [
      [0, 1.18, -0.75, 0.072],
      [0, 1.18, -0.99, 0.105],
      [0, 1.11, -1.16, 0.127],
      [0, 1.14, -1.28, 0.123, 0.129, back],
      [0, 1.25, -1.37, 0.084, 0.089, dark],
      [0, 1.35, -1.43, 0.002],
    ])
  } else if (hoofed) {
    sweep(TAIL, bib, [
      [0, 1.18, -0.8, 0.065],
      [0, 1.15, -1, 0.12, 0.14],
      [0, 1.28, -1.24, 0.01],
    ])
  } else {
    sweep(TAIL, back, [
      [0, 1.19, -0.73, 0.08],
      [0, 1.16, -1.05, 0.12],
      [0.03, 0.98, -1.28, 0.17, 0.19],
      [0.08, 0.81, -1.51, 0.19, 0.21],
      [0.16, 0.73, -1.72, 0.18, 0.19, pelt],
      [0.19, 0.76, -1.92, 0.115, 0.14, hound ? collar : bib],
      [0.17, 0.94, -2.11, 0.001, 0.001, hound ? glow : bib],
    ])
    for (let j = 0; j < 4; j++) {
      const z = -1.18 - j * 0.175,
        y = 1.06 - j * 0.09
      thorn(
        TAIL,
        j === 3 ? bib : pelt,
        [0, y, z],
        [0, y + 0.1, z - 0.14],
        [0, y + 0.16, z - 0.35],
        0.118,
      )
      if (hound)
        thorn(
          TAIL,
          glow,
          [0, y + 0.03, z],
          [0, y + 0.14, z - 0.18],
          [0, y + 0.22, z - 0.31],
          0.058,
          FIRE,
        )
    }
  }
  // Scapulae transition to elbows. The hind legs have higher forward
  // stifles and a pronounced backwards hock. Angle the pasterns into the toes.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const limb = LEG + 2 * k + Number(side > 0)
      const x = side * width * 0.74,
        z = k ? -0.7 : 0.64,
        r = ram ? 0.094 : stag ? 0.068 : hound ? 0.103 : 0.085
      const bend = k ? -0.17 : 0.03
      const muscle = k ? (lynx ? 0.199 : stag ? 0.134 : 0.18) : stag ? 0.123 : hound ? 0.197 : 0.167
      sweep(limb, pelt, [
        [x, 1.38, z - 0.075, 0.04],
        [x, 1.255, z - 0.025, muscle * 0.82, k ? 0.2 : 0.166],
        [x * 1.06, 1.084, z, muscle, k ? 0.254 : 0.21],
        [x * 1.08, 0.947, z + (k ? 0.084 : 0.021), muscle * 0.93, k ? 0.222 : 0.166],
        [x * 1.05, 0.8, z + (k ? 0.13 : -0.075), muscle * 0.75, 0.157],
        [x, 0.681, z + (k ? 0.157 : -0.114), muscle * 0.62, 0.097],
        [x, 0.48, z + (k ? -0.048 : 0), r * 1.13, r * 1.32],
        [x, 0.34, z + bend, r * 1.06, r * 1.16, back],
        [x, 0.17, z + (k ? -0.133 : 0), r * 0.86, r * 0.88, back],
        [x, 0.066, z + (k ? -0.085 : 0.046), r, r, back],
      ])
      const toeZ = z + (k ? -0.082 : 0.062)
      if (hoofed) {
        // A split, flat-soled hoof slopes out from the narrow pastern.
        for (const s of [-1, 1])
          sweep(
            limb,
            dark,
            [
              [x + s * 0.025, 0.16, toeZ - 0.019, 0.028, 0.041],
              [x + s * 0.031, 0.099, toeZ + 0.011, 0.034, 0.069],
              [x + s * 0.041, 0.018, toeZ + 0.055, 0.041, 0.095],
              [x + s * 0.041, 0.004, toeZ + 0.056, 0.04, 0.093],
            ],
            low ? 6 : 9,
            HORN,
          )
      } else
        sweep(limb, back, [
          [x, 0.084, toeZ - r, 0.008],
          [x, 0.085, toeZ, r * 1.15, 0.082],
          [x, 0.077, toeZ + 0.113, r * 1.34, 0.082],
          [x, 0.059, toeZ + 0.19, 0.01],
        ])
      if (!low && !hoofed)
        for (const claw of [-1, 0, 1]) {
          const xt = x + claw * r * 0.72
          stone(limb, back, xt, 0.069, toeZ + 0.12, r * 0.56, 0.058, 0.078, FUR)
          thorn(
            limb,
            bone,
            [xt, 0.08, toeZ + 0.118],
            [xt, 0.065, toeZ + 0.165],
            [xt, 0.018, toeZ + 0.214],
            r * 0.23,
            HORN,
          )
        }
      if (!k) {
        sweep(
          limb,
          guard,
          [
            [x, 0.555, z - 0.025, r * 1.07],
            [x, 0.485, z, r * 1.31, r * 1.4],
            [x, 0.347, z + 0.03, r * 1.24, r * 1.31, hoofed ? guard : collar],
            [x, 0.309, z + 0.02, r * 1.11],
          ],
          low ? 6 : 9,
          GILT,
        )
        stone(limb, glow, x, 0.434, z + r * 1.4, 0.032, 0.069, 0.032, FIRE)
      }
    }
    // Cascading ruff. Inlay follows the ridge of each leaf, shard or cinder.
    for (let j = side === 1 ? 1 : 0; j < (low ? 4 : 6); j++) {
      const a = j * 0.49
      const x = side * Math.sin(a) * width
      const y = head - 0.21 + Math.cos(a) * 0.33
      const z = 0.78 - j * 0.017
      const start = [x * 0.41, head - 0.16 + 0.13 * Math.cos(a), z + 0.08]
      const elbow = [x * 1.35, y, z - 0.15],
        tip = [x * 1.63, y + Math.cos(a) * 0.14, z - 0.51]
      thorn(HEAD, j % 2 ? guard : collar, start, elbow, tip, stag ? 0.106 : 0.126, HORN)
      thorn(
        HEAD,
        glow,
        [x * 0.65, start[1], z + 0.11],
        [elbow[0] * 1.07, y + 0.02, z - 0.125],
        tip,
        0.022,
        FIRE,
      )
    }
    if (!low) {
      for (let j = 0; j < 6; j++) {
        const x = side * width * (1.13 + 0.065 * Math.sin(j * 1.45)),
          y = 1.32 - j * 0.081
        const z = 0.357 + 0.032 * Math.cos(j * 1.4)
        thorn(
          BODY,
          j % 3 ? back : collar,
          [side * width * 0.84, y, z + 0.14],
          [x, y - 0.031, z],
          [x * 0.88, y - 0.102, z - 0.185],
          0.044,
        )
      }
    }
    if (ram) {
      // Heavy mantle ending in separate wool locks staggered around each shoulder.
      for (let j = 0; j < (low ? 5 : 9); j++) {
        const a = (j / (low ? 5 : 9)) * 2.4
        const x = side * (0.12 + 0.34 * Math.sin(a))
        const y = 1.13 + 0.33 * Math.cos(a)
        thorn(
          BODY,
          j % 2 ? pelt : bib,
          [x * 0.76, y, 0.65],
          [x, y + 0.03, 0.46],
          [x * 1.15, y - 0.14, 0.24],
          0.132,
        )
      }
    } else if (hound || species === 'frost') {
      for (let j = 0; j < 5; j++) {
        const z = 0.505 - j * 0.201
        const y = 1.29 + Math.max(0, z) * 0.28
        thorn(
          BODY,
          j % 2 ? guard : collar,
          [side * 0.12, y - 0.11, z],
          [side * 0.17, y + 0.072, z - 0.08],
          [side * 0.21, y + 0.14, z - 0.304],
          0.079,
          HORN,
        )
        if (!low)
          thorn(
            BODY,
            glow,
            [side * 0.17, y - 0.04, z],
            [side * 0.24, y + 0.02, z - 0.09],
            [side * 0.21, y + 0.14, z - 0.304],
            0.018,
            FIRE,
          )
      }
    }
  }

  // Broad cheekbones narrowing towards a dark wet nose. The lower jaw opens
  // on a separate hinge so the fangs and tongue stay attached in a lunge.
  const muzzle = lynx ? 1.49 : ram ? 1.55 : stag ? 1.62 : hound ? 1.57 : 1.645
  const cheek = stag ? 0.214 : ram ? 0.244 : hound ? 0.282 : lynx ? 0.266 : 0.256
  sweep(
    HEAD,
    pelt,
    [
      [0, head, 0.74, 0.025],
      [0, head + 0.04, 0.93, 0.226, 0.22],
      [0, head + 0.04, 1.089, cheek, 0.245],
      [0, head + 0.028, 1.176, cheek, 0.224],
      [0, head + 0.015, 1.249, cheek * 0.917, 0.184],
      [0, head - 0.003, 1.299, cheek * 0.693, 0.137],
      [0, head - 0.057, 1.36, cheek * 0.587, 0.105, hoofed ? pelt : bib],
      [0, head - (hoofed ? 0.193 : 0.094), muzzle - 0.035, stag ? 0.089 : 0.127, 0.086, bib],
      [0, head - (hoofed ? 0.193 : 0.094), muzzle, 0.003],
    ],
    low ? 9 : 15,
  )
  const tip = hoofed ? head - 0.099 : head
  sweep(
    HEAD,
    dark,
    [
      [0, tip - 0.076, muzzle - 0.121, 0.075, 0.066],
      [0, tip - 0.079, muzzle - 0.027, stag ? 0.086 : 0.102, 0.063],
      [0, tip - 0.082, muzzle + 0.024, stag ? 0.062 : 0.077, 0.043],
      [0, tip - 0.084, muzzle + 0.04, 0.003],
    ],
    9,
    HORN,
  )
  if (hoofed) {
    sweep(HEAD, bib, [
      [0, head - 0.125, 1.123, 0.087],
      [0, head - 0.175, 1.284, 0.119, 0.085],
      [0, tip - 0.206, muzzle - 0.09, 0.091, 0.059],
      [0, tip - 0.211, muzzle - 0.018, 0.003],
    ])
  } else {
    sweep(JAW, bib, [
      [0, head - 0.15, 1.039, 0.097],
      [0, head - 0.21, 1.26, 0.149, 0.071],
      [0, head - 0.23, muzzle - 0.079, 0.104, 0.048],
      [0, head - 0.226, muzzle - 0.018, 0.003],
    ])
    sweep(JAW, 0x4e1925, [
      [0, head - 0.142, 1.16, 0.1, 0.053],
      [0, head - 0.165, 1.31, 0.13, 0.04],
      [0, head - 0.181, muzzle - 0.066, 0.06, 0.022],
    ])
  }
  stone(HEAD, gold, 0, head + 0.15, 1.275, 0.058, 0.102, 0.042, GILT)
  stone(HEAD, glow, 0, head + 0.157, 1.307, 0.032, 0.072, 0.025, FIRE)
  const gorget = hound ? 0.907 : lynx ? 0.941 : 1.014
  for (const s of [-1, 1]) {
    if (!hoofed) {
      thorn(
        HEAD,
        bone,
        [s * 0.112, head - 0.135, muzzle - 0.103],
        [s * 0.127, head - 0.207, muzzle - 0.11],
        [s * 0.113, head - 0.278, muzzle - 0.146],
        0.037,
        HORN,
      )
      if (!low)
        thorn(
          JAW,
          bone,
          [s * 0.095, head - 0.215, muzzle - 0.13],
          [s * 0.105, head - 0.181, muzzle - 0.133],
          [s * 0.11, head - 0.15, muzzle - 0.14],
          0.024,
          HORN,
        )
    }
    // Socket, curved cornea and overhanging brow follow the facial plane.
    // The iris is shaded in head space, so the pupils never float off the face.
    const socket = s * cheek * 0.635
    for (const i of [0, 1]) {
      const w = i ? 0.035 : 0.049,
        z = 1.278 + i * 0.026
      sweep(
        HEAD,
        i ? glow : dark,
        [
          [socket - s * 0.055, head + 0.025, z + 0.034, 0.001],
          [socket - s * 0.023, head + 0.042, z + 0.026, w * 0.63, w * 0.72],
          [socket + s * 0.012, head + 0.051, z + 0.006, w, w * (i ? 0.83 : 0.49)],
          [
            socket + s * (i ? 0.039 : 0.033),
            head + 0.063,
            z - 0.022,
            w * (i ? 0.81 : 0.63),
            w * (i ? 0.746 : 0.39),
          ],
          [socket + s * 0.063, head + 0.089, z - 0.063, 0.001],
        ],
        low ? 5 : 7,
        i ? IRIS : CAVITY,
      )
    }
    thorn(
      HEAD,
      back,
      [s * 0.084, head + 0.056, 1.325],
      [socket + s * 0.019, head + 0.105, 1.307],
      [s * cheek * 1.063, head + 0.132, 1.089],
      0.035,
    )
    thorn(
      HEAD,
      pelt,
      [s * 0.107, head + 0.013, 1.309],
      [socket + s * 0.028, head + 0.011, 1.298],
      [s * cheek * 1.02, head + 0.055, 1.145],
      0.046,
    )
    // Paired nostrils and the outer lip define the nose pad at grazing angles.
    stone(HEAD, 0x050511, s * 0.051, tip - 0.073, muzzle + 0.03, 0.021, 0.009, 0.008, CAVITY)
    for (let j = 0; j < (stag ? 1 : 3); j++) {
      const y = head + 0.037 - 0.093 * j
      thorn(
        HEAD,
        j === 1 ? bib : pelt,
        [s * 0.167, y + 0.019, 1.189],
        [s * 0.253, y - 0.013, 1.115],
        [s * (0.373 - 0.025 * j), y - 0.034 - j * 0.043, 0.898],
        0.086,
      )
    }
    // A separate lower rim, tapered tear lines and a layered throat clasp
    // read in silhouette when the creature turns towards the player.
    if (!low) {
      thorn(
        HEAD,
        guard,
        [s * 0.099, head + 0.009, 1.321],
        [socket, head + 0.006, 1.292],
        [s * cheek * 0.967, head + 0.052, 1.207],
        0.017,
        HORN,
      )
      thorn(
        HEAD,
        back,
        [s * 0.105, head + 0.019, 1.32],
        [socket * 0.94, head - 0.05, 1.293],
        [s * cheek * 0.848, head - 0.127, 1.202],
        0.019,
      )
      for (let j = 0; j < 3; j++) {
        const x = s * (0.18 + j * 0.038)
        const y = gorget + 0.121 - 0.104 * j
        thorn(
          HEAD,
          j === 1 ? guard : collar,
          [0, y - 0.072, 0.975],
          [x, y, 0.944],
          [s * 0.343, y + 0.151, 0.736],
          0.037,
          HORN,
        )
      }
    }
    // Ears retain a dark inner fold even on the low tier.
    const earX = s * (ram ? 0.59 : stag ? 0.514 : hound ? 0.276 : 0.31),
      earY = head + (ram ? 0.062 : stag ? 0.294 : hound ? 0.377 : 0.456)
    thorn(
      HEAD,
      back,
      [s * 0.129, head + 0.114, 1],
      [s * (stag ? 0.33 : 0.203), head + 0.25, 0.998],
      [earX, earY, 0.87],
      0.122,
    )
    thorn(
      HEAD,
      hound ? collar : bib,
      [s * 0.135, head + 0.165, 1.088],
      [s * (stag ? 0.335 : 0.211), head + 0.258, 1.067],
      [earX * 0.937, earY - 0.036, 0.912],
      0.072,
    )
    if (ram) {
      // Ribbed spiral horns roll out from the poll, behind the ears, back
      // around the jaw. The taper tightens into a small ivory hook.
      const rows = [
        [s * 0.146, head + 0.114, 1.084, 0.128],
        [s * 0.248, head + 0.251, 1.066, 0.149],
      ]
      const turns = low ? 15 : 29
      for (let j = 0; j <= turns; j++) {
        const t = j / turns
        const angle = 5.55 * t
        const curl = 0.422 - 0.218 * t
        const radius = 0.166 * (1 - t ** 1.7) * (j % 2 ? 0.917 : 1.035) + 0.004
        const inlay = (low ? j : j / 2) % 3 === 1
        rows.push([
          s * (0.366 + 0.305 * t),
          head + 0.047 + curl * Math.cos(angle),
          0.96 - curl * Math.sin(angle),
          radius,
          radius * 0.94,
          t > 0.84 ? bone : inlay ? gold : j % 2 ? 0x724630 : 0x432932,
        ])
      }
      sweep(HEAD, guard, rows, low ? 6 : 10, HORN)
      for (let j = 0; j < 3; j++) {
        const a = 0.41 + 0.92 * j
        const r = 0.413 - a * 0.04
        stone(
          HEAD,
          glow,
          s * (0.532 + 0.032 * a),
          head + 0.05 + Math.cos(a) * r,
          0.96 - Math.sin(a) * r,
          0.03,
          0.04,
          0.033,
          FIRE,
        )
      }
      thorn(
        HEAD,
        bib,
        [s * 0.045, head - 0.26, 1.26],
        [s * 0.057, head - 0.4, 1.258],
        [s * 0.02, head - 0.61, 1.135],
        0.08,
      )
    } else if (lynx) {
      // Ink-tipped ear brushes, broad white sideburns, whiskers.
      for (let i = 0; i < 3; i++) {
        thorn(
          HEAD,
          i === 1 ? guard : back,
          [earX * 0.9, earY - 0.1, 0.92],
          [earX * 1.07, earY + 0.05, 0.83],
          [s * (0.36 + i * 0.063), earY + 0.25 - 0.056 * i, 0.77],
          0.037,
        )
        const y = head + 0.007 - i * 0.058
        thorn(
          HEAD,
          i === 0 ? collar : bib,
          [s * 0.147, y, 1.215],
          [s * 0.281, y - 0.05, 1.198],
          [s * (0.47 - i * 0.036), y - 0.12 - i * 0.067, 1.026],
          0.104,
        )
        if (!low) {
          thorn(
            HEAD,
            bone,
            [s * 0.072, head - 0.106, 1.392],
            [s * 0.21, head - 0.096 - i * 0.022, 1.44],
            [s * 0.452, head - 0.045 - i * 0.057, 1.385],
            0.006,
          )
        }
      }
      stone(HEAD, bib, s * 0.077, head - 0.124, 1.376, 0.088, 0.064, 0.066, FUR)
    } else if (stag) {
      sweep(
        HEAD,
        gold,
        [
          [s * 0.124, head + 0.156, 1.092, 0.061],
          [s * 0.321, head + 0.376, 1.011, 0.061],
          [s * 0.583, head + 0.475, 0.83, 0.052],
          [s * 0.711, head + 0.783, 0.671, 0.042],
          [s * 0.638, head + 1.032, 0.63, 0.003, 0.003, bone],
        ],
        8,
        HORN,
      )
      thorn(
        HEAD,
        bone,
        [s * 0.273, head + 0.328, 1.026],
        [s * 0.301, head + 0.643, 1.027],
        [s * 0.208, head + 0.833, 0.927],
        0.048,
        HORN,
      )
      thorn(
        HEAD,
        gold,
        [s * 0.49, head + 0.426, 0.921],
        [s * 0.529, head + 0.613, 0.979],
        [s * 0.455, head + 0.937, 0.917],
        0.039,
        HORN,
      )
      thorn(
        HEAD,
        bone,
        [s * 0.663, head + 0.662, 0.743],
        [s * 0.818, head + 0.727, 0.673],
        [s * 0.934, head + 0.875, 0.565],
        0.04,
        HORN,
      )
      stone(HEAD, glow, s * 0.404, head + 0.659, 1.02, 0.039, 0.072, 0.039, FIRE)
      thorn(
        HEAD,
        gold,
        [s * 0.482, head + 0.51, 0.914],
        [s * 0.421, head + 0.538, 0.986],
        [s * 0.404, head + 0.597, 1.019],
        0.009,
        HORN,
      )
    } else if (hound) {
      sweep(
        HEAD,
        back,
        [
          [s * 0.155, head + 0.105, 1.123, 0.112],
          [s * 0.358, head + 0.186, 0.993, 0.122],
          [s * 0.444, head + 0.337, 0.8, 0.077, 0.077, gold],
          [s * 0.457, head + 0.77, 0.398, 0.01, 0.01, glow],
        ],
        8,
        HORN,
      )
      thorn(
        HEAD,
        glow,
        [s * 0.216, head + 0.111, 1.196],
        [s * 0.45, head + 0.199, 0.954],
        [s * 0.449, head + 0.766, 0.418],
        0.035,
        FIRE,
      )
    } else {
      thorn(
        HEAD,
        guard,
        [s * 0.069, head + 0.188, 1.038],
        [s * 0.092, head + 0.321, 0.877],
        [s * 0.138, head + 0.418, 0.632],
        0.091,
        HORN,
      )
      thorn(
        HEAD,
        glow,
        [s * 0.065, head + 0.24, 1.02],
        [s * 0.092, head + 0.355, 0.877],
        [s * 0.138, head + 0.418, 0.632],
        0.028,
        FIRE,
      )
    }
  }
  stone(HEAD, gold, 0, gorget - 0.009, 0.972, 0.079, 0.144, 0.053, GILT)
  stone(HEAD, glow, 0, gorget, 1.008, 0.051, 0.098, 0.036, FIRE)
  // Keep the close-up details at the end of the index buffer. The one
  // species draw can drop this section for a whole patrol in the distance.
  silhouette(api, species, low, head)
  const coarse = geometryCount()
  for (const s of [-1, 1]) {
    // Longer hackles around the silhouette, anchored inside the neckline.
    // The cut changes from an upright rime crest to a low feline ruff.
    const layers = low ? 1 : 2
    const length = lynx ? 0.176 : stag ? 0.213 : hound ? 0.247 : 0.285
    for (let k = 0; k < layers; k++) {
      const locks = low ? 6 : ram ? 9 : 13
      for (let j = 0; j < locks; j++) {
        const a = ((j + 0.5 * k) * 2.75) / locks
        const x = s * Math.sin(a),
          rise = Math.cos(a)
        const spread = 0.96 + 0.046 * Math.sin(j * 2.43 + k)
        const y = head - 0.14 + 0.212 * rise - k * 0.066
        const extent = length * (0.78 + 0.22 * Math.cos(j * 2.2))
        const z = 0.91 - 0.116 * k + 0.033 * Math.cos(j * 3.16)
        const color = rise < -0.32 ? bib : j % 4 === 1 ? back : j % 3 === 0 ? guard : pelt
        thorn(
          HEAD,
          color,
          [width * x * 0.54, y, z],
          [width * x * spread, y + 0.092 * rise, z - 0.12],
          [
            (width + extent * 0.68) * x * spread,
            y + 0.14 * rise - 0.137 - k * 0.06,
            z - 0.11 - extent,
          ],
          0.073 + k * 0.016,
        )
      }
    }
    if (!low) {
      // Layer small cheek locks and lip whiskers over the jaw hinge.
      for (let j = 0; j < 6; j++) {
        const y = head + 0.017 - j * 0.039
        const x = s * (cheek - 0.002 * j)
        const z = 1.196 + 0.046 * Math.cos(0.82 * j)
        thorn(
          HEAD,
          j > 2 ? bib : j === 0 ? back : pelt,
          [x * 0.6, y, z],
          [x * 1.058, y - 0.036, z - 0.087],
          [x * 1.37, y - 0.048 - 0.029 * j, z - 0.148],
          0.054,
        )
      }
      // Flexing tufts on the haunches move with the upper leg.
      const rear = LEG + 2 + Number(s > 0)
      for (let j = 0; j < 6; j++) {
        const x = s * (width * 0.78 + 0.074 * Math.sin(j * 1.27))
        const y = 1.137 - j * 0.052
        thorn(
          rear,
          j % 4 ? pelt : back,
          [x * 0.85, y, -0.63],
          [x, y - 0.085, -0.793 + 0.023 * j],
          [x * 0.94, y - 0.156, -0.976 + 0.033 * j],
          0.069,
        )
      }
      if (!hoofed) {
        const lip = tip - 0.109
        for (let n = 0; n < 3; n++) {
          const z = muzzle - 0.093 - 0.025 * n
          stone(
            HEAD,
            0x312127,
            s * (0.104 + 0.011 * n),
            lip - 0.014 * n,
            z,
            0.013,
            0.009,
            0.014,
            FUR,
          )
        }
        if (!lynx) {
          stone(HEAD, bib, s * 0.077, lip - 0.018, muzzle - 0.077, 0.077, 0.065, 0.099, FUR)
          for (let n = 0; n < 4; n++) {
            const z = muzzle - 0.092 - 0.012 * n
            thorn(
              HEAD,
              bone,
              [s * 0.084, lip - 0.013 * n, z],
              [s * 0.197, lip - 0.018 * n, z + 0.018],
              [s * (0.384 - 0.018 * n), lip + 0.013 - 0.04 * n, z - 0.051],
              0.003,
            )
          }
        }
      }
    }
    if (stag) {
      // Twinned brow tines and an outer crown divide into bundled points.
      const h = head
      sweep(
        HEAD,
        0x815431,
        [
          [s * 0.294, h + 0.348, 1.015, 0.051],
          [s * 0.462, h + 0.508, 1.121, 0.043],
          [s * 0.507, h + 0.687, 1.194, 0.023, 0.023, gold],
          [s * 0.45, h + 0.812, 1.213, 0.002, 0.002, bone],
        ],
        low ? 6 : 9,
        HORN,
      )
      thorn(
        HEAD,
        bone,
        [s * 0.733, h + 0.754, 0.68],
        [s * 0.901, h + 0.948, 0.582],
        [s * 0.87, h + 1.144, 0.564],
        0.033,
        HORN,
      )
      for (let j = 0; j < 3; j++) {
        const x = s * (0.244 + 0.151 * j),
          y = h + 0.318 + 0.109 * j,
          z = 1.04 - 0.101 * j
        thorn(
          HEAD,
          guard,
          [x, y, z],
          [x + s * 0.104, y + 0.029, z + 0.112],
          [x + s * 0.169, y + 0.141, z + 0.146],
          0.061,
          HORN,
        )
      }
      if (!low) {
        for (let i = 0; i < 6; i++) {
          const y = h + 0.342 + i * 0.057
          const x = s * (0.294 + i * 0.07),
            z = 1.02 - 0.046 * i
          thorn(
            HEAD,
            i % 2 ? glow : back,
            [x, y - 0.032, z],
            [x + s * 0.08, y + 0.015, z - 0.038],
            [x + s * 0.111, y + 0.039, z - 0.073],
            0.014,
            i % 2 ? FIRE : HORN,
          )
        }
      }
    } else if (ram) {
      for (let j = 0; j < 3; j++) {
        const x = s * (0.023 + 0.045 * j)
        thorn(
          HEAD,
          j % 2 ? pelt : bib,
          [x, head - 0.125, 1.252],
          [x * 1.125, head - 0.318, 1.272],
          [x * 1.22, head - 0.536 + j * 0.061, 1.111],
          0.051,
        )
      }
    } else {
      // Scalloped shoulder plates with a raised fluted edge.
      const limb = LEG + Number(s > 0)
      const locks = low ? 3 : 6
      for (let j = 0; j < locks; j++) {
        const f = j / locks
        const x = s * width * (1.14 - 0.095 * f),
          y = 1.284 - 0.394 * f,
          z = 0.551 - 0.114 * f
        const edge = lynx ? 0.083 : 0.125
        thorn(
          limb,
          j % 2 ? guard : collar,
          [x * 0.726, y + 0.067, z + 0.165],
          [x, y + 0.01, z],
          [x + s * edge, y - 0.126, z - 0.236],
          0.085,
          HORN,
        )
        if (!low)
          thorn(
            limb,
            j % 2 ? glow : gold,
            [x * 0.886, y + 0.073, z + 0.139],
            [x + s * 0.077, y + 0.024, z],
            [x + s * edge, y - 0.126, z - 0.236],
            0.012,
            j % 2 ? FIRE : GILT,
          )
      }
    }
  }
  const model = geometry()
  model.userData.coarse = coarse
  model.userData.anatomy = [stag ? 0 : ram ? 1 : lynx ? 2 : hound ? 3 : 4, head, cheek * 0.699]
  model.userData.pawWidth = width * 0.74
  return model
}
