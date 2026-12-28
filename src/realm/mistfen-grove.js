import * as T from 'three'
import { prng } from './valley.js'

const { sin, cos, PI } = Math,
  tau = 2 * PI

// Each fan is a hanging spray of leaflets. Trace the stems and alternating
// tapered leaves once, then bend the entire fan around its branch in 3D.
function fronds(low) {
  if (typeof document === 'undefined') return null
  const rand = prng(2146)
  const c = document.createElement('canvas')
  c.width = low ? 192 : 384
  c.height = low ? 384 : 768
  const g = c.getContext('2d')
  g.scale(c.width / 384, c.height / 768)
  g.lineCap = 'round'
  for (let i = 0; i < 14; i++) {
    const w = (i - 6.5) / 7
    const length = (1 - 0.24 * Math.abs(w)) * (540 + 226 * rand())
    const droop = rand() * PI
    const x = (t) => 192 + w * (21 + 141 * (1 - Math.exp(-t * 6))) + 12 * sin(t * 7 + droop)
    g.strokeStyle = '#99bb98'
    g.lineWidth = 2.7
    g.beginPath()
    g.moveTo(x(0), 0)
    for (let j = 1; j <= 18; j++) g.lineTo(x(j / 18), (length * j) / 18)
    g.stroke()
    for (let j = 0; j < 53; j++) {
      const t = j / 54,
        dir = j % 2 ? -1 : 1
      const span = dir * (8 + rand() * 22),
        h = 15 + rand() * 29
      const v = 95 + Math.floor(rand() * 144)
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      g.beginPath()
      g.moveTo(x(t), length * t)
      g.quadraticCurveTo(x(t) + span, length * t + 4, x(t) + span, length * t + h)
      g.quadraticCurveTo(x(t) + span * 0.33, length * t + h * 0.6, x(t), length * t)
      g.fill()
    }
  }
  return new T.CanvasTexture(c)
}

