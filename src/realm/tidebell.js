import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { PI, sin, cos } = Math
const tau = PI * 2,
  axle = 10.5,
  bellZ = -11
const bronze = 0xbc6832,
  gold = 0xffc672,
  ivory = 0xfff0d8,
  teal = 0x24777c,
  jade = 0x38afab,
  slate = 0x243a51,
  ink = 0x182337,
  pearl = 0x89fff6
const vector = (x, y, z) => new T.Vector3(x, y, z)

// A shallow spring covers the terrace. Reflect the bell, pillars and lanterns
// analytically in the surface, with no extra scene or framebuffer.
function spring(low) {
  const seed = prng(3903)
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 16384 }, () => Math.floor(seed() * 256)),
    128,
    128,
    T.RedFormat,
  )
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.generateMipmaps = noise.needsUpdate = true
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    waves: { value: noise },
    clock: { value: 0 },
    ring: { value: 100 },
    dusk: { value: 0 },
    swing: { value: 0 },
    eye: { value: vector(0, 0, 0) },
  }
  const material = new T.ShaderMaterial({
    fog: true,
    uniforms,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 p;
      void main(){
        p=position.xz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec2 p;
      uniform sampler2D waves;
      uniform float clock,ring,dusk,swing;
      uniform vec3 eye;
      void main(){
        vec2 flow=p*vec2(.028,.095);
        float a=texture2D(waves,flow+vec2(.011,.029)*clock).r;
        float b=texture2D(waves,flow.yx*vec2(1.1,.7)-vec2(.05,.013)*clock).r;
        float ripple=a+b-1.;
        vec3 v=normalize(eye-vec3(p.x,.036,p.y));
        vec2 d=vec2(p.x,p.y+11.);
        float range=length(d);
        float impact=abs(range-ring);
        float rippleFront=1.-smoothstep(.08,1.8,impact);
        float wave=rippleFront*(.51+.49*cos(9.*impact+1.5*a));
        vec2 mirror=vec2(p.x,0.)+vec2(-v.x,v.y)*clamp(d.y/(sign(v.z)*max(.025,abs(v.z))+.001),0.,34.);
        mirror+=vec2(.72*ripple+.32*wave,1.8*(a-b));
        float h=abs(mirror.x-swing*(10.5-mirror.y));
        float bell=(1.-smoothstep(1.9,2.3,h+.17*(mirror.y-6.)))*smoothstep(4.,4.7,mirror.y)*(1.-smoothstep(9.3,10.3,mirror.y));
        float stone=1.-smoothstep(.7,1.2,abs(abs(mirror.x)-6.)+.3*max(mirror.y-7.,0.));
        vec3 sky=mix(vec3(.048,.4,.48),vec3(.018,.064,.16),dusk);
        vec3 surface=mix(sky,vec3(.042,.15,.14),stone);
        surface=mix(surface,vec3(.63,.26,.054)+.38*a,bell);
        vec3 base=mix(vec3(.004,.08,.105),vec3(.035,.47,.44),.25+.6*a+.3*ripple);
        float shore=1.-smoothstep(15.,19.,length(p+vec2(0.,4.)));
        float reach=smoothstep(1.42,2.55,abs(p.x));
        float fresnel=pow(clamp(1.-v.y,0.,1.),3.);
        vec3 c=mix(base,surface,.13+.65*fresnel)*(.44+.56*shore)*(.44+.56*reach);
        c*=.49+.51*smoothstep(.92,2.82,length(vec2(abs(p.x)-6.,p.y+11.)));
        c+=vec3(.28,1.,.93)*(.1*pow(a*b,3.)+wave*1.75+.21*exp(-.53*range));
        c+=vec3(1.,.42,.05)*exp(-4.*abs(abs(mirror.x)-6.2))*(a+.09);
        c+=vec3(.05,.44,.41)*smoothstep(.58,.86,b)*shore*(1.-reach);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const pond = new T.CircleGeometry(19, low ? 56 : 96).rotateX(-PI / 2).translate(0, 0.036, -4)
  return new T.Mesh(pond, material)
}

export function tidebell(site, low, texture, tex) {
  const group = new T.Group()
  group.name = site.en
  group.position.set(site.x, site.y, site.z)
  const solids = [],
    lintels = []
  function post(x, z, r, top, bottom = -1) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + top, bottom: site.y + bottom })
  }
  const unit = new T.Object3D()
  const base = [],
    metal = [],
    lamps = [],
    gilt = [],
    cup = [],
    tongue = [],
    fire = [],
    reef = []
  function put(batch, g, color, x, y, z, w = 1, h = w, d = w, roll = 0, yaw = 0, pitch = 0) {
    unit.position.set(x, y, z)
    unit.scale.set(w, h, d)
    unit.rotation.set(pitch, yaw, roll, 'YXZ')
    unit.updateMatrix()
    batch.push({ g, color: new T.Color(color), matrix: unit.matrix.clone() })
  }
  const cube = new T.BoxGeometry(),
    gem = new T.OctahedronGeometry()
  const disk = new T.CylinderGeometry(1, 1, 1, low ? 10 : 16)
  const bevel = new T.CylinderGeometry(0.7, 1, 1, low ? 10 : 16)
  const bead = new T.SphereGeometry(1, low ? 6 : 9, low ? 4 : 6)
  const crown = new T.TorusGeometry(1, 0.072, low ? 4 : 5, low ? 14 : 22)
  const wheel = new T.CylinderGeometry(1, 1, 1, low ? 32 : 48)
  const ring = (radius, wire) =>
    new T.TorusGeometry(radius, wire, low ? 4 : 6, low ? 24 : 36).rotateX(PI / 2)
  const turn = (profile) =>
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      low ? 28 : 44,
    )
  function tile(x, z, side, theta, size) {
    put(base, cube, side ? 0x405567 : slate, x, 0.025, z, size, 0.145, 1.435, 0, theta)
  }
  // Bronze-edged slate path through a shell rosette. Gaps and inset depths
  // are deliberate so the mosaic remains readable at walking height.
  for (let i = -14; i <= 9; i++) {
    const z = i * 1.49
    const x = i % 2 ? 0.31 : -0.31
    tile(x / 2 - 0.76, z, 0, 0, 1.485 + x)
    tile(x / 2 + 0.76, z, 1, 0, 1.485 - x)
    for (const s of [-1, 1]) {
      put(base, cube, ink, 1.61 * s, 0.033, z, 0.21, 0.2, 1.465)
      if (i % 2 === 0) put(gilt, gem, gold, s * 1.6, 0.149, z, 0.095, 0.025, 0.31)
    }
  }
  for (const s of [-1, 1]) put(metal, cube, gold, s * 1.46, 0.109, -3.72, 0.045, 0.02, 35.77)
  put(base, wheel, ink, 0, 0.053, 0, 3.65, 0.23, 3.65)
  for (const [r, c] of [
    [3.56, gold],
    [3.43, teal],
    [3.12, gold],
    [3.025, ivory],
    [1.04, teal],
    [0.91, gold],
  ])
    put(metal, ring(r, 0.036), c, 0, 0.171, 0)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    put(
      gilt,
      gem,
      i % 2 ? gold : pearl,
      sin(a) * 3.28,
      0.18,
      cos(a) * 3.28,
      0.054,
      0.02,
      0.105,
      0,
      a,
    )
    put(
      metal,
      gem,
      i % 2 ? teal : i % 4 ? jade : gold,
      sin(a) * 1.87,
      0.177,
      cos(a) * 1.87,
      0.136,
      0.025,
      i % 2 ? 0.54 : 0.99,
      0,
      a,
    )
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.25
    put(
      gilt,
      gem,
      ivory,
      sin(a) * 0.49,
      0.18,
      0.26 - cos(a) * 0.49,
      0.086,
      0.03,
      0.53 - 0.014 * i * i,
      0,
      -a,
    )
  }
  put(lamps, bead, pearl, 0, 0.18, 0.38, 0.17, 0.071, 0.17)

  // The bell hangs from a pivot above its centre of mass. A second pivot
  // drives the clapper, with a small delay before it hits the lip.
  const bowl = [
    [1.61, -4.94],
    [2.18, -5.74],
    [2.32, -5.84],
    [2.52, -5.84],
    [2.55, -5.66],
    [2.26, -5.26],
    [1.98, -4.91],
    [1.72, -4.1],
    [1.47, -2.01],
    [1.39, -1.6],
    [1.14, -1.24],
    [0.64, -1.01],
    [0.01, -1.01],
  ]
  put(cup, turn(bowl), bronze, 0, 0, 0)
  put(
    cup,
    turn([
      [0.01, -1.22],
      [0.69, -1.26],
      [1.17, -1.65],
      [1.44, -4.05],
      [1.61, -4.94],
    ]),
    0x593627,
    0,
    0,
    0,
  )
  for (const [r, y, t, c] of [
    [2.49, -5.81, 0.096, gold],
    [2.48, -5.62, 0.08, gold],
    [2.25, -5.25, 0.05, gold],
    [1.99, -4.92, 0.055, gold],
    [1.84, -4.52, 0.042, gold],
    [1.77, -4.31, 0.085, gold],
    [1.53, -2.23, 0.083, gold],
    [1.47, -1.98, 0.065, ivory],
    [1.39, -1.61, 0.067, gold],
    [0.69, -0.99, 0.094, gold],
  ])
    put(cup, ring(r, t), c, 0, y, 0)
  put(
    cup,
    turn([
      [2, -4.9],
      [1.87, -4.48],
      [1.79, -4.31],
    ]),
    teal,
    0,
    0,
    0,
  )
  put(
    cup,
    turn([
      [1.764, -4.28],
      [1.52, -2.25],
    ]),
    0x397679,
    0,
    0,
    0,
  )
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    put(
      cup,
      gem,
      i % 2 ? gold : ivory,
      sin(a) * 1.94,
      -4.72,
      cos(a) * 1.94,
      0.152,
      0.23,
      0.102,
      0,
      a,
      -0.31,
    )
    put(cup, gem, gold, sin(a) * 1.41, -1.58, cos(a) * 1.41, 0.067, 0.43, 0.052, 0, a, -0.49)
    if (i % 6 !== 0 && i % 3 === 0)
      put(cup, gem, gold, sin(a) * 1.65, -3.23, cos(a) * 1.65, 0.115, 0.96, 0.107, 0, a, -0.12)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    for (let k = -4; k <= 4; k++) {
      const theta = k * 0.255,
        r = 1.76 - (0.185 * Math.abs(k)) / 4
      const x = sin(theta) * 0.58
      put(
        cup,
        bead,
        k % 2 ? gold : ivory,
        r * sin(a) + x * cos(a),
        -3.76 + 0.56 * cos(theta),
        r * cos(a) - x * sin(a),
        0.116,
        0.67 - 0.04 * Math.abs(k),
        0.077,
        -theta,
        a,
        -0.11,
      )
    }
    put(cup, bead, gold, 1.81 * sin(a), -3.74, 1.81 * cos(a), 0.353, 0.353, 0.18, 0, a)
    put(fire, bead, pearl, 1.93 * sin(a), -3.74, 1.93 * cos(a), 0.25, 0.25, 0.18, 0, a)
  }
  put(cup, crown, gold, 0, -0.63, 0, 0.59, 0.63, 1.54)
  put(cup, crown, bronze, 0, -0.63, 0, 0.59, 0.63, 1.54, 0, PI / 2)
  put(cup, disk, bronze, 0, 0, 0, 0.19, 1.26, 0.19, 0, 0, PI / 2)
  put(tongue, disk, bronze, 0, -3.71, 0, 0.08, 5.46, 0.08)
  put(tongue, bead, gold, 0, -6.09, 0, 0.43, 0.55, 0.43)
  put(tongue, gem, jade, 0, -6.57, 0, 0.12, 0.34, 0.12)
  post(0, bellZ, 2.6, 10.8, 3.28)

  // The main arcade narrows into a pointed crest. Curved splines carry
  // ivory ribs with twin bronze reveals inset into either face.
  function rib(batch, points, paint, r, depth = 1, dz = 0) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => vector(x, y, z)))
    const arc = new T.TubeGeometry(path, (points.length - 1) * (low ? 2 : 4), r, low ? 5 : 7)
    put(batch, arc, paint, 0, 0, bellZ + dz, 1, 1, depth)
  }
  function column(x, z, scale) {
    for (const [shape, y, w, h, c] of [
      [disk, 0.16, 1.51, 0.59, slate],
      [bevel, 0.78, 1.44, 0.71, ivory],
      [disk, 1.13, 1.15, 0.11, gold],
      [disk, 1.32, 1.08, 0.24, teal],
      [disk, 1.5, 0.99, 0.13, gold],
      [disk, 3.93, 0.81, 4.78, ivory],
      [disk, 6.1, 0.93, 0.16, teal],
      [disk, 6.3, 1.07, 0.24, gold],
      [disk, 6.58, 1.19, 0.3, slate],
      [bevel, 6.95, 1.09, 0.49, jade],
    ])
      put(
        c === ivory || c === slate ? base : metal,
        shape,
        c,
        x,
        y * scale,
        z,
        w * scale,
        h * scale,
        w * scale,
      )
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      put(
        gilt,
        gem,
        i % 2 ? teal : gold,
        x + sin(a) * scale * 0.81,
        3.8 * scale,
        z + cos(a) * scale * 0.81,
        0.168 * scale,
        2.15 * scale,
        0.087 * scale,
        0,
        a,
      )
    }
    post(x, z, scale * 1.08, scale * 7.13)
    post(x, z, scale * 1.48, scale * 1.22)
  }
  for (const s of [-1, 1]) {
    const x = s * 6
    column(x, bellZ, 1)
    column(s * 14, bellZ - 2, 0.73)
    const arch = [
      [6, 6.75],
      [5.29, 8.42],
      [3.75, 9.98],
      [1.65, 11.17],
      [0, 12.84],
    ].map(([a, y]) => [a * s, y, 0])
    rib(base, arch, ivory, 0.54, 1.35)
    for (const t of [-1, 1]) {
      rib(gilt, arch, gold, 0.103, 1, t * 0.692)
      rib(
        metal,
        arch.map(([a, y, z]) => [a, y + 0.55, z]),
        teal,
        0.19,
        1,
        t * 0.38,
      )
    }
    // Approximate each sloping half with short horizontal collision spans.
    for (let k = 1; k < arch.length; k++) {
      const [x0, y0] = arch[k - 1],
        [x1, y1] = arch[k]
      lintels.push({
        x: site.x + (x0 + x1) * 0.5,
        z: site.z + bellZ,
        w: Math.abs(x1 - x0) + 0.49,
        d: 1.31,
        bottom: site.y + y0 - 0.32,
        top: site.y + y1 + 0.68,
      })
    }
    const crest = [
      [6, 6.8],
      [6.42, 8.42],
      [8.53, 10.65],
      [9.05, 12.26],
      [8.58, 13.44],
      [7.48, 13.94],
      [6.39, 13.45],
      [6.34, 12.68],
      [6.89, 12.37],
    ].map(([a, y]) => [s * a, y, 0])
    rib(base, crest, teal, 0.32, 1.58)
    rib(gilt, crest, gold, 0.075, 1, 0.48)
    rib(gilt, crest, gold, 0.075, 1, -0.48)
    put(lamps, bead, pearl, s * 6.95, 12.49, bellZ, 0.37)
    post(s * 6.26, bellZ, 0.49, 9.14, 6.82)
    post(s * 8.02, bellZ, 1.07, 11.68, 9.63)
    post(s * 7.48, bellZ, 1.53, 14.21, 12.32)
    const swell = [
      [6, 7.1],
      [5.92, 8.94],
      [4.85, 10.77],
      [4.77, 12.11],
      [5.2, 13.4],
      [6.55, 14.72],
      [8.24, 15.14],
    ].map(([a, y]) => [s * a, y, 0])
    rib(base, swell, ivory, 0.296, 1.24)
    rib(gilt, swell, gold, 0.064, 1, 0.35)
    rib(gilt, swell, gold, 0.064, 1, -0.35)
    post(s * 4.89, bellZ, 0.47, 13.16, 10.1)
    post(s * 6.39, bellZ, 0.62, 14.91, 13.91)
    put(metal, gem, gold, s * 8.14, 15.14, bellZ, 0.21, 0.97, 0.22, -s * 1.54)
    const wing = [
      [6, 6.84, 0],
      [7.7, 8.2, -0.48],
      [10.35, 8.42, -1],
      [12.51, 7.38, -1.56],
      [14, 4.93, -2],
    ].map(([a, y, z]) => [s * a, y, z])
    rib(base, wing, ivory, 0.385)
    rib(metal, wing, gold, 0.069, 1, 0.36)
    rib(
      metal,
      wing.map(([a, y, z]) => [a, y + 0.36, z]),
      jade,
      0.103,
    )
    for (const [u, y, z] of wing.slice(1, -1)) post(u, bellZ + z, 1.12, y + 0.5, y - 1.27)
    // Chain of sea-glass drops hanging under the lower arch.
    for (let k = -2; k <= 2; k++) {
      const a = 10 + 0.86 * k
      const z = bellZ - (a - 6) * 0.25
      const h = 8.1 - 0.16 * k * k
      const len = 3.32 - 0.65 * Math.abs(k)
      put(metal, disk, gold, s * a, h - len * 0.5, z, 0.035, len, 0.035)
      put(metal, gem, gold, s * a, h - len, z, 0.18, 0.32, 0.18)
      put(lamps, gem, k % 2 ? 0xffca62 : pearl, s * a, h - len - 0.52, z, 0.169, 0.49, 0.169)
    }
    for (const u of [6, 14]) {
      const h = u === 6 ? 6.09 : 4.53,
        z = u === 6 ? bellZ + 1.14 : bellZ - 1.2
      put(metal, crown, gold, s * u, h, z, 0.61)
      put(lamps, gem, pearl, s * u, h, z, 0.3, 0.49, 0.31)
      put(gilt, gem, gold, s * u, h - 0.8, z, 0.12, 0.44, 0.1)
    }
  }
  // A split shell crown suspends the bell forward of the moon.
  put(metal, bevel, teal, 0, 11.69, bellZ, 0.42, 2.64, 0.42)
  put(metal, crown, gold, 0, 13.06, bellZ, 1.06)
  put(lamps, bead, pearl, 0, 13.06, bellZ, 0.71, 0.71, 0.5)
  put(metal, gem, gold, 0, 14.57, bellZ, 0.246, 1.13, 0.25)
  post(0, bellZ, 1.04, 15.67, 10.16)
  for (const s of [-1, 1]) {
    rib(
      metal,
      [
        [s * 0.1, 10.5, 0],
        [s * 1, 10.03, 0],
        [s * 2.5, 10.19, 0],
        [s * 4.04, 10.74, 0],
      ],
      gold,
      0.114,
    )
    for (const i of [-1, 0, 1])
      put(
        gilt,
        gem,
        gold,
        s * (1.34 + i * 0.07),
        13.06 + i * 0.48,
        bellZ,
        0.13,
        0.41,
        0.13,
        -s * (PI / 2 - i * 0.33),
      )
  }

  const random = prng(5474)
  const stone = new T.DodecahedronGeometry()
  const twig = new T.CylinderGeometry(0.54, 1, 1, low ? 4 : 6, 1, true)
  const up = vector(0, 1, 0)
  function branch(a, b, r, color) {
    const axis = b.clone().sub(a)
    unit.quaternion.setFromUnitVectors(up, axis.clone().normalize())
    unit.position.lerpVectors(a, b, 0.5)
    unit.scale.set(r, axis.length(), r)
    unit.updateMatrix()
    reef.push({ g: twig, matrix: unit.matrix.clone(), color: new T.Color(color) })
  }
  function coral(x, z, size, color, dir) {
    const baseY = 0.53 * size
    put(base, stone, slate, x, 0.13, z, 1.27 * size, 0.67 * size, 0.95 * size, 0.19, dir)
    put(
      reef,
      stone,
      0x467c80,
      x + 0.66 * size,
      0.13,
      z + 0.2,
      0.79 * size,
      0.47 * size,
      0.95 * size,
      0.19,
      dir,
    )
    post(x, z, Math.max(0.46, size * 0.85), baseY + size * 0.9)
    // Branches share forks. The outer tips catch the peach edge light.
    const point = (a, y, b) =>
      vector(
        x + (cos(dir) * a + sin(dir) * b) * size,
        baseY + y * size,
        z + (cos(dir) * b - sin(dir) * a) * size,
      )
    const root = point(0, 0, 0)
    for (let i = -2; i <= 2; i++) {
      const fork = point(0.45 * i, 0.66 + 0.19 * random(), 0.09 * cos(i))
      const tip = point(0.53 * i, 1.22 + random() * 0.63, 0.29 * cos(i))
      branch(root, fork, 0.13 * size, color)
      branch(fork, tip, 0.087 * size, color)
      for (let j of [-1, 1]) {
        const sub = point(
          0.56 * i + j * 0.21,
          (tip.y - baseY) / size + random() * 0.38,
          0.45 * cos(i * j),
        )
        branch(tip, sub, 0.058 * size, color)
        if (!low || i % 2 === 0)
          put(reef, gem, 0xffad79, sub.x, sub.y, sub.z, 0.061 * size, 0.106 * size, 0.064 * size)
      }
    }
    for (let i = -2; i <= 2; i++) {
      const leaf = point(0.23 * i, 0.13, 0.52)
      put(
        reef,
        gem,
        i % 2 ? teal : jade,
        leaf.x,
        leaf.y,
        leaf.z,
        0.16 * size,
        (0.35 + random() * 0.53) * size,
        0.12 * size,
        -i * 0.37,
        dir,
      )
    }
  }
  for (const s of [-1, 1]) {
    for (const [x, z, size] of [
      [17.5, -7, 1.61],
      [13.51, 6.52, 1.28],
      [8.89, 9.55, 1.42],
      [5.54, 4.3, 0.74],
      [7.9, -3, 1.11],
      [6.8, -15.2, 1.7],
      [2.57, -20.88, 0.79],
    ]) {
      coral(
        x * s,
        z + random(),
        size * (0.92 + random() * 0.27),
        random() > 0.4 ? 0xfe6747 : 0xed507e,
        (random() - 0.5) * 1.5,
      )
    }
    for (const [x, z, size] of [
      [13, -16, 2.1],
      [19, 4, 1.73],
      [16.52, -10.6, 1.45],
      [13.3, 9.52, 1.88],
      [7, -20.2, 1.27],
    ]) {
      put(base, stone, 0x456674, s * x, 0, z, size * 1.84, size * 1.27, size, 0.38, random())
      post(s * x, z, size * 1.19, size * 1.26)
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (i === 0 ? 3.48 : 2.05),
        z = 2.26 + i * 3.95
      put(base, bevel, ink, x, 0.29, z, 0.29, 0.78, 0.29)
      put(metal, disk, gold, x, 0.72, z, 0.26, 0.07, 0.26)
      put(lamps, bead, 0xffc679, x, 0.94, z, 0.192, 0.258, 0.192)
      put(metal, bevel, teal, x, 1.23, z, 0.26, 0.13, 0.26)
      put(metal, gem, gold, x, 1.37, z, 0.066, 0.17, 0.066)
      post(x, z, 0.32, 1.42)
    }
  }

  function batch(parts, name, mat) {
    const mesh = new T.Mesh(assembleStatic(parts), mat)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const ceramic = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.15,
  })
  const brass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.314,
    metalness: 0.31,
  })
  const flame = new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.8, 1.8, 1.8) })
  batch(base, 'Wave arcade', ceramic)
  batch(metal, 'Seashell inlay', brass)
  batch(lamps, 'Sea lanterns', flame)
  const relief = batch(gilt, 'Tide filigree', brass)
  const coralGarden = batch(reef, 'Staghorn beds', ceramic)
  const bell = batch(cup, 'Tide bell', brass)
  const jewels = batch(fire, 'Pearls of the deep', flame)
  const clapper = batch(tongue, 'Striker', brass)
  bell.add(jewels)
  bell.position.set(0, axle, bellZ)
  clapper.position.copy(bell.position)
  const water = spring(low)
  water.name = 'Echo pool'
  const u = water.material.uniforms
  group.add(water)
  // All six light cones plus the thin mist banks share one indexed mesh.
  // The wide UV quads face the shrine's main axis on both approaches.
  let mist
  if (tex) {
    const veils = []
    const plane = new T.PlaneGeometry()
    for (const s of [-1, 1]) {
      for (const [x, y, z, w, h] of [
        [6, 5.97, -9.58, 4.42, 4.42],
        [10, 4.27, -11.6, 3.74, 3.74],
        [7.3, 0.53, -6.44, 8.86, 1.52],
        [4.55, 0.42, -12.18, 12, 1.44],
        [12.7, 0.25, 1.92, 11, 0.94],
      ]) {
        put(veils, plane, pearl, s * x, y, z, w, h, 1)
      }
    }
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      opacity: 0.58,
    })
    mat.forceSinglePass = true
    mist = new T.Mesh(assembleStatic(veils, true), mat)
    mist.name = 'Sea mist'
    group.add(mist)
  }
  let raised = false,
    struck = -100
  function update(time, eye, dusk = 0.29, lit = false) {
    const dx = eye.x - site.x,
      dz = eye.z - site.z
    const range = dx * dx + dz * dz
    group.visible = range < (group.visible ? 347 : 327) ** 2
    if (!group.visible) return
    const close = range < (low ? 80 : 119) ** 2
    relief.visible = coralGarden.visible = close
    if (lit && !raised) struck = time
    raised = lit
    const t = Math.max(0, time - struck)
    const energy = t < 7 ? Math.exp(-0.69 * t) : 0
    const wave = energy * sin(4.28 * t)
    bell.rotation.z = 0.275 * wave
    clapper.rotation.z = 0.28 * energy * sin(4.28 * t - 1.08) * Math.min(t * 6, 1)
    const amplitude = (lit ? 2.09 : 1.32) + 0.55 * dusk + 1.75 * Math.abs(wave)
    flame.color.setScalar(amplitude)
    u.clock.value = time
    u.eye.value.set(dx, eye.y - site.y, dz)
    u.dusk.value = dusk
    u.swing.value = bell.rotation.z
    u.ring.value = lit ? Math.min(52, t * 8) : 100
    if (mist) {
      mist.visible = close
      mist.material.opacity = 0.46 + 0.18 * dusk + 0.36 * Math.abs(wave) + 0.08 * sin(time)
    }
  }
  return { group, solids, lintels, update }
}
