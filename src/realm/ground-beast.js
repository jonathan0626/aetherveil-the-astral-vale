import { groundRelic } from './ground-relics.js'
import { groundLoom } from './ground-cloudloom.js'
import * as T from 'three'

// Coordinates in metres. The spine points along +Z; the sole is at y = 0.
// The two vertex labels drive the rig and select fur, horn or luminous inlay.
const BODY = 0,
  HEAD = 1,
  JAW = 2,
  TAIL = 3,
  LEG = 4,
  EAR = 8,
  NECK = 9
const FUR = 0,
  HORN = 1,
  FIRE = 2,
  IRIS = 3,
  CURL = 4,
  CAVITY = 5,
  ICE = 8
const dark = 0x111221,
  bone = 0xffeacd
const coats = {
  briar: {
    pelt: 0x537c65,
    back: 0x23423a,
    collar: 0x255b4c,
    bib: 0xffecc7,
    guard: 0x85cab0,
    stone: 0x5effbb,
  },
  frost: {
    pelt: 0x62809e,
    back: 0x192d49,
    collar: 0x334e6b,
    bib: 0xe7f7ff,
    guard: 0xa4daff,
    stone: 0x81eaff,
  },
  storm: {
    pelt: 0x85644b,
    back: 0x493344,
    collar: 0x654837,
    bib: 0xffdb9d,
    guard: 0xc3894f,
    stone: 0xffce69,
  },
  crown: {
    pelt: 0x786395,
    back: 0x2f2449,
    collar: 0x493466,
    bib: 0xedd6ee,
    guard: 0xb590da,
    stone: 0xf99aff,
  },
  ember: {
    pelt: 0x552834,
    back: 0x23192c,
    collar: 0x91322c,
    bib: 0xe18a52,
    guard: 0xc5461f,
    stone: 0xff8e27,
  },
}
function surface(low) {
  const xyz = [],
    rgb = [],
    tags = [],
    indices = [],
    horizon = []
  const col = new T.Color(),
    tangent = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3()
  const ring = low ? 7 : 10
  let detailing = false
  function finishBase() {
    detailing = true
    return indices.length
  }
  // Loft sections along a spine. A row is [x,y,z,halfWidth,halfHeight,colour?].
  // Each cross-section uses the adjacent tangents so tapered horns, fur tufts
  // and the hock all curve continuously with very few vertices.
  function sweep(part, color, rows, n = ring, finish = FUR, paint = null) {
    const [x, y, z] = rows[0],
      last = rows.at(-1)
    const sideways = finish !== CURL && Math.abs(last[0] - x) > Math.hypot(last[1] - y, last[2] - z)
    // A single tip on a lock, tooth or gem replaces a ring of almost
    // coincident points. Spend those triangles on the animal's silhouette.
    // Reuse the same vertex, colour and joint data at skyline scale.
    // Omit whiskers and small ornaments, and sample fewer rings per limb.
    const visible = !detailing && rows.some((v) => v[3] >= 0.052)
    const sides = n > 9 ? 6 : Math.min(n, 4)
    let previous = -1,
      anchor = -1,
      tip = false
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
        if (paint) col.setHex(paint(i, Math.sin(angle), Math.cos(angle), v[5] ?? color))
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
      if (visible && (rows.length < 5 || i % 2 === 0 || i === rows.length - 1)) {
        if (anchor >= 0) {
          for (let j = 0; j < sides; j++) {
            const a = Math.round((j * n) / sides)
            const b = Math.round((((j + 1) % sides) * n) / sides)
            if (!tip) horizon.push(anchor + a, anchor + b, pole ? start : start + b)
            if (!pole) horizon.push(tip ? anchor : anchor + a, start + b, start + a)
          }
        }
        anchor = start
        tip = pole
      }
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
      if (part >= LEG && part < EAR) {
        light *= 0.62 + 0.38 * smooth(x, 0.09, 0.32)
        light *= 1 - 0.23 * smooth(y, 0.87, 1.21)
      } else if (part === BODY) {
        light *= 0.81 + 0.19 * smooth(y, 0.68, 1.14)
        light *=
          1 -
          0.31 *
            (1 - smooth(Math.abs(Math.abs(z) - 0.65), 0.11, 0.345)) *
            (1 - smooth(y, 1.06, 1.39))
      } else if (part === HEAD || part === EAR || part === NECK) {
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
    g.userData.horizon = new T.Uint16BufferAttribute(horizon, 1)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return { sweep, thorn, stone, geometry, finishBase }
}

// Two overlapping locks split behind the jaw. A dark root, a silver edge
// and a single ice vane carry the same profile at both viewing distances.
function winterRuff({ sweep }, s, low) {
  const { collar, bib, guard, pelt, back } = coats.frost
  sweep(
    HEAD,
    bib,
    [
      [s * 0.164, 1.465, 1.19, 0.059],
      [s * 0.232, 1.412, 1.044, 0.107, 0.137],
      [s * 0.302, 1.303, 0.886, 0.114, 0.157],
      [s * 0.363, 1.198, 0.788, 0.071, 0.1, guard],
      [s * 0.404, 1.026, 0.723, 0.002],
    ],
    low ? 6 : 10,
    FUR,
    (i, v, x, c) => (i < 4 && v < -0.48 ? collar : c),
  )
  sweep(
    HEAD,
    pelt,
    [
      [s * 0.16, 1.563, 1.166, 0.057],
      [s * 0.253, 1.54, 1.005, 0.109, 0.097],
      [s * 0.32, 1.482, 0.827, 0.11, 0.132],
      [s * 0.403, 1.435, 0.657, 0.086, 0.115, guard],
      [s * 0.454, 1.434, 0.494, 0.046, 0.071, guard],
      [s * 0.53, 1.487, 0.353, 0.002, 0.002, bib],
    ],
    low ? 7 : 12,
    FUR,
    (i, v, x, c) => (i < 4 && v < -0.32 ? back : v > 0.28 ? bib : c),
  )
  sweep(
    HEAD,
    collar,
    [
      [s * 0.257, 1.51, 0.91, 0.063, 0.079],
      [s * 0.324, 1.596, 0.762, 0.085, 0.108, guard],
      [s * 0.421, 1.672, 0.591, 0.049, 0.071, guard],
      [s * 0.48, 1.826, 0.405, 0.002, 0.002, bib],
    ],
    5,
    ICE,
    (_, v, x, c) => (v > 0.45 ? pelt : c),
  )
}

// A cupped pinna with a pale lip and a darker, warm hollow. The section
// running along the rim is contiguous with the shell as the ear swivels.
function pinna({ sweep }, s, low, stag, head, coat) {
  const rim = stag ? 0xdce4b7 : 0xbedff5
  const shade = stag ? 0x5e3b39 : 0x263551
  const rose = stag ? 0xd28d70 : 0x947a92
  const rows = stag
    ? [
        [0.112, 0.101, 1.047, 0.046, 0.048],
        [0.204, 0.114, 1.024, 0.058, 0.073],
        [0.299, 0.148, 0.983, 0.068, 0.128],
        [0.394, 0.21, 0.976, 0.057, 0.139],
        [0.492, 0.286, 0.957, 0.041, 0.098],
        [0.566, 0.357, 0.936, 0.025, 0.046],
        [0.619, 0.399, 0.937, 0.001],
      ]
    : [
        [0.109, 0.083, 1.015, 0.086, 0.062],
        [0.172, 0.171, 1.0, 0.133, 0.071],
        [0.221, 0.244, 0.967, 0.122, 0.058],
        [0.272, 0.347, 0.945, 0.096, 0.048],
        [0.315, 0.453, 0.931, 0.052, 0.029],
        [0.335, 0.536, 0.921, 0.001],
      ]
  sweep(
    EAR,
    coat.back,
    rows.map(([x, y, z, a, b]) => [s * x, head + y, z, a, b]),
    low ? 8 : 16,
    FUR,
    (i, v, x) => {
      const inside = stag ? x : -v
      if (i === rows.length - 1) return coat.back
      if (inside > 0.91) return i < 3 ? shade : rose
      if (inside > 0.62) return rose
      if (inside > 0.31) return rim
      if (inside > -0.3 || i < 2) return coat.back
      return coat.pelt
    },
  )
}

// The tines unfold outwards like young leaves. Their undercolour and
// ridged beam catch the light before the small details enter the draw range.
function thornCrown({ sweep }, s, low, head, coat) {
  const moss = 0x3d8067,
    brass = 0xe9bd70,
    moon = 0xfff0ba
  const branch = (rows, n) => {
    sweep(
      HEAD,
      coat.back,
      rows.map(([x, y, z, r, c]) => [s * x, head + y, z, r, r * 0.94, c]),
      n,
      HORN,
      (i, v, u, c) =>
        i === 0 || i === rows.length - 1
          ? c
          : v < -0.3
            ? i >= rows.length - 3
              ? coat.guard
              : coat.collar
            : c,
    )
  }
  branch(
    [
      [0.105, 0.163, 1.058, 0.063, coat.back],
      [0.165, 0.269, 1.036, 0.078, moss],
      [0.191, 0.309, 1.024, 0.081, brass],
      [0.215, 0.354, 1.005, 0.061, coat.back],
      [0.342, 0.469, 0.954, 0.059, moss],
      [0.548, 0.531, 0.875, 0.056, moss],
      [0.694, 0.599, 0.795, 0.048, coat.guard],
      [0.81, 0.711, 0.71, 0.037, coat.guard],
      [0.868, 0.863, 0.628, 0.026, moon],
      [0.857, 0.989, 0.574, 0.001, moon],
    ],
    low ? 7 : 12,
  )
  branch(
    [
      [0.215, 0.354, 1.005, 0.048, coat.back],
      [0.264, 0.47, 1.096, 0.041, moss],
      [0.254, 0.594, 1.191, 0.032, coat.guard],
      [0.218, 0.675, 1.223, 0.018, moon],
      [0.167, 0.727, 1.22, 0.001, moon],
    ],
    low ? 6 : 10,
  )
  branch(
    [
      [0.524, 0.526, 0.881, 0.046, moss],
      [0.594, 0.642, 0.937, 0.039, moss],
      [0.59, 0.758, 0.969, 0.032, coat.guard],
      [0.54, 0.875, 0.971, 0.02, moon],
      [0.465, 0.957, 0.925, 0.001, moon],
    ],
    low ? 6 : 10,
  )
  // Drop tine curls out behind the plane of the crown.
  branch(
    [
      [0.694, 0.599, 0.795, 0.038, coat.guard],
      [0.817, 0.602, 0.711, 0.026, coat.guard],
      [0.934, 0.642, 0.641, 0.014, moon],
      [1.017, 0.713, 0.584, 0.001, moon],
    ],
    low ? 5 : 9,
  )
}

function mantle({ sweep, thorn }, s, low, head) {
  const { guard, bib, back, collar } = coats.briar
  // The pale mantle turns with the neck but its shorter locks end
  // above the moving shoulder, leaving the foreleg free to extend.
  sweep(
    NECK,
    collar,
    [
      [s * 0.131, 1.661, 0.912, 0.071, 0.074],
      [s * 0.217, 1.512, 0.846, 0.097, 0.149, guard],
      [s * 0.243, 1.285, 0.849, 0.086, 0.113, bib],
      [s * 0.254, 1.107, 0.841, 0.047, 0.062, bib],
      [s * 0.256, 0.988, 0.771, 0.001, 0.001, bib],
    ],
    low ? 6 : 10,
    FUR,
    (i, v, x, c) => (v < -0.18 && i < 3 ? back : c),
  )
  thorn(
    NECK,
    bib,
    [s * 0.123, 1.432, 0.995],
    [s * 0.189, 1.185, 1.02],
    [s * 0.152, 0.923, 0.956],
    0.085,
  )
  thorn(
    TAIL,
    bib,
    [s * 0.05, 1.187, -0.942],
    [s * 0.093, 1.235, -1.105],
    [s * 0.075, 1.314, -1.246],
    0.06,
  )
  // A vein of old gold on each side of the forehead blaze.
  sweep(
    HEAD,
    0xe2aa54,
    [
      [s * 0.102, head + 0.248, 1.151, 0.001],
      [s * 0.081, head + 0.238, 1.204, 0.012, 0.009],
      [s * 0.052, head + 0.206, 1.267, 0.009, 0.008, bib],
      [0, head + 0.118, 1.356, 0.001, 0.001, bib],
    ],
    low ? 4 : 7,
    HORN,
  )
  if (low) return
  for (let i = 0; i < 3; i++) {
    const y = 1.56 - i * 0.095,
      z = 0.773 - i * 0.09
    thorn(
      NECK,
      i === 2 ? back : guard,
      [s * 0.15, y, z],
      [s * 0.204, y - 0.063, z - 0.142],
      [s * (0.21 + i * 0.012), y - 0.152, z - 0.223],
      0.057 + i * 0.012,
    )
  }
  // Small branches bud close to the fork, clear of the listening ear.
  for (const [x, y, z, dx, dy, dz] of [
    [0.566, 0.656, 0.943, -0.104, 0.048, 0.023],
    [0.56, 0.664, 0.934, -0.038, 0.084, 0.022],
    [0.824, 0.665, 0.704, 0.074, 0.078, 0.012],
  ]) {
    sweep(
      HEAD,
      back,
      [
        [s * x, head + y, z, 0.013, 0.007],
        [s * (x + dx * 0.5), head + y + dy * 0.45, z + dz * 0.5, 0.024, 0.009, guard],
        [s * (x + dx), head + y + dy, z + dz, 0.001, 0.001, bib],
      ],
      6,
      HORN,
    )
  }
}

// The ram's horn unwinds around the ear. The section narrows to an
// ivory point and the growth ridges fade as the horn turns forwards.
function thunderHorn({ sweep }, s, low, head, { bib, back, guard }) {
  const rows = [
    [s * 0.108, head + 0.138, 1.073, 0.096],
    [s * 0.187, head + 0.242, 1.107, 0.137],
    [s * 0.255, head + 0.373, 1.081, 0.168],
  ]
  const steps = low ? 19 : 37
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = t * 5.62
    const orbit = 0.398 - 0.119 * t
    const ridge = !low && i % 2 === 0 && t < 0.7
    const r = 0.001 + (ridge ? 0.194 : 0.168) * (1 - t ** 1.45)
    const c = t > 0.81 ? bib : t > 0.56 ? guard : t > 0.24 ? 0x955434 : 0x483049
    rows.push([
      s * (0.319 + 0.348 * t + 0.047 * Math.sin(a * 0.49)),
      head + 0.067 + orbit * Math.cos(a),
      0.948 - orbit * Math.sin(a) + 0.099 * t,
      r * 0.95,
      r,
      ridge ? (t < 0.19 ? 0x755054 : t < 0.51 ? 0xac6f42 : 0xd99f57) : c,
    ])
  }
  sweep(HEAD, back, rows, low ? 7 : 12, CURL)
  sweep(
    EAR,
    back,
    [
      [s * 0.137, head + 0.094, 1.053, 0.062, 0.067],
      [s * 0.293, head + 0.082, 1.048, 0.081, 0.086],
      [s * 0.458, head + 0.108, 0.988, 0.085, 0.109],
      [s * 0.563, head + 0.125, 0.934, 0.061, 0.072],
      [s * 0.673, head + 0.095, 0.885, 0.001],
    ],
    low ? 7 : 13,
    FUR,
    (i, v, x) => (x > 0.7 ? 0xbd7368 : x > 0.1 ? bib : back),
  )
}

export function groundBeast(species, low) {
  const api = surface(low)
  if (species === 'plume' || species === 'pangolin') return groundLoom(api, species, low)
  if (!Object.hasOwn(coats, species)) return groundRelic(api, species, low)
  const { sweep, thorn, stone, geometry, finishBase } = api
  const stag = species === 'briar',
    wolf = species === 'frost',
    hound = species === 'ember',
    lynx = species === 'crown',
    ram = species === 'storm',
    hoofed = ram || stag
  const { pelt, back, collar, bib, guard, stone: glow } = coats[species]
  const width = ram ? 0.469 : lynx ? 0.343 : hound ? 0.401 : stag ? 0.288 : 0.34
  const head = ram ? 1.57 : lynx ? 1.41 : stag ? 1.806 : hound ? 1.333 : 1.49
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
    low ? 12 : 20,
    FUR,
    (i, v) => {
      if (ram) {
        if (v < -0.45) return bib
        if (i >= 6) return v > 0.51 ? back : v > 0 ? collar : guard
        return v > 0.63 ? collar : i === 4 ? guard : pelt
      }
      if (wolf) {
        // A tapered saddle above the ribs, paler over the tucked abdomen.
        const edge = i === 4 ? 0.54 : i < 3 || i > 5 ? 0.17 : 0.37
        if (v > edge) return v > 0.85 ? back : collar
        if (v < -0.47) return bib
      }
      return v > 0.73 ? back : v < -0.67 ? bib : pelt
    },
  )

  // A swept throat and full breast taper into the spine behind the ears.
  const size = stag ? 0.239 : ram ? 0.396 : lynx ? 0.294 : hound ? 0.359 : 0.341
  sweep(
    hoofed ? NECK : HEAD,
    collar,
    [
      [0, 0.972, 0.302, 0.092, 0.19, pelt],
      [0, 1.094, 0.461, width * 0.97, brisket, pelt],
      [0, 1.147 + (head - 1.26) * 0.24, 0.618, size * 1.143, stag ? 0.309 : size * 1.23],
      [0, 1.138 + (head - 1.19) * 0.71, 0.773, size * 0.986, size * 1.086],
      [0, head - 0.041, 0.923, size * 0.893, size * 0.933, pelt],
      [0, head, 1.037, size * 0.74, 0.216, pelt],
      [0, head, 1.15, 0.012],
    ],
    low ? 12 : 20,
    FUR,
    (_, v, x, base) => (v < -0.45 ? bib : v > 0.6 ? back : base),
  )
  sweep(
    hoofed ? NECK : HEAD,
    bib,
    [
      [0, head - 0.024, 1.154, 0.093, 0.084],
      [0, head - 0.157, 1.026, 0.201, 0.131],
      [0, 1.039 + (head - 1.29) * 0.57, 0.933, size * 0.79, 0.155],
      [0, 0.992, 0.842, size * 0.837, 0.155],
      [0, 0.817, 0.742, size * 0.563, 0.13],
      [0, 0.621, 0.592, 0.002],
    ],
    low ? 8 : 14,
  )
  if (lynx) {
    sweep(
      TAIL,
      pelt,
      [
        [0, 1.143, -0.762, 0.067],
        [0, 1.172, -0.956, 0.138],
        [0, 1.205, -1.149, 0.147, 0.153, collar],
        [0.015, 1.311, -1.314, 0.138, 0.153, guard],
        [0.036, 1.477, -1.393, 0.12, 0.133, back],
        [0.05, 1.601, -1.397, 0.067, 0.083, back],
        [0.056, 1.695, -1.352, 0.001],
      ],
      low ? 7 : 13,
    )
  } else if (hoofed) {
    sweep(
      TAIL,
      pelt,
      [
        [0, 1.218, -0.804, 0.076],
        [0, 1.225, -1.013, 0.126, 0.136],
        [0, 1.29, -1.172, 0.091, 0.11, bib],
        [0, 1.388, -1.223, 0.002],
      ],
      low ? 7 : 12,
    )
  } else {
    sweep(
      TAIL,
      back,
      [
        [0, 1.178, -0.758, 0.065],
        [0, 1.173, -0.972, 0.117],
        [0.018, 1.046, -1.183, 0.141, 0.163, pelt],
        [0.041, 0.905, -1.385, 0.176, 0.205, pelt],
        [0.076, 0.832, -1.606, 0.19, 0.212, hound ? collar : pelt],
        [0.141, 0.871, -1.805, 0.157, 0.184, hound ? guard : bib],
        [0.22, 1.009, -1.977, 0.081, 0.117, hound ? glow : bib],
        [0.348, 1.197, -2.058, 0.002, 0.002, hound ? 0xffbe6c : bib],
      ],
      low ? 8 : 14,
      FUR,
      wolf ? (i, v, x, c) => (i > 5 ? bib : v < -0.32 ? back : v > 0.4 ? guard : c) : null,
    )
  }
  // Scapulae transition to elbows. The hind legs have higher forward
  // stifles and a pronounced backwards hock. Angle the pasterns into the toes.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const limb = LEG + 2 * k + Number(side > 0)
      const x = side * width * 0.74,
        z = k ? -0.7 : 0.64,
        r = ram ? 0.096 : stag ? 0.061 : hound ? 0.103 : 0.091
      const bend = k ? -0.156 : 0.017
      const sock = hound ? back : bib
      const muscle = k ? (lynx ? 0.199 : stag ? 0.134 : 0.18) : stag ? 0.123 : hound ? 0.197 : 0.167
      sweep(
        limb,
        pelt,
        [
          [x, 1.33, z - 0.086, 0.042],
          [x, 1.255, z - 0.025, muscle * 0.82, k ? 0.2 : 0.166],
          [x * 1.06, 1.084, z, muscle, k ? 0.254 : 0.21],
          [x * 1.08, 0.947, z + (k ? 0.084 : 0.021), muscle * 0.93, k ? 0.222 : 0.166],
          [x * 1.05, 0.8, z + (k ? 0.13 : -0.075), muscle * 0.75, 0.157],
          [x, 0.681, z + (k ? 0.157 : -0.114), muscle * 0.62, 0.097],
          [x * 1.025, 0.594, z + (k ? 0.082 : -0.073), muscle * 0.557, 0.094],
          [x, 0.48, z + (k ? -0.048 : 0), r * 1.06, r * 1.26],
          [x, 0.427, z + (k ? -0.125 : -0.006), r * 0.987, r * 1.17, pelt],
          [x, 0.34, z + bend, r * 0.968, r * 1.09, sock],
          [x, 0.216, z + (k ? -0.147 : -0.009), r * 0.811, r * 0.88, sock],
          [x, 0.129, z + (k ? -0.113 : 0.011), r * 0.957, r * 0.989, sock],
          [x, 0.066, z + (k ? -0.085 : 0.046), r, r, sock],
        ],
        low ? 7 : 12,
        FUR,
        wolf
          ? (i, v, dx, c) => {
              if (i > 8) return c
              if (v > 0.3 && i > 3) return guard
              return dx * side > 0.45 && i < (k ? 4 : 6) ? collar : pelt
            }
          : null,
      )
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
      } else if (wolf) {
        // A broad metacarpal pad remains when the individual toes drop out.
        sweep(limb, sock, [
          [x, 0.076, toeZ - r, 0.002],
          [x, 0.088, toeZ, 0.102, 0.084],
          [x, 0.071, toeZ + 0.082, 0.125, 0.07],
          [x, 0.049, toeZ + 0.168, 0.002],
        ])
      } else
        sweep(limb, sock, [
          [x, 0.084, toeZ - r, 0.008],
          [x, 0.085, toeZ, r * 1.15, 0.082],
          [x, 0.077, toeZ + 0.113, r * 1.34, 0.082],
          [x, 0.059, toeZ + 0.19, 0.01],
        ])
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
      [0, head + 0.04, 1.089, cheek, 0.283],
      [0, head + 0.028, 1.176, cheek, 0.224],
      [0, head + 0.015, 1.249, cheek * 0.917, 0.184],
      [0, head - 0.003, 1.299, cheek * 0.693, 0.137],
      [0, head - 0.057, 1.36, cheek * 0.587, 0.105, hoofed ? pelt : bib],
      [0, head - (hoofed ? 0.193 : 0.094), muzzle - 0.035, stag ? 0.089 : 0.127, 0.086, bib],
      [0, head - (hoofed ? 0.193 : 0.094), muzzle, 0.003],
    ],
    low ? 12 : 20,
    FUR,
    (i, v, x, c) => {
      if (ram && i < 7) {
        if (v < -0.11) return bib
        if (Math.abs(x) < 0.25 && i > 1) return i < 5 ? guard : bib
        return v > 0.76 ? pelt : back
      }
      if (stag && i < 7) {
        if (v < -0.18) return bib
        if (Math.abs(x) < 0.23 && v > 0.45 && i > 1) return guard
        if (v > 0.39) return i === 4 ? collar : back
      }
      if (wolf && i < 7) {
        if (v < -0.12) return bib
        if (Math.abs(x) < 0.16 && i > 1) return guard
        if (i < 6 && (v > 0.56 || i > 3)) return back
      }
      return v < -0.43 ? bib : v > 0.79 && i < 6 ? back : c
    },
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
    sweep(JAW, bib, [
      [0, head - 0.125, 1.123, 0.087],
      [0, head - 0.175, 1.284, 0.119, 0.085],
      [0, tip - 0.182, muzzle - 0.111, 0.108, 0.068],
      [0, tip - 0.193, muzzle - 0.071, 0.086, 0.051],
      [0, tip - 0.211, muzzle - 0.018, 0.003],
    ])
    // The mouth cavity stays under the upper muzzle while the tongue
    // follows the lower jaw. Both surfaces meet inside the cheeks.
    sweep(
      HEAD,
      0x301721,
      [
        [0, head - 0.093, 1.205, 0.001],
        [0, head - 0.129, 1.332, 0.092, 0.039],
        [0, head - 0.199, muzzle - 0.164, 0.084, 0.041],
        [0, head - 0.252, muzzle - 0.063, 0.065, 0.02],
        [0, head - 0.261, muzzle - 0.044, 0.001],
      ],
      low ? 8 : 12,
      CAVITY,
    )
    sweep(
      JAW,
      0x602634,
      [
        [0, head - 0.158, 1.174, 0.014, 0.026],
        [0, head - 0.13, 1.293, 0.086, 0.06],
        [0, tip - 0.137, muzzle - 0.124, 0.087, 0.023],
        [0, tip - 0.158, muzzle - 0.079, 0.053, 0.02],
        [0, tip - 0.182, muzzle - 0.066, 0.001],
      ],
      low ? 6 : 11,
      FUR,
    )
  } else {
    sweep(JAW, bib, [
      [0, head - 0.15, 1.039, 0.097],
      [0, head - 0.21, 1.26, 0.149, 0.071],
      [0, head - 0.226, muzzle - 0.092, 0.108, 0.051],
      [0, head - 0.218, muzzle - 0.055, 0.084, 0.037],
      [0, head - 0.226, muzzle - 0.018, 0.003],
    ])
    sweep(JAW, 0x4e1925, [
      [0, head - 0.142, 1.16, 0.1, 0.053],
      [0, head - 0.165, 1.31, 0.13, 0.04],
      [0, head - 0.181, muzzle - 0.066, 0.06, 0.022],
    ])
  }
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
      const w = stag ? (i ? 0.052 : 0.073) : i ? 0.045 : 0.061,
        z = 1.279 + i * (ram ? 0.032 : 0.026)
      sweep(
        HEAD,
        i ? (stag ? 0xf7ba53 : glow) : dark,
        [
          [socket - s * 0.064, head + 0.025, z + 0.034, 0.001],
          [socket - s * 0.023, head + 0.042, z + 0.026, w * 0.63, w * 0.72],
          [socket + s * 0.012, head + 0.051, z + 0.006, w, w * (i ? 0.86 : 0.658)],
          [
            socket + s * (i ? 0.039 : 0.033),
            head + 0.063,
            z - 0.022,
            w * (i ? 0.81 : 0.63),
            w * (i ? 0.786 : 0.563),
          ],
          [socket + s * 0.074, head + 0.089, z - 0.072, 0.001],
        ],
        low ? 7 : 12,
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
      [socket + s * 0.028, head - 0.009, 1.298],
      [s * cheek * 1.02, head + 0.055, 1.145],
      0.046,
    )
    // Paired nostrils and the outer lip define the nose pad at grazing angles.
    stone(HEAD, 0x050511, s * 0.051, tip - 0.073, muzzle + 0.03, 0.021, 0.009, 0.008, CAVITY)

    // Pin the ear base to the skull. A contrasting inner surface follows
    // the same section rings, avoiding an extra floating ear shell.
    const ex = s * (hound ? 0.379 : 0.336),
      ey = head + (lynx ? 0.504 : 0.507)
    if (stag || wolf) pinna(api, s, low, stag, head, coats[species])
    else if (ram) thunderHorn(api, s, low, head, coats.storm)
    else
      sweep(
        HEAD,
        back,
        [
          [s * 0.118, head + 0.103, 1.064, 0.078, 0.053],
          [s * 0.213, head + 0.193, 1.031, 0.119, 0.082, pelt],
          [ex * 0.877, ey - 0.111, 0.982, 0.069, 0.047],
          [ex, ey, 0.92, 0.001],
        ],
        low ? 7 : 12,
        FUR,
        (_, v, x, c) => (-v > 0.63 ? collar : -v > 0.15 ? guard : c),
      )
    if (lynx)
      thorn(
        HEAD,
        back,
        [ex * 0.87, ey - 0.118, 0.972],
        [ex, ey - 0.006, 0.931],
        [ex * 1.29, ey + 0.164, 0.853],
        0.029,
      )
    if (stag) {
      thornCrown(api, s, low, head, coats.briar)
    } else if (ram) {
      // The heavy collar of cream wool falls in layers in front of the shoulder.
      for (let i = 0; i < (low ? 2 : 4); i++) {
        const x = s * (0.16 + i * 0.081)
        const z = 0.986 - i * 0.126
        const y = 1.355 + i * 0.032
        sweep(
          NECK,
          bib,
          [
            [x, y, z - 0.12, 0.112, 0.115, guard],
            [x * 1.14, y - 0.234, z, 0.134, 0.151],
            [x * 1.26, y - 0.401, z - 0.027, 0.091, 0.094],
            [x * 1.12, y - 0.57 + i * 0.023, z - 0.074, 0.001],
          ],
          low ? 5 : 8,
        )
      }
    } else if (lynx) {
      sweep(
        HEAD,
        bib,
        [
          [s * 0.157, head + 0.018, 1.204, 0.067],
          [s * 0.224, head - 0.043, 1.123, 0.108, 0.121],
          [s * 0.293, head - 0.136, 1.003, 0.114, 0.106],
          [s * 0.375, head - 0.192, 0.934, 0.063, 0.075, guard],
          [s * 0.482, head - 0.182, 0.819, 0.002, 0.002, back],
        ],
        low ? 7 : 11,
      )
    } else if (wolf) {
      winterRuff(api, s, low)
    } else {
      sweep(
        HEAD,
        pelt,
        [
          [s * 0.186, head + 0.015, 1.157, 0.069],
          [s * 0.252, head + 0.029, 1.017, 0.107, 0.128],
          [s * 0.305, head - 0.019, 0.821, 0.121, 0.154, collar],
          [s * 0.352, head - 0.067, 0.607, 0.104, 0.128, collar],
          [s * 0.417, head - 0.064, 0.39, 0.067, 0.091, guard],
          [s * 0.493, head + 0.032, 0.13, 0.002, 0.002, guard],
        ],
        low ? 7 : 12,
      )
      if (hound)
        sweep(
          HEAD,
          back,
          [
            [s * 0.183, head + 0.153, 1.016, 0.097],
            [s * 0.278, head + 0.254, 0.81, 0.106],
            [s * 0.357, head + 0.426, 0.665, 0.058, 0.057, guard],
            [s * 0.327, head + 0.596, 0.592, 0.002, 0.002, glow],
          ],
          low ? 6 : 10,
          HORN,
        )
    }
  }
  // Small features are last so the distant draw range can end here.
  const coarse = finishBase()
  if (ram) {
    // Amber seam between the horn roots, tapered under the eyes.
    sweep(
      HEAD,
      back,
      [
        [0, head + 0.31, 1.087, 0.002],
        [0, head + 0.254, 1.189, 0.068, 0.044, guard],
        [0, head + 0.166, 1.282, 0.041, 0.038, bib],
        [0, head + 0.083, 1.334, 0.001],
      ],
      low ? 5 : 9,
      HORN,
    )
    stone(HEAD, glow, 0, head + 0.178, 1.321, 0.022, 0.045, 0.016, FIRE)
    thorn(
      JAW,
      collar,
      [0, head - 0.23, 1.371],
      [0, head - 0.328, 1.365],
      [0, head - 0.462, 1.268],
      0.071,
    )
  }
  if (stag) {
    sweep(
      HEAD,
      guard,
      [
        [0, head + 0.278, 1.159, 0.001],
        [0, head + 0.235, 1.24, 0.045, 0.018, bib],
        [0, head + 0.187, 1.31, 0.027, 0.012],
        [0, head + 0.117, 1.356, 0.001],
      ],
      low ? 5 : 8,
      HORN,
    )
    stone(HEAD, glow, 0, head + 0.216, 1.288, 0.018, 0.026, 0.011, FIRE)
  }
  if (wolf) {
    // A narrow shard pressed into the white blaze above the eyes.
    sweep(
      HEAD,
      guard,
      [
        [0, 1.765, 1.191, 0.001],
        [0, 1.702, 1.276, 0.048, 0.03],
        [0, 1.646, 1.314, 0.026, 0.02],
        [0, 1.575, 1.327, 0.002],
      ],
      4,
      ICE,
    )
  }
  for (const s of [-1, 1]) {
    const socket = s * cheek * 0.635
    if (stag) mantle(api, s, low, head)
    if (wolf) {
      // Tapered locks follow the breast and the tail's own moving joints.
      thorn(
        HEAD,
        bib,
        [s * 0.13, 1.273, 1.007],
        [s * 0.192, 1.059, 0.979],
        [s * 0.166, 0.819, 0.882],
        0.107,
      )
      thorn(
        TAIL,
        guard,
        [0.072 + s * 0.096, 0.856, -1.548],
        [0.147 + s * 0.153, 0.882, -1.724],
        [0.227 + s * 0.183, 1.004, -1.926],
        0.076,
      )
      sweep(
        HEAD,
        guard,
        [
          [s * 0.232, 1.479, 1.118, 0.057, 0.074],
          [s * 0.336, 1.414, 0.943, 0.069, 0.099],
          [s * 0.409, 1.361, 0.776, 0.056, 0.085, bib],
          [s * 0.514, 1.271, 0.617, 0.002],
        ],
        low ? 5 : 9,
      )
    }
    thorn(
      HEAD,
      guard,
      [s * 0.099, head + 0.009, 1.321],
      [socket, head - 0.006, 1.292],
      [s * cheek * 0.967, head + 0.052, 1.207],
      0.017,
      HORN,
    )
    if (hoofed || wolf) {
      // Tear line follows the bridge of the nose. It ends before
      // the jaw hinge, so the mouth is free to open during a call.
      sweep(
        HEAD,
        collar,
        [
          [s * 0.115, head + 0.034, 1.322, 0.008],
          [s * 0.116, head - 0.002, 1.345, 0.015],
          [s * (hoofed ? 0.107 : 0.135), head - (ram ? 0.073 : 0.039), 1.413, 0.009],
          [s * (hoofed ? 0.095 : 0.125), head - (ram ? 0.163 : stag ? 0.119 : 0.071), 1.512, 0.001],
        ],
        low ? 4 : 7,
        FUR,
      )
    } else
      thorn(
        HEAD,
        back,
        [s * 0.105, head + 0.014, 1.32],
        [socket * 0.94, head - 0.05, 1.293],
        [s * cheek * 0.848, head - 0.127, 1.202],
        0.019,
      )

    if (!hoofed && !wolf)
      for (const i of [-1, 1])
        thorn(
          HEAD,
          back,
          [s * 0.094, tip - 0.124, muzzle - 0.121],
          [s * 0.12, tip - 0.119 + i * 0.009, muzzle - 0.069],
          [s * 0.13, tip - 0.111 + i * 0.012, muzzle - 0.057],
          0.009,
        )
    if (wolf)
      sweep(
        HEAD,
        guard,
        [
          [s * 0.097, head + 0.091, 1.314, 0.002],
          [s * 0.146, head + 0.125, 1.286, 0.02, 0.019],
          [s * 0.2, head + 0.153, 1.223, 0.013, 0.013],
          [s * 0.223, head + 0.173, 1.109, 0.002],
        ],
        low ? 4 : 7,
      )
    else
      thorn(
        HEAD,
        guard,
        [s * 0.106, head + 0.102, 1.269],
        [s * 0.176, head + 0.154, 1.219],
        [s * 0.223, head + 0.173, 1.042],
        0.023,
      )
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const limb = LEG + 2 * k + Number(side > 0)
      const x = side * width * 0.74,
        z = k ? -0.7 : 0.64,
        r = ram ? 0.096 : stag ? 0.061 : hound ? 0.103 : 0.091
      const toeZ = z + (k ? -0.082 : 0.062)
      if (hoofed) {
        for (const j of [-1, 1])
          thorn(
            limb,
            back,
            [x + j * 0.03, 0.209, toeZ - 0.064],
            [x + j * 0.04, 0.163, toeZ - 0.082],
            [x + j * 0.045, 0.133, toeZ - 0.107],
            0.022,
            HORN,
          )
      } else if (wolf) {
        // Four toes in a shallow arch. The two central claws reach further
        // than the outer pair and all four flex with the same pastern.
        for (const digit of [-1.5, -0.5, 0.5, 1.5]) {
          const xt = x + digit * 0.061
          const outer = Math.abs(digit) > 1
          const base = toeZ + (outer ? 0.104 : 0.133)
          stone(limb, bib, xt, 0.061, base, 0.044, 0.057, 0.073, FUR)
          thorn(
            limb,
            collar,
            [xt, 0.07, base + 0.039],
            [xt, 0.054, base + 0.065],
            [xt + digit * 0.005, 0.015, base + 0.087],
            0.017,
            HORN,
          )
        }
      } else
        for (const claw of [-1, 0, 1]) {
          const xt = x + claw * r * 0.72
          stone(limb, hound ? back : bib, xt, 0.069, toeZ + 0.12, r * 0.56, 0.058, 0.078, FUR)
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
    }
  }
  const model = geometry()
  model.userData.coarse = coarse
  model.userData.anatomy = [stag ? 0 : ram ? 1 : lynx ? 2 : hound ? 3 : 4, head, cheek * 0.699]
  model.userData.pawWidth = width * 0.74
  return model
}