export function willow(low, kit, clock, dusk, song) {
  const { shell, carving, buds, branch, put, block, post, line, crystal } = kit
  const rand = prng(723)
  const bark = 0x553741
  const points = [],
    uv = [],
    colors = [],
    indices = []
  function fan(x, y, z, angle, width, h, tint, reach) {
    const u = cos(angle),
      v = sin(angle)
    const base = points.length / 3
    const steps = low ? 4 : 6
    const c = new T.Color(tint)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const radius = reach * (1 - Math.exp(-t * 6)) + 0.23 * sin(t * PI * 1.65)
      const height = y - h * t + 1.18 * sin(t * PI) ** 0.75
      const k = 0.53 + 0.53 * sin(t * PI) + t * 0.24
      for (const s of [-1, 1]) {
        const w = width * (0.29 + 0.71 * Math.min(1, t * 5))
        points.push(
          x + radius * u - s * w * v * 0.5,
          height + s * 0.33 * sin(angle + t * 2),
          z + radius * v + s * w * u * 0.5,
        )
        uv.push((s + 1) * 0.5, 1 - t)
        colors.push(k * c.r, k * c.g, k * c.b)
      }
      if (!j) continue
      const b = base + 2 * j
      indices.push(b - 2, b - 1, b, b, b - 1, b + 1)
    }
  }
  const spine = [
    [-10.6, -0.61, -4],
    [-11.2, 2.33, -3.7],
    [-10.45, 4.34, -4.18],
    [-8.46, 6.64, -4.6],
    [-8, 8.54, -4.46],
    [-6.57, 10.24, -5.21],
    [-3.67, 11.29, -5.48],
    [-0.86, 13.6, -4.6],
    [2.82, 14.27, -5.12],
  ]
  branch(shell, bark, spine, [2.66, 1.71, 1.74, 1.39, 1.25, 1, 0.82, 0.61, 0.14], low ? 9 : 14)
  post(-10.8, -4, 1.92, 5.72)
  for (let i = 3; i < spine.length; i++) {
    const [x, y, z] = spine[i]
    block(x, z, 2.75, 2.15, y - 1.11, y + 1.1)
  }
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10
    const path = spine.slice(0, 6).map(([x, y, z], i) => {
      const r = 2 - i * 0.197
      return [x + r * cos(a + i * 0.32), y, z + r * sin(a + i * 0.32)]
    })
    path.unshift(
      [-10.6 + 5.1 * cos(a), -0.28, -4 + 4.7 * sin(a)],
      [-10.6 + 3.7 * cos(a), 0.49, -4 + 3.6 * sin(a)],
    )
    path[2][1] = 1.52
    branch(
      carving,
      j % 2 ? 0x764533 : 0x855340,
      path,
      [0.16, 0.39, 0.56, 0.49, 0.41, 0.33, 0.21, 0.023],
      5,
    )
  }
  const branches = [
    [3, [-13.58, 8.18, -2.2], [-17.65, 9.92, 0.68]],
    [4, [-13.72, 11.81, -4.74], [-15.41, 13.24, -6.38]],
    [4, [-11.12, 9.86, 0.97], [-10.94, 10.48, 5.65]],
    [5, [-8.81, 13.79, -6.22], [-11.42, 15.28, -4.16]],
    [5, [-4.15, 13.35, -9.4], [-5.55, 14.46, -13.36]],
    [6, [-4.36, 12.53, -1.58], [-4.74, 12.32, 3.11]],
    [6, [-3.04, 15.63, -5.85], [-4.98, 17.42, -3.61]],
    [7, [4.02, 14.23, -1.58], [6.72, 12.38, 1.14]],
    [7, [2.87, 16.14, -5.34], [3.79, 16.6, -7.8]],
    [7, [5.13, 14, -6.72], [9.85, 11.21, -4.2]],
    [8, [7.51, 14.72, -7.44], [10.85, 13.95, -8.63]],
    [8, [5.41, 14.84, -4.87], [8.14, 14.85, -2.9]],
  ]
  for (const [k, [index, mid, end]] of branches.entries()) {
    const start = spine[index]
    const joint = [mid[0] * 0.56 + start[0] * 0.44, mid[1] - 0.41, mid[2] * 0.63 + start[2] * 0.37]
    branch(shell, bark, [start, joint, mid, end], [0.62, 0.45, 0.32, 0.075], 6)
    const tint = [0x267c70, 0x379b84, 0x439684, 0x146e67, 0x4faf86, 0x287e70][k % 6]
    for (let j = 0; j < 7; j++) {
      const angle = j * 2.391 + k
      const [x, y, z] = j < 4 ? end : mid
      const length = (j < 4 ? 1.43 : 1.87) + rand()
      const tip = [x + length * cos(angle), y + 0.48 + 0.8 * rand(), z + length * sin(angle)]
      branch(
        shell,
        bark,
        [[x, y, z], [(x + tip[0]) * 0.5, y + 0.81, (z + tip[2]) * 0.5], tip],
        [0.148, 0.105, 0.02],
        low ? 3 : 4,
      )
      const minHeight = Math.abs(tip[0]) < 7 ? 8.2 : 1.59
      const h = Math.min(tip[1] - minHeight, (k % 3 === 0 ? 5.7 : 3.8) + rand() * 3.85)
      fan(...tip, angle, 3.57 + rand(), h, tint, 1.78)
      if (!low || j % 2 === 0) fan(...tip, angle + 1.44, 3.39, h * 0.81, 0x76b88d, 1.64)
      if (j === 1 || j === 4) {
        const down = tip[1] - h * 0.92
        const base = [tip[0], down, tip[2]]
        line(carving, 0x51997c, tip, base, 0.021)
        for (let l = 0; l < 4; l++) {
          const y = down + l * 0.49
          put(
            buds,
            crystal,
            l === 0 ? 0x5dffdf : 0x8ee7c1,
            base[0],
            y,
            base[2],
            0.105 - l * 0.013,
            0.238 - l * 0.036,
            0.105 - l * 0.013,
          )
        }
      }
    }
  }
  // Frame the far bank with two young willows. Their branches share the
  // large tree's leaf atlas and wind pass and leave the deer lanes open.
  for (const side of [-1, 1]) {
    const x = side < 0 ? 26 : 28
    const y = side < 0 ? 5.65 : 6.2
    const tip = [x - 1, y, 4.25 * side]
    branch(
      shell,
      bark,
      [[x, -0.4, 7.55 * side], [x - 0.3, 2.7, 7.15 * side], [x + 0.1, y - 0.97, 6.35 * side], tip],
      [0.47, 0.33, 0.21, 0.036],
      4,
    )
    post(x, 7.55 * side, 0.49, 3.2)
    for (let j = 0; j < 6; j++) {
      const angle = j * 2.4
      fan(...tip, angle, 3.6, 1.58 + rand() * 1.17, j % 2 ? 0x438776 : 0x5fac8a, 2.26)
    }
    for (let j = 0; j < 3; j++) {
      const end = [x - 1.3, y - 2.5 + 0.31 * j, side * (3.76 + 0.37 * j)]
      line(carving, 0x51997c, tip, end, 0.013)
      put(buds, crystal, 0x8ee7c1, ...end, 0.068, 0.174, 0.068)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.5
  const material = new T.MeshBasicMaterial({
    map: fronds(low),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.33,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk, song })
    shader.vertexShader =
      'uniform float clock,dusk,song;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=clock*1.28+position.z*.43+position.x*.33;
      float tip=1.-uv.y;
      transformed.x+=tip*tip*(.17+.18*sin(phase));
      transformed.z+=tip*.15*cos(phase*.8);
      vColor.rgb*=mix(.96,.34,dusk);
      vColor.rgb+=vec3(.015,.57,.47)*tip*tip*(.2+.49*dusk+song*(1.+.49*sin(phase)));
    `,
      )
  }
  const tree = new T.Mesh(g, material)
  tree.name = 'Mistbell · willow'
  return tree
}

export function pool(low, kit, clock, dusk, song, texture) {
  const { put, carving, stone, crystal, post, buds, line } = kit
  const rand = prng(4129)
  // Vary reed density without changing the shoreline colliders across tiers.
  const rocks = prng(1943)
  const shape = (t, r = 1) => {
    const edge = r * (1 + 0.072 * sin(3 * t) - 0.04 * cos(6 * t))
    return [16.08 + 5.35 * edge * cos(t), -1 + 7.74 * edge * sin(t)]
  }
  const disk = new T.CircleGeometry(1, low ? 40 : 72).rotateX(-PI / 2)
  const positions = disk.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const a = Math.atan2(positions.getZ(i), positions.getX(i))
    const [x, z] = shape(a, i === 0 ? 0 : 1)
    positions.setXYZ(i, x, 0.053, z)
  }
  const pad = new T.CircleGeometry(1, low ? 7 : 11, 0.13, 6).rotateX(-PI / 2)
  for (let i = 0; i < 44; i++) {
    const a = (tau * i) / 44
    const [x, z] = shape(a, 1.015)
    const k = 0.35 + 0.54 * rocks()
    put(carving, stone, i % 2 ? 0x435556 : 0x647273, x, 0.027, z, k, k * 0.51, k * 1.24, 0.16, a)
    if (k > 0.69) post(x, z, 0.42, 0.35)
    if (i % 3 === 0) continue
    const view = Math.abs(z) < 5.96
    for (let j = 0; j < (low ? 6 : 10); j++) {
      const px = x + rand() * 0.81 - 0.39,
        pz = z + rand() * 0.86 - 0.41
      const h = (view ? 0.385 : 1.05) * (0.57 + rand() * 0.95)
      const lean = rand() - 0.5
      put(
        carving,
        crystal,
        j % 2 ? 0x71a364 : 0x518864,
        px,
        h * 0.45,
        pz,
        0.055,
        h * 0.64,
        0.038,
        lean,
        a,
      )
      if (j === 1) {
        line(carving, 0x816544, [px, 0, pz], [px, h, pz], 0.02)
        put(carving, crystal, 0xb47b3e, px, h, pz, 0.071, 0.162, 0.071)
      }
    }
  }
  for (let i = 0; i < 30; i++) {
    const a = i * 2.399,
      [x, z] = shape(a, 0.6 + 0.206 * rand())
    const r = 0.22 + rand() * 0.29
    put(
      carving,
      pad,
      i % 2 ? 0x428c6f : 0x337365,
      x,
      0.078 + 0.013 * rand(),
      z,
      r,
      1,
      0.87 * r,
      0,
      a,
    )
    if (i % 4) continue
    for (let j = 0; j < 6; j++) {
      const b = (tau * j) / 6
      put(
        carving,
        crystal,
        0xfcbcd6,
        x + 0.083 * cos(b),
        0.165,
        z - 0.083 * sin(b),
        0.089,
        0.126,
        0.056,
        -0.7,
        b,
      )
    }
    put(buds, crystal, 0xffcd74, x, 0.192, z, 0.068, 0.092, 0.068)
  }
  // Soft banks of bluebells and marsh grass frame the walk. Each blade
  // is one folded strip, grouped with the same timber and rock material.
  const blades = [],
    bladeNormals = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = side * (5.64 + rand() * 2.2),
        z = 5.97 + i * 1.27
      const k = 0.23 + rand() * 0.34
      put(
        carving,
        stone,
        i % 2 ? 0x394f4d : 0x536761,
        x,
        0.01,
        z,
        k * 1.4,
        k * 0.84,
        k * 1.1,
        0.16,
        z,
      )
      for (let j = 0; j < (low ? 12 : 23); j++) {
        const a = 2.4 * j
        const u = cos(a),
          v = sin(a)
        const px = x + rand() * 1.4 - 0.7,
          pz = z + rand() * 1.5 - 0.75
        const h = (0.24 + rand() * 0.62) * (1 + 0.32 * sin(i * 1.32))
        blades.push(
          px - 0.085 * u,
          0,
          pz - 0.085 * v,
          px + 0.085 * u,
          0,
          pz + 0.085 * v,
          px + 0.47 * h * v,
          h,
          pz - 0.47 * h * u,
        )
        bladeNormals.push(v, 0.6, -u, v, 0.6, -u, v, 0.6, -u)
        if (j < 2) {
          const bx = px + 0.47 * h * v,
            bz = pz - 0.47 * h * u
          put(buds, crystal, j ? 0x6381db : 0x37aec2, bx, h, bz, 0.063, 0.119, 0.063)
        }
      }
    }
  }
  const grass = new T.BufferGeometry()
  grass.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
  grass.setAttribute('normal', new T.Float32BufferAttribute(bladeNormals, 3))
  carving.push({ g: grass, color: new T.Color(0x719960) })
  const water = new T.MeshBasicMaterial()
  water.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk, song, grain: { value: texture } })
    shader.vertexShader =
      'varying vec3 pond,viewRay;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npond=position;viewRay=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'uniform float clock,dusk,song; uniform sampler2D grain; varying vec3 pond,viewRay;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p=pond.xz-vec2(16.08,-1.);
      vec2 grainUV=p*vec2(.18,.57);
      vec2 ripple=texture2D(grain,grainUV+clock*.017).rg+texture2D(grain,p*.64-clock*.03).rg-1.;
      vec3 V=normalize(viewRay);
      float fresnel=pow(1.-clamp(V.y,0.,1.),3.);
      float d=length((p+ripple*.42)/vec2(5.35,7.74));
      float wave=pow(.5+.5*sin(31.*d-3.3*clock),9.);
      vec3 sky=mix(vec3(.43,.73,.83),vec3(.073,.29,.36),dusk);
      vec3 water=mix(vec3(.017,.16,.183),vec3(.053,.42,.38),smoothstep(.3,.94,d));
      outgoingLight=mix(water,sky,fresnel*.64)+.063*ripple.x;
      vec2 refl=reflect(-V,normalize(vec3(ripple.x*.17,1.,ripple.y*.21))).xz;
      vec2 shore=p+refl*max(0.,1.04-d)*6.;
      float bank=smoothstep(.74,1.07,length(shore/vec2(5.35,7.74)));
      outgoingLight*=1.-.49*bank;
      outgoingLight+=vec3(.14,.78,.65)*wave*(.057+.34*song);
      #include <opaque_fragment>
    `,
      )
  }
  const mesh = new T.Mesh(disk, water)
  mesh.name = 'Mistbell · pool'
  return mesh
}

