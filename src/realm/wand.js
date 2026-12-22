import * as T from 'three'
import { moonCrown } from '../rider/relics.js'
import { engraveGrip } from './gauntlet.js'
import { gauntlet } from '../rider/caster.js'
import { assembleStatic } from './static-batch.js'
import { halo } from './sanctuaries.js'

const gold = 0xe3a54e,
  pale = 0xffde90,
  brass = 0xae6731
const enamel = 0x163864,
  ebony = 0x11172c
const tau = Math.PI * 2

// Draw a continuously tapered, diamond-section leaf along the line of each
// claw. The highlight on its ridge stays crisp even in a small viewport.
function leaf(side) {
  const path = new T.CatmullRomCurve3(
    [
      [0, -0.14],
      [0.023, -0.106],
      [0.056, -0.056],
      [0.067, -0.007],
      [0.056, 0.035],
      [0.04, 0.077],
    ].map(([x, y]) => new T.Vector3(side * x, y, 0)),
  )
  const p = [],
    index = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const at = path.getPoint(t),
      tangent = path.getTangent(t)
    const r = 0.012 * (1 - t * t) * (0.88 + 0.26 * Math.sin(t * 10))
    for (let j = 0; j < 4; j++) {
      const u = Math.sin((j * tau) / 4),
        v = Math.cos((j * tau) / 4)
      p.push(at.x + u * r * tangent.y, at.y - u * r * tangent.x, 0.005 + v * r)
      if (i === 0) continue
      const a = i * 4 + j,
        b = i * 4 + ((j + 1) % 4)
      index.push(a - 4, b - 4, b, a - 4, b, a)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function smith(low) {
  const pieces = []
  const object = new T.Object3D()
  function part(g, tint, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    object.position.set(x, y, z)
    object.rotation.set(rx, ry, rz)
    object.updateMatrix()
    pieces.push({ g, color: new T.Color(tint), matrix: object.matrix.clone() })
  }
  function lathe(color, profile) {
    const g = new T.LatheGeometry(
      profile.map(([h, r]) => new T.Vector2(r, h)),
      low ? 16 : 24,
    )
    part(g, color)
  }
  function curve(color, points, r) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    part(new T.TubeGeometry(path, low ? 12 : 18, r, low ? 4 : 5, false), color)
  }
  function ring(y, r, width, color) {
    part(
      new T.TorusGeometry(r, width, low ? 4 : 5, low || y < -0.32 ? 16 : 24),
      color,
      0,
      y,
      0,
      tau / 4,
    )
  }
  lathe(ebony, [
    [-1, 0.047],
    [-0.425, 0.036],
    [-0.38, 0.037],
    [-0.313, 0.028],
    [-0.151, 0.019],
    [-0.121, 0.027],
    [-0.106, 0.006],
  ])
  lathe(enamel, [
    [-0.374, 0.028],
    [-0.307, 0.029],
    [-0.192, 0.022],
    [-0.154, 0.02],
    [-0.12, 0.024],
  ])
  lathe(brass, [
    [-0.164, 0.019],
    [-0.152, 0.025],
    [-0.125, 0.02],
    [-0.1, 0.028],
    [-0.078, 0.021],
    [-0.06, 0.006],
    [-0.058, 0],
  ])
  for (const [y, r, width] of [
    [-0.73, 0.042, 0.003],
    [-0.71, 0.042, 0.0015],
    [-0.58, 0.039, 0.002],
    [-0.565, 0.039, 0.004],
    [-0.39, 0.037, 0.003],
    [-0.377, 0.038, 0.004],
    [-0.364, 0.034, 0.002],
    [-0.32, 0.029, 0.0035],
    [-0.307, 0.03, 0.002],
    [-0.17, 0.021, 0.002],
    [-0.152, 0.024, 0.003],
    [-0.142, 0.023, 0.0015],
    [-0.099, 0.028, 0.003],
  ])
    ring(y, r, width, gold)

  for (let k = 0; k < 6; k++) {
    const points = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
        a = (k * tau) / 6 + 2.1 * t
      const r = 0.029 - 0.009 * t
      points.push([r * Math.cos(a), -0.305 + t * 0.136, r * Math.sin(a)])
    }
    curve(k % 2 ? brass : gold, points, 0.0016)
  }
  for (const s of [-1, 1]) {
    part(leaf(s), gold)
    curve(
      pale,
      [
        [0, -0.115, 0.022],
        [s * 0.039, -0.075, 0.018],
        [s * 0.065, -0.029, 0.014],
        [s * 0.06, 0.025, 0.009],
        [s * 0.043, 0.062, 0.004],
      ],
      0.0018,
    )
    curve(
      gold,
      [
        [0, -0.154, 0.019],
        [s * 0.041, -0.114, 0.012],
        [s * 0.069, -0.055, -0.003],
        [s * 0.083, -0.035, -0.011],
        [s * 0.08, -0.009, -0.015],
      ],
      0.0032,
    )
    const bud = new T.OctahedronGeometry(0.006)
    bud.scale(0.78, 2.8, 0.78)
    part(bud, pale, s * 0.08, -0.008, -0.015, 0, 0, 0.21 * s)
    curve(
      brass,
      [
        [0, -0.149, 0.022],
        [s * 0.018, -0.114, 0.027],
        [0, -0.083, 0.027],
      ],
      0.0021,
    )
  }
  const star = new T.OctahedronGeometry(0.013)
  star.scale(0.78, 1.95, 0.62)
  part(star, pale, 0, -0.112, 0.026)
  // Celestial meridian and oblique orbit behind the moonstone.
  part(new T.TorusGeometry(0.056, 0.0024, 6, 56), gold, 0, 0, -0.001, 0.13)
  part(new T.TorusGeometry(0.061, 0.0015, 5, 56), pale, 0, 0, 0, 1.07, 0.54)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const gem = new T.OctahedronGeometry(i % 3 ? 0.0032 : 0.006)
    gem.scale(1, 2.3, 1)
    part(gem, pale, 0.057 * Math.sin(a), 0.057 * Math.cos(a), 0.007 * Math.cos(a), 0, 0, -a)
  }
  // Inlaid ribs and dark enamel on the long handle, with two overlapping
  // lance-shaped settings below the astronomical dial.
  for (const s of [-1, 1]) {
    curve(
      pale,
      [
        [0, -0.306, 0.031],
        [s * 0.021, -0.271, 0.025],
        [s * 0.011, -0.217, 0.025],
        [0, -0.168, 0.025],
      ],
      0.0016,
    )
    const feather = new T.OctahedronGeometry().scale(0.008, 0.04, 0.009)
    part(feather, gold, 0.036 * s, -0.112, 0.003, 0.09, 0, -0.49 * s)
    part(
      new T.OctahedronGeometry().scale(0.005, 0.026, 0.005),
      enamel,
      0.036 * s,
      -0.112,
      0.011,
      0.09,
      0,
      -0.49 * s,
    )
    for (let i = 0; i < 3; i++) {
      part(
        new T.OctahedronGeometry().scale(0.004, 0.012, 0.006),
        pale,
        s * (0.061 + 0.012 * i),
        -0.068 + i * 0.015,
        -0.008,
        0,
        0,
        -s * 0.51,
      )
    }
  }
  part(new T.OctahedronGeometry().scale(0.008, 0.025, 0.007), pale, 0, -0.239, 0.028)
  // Flush enamel hour marks and eight chased petals on the ferrule. The
  // settings share the wand mesh and its finish, including in the overlay.
  const mark = new T.OctahedronGeometry().scale(0.0037, 0.007, 0.0029)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    part(
      mark,
      i % 3 === 0 ? 0x0aa8ab : pale,
      0.056 * Math.sin(a),
      0.056 * Math.cos(a),
      0.012,
      0,
      0,
      -a,
    )
  }
  const lancet = new T.OctahedronGeometry().scale(0.004, 0.031, 0.003)
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8
    part(lancet, j % 2 ? 0x3bbbbd : gold, 0.033 * Math.sin(a), -0.341, 0.033 * Math.cos(a), 0, a)
  }
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.26,
    metalness: 0.48,
  })
  // This overlay has no cubemap. An elongated reflection of the sky and a
  // warm low horizon carry the curvature of the metal through the wrist turn.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 glossDir = reflect(vec3(0.,0.,-1.),normal);
      float skyLine = exp(-16.*abs(glossDir.y-.28));
      float lantern = pow(max(0.,dot(glossDir,normalize(vec3(.86,.12,.62)))),10.);
      outgoingLight += (.14+.52*diffuseColor.rgb)*(vec3(.49,.79,1.)*skyLine+vec3(1.,.66,.29)*lantern);
      #include <opaque_fragment>
    `,
    )
  }
  return new T.Mesh(assembleStatic(pieces), material)
}

// A moving band of starlight under a polished blue shell. Its colour comes
// from the sphere's surface direction and doesn't require a sky capture.
function moonstone(low) {
  const material = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      pulse: { value: 0 },
      hue: { value: new T.Color() },
      aim: { value: 0 },
    },
    vertexShader: `
      varying vec3 face;
      void main(){
        face=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float clock, pulse, aim;
      uniform vec3 hue;
      varying vec3 face;
      void main(){
        vec3 n=normalize(face);
        vec3 v=normalize(vec3(n.xy,1.));
        float t=clock*.68;
        float u=n.y+.34*n.x+.16*sin(t+n.x*4.)+.12*cos(t*.83+n.z*7.);
        float shimmer=.6+.4*sin(16.*n.x-11.*n.z+3.*t);
        float beam=exp(-abs(u)*(4.+7.*shimmer));
        float veil=exp(-abs(u+.31*sin(4.*v.x+t))*23.);
        float rim=pow(max(1.-n.z,0.),2.);
        float star=exp(-length(n.xy)*6.)*(.76+.24*sin(t*4.));
        float glint=pow(max(dot(n,normalize(vec3(-.54,.59,.74))),0.),136.);
        vec3 c=hue*(.03+.07*n.y)+vec3(.014,.008,.03);
        float orbit=exp(-abs(length(n.xy)-.65+.12*aim)*70.);
        float spokes=pow(max(0.,cos(12.*atan(n.y,n.x)-clock*1.6)),3.);
        float crossStar=exp(-min(abs(n.x),abs(n.y))*47.-length(n.xy)*4.);
        float inner=exp(-abs(length(n.xy)-(.26+.06*sin(t*3.)))*42.);
        float twirl=cos(8.*atan(n.y,n.x)+clock+7.*length(n.xy));
        c+=hue*(beam*.53+rim*1.45+pulse*(.18+.85*beam)+inner*(.3+.28*twirl));
        c+=veil*(.21+hue*.25)+glint*3.+star*hue*.62;
        c+=vec3(.23,.67,1.)*max(0.,twirl)*exp(-abs(u-n.z*.22)*12.)*.42;
        c+=vec3(1.,.85,.54)*(crossStar*3.+orbit*(.12+.8*spokes)*(.4+aim));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return new T.Mesh(new T.SphereGeometry(0.042, low ? 20 : 32, low ? 14 : 20), material)
}

// A tilted orbital ring turns on its own axis. The small satellites and
// the ring form a single rigid mesh, independent of the keeper's grip.
function orrery() {
  const goldTint = new T.Color(pale)
  const orbit = [{ g: new T.TorusGeometry(0.069, 0.0016, 5, 48), color: goldTint }]
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const g = new T.OctahedronGeometry(0.0036)
      .scale(1, i % 2 ? 1.34 : 2.6, 1)
      .rotateZ(-a)
      .translate(0.069 * Math.sin(a), 0.069 * Math.cos(a), 0)
    orbit.push({ g, color: goldTint })
  }
  return new T.Mesh(assembleStatic(orbit), new T.MeshBasicMaterial({ vertexColors: true }))
}

