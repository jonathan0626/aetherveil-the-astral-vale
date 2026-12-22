import * as T from 'three'
import { noise, prng } from './valley.js'

// Each channel repeats seamlessly over the same tile. The unfiltered
// noise field in valley.js is periodic every 128 samples on both axes.
export function currents() {
  const n = 256
  const values = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = 4 * (x + y * n)
      const sample = (f) => noise(x * f, y * f)
      values[k] = 126 + 61 * sample(0.125) + 40 * sample(0.25) + 24 * sample(0.5)
      values[k + 1] = 128 + 124 * sample(0.5)
      values[k + 2] = 128 + 118 * sample(0.25)
      values[k + 3] = 255
    }
  const tex = new T.DataTexture(values, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

function surface(tex, time, dusk, body, veil = false) {
  const water = new T.MeshBasicMaterial({
    map: tex,
    side: T.DoubleSide,
    transparent: veil,
    depthWrite: !veil,
  })
  water.forceSinglePass = true
  water.customProgramCacheKey = () => (veil ? 'cascade' : 'spring')
  water.onBeforeCompile = (shader) => {
    shader.uniforms.clock = time
    shader.uniforms.dusk = dusk
    if (!veil) {
      shader.vertexShader =
        'varying vec3 eyeRay;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\neyeRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;',
        )
      shader.fragmentShader = 'varying vec3 eyeRay;\n' + shader.fragmentShader
    }
    shader.fragmentShader =
      'uniform float clock, dusk;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', body)
  }
  return water
}

const veilShader = [
  'vec2 uvw = vMapUv;',
  'float fall = uvw.y;',
  'float edge = abs(2.*uvw.x-1.);',
  'float shift = texture2D(map, vec2(uvw.x*.8,fall*.27-clock*.12)).r - .5;',
  'float u = uvw.x + shift*.034 + sin(fall*9. + clock*2.)*.003;',
  'float v = fall - clock*.72;',
  'vec3 front = texture2D(map,vec2(u*1.34,v*.27)).rgb;',
  'vec3 back = texture2D(map,vec2(u*2.2 + .3,v*.54-clock*.08)).rgb;',
  'float wisps = smoothstep(.34,.72,front.r*.7+back.g*.3);',
  'float foam = smoothstep(.89,1.03,fall + shift*.18);',
  'float veil = 1.-smoothstep(.80,1.,edge + (front.g-.5)*.26);',
  'vec3 color = mix(vec3(.023,.2,.29),vec3(.36,1.07,1.26),wisps);',
  'color += vec3(.56,.83,.91)*foam + .22*pow(back.b,3.);',
  'diffuseColor = vec4(color*(1.-.32*dusk),veil*(.26+.66*wisps+.28*foam));',
].join('\n')

const poolShader = [
  'vec2 p = vMapUv - .5;',
  'vec3 a = texture2D(map, p*1.42 + clock*vec2(.011,.017)).rgb;',
  'vec3 b = texture2D(map, p*vec2(.84,1.32)+clock*vec2(-.016,.013)+.019*a.rg).rgb;',
  'float bank = length(p)*2. + .13*(b.r-.5);',
  'float dist = length(p-vec2(0.,.26));',
  'float wave = .5+.5*sin(dist*170.-clock*4. + b.r*7. + a.b*4.);',
  'float caustic = 1.-smoothstep(.0,.08,abs(a.r+b.r-1.));',
  'float foam = smoothstep(.92,1.04,bank);',
  'vec3 sea = mix(vec3(.004,.045,.073),vec3(.013,.18,.156),bank);',
  'sea += vec3(.018,.074,.084)*(caustic+.46*wave);',
  'sea += vec3(.036,.11,.17)*exp(-4.*dist)*wave;',
  // Intersect the reflected ray with the curtain. The three sheets and
  // suspended pearl are evaluated analytically, avoiding a second scene pass.
  'vec3 eye = normalize(eyeRay);',
  'vec2 tilt = (a.gb+b.bg-1.)*.115 + .024*sin(p.yx*170.+wave*3.);',
  'vec3 n = normalize(vec3(tilt.x,1.,tilt.y));',
  'vec3 ray = reflect(eye,n);',
  'float fresnel = pow(1.-clamp(-dot(eye,n),0.,1.),3.);',
  'vec3 env = mix(vec3(.006,.025,.033),vec3(.24,.4,.64),smoothstep(.08,.77,ray.y));',
  'vec3 local = vec3(p.x*27.2,0.,-p.y*18.5-1.4);',
  'float k = (local.z+6.35)/max(-ray.z,.01);',
  'vec2 hit = local.xy+ray.xy*k;',
  'float curtain = 1.-smoothstep(3.2,4.5,abs(hit.x));',
  'curtain += (1.-smoothstep(1.3,2.1,abs(abs(hit.x)-8.9)))*(1.-smoothstep(4.3,5.2,hit.y));',
  'curtain *= step(.0,k)*step(.0,ray.y)*step(.0,-ray.z)*(1.-smoothstep(7.,8.2,hit.y));',
  'env += vec3(.36,.7,.88)*curtain*(.33+a.g);',
  'float pearl = max(0.,dot(ray,normalize(vec3(0.,12.3,-12.6)-local)));',
  'env += vec3(.89,1.6,1.7)*pow(pearl,190.);',
  'sea=mix(sea,env,.08+.67*fresnel)+vec3(.1,.26,.24)*foam;',
  'diffuseColor = vec4(sea*(1.-.34*dusk),1.);',
].join('\n')

