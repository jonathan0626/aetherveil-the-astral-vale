import * as T from 'three'
import { joint, parts, ink, coat, milk, honey } from './shapes.js'

function eyes(head) {
  const gaze = joint(head, 'Gaze')
  const { add, finish } = parts(gaze)
  for (const s of [-1, 1]) {
    // Wrap the iris and its catchlights onto the same curved surface.
    // Small depth offsets keep the layers aligned even in profile.
    function lens(color, cx, cy, w, h, lift, rings = 4, sides = 24) {
      const pos = [],
        indices = []
      function vertex(u, v) {
        const depth = 0.027 - 2.8 * u * u - 1.91 * v * v + lift
        pos.push(0.16 * s + 0.94 * u + 0.34 * s * depth, v, 0.324 + 0.94 * depth - 0.34 * s * u)
      }
      vertex(s * cx, cy)
      for (let i = 1; i <= rings; i++) {
        const r = i / rings,
          offset = 1 + (i - 1) * sides
        for (let j = 0; j < sides; j++) {
          const angle = (j * Math.PI * 2) / sides
          vertex(s * cx + r * w * Math.cos(angle), cy + r * h * Math.sin(angle))
          const k = offset + j,
            next = offset + ((j + 1) % sides)
          if (i === 1) indices.push(0, k, next)
          else indices.push(k - sides, k, next, k - sides, next, next - sides)
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      add(geo, color, 'light')
    }
    lens('#100f20', 0, 0, 0.126, 0.143, 0)
    lens('#d97220', 0, -0.005, 0.106, 0.119, 0.003)
    lens('#ffc343', 0, -0.024, 0.101, 0.102, 0.006)
    lens('#ffea85', 0, -0.04, 0.091, 0.085, 0.009)
    lens('#24112e', -0.004, 0.01, 0.081, 0.098, 0.012)
    lens('#110e20', -0.004, 0.018, 0.077, 0.086, 0.015)
    lens('#fffef0', -0.04, 0.062, 0.031, 0.031, 0.018, 2, 14)
    lens('#fffef0', 0.046, -0.026, 0.014, 0.014, 0.018, 2, 10)
  }
  finish()
  return gaze
}

export function buildKitten(parent) {
  const head = joint(parent, 'Stargazer', [0, 0.749, 0.114])
  const { oval, thread, shell, finish } = parts(head)
  // Rounded forehead and apple cheeks on a single smooth profile.
  shell(
    ink,
    [
      [0, -0.301, 0, 0.001],
      [0, -0.298, 0, 0.112, 0.08],
      [0, -0.273, 0, 0.235, 0.198],
      [0, -0.23, 0, 0.329, 0.267],
      [0, -0.164, 0, 0.395, 0.312],
      [0, -0.097, 0, 0.421, 0.34],
      [0, -0.018, 0, 0.421, 0.35],
      [0, 0.1, 0, 0.397, 0.343],
      [0, 0.209, 0, 0.347, 0.287],
      [0, 0.282, 0, 0.26, 0.208],
      [0, 0.34, 0, 0.001],
    ],
    null,
    'fur',
    36,
  )
  oval(milk, [0, -0.204, 0.276], [0.157, 0.082, 0.069], [-0.42, 0, 0])
  for (const s of [-1, 1]) {
    oval(milk, [s * 0.063, -0.147, 0.329], [0.092, 0.068, 0.052], [-0.41, s * 0.27, 0])
    oval('#f68f7e', [s * 0.281, -0.126, 0.267], [0.05, 0.021, 0.018], [0, s * 0.67, -s * 0.17])
    oval('#99606b', [s * 0.072, -0.15, 0.378], [0.006, 0.006, 0.005])
    oval('#99606b', [s * 0.099, -0.163, 0.366], [0.006, 0.006, 0.005])
    thread(
      '#583246',
      [
        [0, -0.137, 0.386],
        [s * 0.035, -0.166, 0.381],
        [s * 0.07, -0.157, 0.379],
      ],
      0.006,
    )
    oval(coat, [s * 0.214, 0.151, 0.279], [0.064, 0.018, 0.022], [0, s * 0.43, -s * 0.22])
    for (const i of [-1, 1]) {
      thread(
        '#fffbdc',
        [
          [s * 0.25, -0.141 + i * 0.018, 0.269],
          [s * 0.385, -0.14 + i * 0.038, 0.201],
          [s * (0.52 + i * 0.018), -0.127 + i * 0.068, 0.112],
        ],
        0.005,
      )
      oval(
        ink,
        [s * 0.354, -0.126 + i * 0.041, 0.011],
        [0.137, 0.04, 0.096],
        [0, 0.13 * s, 0.25 * s * i + 0.22 * s],
      )
    }
    shell(
      ink,
      [
        [s * 0.292, 0.051, -0.013, 0.129, 0.133],
        [s * 0.328, 0.231, -0.038, 0.142, 0.116],
        [s * 0.362, 0.328, -0.065, 0.102, 0.089],
        [s * 0.422, 0.464, -0.091, 0.023, 0.025],
        [s * 0.423, 0.476, -0.092, 0.004],
      ],
      null,
      'fur',
    )
    shell('#fa948e', [
      [s * 0.35, 0.26, 0.03, 0.074, 0.025],
      [s * 0.355, 0.304, 0.025, 0.074, 0.024],
      [s * 0.405, 0.421, -0.033, 0.013, 0.012],
      [s * 0.409, 0.423, -0.037, 0.004],
    ])
  }
  oval('#573249', [0, -0.12, 0.38], [0.042, 0.03, 0.017])
  oval('#ff9788', [0, -0.114, 0.394], [0.034, 0.021, 0.012])
  const gaze = eyes(head)
  finish()
  return { head, gaze }
}

export function buildHat(head) {
  const hat = joint(head, 'Astronomer’s hat', [0, 0.226, -0.012])
  const { thread, oval, shell, glint, add, finish } = parts(hat)
  const brim = (a) => 0.044 * Math.cos(a) - 0.03 * Math.cos(2 * a) + 0.021 * Math.sin(3 * a)
  const violet = '#453b83',
    cobalt = '#37457c',
    indigo = '#26204e'
  const ripple = (_, a) => brim(a)
  shell(
    indigo,
    [
      [0, -0.006, 0, 0.027, 0.02],
      [0, -0.006, 0, 0.526, 0.464],
      [0, 0.006, 0, 0.54, 0.48],
    ],
    ripple,
  )
  shell(
    honey,
    [
      [0, 0.005, 0, 0.541, 0.481],
      [0, 0.017, 0, 0.541, 0.481],
    ],
    ripple,
    'metal',
    40,
  )
  shell(
    cobalt,
    [
      [0, 0.016, 0, 0.54, 0.48],
      [0, 0.028, 0, 0.525, 0.47],
      [0, 0.039, 0, 0.1],
    ],
    ripple,
  )
  shell(
    violet,
    [
      [0, 0, -0.01, 0.325, 0.316],
      [0.007, 0.132, -0.014, 0.31, 0.295],
      [0.016, 0.216, -0.026, 0.285, 0.268],
      [0.016, 0.237, -0.034, 0.283, 0.27],
      [0.026, 0.269, -0.057, 0.248, 0.23],
      [0.03, 0.295, -0.064, 0.255, 0.235],
      [0.06, 0.337, -0.104, 0.215, 0.209],
      [0.086, 0.352, -0.124, 0.193, 0.18],
      [0.093, 0.374, -0.148, 0.195, 0.19],
      [0.109, 0.408, -0.171, 0.153, 0.16],
      [0.172, 0.48, -0.246, 0.118, 0.118],
      [0.246, 0.514, -0.321, 0.068, 0.075],
      [0.297, 0.524, -0.367, 0.024, 0.024],
      [0.302, 0.524, -0.38, 0.001],
    ],
    (i, a) => 0.011 * Math.sin(4 * a + i * 0.53) * Math.sin(i * 0.25),
    'wool',
    36,
  )
  for (const [y, w, d, c, h] of [
    [0.054, 0.328, 0.317, honey, 0.022],
    [0.075, 0.326, 0.314, '#4d282b', 0.09],
    [0.165, 0.314, 0.298, honey, 0.022],
  ]) {
    shell(
      c,
      [
        [0.005, y, -0.016, w, d],
        [0.01, y + h, -0.016, w - h * 0.14, d - h * 0.16],
      ],
      null,
      c === honey ? 'metal' : 'wool',
    )
  }
  thread(
    honey,
    [
      [-0.036, 0.164, 0.319],
      [0, 0.182, 0.326],
      [0.036, 0.164, 0.319],
    ],
    0.013,
    'metal',
  )
  // Embroidered stars on the upper brim are seen from the chase camera.
  for (const angle of [1.98, 2.36, 2.76, 3.51, 3.91, 4.33]) {
    const radius = 0.415
    const pos = [radius * Math.sin(angle), 0.049 + brim(angle), 0.385 * Math.cos(angle)]
    add(
      new T.OctahedronGeometry()
        .scale(0.019, 0.014, 0.036)
        .rotateY(angle)
        .translate(...pos),
      '#ffcf65',
      'light',
    )
  }
  for (const s of [-1, 1]) {
    // Enamel flight goggles at rest above the eyebrows.
    const center = [s * 0.129, 0.16, 0.273]
    const axis = s * 0.38
    const rim = (r, t, z, c) =>
      add(
        new T.TorusGeometry(r, t, 7, 24)
          .rotateX(-0.23)
          .rotateY(axis)
          .translate(center[0] + s * z * 0.38, center[1] + z * 0.215, center[2] + z),
        c,
        'metal',
      )
    rim(0.111, 0.024, 0, '#663136')
    rim(0.104, 0.019, 0.02, honey)
    rim(0.091, 0.009, 0.025, '#673745')
    oval('#0d737e', center, [0.109, 0.109, 0.054], [-0.24, axis, 0], 'wool', 20)
    oval('#6fe2dc', [s * 0.138, 0.157, 0.31], [0.08, 0.078, 0.027], [-0.24, axis, 0], 'wool', 20)
    oval(
      '#d2fffc',
      [s * 0.15 - 0.025, 0.189, 0.331],
      [0.035, 0.011, 0.009],
      [-0.24, axis, -0.64],
      'light',
    )
    glint([s * 0.223, 0.246, -0.212], 0.036)
  }
  // A double-stitched brim, tiny strap rivets and an enamel planisphere.
  for (const r of [0.485, 0.51]) {
    const path = Array.from({ length: 49 }, (_, i) => {
      const a = (i * Math.PI) / 24
      return [r * Math.sin(a), 0.032 + brim(a), r * 0.892 * Math.cos(a)]
    })
    thread(r === 0.485 ? '#aea3eb' : '#deb677', path, 0.0035, 'metal', 4)
  }
  for (const s of [-1, 1]) {
    for (let i = 1; i <= 8; i++) {
      const a = 0.28 + i * 0.245
      oval(
        honey,
        [0.006 + s * 0.321 * Math.sin(a), 0.12, -0.018 - 0.31 * Math.cos(a)],
        [0.01, 0.01, 0.01],
        undefined,
        'metal',
        6,
      )
    }
    for (const height of [0.117, 0.176]) {
      const points = Array.from({ length: 9 }, (_, i) => {
        const a = 0.04 + i * 0.126
        return [
          0.01 + s * 0.325 * Math.sin(a),
          height - 0.059 * Math.sin(3 * a),
          -0.018 - 0.315 * Math.cos(a),
        ]
      })
      thread(honey, points, 0.004, 'metal', 4)
      glint(points[4], 0.019, '#ffdc8a')
    }
  }
  oval('#11304e', [0.013, 0.209, -0.299], [0.128, 0.125, 0.041], [0.15, 0, 0])
  for (const r of [0.082, 0.112]) {
    add(
      new T.TorusGeometry(r, r > 0.1 ? 0.009 : 0.004, 6, 32)
        .rotateX(0.15)
        .translate(0.013, 0.209, -0.337),
      honey,
      'metal',
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    add(
      new T.OctahedronGeometry()
        .scale(0.005, i % 2 ? 0.009 : 0.016, 0.005)
        .rotateZ(-a)
        .translate(
          0.013 + 0.096 * Math.sin(a),
          0.209 + 0.096 * Math.cos(a),
          -0.338 + 0.014 * Math.cos(a),
        ),
      honey,
      'metal',
    )
  }
  glint([0.013, 0.209, -0.354], 0.055, '#ec982f', Math.PI * 0.25)
  glint([0.013, 0.209, -0.358], 0.087, '#ffe19c')
  oval('#50f9fe', [0.013, 0.209, -0.373], [0.023, 0.023, 0.014], undefined, 'light')
  glint([-0.086, 0.343, 0.07], 0.049)
  glint([0.158, 0.32, 0.061], 0.024)
  // A turquoise flight feather with a tapered vane and a split outer edge.
  const spine = []
  for (let i = 0; i <= 10; i++) {
    const u = i * 0.1
    const p = [-0.159 - 0.142 * u + 0.04 * u * u, 0.104 + 0.34 * u, -0.318 + 0.075 * u]
    spine.push(p)
    if (!i || i === 10) continue
    const d = Math.sin(Math.PI * u)
    for (const s of [-1, 1]) {
      const x = 0.053 * s * d * (i === 6 && s < 0 ? 0.48 : 1)
      add(
        new T.OctahedronGeometry()
          .scale(0.022, 0.074 * d, 0.008)
          .rotateZ(-s * 0.62)
          .translate(p[0] + x * 0.52, p[1] + 0.038, p[2]),
        i < 7 ? '#0a878c' : '#60dbc3',
      )
    }
  }
  thread(honey, spine, 0.005, 'metal')
  const charm = joint(hat, 'Pendulum', [0.311, 0.52, -0.369])
  const pendant = parts(charm)
  pendant.thread(
    honey,
    [
      [0, 0, 0],
      [0.019, -0.042, -0.013],
      [0.026, -0.123, -0.022],
    ],
    0.007,
    'metal',
  )
  pendant.add(
    new T.TorusGeometry(0.056, 0.006, 5, 24).translate(0.026, -0.169, -0.022),
    honey,
    'metal',
  )
  pendant.glint([0.026, -0.17, -0.022], 0.066, '#fcdd91')
  pendant.oval('#5afffe', [0.026, -0.17, -0.022], [0.023, 0.023, 0.023], undefined, 'light', 8)
  pendant.finish()
  finish()
  return { hat, charm }
}
