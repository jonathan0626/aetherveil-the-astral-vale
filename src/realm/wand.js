import * as T from 'three'
import { assembleStatic } from '../garden/static-batch.js'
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

function smith() {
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
      24,
    )
    part(g, color)
  }
  function curve(color, points, r) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    part(new T.TubeGeometry(path, 18, r, 5, false), color)
  }
  function ring(y, r, width, color) {
    part(new T.TorusGeometry(r, width, 6, 24), color, 0, y, 0, tau / 4)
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
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.26,
    metalness: 0.48,
  })
  return new T.Mesh(assembleStatic(pieces), material)
}

// A moving band of starlight under a polished blue shell. Its colour comes
// from the sphere's surface direction and doesn't require a sky capture.
function moonstone() {
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, pulse: { value: 0 } },
    vertexShader: `
      varying vec3 face;
      void main(){
        face=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float clock, pulse;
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
        vec3 c=mix(vec3(.038,.002,.2),vec3(.002,.09,.31),.5+.5*n.y);
        c+=beam*vec3(.018,1.5,3.2)+veil*vec3(.44,.05,1.7);
        c+=rim*vec3(.16,1.2,2.4)+glint*7.+star*vec3(2.,6.,12.);
        c+=pulse*(.3+beam)*vec3(.18,1.4,2.4);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return new T.Mesh(new T.SphereGeometry(0.046, 36, 24), material)
}

export function createWand(texture) {
  const scene = new T.Scene()
  // Overlay units are fractions of screen height. Widen the frustum for
  // landscape and narrow the grip on phones, independent of world FOV.
  const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 4)
  camera.position.z = 2
  const wand = new T.Group(),
    orb = moonstone()
  const haze = halo(texture, 0x62d5ff, 0.31, 0.63)
  haze.position.z = 0.088
  const key = new T.DirectionalLight(0xffead1, 3.8)
  key.position.set(-1, 2, 1.7)
  const rim = new T.DirectionalLight(0x7bcaff, 5.6)
  rim.position.set(1.5, 1, -0.8)
  const glow = new T.PointLight(0x50dcff, 0.017, 0.24)
  glow.position.z = 0.028
  wand.add(smith(), orb, haze, glow)
  scene.add(wand, key, rim, new T.HemisphereLight(0xc6dfff, 0xffbf82, 1.8))
  const size = new T.Vector2()
  function draw(renderer, time, stride = 0, motion = 0, cast = 0, flying = false) {
    renderer.getDrawingBufferSize(size)
    const aspect = size.x / size.y
    if (camera.right !== aspect / 2) {
      camera.left = -aspect / 2
      camera.right = aspect / 2
      camera.updateProjectionMatrix()
    }
    const scale = Math.min(1, 0.35 + aspect * 0.6)
    const kick = Math.sin(Math.PI * cast)
    const wind = Math.sin(tau * cast) * cast
    const step = Math.sin(stride) * motion
    const sway = 0.006 * Math.sin(time * 1.41) + 0.013 * step
    const bob = 0.005 * Math.sin(time * 2.2) + 0.013 * motion * Math.cos(2 * stride)
    wand.scale.setScalar(scale)
    wand.position.set(
      aspect * (0.232 - 0.161 * kick - 0.031 * wind + sway + 0.034 * Number(flying)),
      -0.183 + bob + 0.15 * kick + 0.052 * wind - 0.073 * Number(flying),
      0,
    )
    wand.rotation.set(
      -0.44 - 0.21 * wind,
      0.12 * Math.sin(time) + 0.15 * step,
      Math.atan(0.42 * aspect) + 0.25 * kick + 0.15 * wind + 2 * sway,
      'ZXY',
    )
    orb.material.uniforms.clock.value = time
    orb.material.uniforms.pulse.value = kick * kick
    haze.material.opacity = 0.33 + 0.08 * Math.sin(time * 2.6) + kick * 0.3
    haze.scale.setScalar(0.29 + 0.17 * kick)
    glow.intensity = 0.017 + 0.04 * kick
    const clear = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
    } finally {
      renderer.autoClear = clear
    }
  }
  return { draw }
}