// Width, height and impact point. The horizontal velocity stays constant
// while vertical speed increases with gravity.
const falls = [
  [0, -6.35, 7.6, 8.18, 1.75],
  [-8.6, -3.4, 3.23, 5.18, 1.64],
  [9.2, -3.3, 2.6, 4.45, 1.84],
]
function cascades(material) {
  const xyz = [],
    uv = [],
    index = []
  const n = 14
  for (const [x, z, w, h, run] of falls) {
    const first = xyz.length / 3
    for (let row = 0; row <= n; row++)
      for (let col = 0; col <= n; col++) {
        const u = col / n,
          f = row / n
        const spread = Math.sin(col * 2.38) * 0.13 + 0.2 * Math.cos(col * 0.8)
        const bend = Math.sin(col * 1.8) * 0.2
        xyz.push(
          x + w * (u - 0.5) * (1 + 0.12 * f),
          h - (h + 0.1) * f * f,
          z - run * (1 - f) + spread + f * bend,
        )
        uv.push(u, f)
        const k = first + row * (n + 1) + col
        if (col < n && row < n) index.push(k, k + 1, k + n + 1, k + n + 1, k + 1, k + n + 2)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  const sheets = new T.Mesh(g, material)
  sheets.renderOrder = 2
  return sheets
}

export function watercourse(group, texture, low, time, dusk, flow) {
  const water = surface(flow, time, dusk, poolShader)
  const sheet = surface(flow, time, dusk, veilShader, true)
  group.add(cascades(sheet))
  for (const [x, y, z, w, d] of [
    [0, 0.066, -1.4, 13.6, 9.25],
    [0, 8.17, -12.23, 4.16, 4.7],
  ]) {
    const ring = new T.CircleGeometry(1, 80)
    const p = ring.attributes.position
    for (let i = 1; i < p.count; i++) {
      const a = (i * 2 * Math.PI) / 80
      const r = 1 + 0.036 * Math.cos(7 * a) + 0.027 * Math.sin(13 * a)
      p.setXY(i, p.getX(i) * r, p.getY(i) * r)
    }
    const pond = new T.Mesh(ring, water)
    pond.rotation.x = -Math.PI / 2
    pond.position.set(x, y, z)
    pond.scale.set(w, d, 1)
    group.add(pond)
  }
  // A narrow apron joins the circular well to its straight spillway.
  const lip = new T.Mesh(new T.PlaneGeometry(7.5, 2.19), water)
  lip.rotation.x = -Math.PI / 2
  lip.position.set(0, 8.149, -9.06)
  group.add(lip)

  const rand = prng(820)
  // Separate the slow mist and the brighter arcs of individual drops.
  const clouds = [true, false].map((mist) => {
    const count = mist ? 42 : low ? 132 : 310
    const seeds = []
    for (let i = 0; i < count; i++) {
      const [x, z, w] = falls[i % 2 ? 0 : i % 3]
      seeds.push([x + w * (rand() - 0.5), z + 0.63 * (rand() - 0.5), rand() * 0.79, rand()])
    }
    const geo = new T.BufferGeometry()
    const p = new T.Float32BufferAttribute(new Float32Array(3 * count), 3)
    geo.setAttribute('position', p)
    geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1, -5), 14)
    const material = new T.PointsMaterial({
      size: mist ? 3.6 : 0.205,
      map: texture,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: mist ? 0.12 : 0.74,
      color: mist ? 0x7ad8ff : 0xbcf8ff,
    })
    const spray = new T.Points(geo, material)
    spray.renderOrder = 3
    group.add(spray)
    return (t) => {
      for (let i = 0; i < count; i++) {
        const [x, z, r, phase] = seeds[i]
        const f = (phase + t * (mist ? 0.26 : 1.3)) % 1
        const h = mist ? 0.24 + 0.68 * Math.sin(Math.PI * f) : 0.08 + f * (1 - f) * 4 * (r + 0.19)
        p.setXYZ(i, x + 0.25 * Math.cos(i + t), h, z + f * (r + 0.35))
      }
      p.needsUpdate = true
    }
  })
  return (t) => clouds.forEach((fn) => fn(t))
}
