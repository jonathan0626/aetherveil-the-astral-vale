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
  FIRE = 2
const dark = 0x15101c,
  bone = 0xffecc6,
  gold = 0xd79943
const coats = {
  briar: {
    pelt: 0x60402c,
    back: 0x35241d,
    collar: 0x1a5548,
    bib: 0xe9cd99,
    guard: 0x387251,
    stone: 0x7ce7a5,
  },
  frost: {
    pelt: 0x8099b1,
    back: 0x284159,
    collar: 0x385a83,
    bib: 0xe1edf1,
    guard: 0x70aedd,
    stone: 0x82edff,
  },
  storm: {
    pelt: 0x917658,
    back: 0x41303c,
    collar: 0x624048,
    bib: 0xffe3ab,
    guard: 0xb2733a,
    stone: 0xffdc73,
  },
  crown: {
    pelt: 0x514577,
    back: 0x161733,
    collar: 0x382363,
    bib: 0xd1bce9,
    guard: 0x7058a4,
    stone: 0xda8bff,
  },
  ember: {
    pelt: 0x553940,
    back: 0x231622,
    collar: 0x6c2721,
    bib: 0xa75637,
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
  const ring = low ? 7 : 11
  // Loft sections along a spine. A row is [x,y,z,halfWidth,halfHeight,colour?].
  // Each cross-section uses the adjacent tangents so tapered horns, fur tufts
  // and the hock all curve continuously with very few vertices.
  function sweep(part, color, rows, n = ring, finish = FUR) {
    const [x, y, z] = rows[0],
      last = rows.at(-1)
    const sideways = Math.abs(last[0] - x) > Math.hypot(last[1] - y, last[2] - z)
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
      for (let j = 0; j < n; j++) {
        const angle = (j * 2 * Math.PI) / n
        const a = Math.cos(angle) * v[3],
          b = Math.sin(angle) * (v[4] ?? v[3])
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
        if (i) {
          const a = start + j,
            b = start + ((j + 1) % n)
          indices.push(a - n, b - n, b, a - n, b, a)
        }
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
      low ? 4 : 6,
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
  return { sweep, thorn, stone, geometry }
}

export function groundBeast(species, low) {
  const { sweep, thorn, stone, geometry } = surface(low)
  const stag = species === 'briar',
    hound = species === 'ember',
    lynx = species === 'crown',
    ram = species === 'storm',
    hoofed = ram || stag
  const { pelt, back, collar, bib, guard, stone: glow } = coats[species]
  const width = ram ? 0.422 : lynx ? 0.315 : hound ? 0.39 : stag ? 0.3 : 0.34
  const head = ram ? 1.54 : lynx ? 1.396 : stag ? 1.76 : hound ? 1.31 : 1.49
  // Continuous tapered rib cage, tucked flanks, raised withers and haunch.
  sweep(
    BODY,
    pelt,
    [
      [0, 1, -1.01, 0.003],
      [0, 1.07, -0.93, 0.21, 0.22],
      [0, 1.08, -0.71, width, 0.32],
      [0, 1.05, -0.46, width * 0.89, 0.305],
      [0, 1.07, -0.21, width * 0.81, 0.26],
      [0, 1.04, 0.1, width, 0.33],
      [0, 1.05, 0.46, width * 1.15, 0.405],
      [0, 1.08, 0.69, width, 0.4],
      [0, 1.13, 0.82, 0.21, 0.29],
      [0, 1.16, 0.9, 0.001],
    ],
    low ? 9 : 16,
  )
  sweep(BODY, back, [
    [0, 1.22, -0.96, 0.01],
    [0, 1.32, -0.68, 0.23, 0.1],
    [0, 1.29, -0.23, 0.17, 0.07],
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
    [0, head - 0.19, 0.98, 0.24, 0.13],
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
      sweep(limb, pelt, [
        [x, 1.38, z - 0.075, 0.04],
        [x, 1.21, z, 0.156, 0.212],
        [x, 1.01, z, 0.16, 0.221],
        [x, 0.8, z + (k ? 0.13 : -0.075), 0.119, 0.164],
        [x, 0.681, z + (k ? 0.157 : -0.114), 0.095, 0.097],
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
            [x, 0.347, z + 0.03, r * 1.24, r * 1.31, gold],
            [x, 0.309, z + 0.02, r * 1.11],
          ],
          low ? 6 : 9,
          HORN,
        )
        stone(limb, glow, x, 0.434, z + r * 1.4, 0.032, 0.069, 0.032, FIRE)
      }
    }
    // Cascading ruff. Inlay follows the ridge of each leaf, shard or cinder.
    for (let j = 0; j < (low ? 4 : 6); j++) {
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
    } else if (lynx) {
      // Marbled flank and dark rosettes over the haunch.
      for (let i = 0; i < (low ? 7 : 15); i++) {
        const z = 0.31 - i * 0.075
        const y = 1.048 + 0.138 * Math.sin(2.31 * i)
        const shift = z > 0 ? 0.317 : z < -0.43 ? 0.292 : 0.25
        const x = side * (shift - 0.015 * Math.abs(Math.sin(2.31 * i)))
        stone(BODY, back, x, y, z, 0.028, 0.039, 0.055, FUR)
      }
    } else if (stag) {
      for (let j = 0; j < 8; j++) {
        const x = side * (0.215 + 0.088 * Math.sin(0.34 * j))
        stone(BODY, bib, x, 1.208 - (j % 3) * 0.054, 0.03 - 0.103 * j, 0.009, 0.021, 0.033, HORN)
      }
    } else {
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
  const muzzle = lynx ? 1.442 : ram ? 1.53 : stag ? 1.57 : hound ? 1.56 : 1.65
  sweep(
    HEAD,
    pelt,
    [
      [0, head, 0.74, 0.025],
      [0, head + 0.04, 0.93, 0.226, 0.22],
      [0, head + 0.04, 1.089, stag ? 0.212 : 0.253, 0.245],
      [0, head - 0.001, 1.24, stag ? 0.193 : 0.212, 0.203],
      [0, head - 0.064, 1.337, stag ? 0.13 : 0.15, 0.126, bib],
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
      [0, tip - 0.082, muzzle + 0.024, stag ? 0.059 : 0.077, 0.046],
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
      [0, tip - 0.211, muzzle - 0.04, 0.015],
    ])
  } else {
    sweep(JAW, bib, [
      [0, head - 0.15, 1.039, 0.097],
      [0, head - 0.21, 1.26, 0.149, 0.071],
      [0, head - 0.23, muzzle - 0.079, 0.104, 0.048],
      [0, head - 0.226, muzzle - 0.03, 0.013],
    ])
    sweep(JAW, 0x4e1925, [
      [0, head - 0.142, 1.16, 0.1, 0.053],
      [0, head - 0.165, 1.31, 0.13, 0.04],
      [0, head - 0.181, muzzle - 0.066, 0.06, 0.022],
    ])
  }
  stone(HEAD, gold, 0, head + 0.156, 1.28, 0.073, 0.123, 0.058)
  stone(HEAD, glow, 0, head + 0.159, 1.323, 0.045, 0.086, 0.036, FIRE)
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
    // Recessed almond-shaped eyes, a brow shield and reflected pin light.
    for (const i of [0, 1]) {
      const w = i ? 0.045 : 0.061,
        z = 1.29 + 0.038 * i
      sweep(
        HEAD,
        i ? glow : dark,
        [
          [s * 0.082, head + 0.024, z + 0.026, 0.002],
          [s * 0.151, head + 0.048, z, w * 0.93, w * 0.86],
          [s * 0.213, head + 0.093, z - 0.063, 0.005],
        ],
        7,
        i ? FIRE : HORN,
      )
    }
    stone(HEAD, dark, s * 0.15, head + 0.044, 1.375, 0.009, 0.026, 0.006)
    stone(HEAD, 0xffffff, s * 0.161, head + 0.057, 1.377, 0.012, 0.012, 0.006, FIRE)
    thorn(
      HEAD,
      back,
      [s * 0.074, head + 0.084, 1.311],
      [s * 0.187, head + 0.13, 1.29],
      [s * 0.287, head + 0.153, 1.059],
      0.042,
    )
    for (let j = 0; j < (stag ? 1 : 3); j++) {
      const y = head + 0.07 - 0.093 * j
      thorn(
        HEAD,
        j === 1 ? bib : pelt,
        [s * 0.179, y + 0.019, 1.22],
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
        [s * 0.093, head + 0.001, 1.348],
        [s * 0.159, head - 0.015, 1.316],
        [s * 0.24, head + 0.05, 1.244],
        0.017,
        HORN,
      )
      thorn(
        HEAD,
        back,
        [s * 0.098, head + 0.025, 1.341],
        [s * 0.14, head - 0.05, 1.303],
        [s * 0.216, head - 0.127, 1.232],
        0.019,
      )
      for (let j = 0; j < 3; j++) {
        const x = s * (0.18 + j * 0.038)
        const y = 1.135 - 0.12 * j
        thorn(
          HEAD,
          j === 1 ? guard : gold,
          [s * 0.013, y - 0.09, 0.976],
          [x, y, 0.944],
          [s * 0.343, y + 0.14, 0.746],
          0.037,
          HORN,
        )
      }
    }
    // Ears retain a dark inner fold even on the low tier.
    const earX = s * (ram ? 0.59 : stag ? 0.549 : 0.31),
      earY = head + (ram ? 0.062 : stag ? 0.341 : 0.456)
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
      const turns = low ? 15 : 30
      for (let j = 0; j <= turns; j++) {
        const t = j / turns
        const angle = 5.55 * t
        const curl = 0.371 - 0.195 * t
        const radius = 0.143 * (1 - t ** 1.7) + 0.005
        const inlay = (low ? j : j / 2) % 3 === 1
        rows.push([
          s * (0.347 + 0.263 * t),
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
        const r = 0.365 - a * 0.038
        stone(
          HEAD,
          glow,
          s * (0.485 + 0.025 * a),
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
          [s * 0.411, head + 0.552, 0.615, 0.01, 0.01, glow],
        ],
        8,
        HORN,
      )
      thorn(
        HEAD,
        glow,
        [s * 0.216, head + 0.111, 1.196],
        [s * 0.45, head + 0.199, 0.954],
        [s * 0.407, head + 0.542, 0.626],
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
  stone(HEAD, gold, 0, 1.005, 0.972, 0.079, 0.144, 0.053)
  stone(HEAD, glow, 0, 1.014, 1.008, 0.051, 0.098, 0.036, FIRE)
  const model = geometry()
  model.userData.pawWidth = width * 0.74
  return model
}