function motes(wand, texture) {
  const pos = new T.BufferAttribute(new Float32Array(18 * 3), 3)
  pos.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', pos)
  const ink = new T.PointsMaterial({
    map: texture,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: false,
  })
  const sparks = new T.Points(geometry, ink)
  sparks.frustumCulled = false
  wand.add(sparks)
  return (clock, aim, shot, hue, height, moon) => {
    ink.color.copy(hue).multiplyScalar(1.4 + shot)
    ink.opacity = 0.54 + 0.21 * aim + 0.25 * shot
    ink.size = height * (0.015 + 0.013 * shot)
    for (let i = 0; i < pos.count; i++) {
      const t = (i * 0.618 + clock * (0.42 + 0.03 * (i % 4))) % 1
      // Paired, inclined arcs follow the crescent cut. Oak disperses its
      // motes radially, like the rays on the inlaid dial.
      const a = moon ? (i % 2) * Math.PI + t * 2.52 - 2.05 : 2.4 * i + clock * (i % 2 ? 0.6 : -0.78)
      const d =
        0.055 + t * (0.091 - 0.04 * aim) + 4 * shot * (1 - shot) * (0.115 + 0.038 * Math.sin(3 * i))
      const r = moon ? d * 0.68 + 0.041 : d
      pos.setXYZ(i, Math.cos(a) * r, 0.013 + 0.048 * t + Math.sin(a) * r, 0.043 * Math.sin(2 * a))
    }
    pos.needsUpdate = true
  }
}

