import * as T from 'three'
import { parts, joint, ink, coat, milk, honey, sea, deep, leather } from './shapes.js'

export function buildCoat(parent) {
  const { oval, thread, shell, glint, finish } = parts(parent)
  oval('#353073', [0, 0.235, -0.044], [0.245, 0.306, 0.221], [0.25, 0, 0], undefined, 20)
  oval(milk, [0, 0.327, 0.145], [0.167, 0.216, 0.071], [0.14, 0, 0])
  oval(deep, [0, 0.436, 0.032], [0.309, 0.105, 0.301])
  oval(sea, [0, 0.485, 0.042], [0.319, 0.115, 0.311])
  oval(sea, [0, 0.414, 0.055], [0.289, 0.065, 0.274], [0, 0, -0.105])
  thread(
    honey,
    [
      [-0.273, 0.422, 0.123],
      [-0.213, 0.399, 0.229],
      [-0.09, 0.385, 0.303],
      [0.074, 0.38, 0.32],
      [0.219, 0.401, 0.24],
      [0.271, 0.422, 0.16],
    ],
    0.012,
    'metal',
  )
  oval(honey, [0, 0.403, 0.343], [0.066, 0.065, 0.029], [0, 0, 0], 'metal')
  oval(deep, [0, 0.403, 0.36], [0.051, 0.049, 0.022])
  glint([0, 0.403, 0.383], 0.04)
  for (const s of [-1, 1]) {
    oval('#4a418b', [s * 0.186, 0.107, -0.027], [0.13, 0.159, 0.198], [0.036, s * 0.39, -s * 0.1])
    oval(ink, [s * 0.208, -0.064, 0.044], [0.108, 0.172, 0.101], [-0.36, 0, -s * 0.16])
    oval(leather, [s * 0.211, -0.115, 0.071], [0.121, 0.092, 0.111], [-0.36, 0, -s * 0.16])
    oval(honey, [s * 0.211, -0.11, 0.07], [0.123, 0.031, 0.113], [-0.36, 0, -s * 0.16], 'metal')
    oval('#6a3838', [s * 0.209, -0.206, 0.153], [0.12, 0.096, 0.157], [-0.08, 0, -s * 0.06])
    oval('#3c2342', [s * 0.209, -0.258, 0.153], [0.123, 0.052, 0.151], [-0.08, 0, -s * 0.06])
    oval(milk, [s * 0.209, -0.183, 0.235], [0.1, 0.069, 0.087])
    if (s < 0) continue
    // Slightly staggered paws, with two contrasting gauntlet cuffs.
    const z = 0.43 + 0.061 * s,
      y = 0.271 + 0.026 * s
    thread(
      '#494886',
      [
        [s * 0.187, 0.349, 0.068],
        [s * 0.223, 0.262, 0.192],
        [s * 0.111, y, z - 0.05],
      ],
      0.09,
      'wool',
      12,
    )
    oval('#272358', [s * 0.153, y, z - 0.085], [0.113, 0.109, 0.068], [0, -s * 0.47, 0])
    oval(honey, [s * 0.142, y, z - 0.069], [0.115, 0.11, 0.031], [0, -s * 0.47, 0], 'metal')
    oval(milk, [s * 0.065, y + 0.017, z], [0.093, 0.089, 0.077], [0.12, -s * 0.49, 0])
    for (const i of [-1, 0, 1]) {
      oval(milk, [s * (0.056 + i * 0.038), y + 0.003, z + 0.051], [0.032, 0.037, 0.036])
    }
  }
  // A leather saddlebag, tucked under the left elbow.
  oval('#71353a', [-0.278, 0.136, -0.137], [0.101, 0.148, 0.145], [0.23, 0, -0.15])
  oval(leather, [-0.327, 0.18, -0.145], [0.079, 0.11, 0.156], [0.23, 0, -0.16])
  oval(honey, [-0.403, 0.155, -0.141], [0.016, 0.034, 0.033], undefined, 'metal')
  shell('#755134', [
    [0, -0.026, -0.038, 0.086, 0.175],
    [0, 0.022, -0.014, 0.112, 0.194],
  ])
  finish()
}

export function buildTail(parent) {
  const tail = joint(parent, 'Plume', [0.08, 0.144, -0.165])
  const { thread, oval, finish } = parts(tail)
  thread(
    coat,
    [
      [0, 0, 0],
      [0.134, -0.01, -0.115],
      [0.255, -0.09, -0.21],
      [0.371, -0.13, -0.328],
      [0.444, -0.067, -0.422],
      [0.446, 0.023, -0.485],
    ],
    0.071,
    'fur',
    10,
  )
  thread(
    ink,
    [
      [0.453, 0.017, -0.474],
      [0.439, 0.108, -0.536],
      [0.371, 0.166, -0.57],
      [0.3, 0.179, -0.604],
    ],
    0.081,
    'fur',
    10,
  )
  oval(milk, [0.295, 0.18, -0.615], [0.118, 0.087, 0.081], [0, -0.106, -0.23], 'fur', 16)
  finish()
  return tail
}

export function buildScarf(parent, side) {
  const banner = joint(parent, 'Silk', [side === 1 ? -0.133 : -0.216, 0.456, -0.21])
  const { add, finish } = parts(banner)
  const length = side === 1 ? 0.61 : 0.88
  const width = side === 1 ? 0.074 : 0.097
  function strip(from, to, tint, kind) {
    const pos = [],
      indices = []
    for (let i = 0; i <= 14; i++) {
      const u = i / 14
      for (const edge of [from, to]) {
        const x = (side === 1 ? -0.16 : -0.32) * u + edge * width
        const y = 0.05 * Math.sin(u * Math.PI * 2.3) + 0.057 * u * u * u + edge * 0.025 * u
        // The ribbons split into swallowtails at the trailing edge.
        const z = -u * length + Math.pow(u, 18) * 0.104 * (1 - Math.abs(edge))
        pos.push(x, y, z)
      }
      const k = 2 * i
      if (i > 0) indices.push(k - 2, k - 1, k, k - 1, k + 1, k)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    add(g, tint, kind)
  }
  for (const s of [-1, 1]) {
    const edge = (a, b) => (s < 0 ? [-b, -a] : [a, b])
    strip(...edge(0, 0.62), sea, 'wool')
    strip(...edge(0.62, 0.71), '#91ead6', 'wool')
    strip(...edge(0.71, 0.79), sea, 'wool')
    strip(...edge(0.79, 0.89), honey, 'wool')
    strip(...edge(0.89, 1), deep, 'wool')
  }
  finish()
  for (const mesh of banner.children) mesh.material.side = T.DoubleSide
  return banner
}
