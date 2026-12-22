import * as T from 'three'
import { joint, parts, ink, coat, milk, honey } from './shapes.js'

// Both amber corneas share a curved mesh. The iris lives below the glossy
// surface, so catchlights track the camera instead of stretching with the fur.
function eyes(head) {
  const gaze = joint(head, 'Gaze')
  const rings = 7,
    sides = 34,
    points = [],
    uv = [],
    triangles = []
  for (const s of [-1, 1]) {
    const start = points.length / 3
    function vertex(x, y) {
      const u = 0.123 * x,
        v = 0.138 * y
      const depth = 0.045 - 3.58 * u * u - 2.52 * v * v
      points.push(0.16 * s + 0.94 * u + 0.34 * s * depth, v, 0.324 + 0.94 * depth - 0.34 * s * u)
      uv.push(x, y)
    }
    vertex(0, 0)
    for (let i = 1; i <= rings; i++) {
      const offset = 1 + start + (i - 1) * sides
      for (let j = 0; j < sides; j++) {
        const a = (j * Math.PI * 2) / sides
        vertex((i * Math.cos(a)) / rings, (i * Math.sin(a)) / rings)
        const k = offset + j,
          next = offset + ((j + 1) % sides)
        if (i === 1) triangles.push(start, k, next)
        else triangles.push(k - sides, k, next, k - sides, next, next - sides)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  const glass = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 iris;
      varying vec3 direction, curve;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        iris=uv;
        curve=normalMatrix*normal;
        direction=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 iris;
      varying vec3 direction,curve;
      void main(){
        vec2 p=iris;
        vec3 n=normalize(curve);
        vec3 reflected=reflect(-normalize(direction),n);
        float r=length(p);
        float pupil=length((p-vec2(0.,.12))*vec2(1.63,1.37));
        float a=atan(p.y,p.x);
        float striation=.56*sin(a*42.+.54*sin(a*11.)+r*4.)+.44*sin(a*74.-r*3.);
        float width=min(.14,max(.012,fwidth(r)));
        float light=smoothstep(-.57,.76,-p.y);
        vec3 amber=mix(vec3(.15,.026,.012),vec3(1.5,.71,.13),light);
        amber+=vec3(.65,.33,.042)*exp(-18.*abs(r-.69));
        amber*=1.+.39*striation*(1.-smoothstep(.014,.08,width));
        vec3 ink=vec3(.008,.004,.017);
        vec3 col=mix(ink,amber,smoothstep(1.-width,1.+width,pupil));
        col=mix(col,ink,smoothstep(.81,.96,r));
        col+=vec3(.09,.17,.29)*smoothstep(.22,.84,reflected.y);
        float glint=pow(max(dot(reflected,normalize(vec3(-.45,.53,.61))),0.),72.);
        float spark=pow(max(dot(reflected,normalize(vec3(.49,-.45,.68))),0.),109.);
        col+=vec3(2.4,2.2,1.9)*glint+vec3(1.4,1.6,2.5)*spark;
        col+=vec3(.78,.84,1.)*exp(-83.*dot(p-vec2(-.22,.34),p-vec2(-.22,.34)));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const lenses = new T.Mesh(geometry, glass)
  lenses.name = 'Amber corneas'
  gaze.add(lenses)
  return gaze
}

export function buildKitten(parent) {
  const head = joint(parent, 'Stargazer', [0, 0.749, 0.114])
  const { oval, thread, shell, add, finish } = parts(head)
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
    oval('#db807f', [s * 0.273, -0.112, 0.251], [0.046, 0.016, 0.012], [0, s * 0.63, -s * 0.18])
    // Whiskers taper from dark follicles and arc past the cheek tufts.
    for (const i of [-1, 0, 1]) {
      const start = new T.Vector3(
        s * (i === 0 ? 0.109 : 0.09),
        -0.15 + 0.017 * i,
        0.372 + 0.005 * i,
      )
      oval('#7c4659', start.toArray(), [0.007, 0.0065, 0.006], undefined, 'wool', 7)
      const arc = new T.QuadraticBezierCurve3(
        start,
        new T.Vector3(s * 0.312, -0.125 + 0.045 * i, 0.347),
        new T.Vector3(s * (0.547 + 0.018 * i), -0.16 + 0.091 * i, 0.169 - 0.01 * i),
      )
      const hair = new T.TubeGeometry(arc, 10, 1, 5)
      const { position, normal } = hair.attributes
      for (let k = 0; k < position.count; k++) {
        const t = Math.floor(k / 6) / 10
        const v = arc
          .getPointAt(t)
          .addScaledVector(new T.Vector3().fromBufferAttribute(normal, k), 0.0046 - 0.0038 * t)
        position.setXYZ(k, v.x, v.y, v.z)
      }
      add(hair, '#fff4d6')
    }
    thread(
      '#583246',
      [
        [0, -0.137, 0.386],
        [s * 0.035, -0.166, 0.381],
        [s * 0.07, -0.157, 0.379],
      ],
      0.006,
    )
    oval(
      '#7e4054',
      [s * 0.019, -0.115, 0.403],
      [0.007, 0.004, 0.003],
      [0, s * 0.2, -s * 0.35],
      undefined,
      7,
    )
    oval(coat, [s * 0.214, 0.151, 0.279], [0.064, 0.018, 0.022], [0, s * 0.43, -s * 0.22])
    for (const i of [-1, 1]) {
      shell(
        ink,
        [
          [s * 0.334, -0.171 + i * 0.044, 0.012, 0.026, 0.012],
          [s * 0.389, -0.131 + i * 0.044, 0.012, 0.069, 0.061],
          [s * 0.439, -0.117 + i * 0.054, -0.013, 0.034, 0.045],
          [s * 0.487, -0.094 + i * 0.066, -0.042, 0.001],
        ],
        null,
        'fur',
        9,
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
    for (let j = -1; j <= 1; ++j) {
      const x = 0.347 + 0.028 * j
      shell(
        '#ffdbc0',
        [
          [s * x, 0.232, 0.049, 0.028, 0.019],
          [s * x, 0.278, 0.059, 0.018, 0.016],
          [s * (x + 0.024), 0.355 - 0.035 * Math.abs(j), 0.033, 0.001],
        ],
        null,
        'wool',
        7,
      )
    }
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
      c === honey ? 'metal' : 'leather',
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