export function lanternFlies(low, kit, clock, dusk, song, glow) {
  const rand = prng(38791),
    xyz = [],
    seeds = []
  for (const [x, y, z, k] of kit.lights) {
    xyz.push(x, y, z)
    seeds.push(k * 2.3, 0)
  }
  for (let i = 0; i < (low ? 68 : 112); i++) {
    const x = i % 3 ? 16.12 + rand() * 10 - 5 : -10.61 + rand() * 8 - 4
    xyz.push(x, 0.64 + rand() * 2.2, rand() * 17 - 9)
    seeds.push(0.23 + 0.11 * rand(), 1 + rand() * 6.28)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2))
  g.computeBoundingSphere()
  g.boundingSphere.radius += 3
  const fire = new T.PointsMaterial({
    map: glow ?? null,
    size: 1,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  fire.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk, song })
    shader.vertexShader =
      'uniform float clock,dusk,song; attribute vec2 seed; varying vec3 spark;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float phase=seed.y+clock*1.54;
       spark=vec3(1.,.42,.09)*(.28+.68*dusk);
       if(seed.y>0.) {
         transformed+=vec3(cos(phase*.7),.42*sin(phase)+song*1.15,sin(phase*.76));
         spark=mix(vec3(.79,.93,.32),vec3(.17,1.,.95),song);
         spark*=.2+dusk*(.6+.44*sin(phase))+song*2.;
       }
    `,
        )
        .replace('gl_PointSize = size;', 'gl_PointSize = size * seed.x;')
    shader.fragmentShader =
      'varying vec3 spark;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight*=spark;\n#include <opaque_fragment>',
      )
  }
  const flies = new T.Points(g, fire)
  flies.name = 'Mistbell · lantern flies'
  return flies
}