export function createWand(texture, low = false) {
  const scene = new T.Scene()
  // Shared by the projectile renderer. The event occurs before the next
  // draw, so it should originate at the last visible center of the crystal.
  const tip = new T.Vector3(NaN, NaN, NaN)
  // Overlay units are fractions of screen height. Widen the frustum for
  // landscape and narrow the grip on phones, independent of world FOV.
  const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 4)
  camera.position.z = 2
  const wand = new T.Group(),
    orb = moonstone(low)
  const glove = gauntlet(wand, (kit) => engraveGrip(kit, low)),
    orbit = orrery(),
    spark = motes(wand, texture)
  const haze = halo(texture, 0x62d5ff, 0.31, 0.63)
  haze.position.z = 0.088
  const key = new T.DirectionalLight(0xffead1, 3.8)
  key.position.set(-1, 2, 1.7)
  const rim = new T.DirectionalLight(0x7bcaff, 5.6)
  rim.position.set(1.5, 1, -0.8)
  const glow = new T.PointLight(0x50dcff, 0.017, 0.24)
  glow.position.z = 0.028
  const oak = smith(low)
  const moon = moonCrown(wand, true)
  wand.add(oak, orb, orbit, haze, glow)
  scene.add(wand, key, rim, new T.HemisphereLight(0xc6dfff, 0xffbf82, 1.8))
  const size = new T.Vector2()
  const animate =
    typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches
  const resting = new T.Color()
  function draw(
    renderer,
    time,
    stride = 0,
    motion = 0,
    cast = 0,
    flying = false,
    aim = 0,
    shot = 0,
    hue = 0x53cfff,
    dodge = 0,
    gear,
  ) {
    const active = moon.update(gear, animate ? time : 0)
    orb.visible = oak.visible = orbit.visible = !active
    renderer.getDrawingBufferSize(size)
    const aspect = size.x / size.y
    if (camera.right !== aspect / 2) {
      camera.left = -aspect / 2
      camera.right = aspect / 2
      camera.updateProjectionMatrix()
    }
    const scale = Math.min(1, 0.35 + aspect * 0.6)
    const kick = Math.sin(Math.PI * cast) * (1 - aim)
    const wind = Math.sin(tau * cast) * cast * (1 - aim)
    // The 0.2 s shot envelope fits inside the bolt cooldown. A short piston
    // kick, return past rest, then a damped settle keep rapid casts distinct.
    const phase = (1 - shot) * tau
    const recoil = animate
      ? shot * (0.27 * Math.cos(phase) + 1.04 * Math.sin(phase)) * (1 - 0.36 * aim)
      : 0
    const twist = animate ? shot * Math.sin(phase * 0.67) : 0
    const free = 1 - 0.86 * aim
    const step = Math.sin(stride) * motion
    const sway = 0.006 * Math.sin(time * 1.41) + 0.013 * step
    const bob = 0.005 * Math.sin(time * 2.2) + 0.013 * motion * Math.cos(2 * stride)
    wand.scale.setScalar(scale * (1 - 0.11 * aim + 0.073 * recoil))
    const x = 0.225 - 0.112 * kick - 0.022 * wind + sway * free + 0.034 * Number(flying)
    const y = -0.148 + bob * free + 0.081 * kick + 0.036 * wind - 0.064 * Number(flying)
    // The crosshair is at (0,0). Reserve the center even in portrait,
    // including the first frame of a shot and a simultaneous flourish.
    wand.position.set(
      T.MathUtils.lerp(aspect * x, Math.min(0.165, aspect * 0.107), aim) +
        (0.018 * recoil - 0.019 * twist) * scale,
      Math.min(
        -0.067,
        T.MathUtils.lerp(y, -0.103 + bob * free, aim) + (0.036 * recoil + 0.008 * twist) * scale,
      ),
      0,
    )
    wand.rotation.set(
      -0.42 - 0.19 * wind - 0.13 * aim + 0.245 * recoil,
      (0.12 * Math.sin(time) + 0.15 * step) * free + 0.104 * twist,
      Math.atan(0.44 * aspect) +
        0.115 * kick +
        0.15 * wind +
        2 * sway * free -
        0.12 * recoil +
        0.091 * twist,
      'ZXY',
    )
    wand.position.y -= Math.abs(dodge) * 0.17
    wand.rotation.z += dodge * 0.46
    const u = orb.material.uniforms
    const color = u.hue.value
      .setHex(hue)
      .lerp(resting.setHex(active ? 0x9885ff : 0xffae3e), 1 - shot)
    u.clock.value = time
    u.aim.value = aim
    u.pulse.value = kick * kick + shot * 1.7
    glove.rotation.z = 0.06 * aim - 0.13 * recoil + 0.051 * twist
    orbit.rotation.set(
      0.61 + 0.31 * Math.sin(0.89 * time),
      0.75 * Math.cos(0.74 * time),
      time * 0.38 + aim * 0.47 + twist * 0.47,
    )
    glow.color.copy(color)
    haze.material.color.copy(color)
    haze.material.opacity = 0.17 + 0.052 * Math.sin(time * 2.6) + kick * 0.3 + 0.28 * shot
    haze.scale.setScalar(0.28 + 0.11 * kick + 0.12 * shot)
    glow.intensity = 0.014 + 0.027 * kick + 0.07 * shot
    spark(animate ? time : 0, aim, animate ? shot : 0, color, size.y * scale, active)
    const clear = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
      tip.copy(wand.position).project(camera)
    } finally {
      renderer.autoClear = clear
    }
  }
  return { draw, tip }
}
