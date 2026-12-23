import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { sin, cos, PI } = Math
const tau = 2 * PI
const V = (x, y, z) => new T.Vector3(x, y, z)

// A small repeating noise tile feeds both the water curtains and their
// reflections. The same flowing bands break into foam near the plunge.
function rippleMap() {
  const rand = prng(820)
  const data = new Uint8Array(128 * 128)
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(rand() * 256)
  const map = new T.DataTexture(data, 128, 128, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}
const flow = `
  #include <fog_pars_fragment>
  varying vec2 coord;
  varying vec3 point;
  uniform float tide;
  uniform float dawn;
  uniform sampler2D waves;
  uniform vec3 eye;
  float grain(vec2 uv) {return texture2D(waves,uv).r;}
`

// Project the falls and moon onto the pool without a second scene render.
function water(uniforms, basin) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...uniforms },
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec2 coord;
      varying vec3 point;
      void main(){
        point=position;
        coord=uv;
        vec4 mvPosition=modelViewMatrix*vec4(point,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:
      flow +
      (basin
        ? `
      void main(){
        vec2 local=point.xz;
        vec2 uv=local*vec2(.016,.085);
        float a=grain(uv+vec2(.015,.027)*tide);
        float b=grain(uv.yx*vec2(2.,.75)-vec2(.055,.014)*tide);
        float ripple=(a+b-1.)*.26;
        vec3 view=normalize(eye-point);
        vec2 mirror=vec2(local.x,0.)+vec2(-view.x,view.y)*((local.y+14.)/max(.01,view.z));
        mirror+=vec2(ripple*2.,(a-b)*1.6);
        float h=abs(mirror.x);
        float falls=(1.-smoothstep(3.,3.4,h))*(1.-smoothstep(4.,5.,mirror.y))
                  + (1.-smoothstep(1.45,2.18,abs(h-9.5)))*(1.-smoothstep(8.,11.,mirror.y));
        vec3 cold=mix(vec3(.006,.048,.075),vec3(.008,.22,.245),clamp(.62+.38*a+ripple,0.,1.));
        float edge=smoothstep(.71,1.,length(coord*2.-1.));
        cold*=1.-edge*.76;
        vec3 sky=vec3(.052,.15,.31)+falls*vec3(.14,.35,.45);
        sky+=vec3(.32,.77,1.)*(1.+dawn)*exp(-.26*length(mirror-vec2(0.,11.)));
        float glint=pow(max(0.,a*b),5.);
        vec3 color=mix(cold,sky,.16+.65*pow(1.-abs(view.y),3.));
        color*=.56+.44*smoothstep(.5,1.83,abs(local.x)+max(0.,-local.y-6.));
        float d=length(vec2(max(0.,abs(local.x)-2.6),local.y+10.7));
        d=min(d,length(vec2(max(0.,abs(abs(local.x)-9.5)-1.1),local.y+13.6)));
        float rings=.5+.5*cos(8.*d-4.*tide+3.*a);
        color+=vec3(.35,.93,.92)*exp(-d*.62)*(.33+rings*.44+1.55*glint);
        color+=vec3(.18,.9,.78)*(.24+dawn*.58)*glint;
        // Reflected lantern streaks stretch toward the observer, broken
        // into glints by the same capillary waves as the moon's reflection.
        vec2 q=vec2(abs(local.x),local.y);
        vec2 l=q.y>-.85?vec2(5.94,2.52):q.y> -6.?vec2(5.17,-4.43):vec2(3.76,-11.25);
        if(q.x>9.)l=vec2(12.74,-8.11);
        float near=length(l-q);
        vec2 reflected=local+(local.y-l.y)/max(view.z,.04)*vec2(-view.x,view.y);
        float lamp=abs(abs(reflected.x+ripple)-l.x)+.23*abs(reflected.y-l.y-1.9);
        color*=.43+.57*smoothstep(.2,1.38,near);
        color+=vec3(.94,.37,.088)*(exp(-lamp*4.1)*a+exp(-near*1.8)*.16);
        gl_FragColor=vec4(color,1.);
    `
        : `
      void main(){
        float row=1.-coord.y;
        vec2 pos=vec2(point.x*.075,row*.18-.19*tide);
        float n=grain(pos*vec2(.68,.28));
        float s=grain(pos*vec2(2.28,.65)+vec2(.003*n,-.13*tide));
        float w=grain(pos*vec2(.32,.21)+vec2(.21,-.09*tide));
        float side=abs(coord.x*2.-1.);
        if(side>.93+.12*(n+w-.7)) discard;
        float strands=n*.55+s*.19+w*.26;
        float foam=smoothstep(.65,.94,row+strands*.16)+.49*(1.-smoothstep(.03,.25,row));
        vec3 color=mix(vec3(.025,.135,.255),vec3(.43,.83,.98),strands*strands*1.45);
        color+=vec3(.5,.88,.99)*(foam*.43+smoothstep(.65,.96,strands)*.47);
        color+=vec3(.09,.65,.44)*dawn*(.2+.8*n)*(.65+.35*sin(8.*row-5.*tide));
        gl_FragColor=vec4(color,1.);
    `) +
      `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  })
}

// Each patch follows a parabolic trajectory, with independently scalloped
// lips. The longitudinal UV follows flight time rather than vertical height.
function cascade(low, w, h, reach, seed) {
  const cols = low ? 10 : 20,
    rows = low ? 8 : 14
  const shape = new T.PlaneGeometry(w, h, cols, rows)
  const p = shape.attributes.position
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - 0.5,
        k = j * (cols + 1) + i
      const wobble = 0.073 * sin(u * 37 + seed) + 0.035 * cos(64 * u + 3.5 * t)
      p.setXYZ(
        k,
        w * u * (0.945 + 0.16 * t * t) + 0.035 * sin(t * 8 + seed),
        -h * t * t,
        reach * t + wobble + 0.12 * sin(7 * u + seed) * t,
      )
    }
  }
  shape.computeVertexNormals()
  return shape
}

// Single particle batch. Spray follows a short ballistic arc; the awakened
// fountain sends two long counter-rotating streams toward the moon.
function droplets(low, uniforms) {
  const rand = prng(125)
  const points = [],
    seeds = []
  const jets = [
    [0, -10.74, 5.8, 0.1],
    [-9.5, -13.64, 3.65, 0.1],
    [9.5, -13.64, 3.65, 0.1],
    [0, -14.9, 4.9, 4.48],
  ]
  for (const [x, z, width, y] of jets) {
    for (let i = 0; i < (low ? 58 : 122); i++) {
      points.push(x + (rand() - 0.5) * width, y, z)
      seeds.push(rand(), rand(), rand(), 0)
    }
  }
  for (let i = 0; i < (low ? 210 : 422); i++) {
    points.push(0, 0, -9)
    seeds.push(rand(), rand(), rand(), 1 + (i % 2))
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  shape.boundingSphere = new T.Sphere(V(0, 8, -11), 22)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
    attribute vec4 seed;
    uniform float tide;
    uniform float dawn;
    varying vec4 glow;
    void main(){
      vec3 p=position;
      if(seed.w<.5){
        float t=fract(tide*(.52+.59*seed.y)+seed.x);
        p+=vec3((seed.z-.5)*2.5*t,t*(1.-t)*(1.4+4.9*seed.z),t*(1.1+seed.y));
        glow=vec4(.56,.8,.93,.31*(1.-t));
        gl_PointSize=2.+10.*seed.y;
      }else{
        float t=fract(tide*.235+seed.x);
        float side=seed.w>1.5?1.:-1.;
        float a=t*6.28+tide*.4*side;
        float r=5.6*(1.-t)+.29;
        p+=vec3(side*r*(.71+.31*cos(a)),13.6*t,-6.9*t+sin(a)*r*.34);
        p+=vec3(seed.y-.5,seed.z-.5,0.)*(1.3-t);
        glow=vec4(.23,.91,.79,dawn*sin(t*3.14));
        gl_PointSize=(2.+6.*seed.y)*dawn;
      }
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(gl_PointSize*16./max(.1,gl_Position.w),1.,28.);
    }`,
    fragmentShader: `
      varying vec4 glow;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float a=max(0.,1.-dot(v,v));
        gl_FragColor=vec4(glow.rgb,glow.a*a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Points(shape, material)
  mesh.name = 'Silver spray'
  return mesh
}

// Faceted, tapering basalt. Staggered ledges catch the low sun while the
// sloping top keeps a smooth silhouette even at the distant quality level.
function basalt(rand) {
  const sides = 7,
    shape = new T.CylinderGeometry(1, 1, 1, sides, 4, true)
  const p = shape.attributes.position
  const radii = [0.68, 0.87, 0.9, 1.03, 1.12]
  const tipX = rand() * 0.22 - 0.11,
    tipZ = rand() * 0.22 - 0.11
  for (let j = 0; j <= 4; j++) {
    for (let i = 0; i <= sides; i++) {
      const k = i + j * (sides + 1),
        a = (i * tau) / sides
      const r = radii[j] * (0.98 + 0.065 * sin(3 * a + j * 0.12))
      const height = [0.5, 0.44, 0.18, -0.27, -0.5][j] + (1 - j * 0.25) * 0.056 * sin(a)
      p.setXYZ(k, r * sin(a) + height * tipX, height, r * cos(a) + height * tipZ)
    }
  }
  const flat = shape.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}

export function silverBasin(site, low, texture) {
  const group = new T.Group()
  group.name = site.en || 'Silver Basin'
  group.position.set(site.x, site.y, site.z)
  const solids = [],
    lintels = []
  const solid = (x, z, r, h, bottom) =>
    solids.push({
      x: x + site.x,
      z: z + site.z,
      r,
      top: h + site.y,
      bottom: bottom == null ? undefined : site.y + bottom,
    })
  const rand = prng(485)
  // Decoration density must not change positions of solid shoreline rocks.
  const leafRand = prng(948)
  const uniforms = {
    tide: { value: 0 },
    dawn: { value: 0 },
    waves: { value: rippleMap() },
    eye: { value: V(0, 1, 8) },
  }
  const waterParts = [],
    stone = [],
    trim = [],
    plants = [],
    light = []
  const unit = new T.Object3D()
  function part(list, g, c, x, y, z, w = 1, h = w, d = w, yaw = 0, roll = 0) {
    unit.position.set(x, y, z)
    unit.scale.set(w, h, d)
    unit.rotation.set(0, yaw, roll, 'YXZ')
    unit.updateMatrix()
    list.push({ g, color: new T.Color(c), matrix: unit.matrix.clone() })
  }
  const block = new T.BoxGeometry()
  const rock = new T.DodecahedronGeometry(1)
  const bloom = low ? new T.OctahedronGeometry(1) : new T.IcosahedronGeometry(1)
  const cliff = basalt(prng(944))
  const chip = new T.OctahedronGeometry(1)
  const disk = new T.CylinderGeometry(0.92, 1, 1, low ? 7 : 10)
  const wire = new T.TorusGeometry(1, 0.028, 5, low ? 28 : 44)
  const gold = 0xb2884b,
    night = 0x27344a,
    ivory = 0xc6b994,
    sea = 0x598686
  const lantern = 0xffbf59
  const roof = new T.ConeGeometry(1, 1, 8)
  const tint = [0x475368, 0x34475a, 0x506475, 0x455570]
  const rear = -18.3
  // A single walk-through aqueduct with recessed keystones and a copper coping.
  for (const x of [-14, -5, 5, 14]) {
    part(stone, block, night, x, 5, rear, 1.97, 10.32, 2.45)
    solid(x, rear, 1.37, 11.7)
    for (let k = 0; k < 11; k++) {
      part(stone, block, tint[k % 4], x, k * 0.88 + 0.42, rear, 2.05, 0.85, 2.52)
    }
    for (const y of [0.36, 1.2, 5.4, 9.7, 11.04]) {
      part(stone, block, sea, x, y, rear, 2.58, 0.36, 2.91)
      part(trim, block, gold, x, y + 0.19, rear, 2.64, 0.066, 2.99)
    }
    part(trim, block, gold, x, 3.46, -17, 0.066, 3.6, 0.1)
    part(stone, roof, night, x, 12.76, rear, 1.57, 3, 1.57)
    part(trim, chip, gold, x, 14.24, rear, 0.15, 0.65, 0.15)
    solid(x, rear, 0.72, 14.4, 11.45)
  }
  for (const x of [-9.5, 0, 9.5]) {
    const radius = x === 0 ? 4.12 : 3.6
    for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5) * PI) / 15
      const len = radius + 0.48
      const u = x + cos(a) * len,
        y = 5.48 + sin(a) * len
      part(stone, block, tint[i % 4], u, y, rear, len * 0.218, 1.18, 2.3, 0, a - PI / 2)
      part(
        trim,
        block,
        ivory,
        x + cos(a) * (radius + 0.05),
        5.48 + sin(a) * (radius + 0.05),
        -17.08,
        radius * 0.216,
        0.16,
        0.27,
        0,
        a - PI / 2,
      )
      solid(u, rear, 0.71, y + 0.62, y - 0.62)
    }
  }
  for (const [y, w, h, d, c] of [
    [10.24, 30, 1.38, 2.29, night],
    [10.91, 31, 0.35, 2.94, sea],
    [11.2, 31, 0.25, 3.14, ivory],
  ]) {
    part(stone, block, c, 0, y, rear, w, h, d)
  }
  lintels.push({
    x: site.x,
    z: site.z + rear,
    bottom: site.y + 9.55,
    top: site.y + 11.36,
    w: 31,
    d: 2.93,
  })
  for (let j = -15; j <= 15; j++) {
    part(trim, block, gold, j, 10.35, -17.06, 0.083, 1, 0.15)
    part(trim, chip, gold, j + 0.5, 10.29, -17.02, 0.23, 0.36, 0.1)
  }
  // First fall settles on an elevated terrace before it spills into the pool.
  part(stone, block, night, 0, 2.05, -14.9, 9.6, 4.28, 4.79)
  lintels.push({
    x: site.x,
    z: site.z - 14.9,
    bottom: site.y - 0.2,
    top: site.y + 4.41,
    w: 9.6,
    d: 4.79,
  })
  for (const y of [0.5, 3.8, 4.21]) part(stone, block, sea, 0, y, -14.9, 10.36, 0.28, 5.43)
  part(stone, block, 0x68dfdc, 0, 4.4, -14.9, 9.36, 0.12, 5.62)
  // Carved cheeks of the spillway frame the lower fall from both banks.
  for (const s of [-1, 1]) {
    part(stone, block, sea, s * 4.18, 4.47, -14.86, 1.92, 0.31, 5.74)
    for (let j = 0; j < 5; j++)
      part(trim, block, gold, s * 4.17, 0.68 + j * 0.748, -12.42, 1.1, 0.077, 0.16)
    part(trim, chip, ivory, s * 4.17, 2.3, -12.35, 0.39, 0.88, 0.22)
    part(trim, chip, night, s * 4.17, 2.3, -12.26, 0.28, 0.56, 0.22)
  }
  part(waterParts, cascade(low, 4.7, 7.1, 1.86, 0), 0xffffff, 0, 11.38, -16.79)
  part(waterParts, cascade(low, 6.2, 4.65, 1.35, 1), 0xffffff, 0, 4.46, -12.14)
  for (const s of [-1, 1]) {
    part(waterParts, cascade(low, 3.6, 11.54, 3.1, s), 0xffffff, 9.5 * s, 11.36, -16.78)
  }
  // A lapis dial and twin engraved rings frame the suspended moon.
  for (const r of [2.35, 2.62, 2.85]) {
    part(stone, wire, r === 2.62 ? ivory : gold, 0, 14, -18, r, r, r)
  }
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * tau
    part(
      trim,
      chip,
      k % 4 ? ivory : gold,
      cos(a) * 2.63,
      14 + sin(a) * 2.63,
      -18,
      0.097,
      k % 4 ? 0.21 : 0.64,
      0.15,
      0,
      a - PI / 2,
    )
  }
  part(trim, block, gold, 0, 11.41, -18, 1.24, 0.42, 1.04)
  // A marbled surface under the glass pearl. Sample the same random field as
  // the spray to avoid a dedicated moon texture or CPU texture animation.
  const pearl = new T.MeshBasicMaterial({ color: 0xa4e7ef })
  pearl.onBeforeCompile = (shader) => {
    shader.uniforms.waves = uniforms.waves
    shader.vertexShader =
      'varying vec3 pearl;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n pearl=position;',
      )
    shader.fragmentShader =
      'uniform sampler2D waves;varying vec3 pearl;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 uvp=pearl.xy+pearl.z*vec2(.37,.61);
      float n=.64*texture2D(waves,uvp*.022).r+.36*texture2D(waves,uvp*.095).r;
      diffuseColor.rgb*=vec3(.68,.85,.94)*(.36+smoothstep(.12,.72,n));
      diffuseColor.rgb+=vec3(.17,.32,.39)*smoothstep(1.24,1.63,length(pearl.xy));
    `,
      )
  }
  const moon = new T.Mesh(new T.SphereGeometry(1.63, low ? 16 : 28, low ? 12 : 18), pearl)
  moon.name = 'Pearl of the basin'
  moon.position.set(0, 14, -18)
  group.add(moon)
  solid(0, -18, 1.61, 15.65, 12.35)
  // The perimeter breaks into shale outcrops and narrow hanging gardens.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const x = s * (12.9 + rand() * 6.4),
        z = -22 + j * 0.94
      const r = 1.2 + rand() * 2.2,
        h = (1.45 - j * 0.077) * (3 + rand() * 7)
      part(stone, cliff, tint[j % 4], x, h * 0.41, z, r, h * 1.13, r, j)
      part(stone, rock, 0x30534d, x, h * 0.965, z, r * 0.9, h * 0.125, r * 0.89)
      for (let k = 0; k < 5; k++) {
        const a = k * 1.37
        part(
          plants,
          bloom,
          k % 2 ? 0x50827a : 0x417565,
          x + cos(a) * r * 0.64,
          h * (0.91 + 0.04 * cos(a - j)),
          z + sin(a) * r * 0.65,
          r * 0.48,
          r * 0.43,
          r * 0.36,
        )
      }
      solid(x, z, r * 0.83, h * 0.97)
    }
    for (let j = 0; j < 23; j++) {
      const angle = -0.73 + (1.98 * j) / 22
      const x = s * 15.6 * cos(angle),
        z = -7 + 12.34 * sin(angle)
      const r = 0.47 + 0.7 * rand()
      part(stone, rock, tint[j % 4], x, 0, z, r * 1.52, r * 0.74, r, rand() * PI, rand() * 0.35)
      if (r > 0.79) solid(x, z, r * 0.88, r * 0.69)
      for (let k = 0; k < (low ? 3 : 7); k++) {
        const a = leafRand() * tau
        part(
          plants,
          chip,
          k % 2 ? 0x567f68 : 0x6ba275,
          x + 0.96 * cos(a),
          0.35,
          z + 0.95 * sin(a),
          0.09,
          0.42 + leafRand() * 0.55,
          0.16,
          a,
          -0.48,
        )
      }
    }
    for (const x of [4.78, 13.93]) {
      for (let j = 0; j < (low ? 10 : 18); j++) {
        const a = (leafRand() - 0.5) * 4.56
        const u = s * x + a,
          v = -16.43 + leafRand() * 0.4
        const h = (0.81 + leafRand() * 3.45) * (1 - 0.18 * Math.abs(a))
        part(
          plants,
          bloom,
          0x375949,
          u,
          11.48 + 0.17 * sin(1.4 * j + u),
          v,
          0.7,
          0.43 + 0.17 * cos(j),
          0.72,
          j * 0.91,
        )
        for (let k = 0; k < 6; k++) {
          const r = (1 - k / 8) * 0.365
          part(
            plants,
            bloom,
            [0x5a6376, 0x736d9e, 0x997cb2, 0xb091cf, 0xb9a3db, 0xdcbce8][k],
            u + 0.086 * sin(k + j),
            11.22 - h * k * 0.18,
            v,
            r,
            h * 0.14,
            r,
            0.7 * k,
            0.14,
          )
        }
      }
    }
  }
  // A dry route through the middle. These shallow pavers stay below ankle height.
  for (let j = 0; j < 13; j++) {
    const x = 0.16 * sin(j),
      z = 12 - j * 1.47
    part(stone, disk, tint[j % 4], x, 0.019, z, 1.47, 0.245, 1.03, j * 0.37)
    if (j % 3 === 0) part(trim, block, gold, x, 0.15, z, 0.32, 0.016, 0.32, 0.785)
  }
  for (const s of [-1, 1]) {
    for (const [x, z, h] of [
      [4.51, 8, 2],
      [5.94, 2.52, 1.41],
      [5.17, -4.43, 1.7],
      [12.74, -8.11, 2.8],
      [3.76, -11.25, 2.3],
    ]) {
      solid(x * s, z, 0.54, h + 1.56)
      for (const [r, y, t, c] of [
        [0.7, 0.16, 0.36, sea],
        [0.45, h / 2, h, night],
        [0.6, h, 0.26, ivory],
        [0.52, h + 0.11, 0.08, gold],
        [0.53, h + 0.96, 0.1, gold],
      ]) {
        part(trim, disk, c, s * x, y, z, r, t, r)
      }
      part(trim, disk, sea, s * x, 0.62 * h, z, 0.38, h * 0.48, 0.38)
      for (const level of [0.36 * h, 0.87 * h, h + 0.27, h + 0.816])
        part(trim, disk, gold, s * x, level, z, 0.432, 0.045, 0.432)
      part(trim, chip, ivory, s * x, h * 0.625, z + 0.39, 0.11, 0.295, 0.047)
      part(light, disk, lantern, s * x, h + 0.54, z, 0.351, 0.78, 0.351)
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5
        part(
          trim,
          block,
          night,
          s * x + 0.384 * cos(a),
          h + 0.59,
          z + 0.384 * sin(a),
          0.06,
          0.81,
          0.065,
          a,
        )
      }
      part(trim, roof, night, s * x, h + 1.22, z, 0.77, 0.49, 0.77)
      part(trim, chip, gold, s * x, h + 1.47, z, 0.093, 0.239, 0.093)
    }
    for (let j = 0; j < 16; j++) {
      const x = s * (3.33 + rand() * 7.2),
        z = -5 + rand() * 6.8
      part(plants, disk, 0x387b6f, x, 0.104, z, 0.38, 0.035, 0.28, rand() * tau)
      if (j % 3 === 0) {
        for (let k = 0; k < 7; k++) {
          const a = (k * tau) / 7
          part(
            plants,
            chip,
            k % 2 ? 0xd9b7db : 0xefe0dc,
            x + 0.14 * cos(a),
            0.22,
            z + 0.14 * sin(a),
            0.073,
            0.17,
            0.105,
            -a,
            -0.88,
          )
        }
        part(light, chip, lantern, x, 0.26, z, 0.062)
      }
    }
  }
  function batch(name, parts, material, uv = false) {
    const mesh = new T.Mesh(assembleStatic(parts, uv), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  const rockFinish = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.87,
    map: texture ?? null,
  })
  rockFinish.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #ifdef USE_MAP
        vec3 grain=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=.36+1.3*grain.r;
      #endif
    `,
    )
  }
  batch('Moon aqueduct', stone, rockFinish, !!texture)
  const metal = batch(
    'Lanterns and inlay',
    trim,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.28 }),
  )
  const vines = batch('Wisteria', plants, new T.MeshLambertMaterial({ vertexColors: true }))
  const lamps = batch(
    'Amber panes',
    light,
    new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(3, 2.75, 2.36) }),
  )
  batch('Cascades', waterParts, water(uniforms, false), true)
  const pool = new T.Mesh(
    new T.CircleGeometry(1, low ? 48 : 72)
      .rotateX(-PI / 2)
      .scale(15.8, 1, 12.35)
      .translate(0, 0.076, -7),
    water(uniforms, true),
  )
  pool.name = 'Mirror pool'
  const spray = droplets(low, uniforms)
  group.add(pool, spray)
  let prev,
    lightUp = 0
  function update(time, eye, awakened = false) {
    const distance = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = distance < (group.visible ? 340 : 314) ** 2
    if (!group.visible) {
      prev = undefined
      return
    }
    vines.visible = distance < (low ? 76 : 120) ** 2
    spray.visible = distance < 96 ** 2
    metal.visible = lamps.visible = distance < 165 ** 2
    pool.visible = distance < 204 ** 2
    const dt = prev === undefined ? 1 : Math.max(0, time - prev)
    prev = time
    lightUp += T.MathUtils.clamp(Number(awakened) - lightUp, -dt, dt)
    uniforms.tide.value = time
    uniforms.dawn.value = lightUp
    uniforms.eye.value.set(eye.x - site.x, (eye.y ?? site.y + 1.65) - site.y, eye.z - site.z)
    moon.material.color.setRGB(0.44 + lightUp * 1.9, 0.87 + lightUp * 1.4, 1.18 + lightUp * 1.9)
  }
  return { group, solids, lintels, update }
}
