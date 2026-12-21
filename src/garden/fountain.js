import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { parkFountain } from './layout.js'
import { buildOrrery } from './orrery.js'

// Stationary marble, a clockwork halo, three pools and a single drop batch.
export function buildCatFountain(low = false) {
  const root = new T.Group()
  root.name = 'Cat fountain / honed limestone'
  // Show both smiling eyes in the park's fixed three-quarter view.
  root.rotation.y = 0.15
  const batches = new Map(),
    uniforms = { time: { value: 0 }, night: { value: 0 }, wish: { value: 0 } }
  const stone = new T.MeshStandardMaterial({
    color: '#e4d8bc',
    roughness: 0.78,
    emissive: '#6b8eac',
    emissiveIntensity: 0,
  })
  const trim = new T.MeshStandardMaterial({
    color: '#fff1d6',
    roughness: 0.65,
    emissive: '#97c3db',
    emissiveIntensity: 0,
  })
  const etched = new T.MeshStandardMaterial({ color: '#55423f', roughness: 0.88 })
  const slate = new T.MeshStandardMaterial({ color: '#335063', roughness: 0.79 })
  const brass = new T.MeshStandardMaterial({
    color: '#dc9f52',
    roughness: 0.34,
    metalness: 0.47,
    emissive: '#ffaf45',
    emissiveIntensity: 0.08,
  })
  // Fine volumetric stone grain avoids stretched texture seams on the statue.
  for (const ma of [stone, trim, slate]) {
    ma.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat grain=fract(sin(dot(floor(vStone*135.0),vec3(12.9898,78.233,39.425)))*43758.5453);diffuseColor.rgb*=.95+.085*grain;',
        )
    }
    ma.customProgramCacheKey = () => 'fountain-limestone-v1'
  }
  function add(g, ma, p, rot, scale) {
    const part = { g }
    if (rot || scale) {
      const matrix = (part.matrix = new T.Matrix4())
      if (rot) matrix.makeRotationFromEuler(new T.Euler(...rot))
      if (scale) matrix.scale(new T.Vector3(...scale))
      matrix.setPosition(...p)
    } else part.offset = p
    if (!batches.has(ma)) batches.set(ma, [])
    batches.get(ma).push(part)
  }
  // Retain the high-density head and body. The small pads and toes are
  // several times smaller on screen and can share much simpler templates.
  const sphere = new T.SphereGeometry(1, low ? 14 : 20, low ? 9 : 12),
    pad = new T.SphereGeometry(1, low ? 8 : 10, low ? 5 : 6),
    paw = new T.SphereGeometry(1, 6, 4)
  const ell = (p, s, ma = stone, g = pad) => add(g, ma, p, null, s)
  const line = (points, r, ma = etched, steps = 20) =>
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        Math.ceil(steps * (low ? 0.45 : 0.74)),
        r,
        low ? 3 : 4,
        false,
      ),
      ma,
    )
  const turned = (profile, segments) =>
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      Math.ceil(segments * (low ? 0.41 : 0.64)),
    )
  const lathe = (profile, ma = stone, p, segments = 96) => add(turned(profile, segments), ma, p)
  const torus = (r, t, y, ma = trim, segments = 96) =>
    add(
      new T.TorusGeometry(r, t, low ? 3 : 4, Math.ceil(segments * (low ? 0.42 : 0.61))),
      ma,
      [0, y, 0],
      [Math.PI / 2, 0, 0],
    )
  lathe(
    [
      [0, 0.015],
      [2.95, 0.015],
      [3.05, 0.06],
      [3.05, 0.13],
      [3, 0.18],
      [2.91, 0.18],
      [2.91, 0.43],
      [2.98, 0.45],
      [3, 0.49],
      [2.98, 0.54],
      [2.78, 0.54],
      [2.75, 0.49],
      [2.75, 0.2],
      [0, 0.2],
    ],
    stone,
  )
  torus(2.98, 0.035, 0.15, brass)
  torus(2.88, 0.106, 0.505)
  torus(2.915, 0.027, 0.225, brass)
  torus(2.774, 0.028, 0.52, brass)
  lathe(
    [
      [0, 0.21],
      [0.7, 0.21],
      [0.74, 0.29],
      [0.66, 0.36],
      [0.57, 0.48],
      [0.63, 0.68],
      [0.89, 0.82],
      [1.23, 0.94],
      [1.3, 1.06],
      [1.29, 1.14],
      [1.15, 1.17],
      [1.13, 1.08],
      [0.78, 1.01],
      [0, 1.01],
    ],
    stone,
  )
  torus(1.24, 0.067, 1.12, brass, 64)
  torus(0.72, 0.036, 0.3, brass, 48)
  // Individual coping joints, pilasters and paw reliefs on the outer pool.
  const plaque = new T.BoxGeometry(0.23, 0.27, 0.033)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a)
    line(
      [
        [s * 2.81, 0.556, c * 2.81],
        [s * 2.98, 0.532, c * 2.98],
        [s * 2.98, 0.22, c * 2.98],
      ],
      0.008,
      etched,
      4,
    )
    if (i % 2 === 0) {
      add(plaque, brass, [s * 2.924, 0.35, c * 2.924], [0, a, 0])
      const pos = (x, y) => [s * 2.948 + c * x, y, c * 2.948 - s * x]
      ell(pos(0, 0.31), [0.048, 0.036, 0.022], etched, paw)
      for (const [x, y] of [
        [-0.066, 0.365],
        [-0.023, 0.395],
        [0.023, 0.395],
        [0.066, 0.365],
      ])
        ell(pos(x, y), [0.018, 0.023, 0.018], etched, paw)
    }
  }
  // Sitting cat, broad connected limbs and a short curled tail.
  ell([0, 1.82, -0.04], [0.59, 0.72, 0.48], stone, sphere)
  ell([-0.45, 1.38, 0.12], [0.32, 0.27, 0.35])
  ell([0.45, 1.38, 0.12], [0.32, 0.27, 0.35])
  ell([-0.37, 1.27, 0.38], [0.27, 0.13, 0.33], trim)
  ell([0.37, 1.27, 0.38], [0.27, 0.13, 0.33], trim)
  line(
    [
      [0.39, 1.35, -0.31],
      [0.78, 1.27, -0.29],
      [0.92, 1.4, -0.04],
      [0.94, 1.61, 0.1],
      [0.86, 1.71, 0.12],
    ],
    0.135,
    stone,
    32,
  )
  ell([0.86, 1.71, 0.12], [0.136, 0.14, 0.135], slate)
  ell([0, 2.56, 0.04], [0.68, 0.55, 0.52], trim, sphere)
  // Rounded triangular ears overlap the skull; recessed insets follow the shell.
  for (const side of [-1, 1]) {
    const sh = new T.Shape()
    sh.moveTo(-0.2, 0)
    sh.quadraticCurveTo(-0.23, 0.12, -0.15, 0.35)
    sh.quadraticCurveTo(-0.02, 0.66, 0.06, 0.59)
    sh.quadraticCurveTo(0.22, 0.34, 0.22, 0.02)
    sh.quadraticCurveTo(0.05, -0.08, -0.2, 0)
    const geo = new T.ExtrudeGeometry(sh, {
      depth: 0.15,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.04,
      bevelThickness: 0.035,
      curveSegments: 9,
    })
    add(geo, side === 1 ? slate : stone, [side * 0.41, 2.83, -0.065], [0, 0, -side * 0.16])
    const inset = new T.Shape()
    inset.moveTo(-0.11, 0.13)
    inset.quadraticCurveTo(-0.04, 0.42, 0.03, 0.45)
    inset.quadraticCurveTo(0.12, 0.25, 0.13, 0.11)
    inset.quadraticCurveTo(0, 0.065, -0.11, 0.13)
    add(new T.ShapeGeometry(inset, 14), etched, [side * 0.41, 2.83, 0.13], [0, 0, -side * 0.16])
  }
  // Smiling eyes and whiskers sit ON the curved head, not floating in space.
  for (const side of [-1, 1]) {
    line(
      [
        [side * 0.13, 2.61, 0.552],
        [side * 0.24, 2.67, 0.518],
        [side * 0.35, 2.61, 0.486],
      ],
      0.025,
      etched,
      12,
    )
    ell([side * 0.16, 2.4, 0.492], [0.22, 0.12, 0.07], trim)
    for (let i = 0; i < 3; i++)
      line(
        [
          [side * 0.35, 2.44 - i * 0.045, 0.48],
          [side * 0.46, 2.44 - i * 0.057, 0.421],
          [side * 0.53, 2.43 - i * 0.066, 0.358],
        ],
        0.008,
        etched,
        12,
      )
  }
  ell([0, 2.465, 0.572], [0.061, 0.038, 0.023], etched)
  line(
    [
      [0, 2.452, 0.578],
      [0, 2.397, 0.564],
    ],
    0.009,
    etched,
  )
  line(
    [
      [-0.105, 2.385, 0.553],
      [-0.055, 2.369, 0.568],
      [0, 2.396, 0.57],
      [0.055, 2.369, 0.568],
      [0.105, 2.385, 0.553],
    ],
    0.009,
    etched,
  )
  const collar = new T.TorusGeometry(0.46, 0.055, 5, 34)
  collar.scale(1, 0.87, 1)
  add(collar, brass, [0, 2.19, 0.025], [Math.PI / 2, 0, 0])
  const scarf = new T.Shape()
  scarf.moveTo(-0.23, 0)
  scarf.quadraticCurveTo(0, -0.33, 0.09, -0.38)
  scarf.lineTo(0.3, -0.02)
  scarf.closePath()
  add(
    new T.ExtrudeGeometry(scarf, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
    }),
    trim,
    [0, 2.19, 0.46],
  )
  ell([-0.37, 2.02, 0.48], [0.22, 0.2, 0.3])
  ell([0.37, 2.02, 0.48], [0.22, 0.2, 0.3])
  ell([-0.3, 1.98, 0.76], [0.17, 0.12, 0.15], trim)
  ell([0.3, 1.98, 0.76], [0.17, 0.12, 0.15], trim)
  lathe(
    [
      [0, 1.79],
      [0.24, 1.79],
      [0.39, 1.88],
      [0.44, 2.01],
      [0.44, 2.055],
      [0.37, 2.055],
      [0.34, 1.97],
      [0, 1.93],
    ],
    trim,
    [0, 0, 0.78],
    64,
  )
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++)
      line(
        [
          [side * 0.3 + (i - 0.5) * 0.045, 2.04, 0.833],
          [side * 0.3 + (i - 0.5) * 0.045, 2.015, 0.9],
        ],
        0.006,
        etched,
        4,
      )

  const water = new T.MeshStandardMaterial({
    color: '#139da6',
    metalness: 0.1,
    roughness: 0.23,
    emissive: '#16bcc6',
    emissiveIntensity: 0.05,
  })
  water.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.time
    s.uniforms.uNight = uniforms.night
    s.uniforms.uWish = uniforms.wish
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWater;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWater=vec3(uv,position.y);')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWater;uniform float uTime,uNight,uWish;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   // Local coordinates make the three concentric currents meet their rims.
   vec2 p=vWater.xy;
   float d=length(p),radius=vWater.z<.6?2.77:(vWater.z<1.5?1.18:.397);
   float wave=sin(d*21.-uTime*2.8+sin(p.x*4.2+p.y*3.5+uTime*.81));
   vec2 bend=sin(p.yx*6.4+vec2(.69,-.84)*uTime);
   float focus=abs(sin(p.x*8.+bend.x*1.43)+cos(p.y*9.+bend.y*1.48));
   float lace=1.-smoothstep(.02,.35,focus);
   float coast=smoothstep(.65,1.,d/radius+.032*wave);
   float glint=lace*smoothstep(.3,.99,wave);
   diffuseColor.rgb*=.68+.15*wave+.21*lace;
   diffuseColor.rgb+=vec3(.09,.36,.22)*coast;
   totalEmissiveRadiance+=vec3(.17,.84,.74)*(.33*coast+.19*lace+.74*glint);
   totalEmissiveRadiance+=vec3(.87,.59,.22)*uWish*(.19+.82*glint);`,
      )
  }
  water.customProgramCacheKey = () => 'fountain-water-v3'
  function surface(radius, y, z = 0) {
    const g = new T.CircleGeometry(radius, 96).rotateX(-Math.PI / 2)
    // Keep each basin's local wave coordinates when sharing a single draw.
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i), position.getZ(i))
    add(g, water, [0, y, z])
  }
  surface(2.77, 0.355)
  surface(1.18, 1.188)
  surface(0.397, 2.058, 0.78)
  const stream = new T.MeshStandardMaterial({
    color: '#baf5ee',
    emissive: '#58e6e2',
    emissiveIntensity: 0.3,
    roughness: 0.19,
    metalness: 0.08,
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
  })
  stream.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.time
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow=uv;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFlow;uniform float uTime;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.a*=.63+.37*sin(vFlow.x*67.0-uTime*9.0)*sin(vFlow.x*67.0-uTime*9.0);',
      )
  }
  stream.customProgramCacheKey = () => 'fountain-stream-v1'
  const curves = [],
    impact = []
  const pedestal = turned(
    [
      [0, 0.2],
      [0.13, 0.2],
      [0.13, 0.27],
      [0.09, 0.32],
      [0.09, 0.53],
      [0.12, 0.54],
      [0.12, 0.56],
      [0, 0.56],
    ],
    24,
  )
  const nozzle = turned(
    [
      [0, 0],
      [0.08, 0],
      [0.08, 0.05],
      [0.045, 0.1],
      [0, 0.1],
    ],
    16,
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6,
      s = Math.sin(a),
      c = Math.cos(a)
    add(pedestal, stone, [s * 2.64, 0, c * 2.64])
    add(nozzle, brass, [s * 2.64, 0.51, c * 2.64])
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(s * 2.64, 0.61, c * 2.64),
      new T.Vector3(s * 2.36, 2.09, c * 2.36),
      new T.Vector3(s * 1.77, 0.36, c * 1.77),
    )
    curves.push(curve)
    impact.push([s * 1.77, c * 1.77])
    add(new T.TubeGeometry(curve, low ? 8 : 11, 0.028, low ? 3 : 4, false), stream)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a),
      curve = new T.CubicBezierCurve3(
        new T.Vector3(s * 1.17, 1.19, c * 1.17),
        new T.Vector3(s * 1.36, 1.3, c * 1.36),
        new T.Vector3(s * 1.54, 1.19, c * 1.54),
        new T.Vector3(s * 1.58, 0.36, c * 1.58),
      )
    curves.push(curve)
    impact.push([s * 1.58, c * 1.58])
    add(new T.TubeGeometry(curve, low ? 8 : 11, i % 2 ? 0.014 : 0.028, low ? 3 : 4, false), stream)
  }
  for (const dx of [-0.19, 0, 0.19]) {
    const curve = new T.CubicBezierCurve3(
      new T.Vector3(dx, 2.06, 1.1),
      new T.Vector3(dx, 2.09, 1.26),
      new T.Vector3(dx, 1.75, 1.38),
      new T.Vector3(dx, 1.19, 1.14),
    )
    curves.push(curve)
    add(new T.TubeGeometry(curve, low ? 8 : 11, 0.018, low ? 3 : 4, false), stream)
  }
  const source = new T.QuadraticBezierCurve3(
    new T.Vector3(0, 2.06, 0.78),
    new T.Vector3(0, 2.4, 0.82),
    new T.Vector3(0.1, 2.06, 0.87),
  )
  curves.push(source)
  add(new T.TubeGeometry(source, 14, 0.022, 4, false), stream)
  root.add(buildOrrery(uniforms, low))
  for (const [ma, parts] of batches) {
    const mesh = new T.Mesh(assembleStatic(parts, ma === stream || ma === water), ma)
    mesh.receiveShadow = ma !== stream
    mesh.castShadow = mesh.receiveShadow && ma !== water
    mesh.name =
      ma === stream
        ? 'Flowing water ribbons'
        : ma === water
          ? 'Basin surfaces'
          : 'Stationary carved stone'
    root.add(mesh)
  }
  batches.clear()
  const perJet = low ? 5 : 9
  const drops = new T.InstancedMesh(
    new T.OctahedronGeometry(0.017),
    new T.MeshBasicMaterial({
      color: '#fffde3',
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
    curves.length * perJet,
  )
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
  drops.name = 'Instanced falling water'
  root.add(drops)
  const rippleMaterial = new T.MeshBasicMaterial({
    color: '#d6fff8',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  })
  const ripples = new T.InstancedMesh(
    new T.RingGeometry(0.9, 1, 16),
    rippleMaterial,
    impact.length * 3,
  )
  ripples.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(ripples)
  // Conservative bounds cover every phase, including the largest ripple.
  drops.boundingSphere = new T.Sphere(new T.Vector3(0, 1.2, 0), 2.9)
  ripples.boundingSphere = new T.Sphere(new T.Vector3(0, 0.36, 0), 2.1)
  for (const child of root.children) {
    child.updateMatrix()
    child.matrixAutoUpdate = false
  }

  // All drops stay upright. All ripples stay horizontal at a fixed impact.
  // Set up their constant transforms once, then only write the moving axes.
  const d = drops.instanceMatrix.array,
    r = ripples.instanceMatrix.array
  for (let k = 0; k < d.length; k += 16) d[k] = d[k + 10] = 0.55
  const ring = new T.Matrix4().makeRotationX(-Math.PI / 2)
  impact.forEach(([x, z], i) => {
    for (let j = 0; j < 3; j++)
      ripples.setMatrixAt(i * 3 + j, ring.setPosition(x, 0.36 + j * 0.0005, z))
  })
  const point = new T.Vector3()
  function animate(time) {
    uniforms.time.value = time
    for (let i = 0; i < curves.length; i++) {
      const elapsed = time * (i < 6 ? 0.65 : 1.05)
      for (let j = 0; j < perJet; j++) {
        const k = (i * perJet + j) * 16,
          t = (elapsed + j / perJet + i * 0.173) % 1
        curves[i].getPoint(t, point)
        d[k + 5] = 0.8 + 0.7 * t
        point.toArray(d, k + 12)
      }
    }
    for (let i = 0; i < impact.length; i++)
      for (let j = 0; j < 3; j++) {
        const k = (i * 3 + j) * 16,
          radius = 0.045 + ((time * 0.63 + j / 3 + i * 0.13) % 1) * 0.26
        r[k] = radius
        r[k + 6] = -radius
      }
    drops.instanceMatrix.needsUpdate = true
    ripples.instanceMatrix.needsUpdate = true
  }
  function update(dt, reduced = false) {
    if (reduced || !(dt > 0)) return
    animate(uniforms.time.value + Math.min(dt, 0.06))
  }
  animate(0)
  root.userData.radius = parkFountain.radius
  function setWish(age, reduced = false) {
    // Flash spreads from the splash, cresting under the returning shimmer.
    uniforms.wish.value = reduced || age <= 0 || age >= 2.1 ? 0 : Math.sin((Math.PI * age) / 2.1)
  }
  function setNight(n) {
    uniforms.night.value = n
    stone.emissiveIntensity = 0.14 * n
    trim.emissiveIntensity = 0.2 * n
    brass.emissiveIntensity = 0.08 + 0.31 * n
    water.emissiveIntensity = 0.05 + 0.18 * n
    stream.emissiveIntensity = 0.3 + 0.62 * n
  }
  return { root, update, setNight, setWish }
}
