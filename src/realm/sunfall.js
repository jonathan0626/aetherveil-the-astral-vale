import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng } from './valley.js'

const { PI, sin, cos } = Math
const tau = 2 * PI,
  both = [-1, 1]
const slate = 0x283849,
  ochre = 0xbc7945,
  bone = 0xf5dfae,
  bronze = 0xad6637,
  gold = 0xf6be64,
  jade = 0x20787c,
  ink = 0x1d2731

// Pinch the tops, shear each course and chip the silhouette. Work from
// positions so duplicate cap vertices meet their neighbours exactly.
function basalt(low, seed) {
  const raw = new T.CylinderGeometry(0.86, 1, 1, low ? 6 : 9, low ? 2 : 3)
  const pos = raw.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const crack = sin(4 * x + 5 * z + seed + 6 * y)
    const r = 1 + 0.14 * crack + 0.09 * cos(5 * z + seed * 3 - 2 * y)
    const lip = y + 0.074 * crack + 0.086 * x * sin(seed)
    pos.setXYZ(i, r * x + 0.16 * y * cos(seed), lip, r * z + 0.13 * y * sin(seed))
  }
  const chipped = raw.toNonIndexed()
  chipped.computeVertexNormals()
  return chipped
}

// Stone, inlay, lamps and water are batched by finish, not by pillar.
// Dimensions below are local to the landing. The centre path stays clear.
function cutStone(site, low) {
  const rock = [],
    detail = [],
    glass = [],
    wheel = [],
    sun = [],
    pools = [],
    falls = []
  const solids = [],
    lintels = []
  const rnd = prng(3661),
    jig = new T.Object3D()
  const cube = new T.BoxGeometry(),
    diamond = new T.OctahedronGeometry()
  const shaft = new T.CylinderGeometry(1, 1, 1, low ? 7 : 10)
  const disk = new T.CylinderGeometry(1, 1, 1, low ? 24 : 48)
  const column = new T.CylinderGeometry(0.94, 1, 1, 6, 1, false)
  const crystal = new T.IcosahedronGeometry(1, 1)
  const pane = new T.PlaneGeometry()
  function place(list, g, tint, x, y, z, w, h = w, d = w, roll = 0, yaw = 0, pitch = 0) {
    jig.position.set(x, y, z)
    jig.scale.set(w, h, d)
    jig.rotation.set(pitch, yaw, roll, 'YXZ')
    jig.updateMatrix()
    list.push({ g, color: new T.Color(tint), matrix: jig.matrix.clone() })
  }
  function solid(x, z, r, h) {
    solids.push({ x: site.x + x, z: site.z + z, r, top: site.y + h })
  }
  function beam(x, z, w, d, bottom, top) {
    lintels.push({ x: site.x + x, z: site.z + z, w, d, bottom: site.y + bottom, top: site.y + top })
  }
  function hoop(list, tint, r, tube, y, z, flat = false, x = 0) {
    const g = new T.TorusGeometry(r, tube, low ? 4 : 6, low ? 32 : 56)
    place(list, g, tint, x, y, z, 1, 1, 1, 0, 0, flat ? PI / 2 : 0)
  }
  // Eroded basalt columns have independent courses and mineral caps.
  const outcrops = Array.from({ length: 7 }, (_, i) => basalt(low, i * 2.64))
  const crags = prng(6431)
  const faces = [0x634940, 0x514345, 0x865d46, 0x50464b, 0x615453]
  function cliff(x, z, r, h) {
    const yaw = crags() * tau
    const count = low ? 2 : 3
    const tint = new T.Color(faces[Math.floor(crags() * faces.length)])
    let base = -2
    for (let i = 1; i <= count; i++) {
      const lip = i === count ? h : (h * (i - 0.33 * crags())) / count
      const radius = r * (1.15 - 0.049 * i)
      const stone = outcrops[Math.floor(crags() * outcrops.length)]
      place(
        rock,
        stone,
        tint.clone().multiplyScalar(0.76 + 0.45 * crags()),
        x,
        (base + lip) / 2,
        z,
        radius,
        (lip - base) * 1.22,
        radius,
        0,
        yaw + i * 0.33,
      )
      // Rock fragments, ledge moss and hanging shoots around the spring.
      if (i === count || !low) {
        const ledgeZ = z + 0.72 * radius
        place(
          detail,
          column,
          0x625949,
          x,
          lip - 0.13,
          ledgeZ,
          0.77 * r,
          0.43 + 0.64 * crags(),
          r * 0.49,
          0.09,
          yaw,
        )
        if (Math.abs(x) > 6 && crags() > 0.23) {
          place(
            detail,
            column,
            0x64722b,
            x,
            lip + 0.18,
            ledgeZ,
            0.66 * r,
            0.52,
            r * 0.43,
            -0.12,
            yaw,
          )
          for (let j = 0; j < (low ? 4 : 9); j++) {
            const u = crags() - 0.5
            const v = crags() * 1.31 + 0.47
            place(
              detail,
              diamond,
              j % 3 ? 0x5f7629 : 0x998130,
              x + r * u,
              lip + 0.26 - v,
              ledgeZ + 0.34 * r,
              v * 0.11,
              v,
              0.2,
              0.14 * u,
              0,
              -0.12,
            )
          }
        }
      }
      base = lip
    }
    solid(x, z, r * 0.895, h)
  }
  // The highest fins are off axis, leaving a notch around the upper fall.
  for (const s of both) {
    for (let i = 0; i < 8; i++) {
      const x = s * (5 + i * 2.68),
        z = -22 + Math.max(0, i - 2) * 2.47 + rnd()
      const h =
        8 +
        13 * Math.exp(-(((i - (s < 0 ? 1 : 2)) / 2.7) ** 2)) -
        i * 0.65 +
        rnd() * 7 +
        (s < 0 && i === 1 ? 4 : 0)
      cliff(x, z, 3.15 + rnd() * 0.75, h)
      if (i > 2) cliff(x + s * 0.42, z + 3.45, 2.39, Math.max(1.2, h * 0.47))
    }
    for (let i = 0; i < 6; i++) {
      const z = -8 + 3.6 * i
      cliff(s * (20.4 + rnd() * 3.6), z, 3.1, 2.5 + rnd() * 6 + (i === 1 ? 6 : 0))
    }
  }
  // Three wet ledges. Water leaves the lip tangent to the stone before
  // turning into a vertical veil. V is travel distance down the sheet.
  function cascade(x, z, base, head, width, depth) {
    const h = head - base,
      steps = low ? 6 : 12
    const g = new T.PlaneGeometry(1, 1, 1, steps)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const t = Math.floor(i / 2) / steps
      position.setXYZ(i, ((i % 2) - 0.5) * width * (1 + 0.095 * t), head - h * t * t, z + depth * t)
      uv.setXY(i, i % 2, t)
    }
    g.computeVertexNormals()
    place(falls, g, 0xffffff, x, 0, 0, 1)
    for (let i = 0; i <= (low ? 4 : 8); i++) {
      const d = width * (i / (low ? 4 : 8) - 0.5)
      place(
        pools,
        crystal,
        0xbbfffb,
        x + d,
        base + 0.021,
        z + depth,
        0.33 + width * 0.083,
        0.13 + rnd() * 0.21,
        0.74,
      )
    }
  }
  function ledge(x, z, y, w, d) {
    place(rock, cube, slate, x, (y - 1) / 2, z, w, y + 1, d)
    place(rock, cube, ochre, x, y - 0.25, z, w + 0.11, 0.33, d + 0.12)
    place(pools, cube, jade, x, y, z, w, 0.095, d + 0.16)
    beam(x, z, w, d, -1, y)
  }
  ledge(0, -21, 15.9, 9.1, 5)
  ledge(0, -16.56, 7.14, 11.4, 6.3)
  cascade(0, -18.35, 7.16, 15.95, 8.6, 2.92)
  cascade(0, -13.29, 0.11, 7.18, 9.86, 2.25)
  for (const s of both) {
    ledge(s * 9.24, -15.35, 10.5, 4.48, 6.6)
    cascade(9.25 * s, -11.92, 0.1, 10.54, 3.94, 2.64)
    cliff(s * 6.29, -13.05, 1.56, 9.06)
    cliff(s * 12.42, -12.42, 2.32, 12.6)
  }
  // A shallow pool laps at a double row of stepping stones.
  place(pools, disk, 0x126369, 0, 0.025, -7.98, 16.55, 0.114, 10.45)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    if (cos(a) > 0.89) continue
    const r = 0.61 + rnd() * 0.67
    const x = 16.5 * sin(a),
      z = -8 + 10.44 * cos(a)
    place(rock, column, 0x65554c, x, 0.045, z, r * 1.36, 0.3 + r * 0.42, r, 0, a)
    if (z > -10) solid(x, z, r * 0.75, 0.43)
  }
  // Pockets of lotus flank the stepping stones. Their leaves share the
  // near inlay batch and are absent on the far side of the valley.
  const pad = new T.CylinderGeometry(1, 1, 1, low ? 6 : 9)
  const bloom = prng(5125)
  for (const s of both)
    for (let i = 0; i < (low ? 5 : 9); i++) {
      const x = s * (6.4 + bloom() * 5.89),
        z = -0.52 - 2.7 * bloom()
      for (let j = 0; j < 3; j++) {
        const r = 0.21 + 0.31 * bloom()
        place(
          detail,
          pad,
          j ? 0x428166 : 0x53844a,
          x + 0.83 * cos(2 * j),
          0.099 + 0.006 * j,
          z + 0.63 * sin(2 * j),
          r,
          0.024,
          r * 0.72,
          0,
          2 * j,
        )
      }
      if (i % 2 === 0) {
        for (let j = 0; j < 7; j++) {
          const a = (tau * j) / 7
          place(
            detail,
            diamond,
            j % 2 ? 0xff8761 : 0xffd396,
            x + 0.13 * sin(a),
            0.208,
            z + 0.13 * cos(a),
            0.087,
            0.169,
            0.067,
            0,
            a,
            0.85,
          )
        }
        place(glass, diamond, gold, x, 0.245, z, 0.08, 0.105, 0.08)
      }
    }
  // An inlaid meridian leads the eye to the disc. Broken edge stones
  // let the apricot grass through at the south end of the processional.
  for (let i = 0; i < 16; i++) {
    const z = 3.5 + i * 1.3
    for (let j = -1; j <= 1; j++) {
      if (i > 11 && Math.abs(j) === 1 && rnd() < 0.57) continue
      place(
        rock,
        cube,
        [0x837167, 0x706967, 0x84766a, 0xa18b78][(j + i + 1) % 4],
        j * 1.38,
        0.001,
        z,
        1.35,
        0.103,
        1.277,
      )
    }
    for (const s of both) {
      place(detail, cube, gold, s * 1.79, 0.056, z, 0.039, 0.012, 1.28)
      if (i % 2 === 1) place(detail, diamond, bone, s * 1.79, 0.068, z, 0.13, 0.018, 0.22)
    }
  }
  place(rock, disk, slate, 0, 0.044, 0, 3.56, 0.168, 3.56)
  for (const r of [3.37, 3.09, 1.22, 0.91]) hoop(detail, gold, r, 0.038, 0.142, 0, true)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    place(
      detail,
      diamond,
      i % 2 ? jade : ochre,
      1.98 * sin(a),
      0.146,
      1.98 * cos(a),
      i % 2 ? 0.19 : 0.34,
      0.018,
      i % 2 ? 0.58 : 1.02,
      0,
      a,
    )
  }
  place(sun, disk, 0xffb248, 0, 0.139, 0, 0.76, 0.032, 0.76)
  // The sun wheel hangs over the pool. Its centre rises on activation.
  for (const [r, t, c] of [
    [3.76, 0.22, slate],
    [3.98, 0.057, gold],
    [3.55, 0.065, gold],
    [3.05, 0.055, bronze],
    [1.93, 0.055, bone],
    [1.68, 0.12, gold],
  ]) {
    hoop(wheel, c, r, t, 0, 0)
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32,
      x = sin(a),
      y = cos(a)
    place(
      wheel,
      diamond,
      i % 2 ? bone : gold,
      2.64 * x,
      2.64 * y,
      0,
      i % 2 ? 0.076 : 0.2,
      i % 2 ? 0.39 : 0.86,
      0.11,
      -a,
    )
    if (!(i % 2)) place(wheel, diamond, jade, 3.76 * x, 3.76 * y, 0.212, 0.122, 0.19, 0.08, -a)
    if (!(i % 4)) place(wheel, diamond, gold, 4.32 * x, 4.32 * y, 0, 0.205, 0.64, 0.163, -a)
  }
  place(wheel, crystal, 0x194452, 0, 0, 0, 1.54, 1.54, 0.49)
  for (let i = 0; i < 4; i++)
    place(
      wheel,
      diamond,
      gold,
      0,
      0,
      0.47,
      i % 2 ? 0.12 : 0.23,
      i % 2 ? 0.98 : 1.35,
      0.078,
      (PI * i) / 4,
    )
  place(wheel, crystal, bone, 0, 0, 0.6, 0.34)
  // Two arcades stand clear of the landing and the wheel's motion.
  function pier(x, z, h, r) {
    place(rock, shaft, 0x956445, x, h / 2, z, r, h, r)
    for (const [k, w, v, c] of [
      [0, 1.75, 0.46, slate],
      [0.5, 1.47, 0.27, ochre],
      [0.77, 1.29, 0.088, gold],
      [h - 0.67, 1.19, 0.18, bronze],
      [h - 0.47, 1.47, 0.22, gold],
      [h - 0.25, 1.67, 0.32, slate],
    ]) {
      place(detail, shaft, c, x, k + v / 2, z, r * w, v, r * w)
    }
    place(detail, shaft, ink, x, h + 0.56, z, r * 0.73, 1.04, r * 0.73)
    place(glass, diamond, 0xffae49, x, h + 1.36, z, r * 0.48, 0.75, r * 0.48)
    solid(x, z, r * 1.43, h + 1.82)
  }
  function arcade(x, z, r, h) {
    const count = low ? 12 : 20
    for (const s of both) pier(x + r * s, z, h, 0.62)
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.5) * PI) / count
      place(
        rock,
        cube,
        j % 3 === 0 ? 0xcaa57b : 0xa47c57,
        x + r * cos(a),
        h + r * sin(a),
        z,
        0.83,
        ((r + 0.32) * PI) / count,
        1.01,
        a,
      )
      place(
        detail,
        cube,
        gold,
        x + (r - 0.29) * cos(a),
        h + (r - 0.29) * sin(a),
        z + 0.53,
        0.092,
        ((r - 0.26) * PI) / count,
        0.12,
        a,
      )
      const v = x + r * cos(a)
      beam(v, z, 1.05, 1, h + r * sin(a) - 0.55, h + r * sin(a) + 0.56)
    }
    place(detail, diamond, slate, x, h + r, z + 0.63, 0.63, 1.08, 0.28)
    place(glass, diamond, 0xffb23a, x, h + r, z + 0.862, 0.191, 0.56, 0.15)
  }
  for (const s of both) {
    arcade(s * 10.6, -6.63, 3.87, 6.92)
    pier(s * 17.1, -3.38, 12.1, 0.71)
    for (let i = 0; i < 3; i++) {
      const z = 3.5 + 5.9 * i,
        x = s * (3.62 + 0.61 * i)
      const h = i === 0 ? 1.72 : 1.03
      place(rock, shaft, slate, x, h * 0.5, z, 0.32, h, 0.32)
      place(detail, shaft, bronze, x, h, z, 0.43, 0.144, 0.43)
      place(glass, diamond, 0xffaa45, x, h + 0.48, z, 0.207, 0.463, 0.207)
      place(detail, shaft, gold, x, h + 0.98, z, 0.31, 0.12, 0.31)
      for (const a of both)
        place(detail, cube, bronze, x + 0.29 * a, h + 0.52, z, 0.043, 0.95, 0.057)
      solid(x, z, 0.39, h + 1.06)
    }
  }
  // Weathered capstones lead under the side arches through ankle-deep water.
  for (const s of both)
    for (let i = 0; i < 8; i++) {
      const t = (i + 1) / 8
      place(
        rock,
        column,
        i % 2 ? 0xba9164 : 0x94795f,
        s * t * 10.6,
        0.069,
        -0.63 - 7.3 * t * t,
        0.977,
        0.138,
        0.84,
        0,
        t,
      )
    }
  return { rock, detail, glass, wheel, sun, pools, falls, solids, lintels }
}

// Cascades share the mineral tile with the valley. Filter two layers
// in flow space and use the distance down the sheet for impact foam.
function water(texture, clock, dusk, charge, fall) {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk, charge, aggregate: { value: texture } })
    shader.vertexShader =
      'varying vec3 point;varying vec2 stream;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      point=position;stream=uv;
    `,
      )
    shader.fragmentShader =
      'varying vec3 point;varying vec2 stream;uniform float clock,dusk,charge;uniform sampler2D aggregate;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        fall
          ? `
      #include <color_fragment>
      float down=stream.y;
      float side=point.x*.013;
      vec2 q=vec2(side+.00087*sin(16.*down+5.*clock+point.x),down*.022-clock*.019);
      vec4 current=texture2D(aggregate,q);
      vec4 fine=texture2D(aggregate,vec2(q.x*3.1,q.y*1.8-clock*.012));
      float spray=smoothstep(.38,.63,fine.b);
      float band=smoothstep(.39,.63,current.r*.41+current.b*.31+fine.g*.28);
      float foam=smoothstep(.82,1.11,down+.17*fine.r)+.48*(1.-smoothstep(.0,.16,down));
      float glint=smoothstep(.52,.7,.61*current.b+.39*fine.r);
      float rim=1.-smoothstep(0.,.052,min(stream.x,1.-stream.x));
      vec3 river=mix(vec3(.006,.084,.115),vec3(.078,.52,.55),band);
      river+=vec3(.61,.83,.95)*(.46*glint+.09*spray*band+foam*.81+.31*rim);
      float filament=smoothstep(.82,1.,cos(4.35*point.x+1.8*current.g));
      river=mix(river,vec3(1.6,.84,.27),charge*filament*(.41+.58*spray));
      diffuseColor.rgb=river*(1.-dusk*.37);
    `
          : `
      #include <color_fragment>
      vec2 p=point.xz;
      float churn=length(vec2(p.x*.38,p.y+10.8));
      float ripple=texture2D(aggregate,p*vec2(.043,.16)+clock*vec2(.007,.044)).r;
      float caustic=texture2D(aggregate,p.yx*vec2(.09,.028)-clock*.014).b;
      float surf=smoothstep(.61,.84,caustic+.6*(ripple-.5));
      float wave=sin(6.*churn-clock*3.+ripple*4.);
      float froth=(1.-smoothstep(.0,1.91,abs(p.y+10.75)))*smoothstep(.28,.62,ripple);
      float light=exp(-abs(point.x)*.81)*(.43+.57*wave)*charge;
      diffuseColor.rgb *= (.48+.67*ripple+.33*caustic+.13*wave);
      diffuseColor.rgb += vec3(.52,.74,.69)*(.52*surf+froth*.42)+vec3(.81,.41,.084)*light;
      diffuseColor.rgb *=1.-dusk*.55;
    `,
      )
  }
  m.customProgramCacheKey = () => (fall ? 'sunfall-cascade' : 'sunfall-pool')
  return m
}

function cliffFinish(texture) {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.aggregate = { value: texture }
    shader.vertexShader =
      'varying vec3 rockPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrockPoint=position;',
      )
    shader.fragmentShader =
      'varying vec3 rockPoint;uniform sampler2D aggregate;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=rockPoint;
      vec2 uv=vec2(p.x+.47*p.z,p.y+.25*p.z);
      float grain=texture2D(aggregate,uv*.36).g;
      float breakage=texture2D(aggregate,uv*.017).r;
      float strata=texture2D(aggregate,uv*vec2(.005,.018)).b;
      float lines=5.9*(p.y+.077*p.x)+breakage*4.+3.7*strata;
      float fault=smoothstep(.77,.98,cos(lines))*(1.-smoothstep(.6,3.,fwidth(lines)));
      float lichen=1.-smoothstep(.2,.84,breakage+min(p.y,4.)*.07);
      diffuseColor.rgb*=(.43+grain*.56+.34*breakage+.26*strata-.33*fault)*mix(vec3(1.),vec3(.48,.74,.52),lichen);
    `,
      )
  }
  return m
}

function spray(low, texture) {
  const rnd = prng(5142)
  const points = new T.BufferGeometry(),
    coords = []
  for (let i = 0; i < (low ? 46 : 114); i++) {
    coords.push((rnd() - 0.5) * 23, 0.3 + 9 * rnd() ** 2, -9.34 + 12 * rnd())
  }
  // Blue droplets rise from the impact line in the same particle pass.
  const colors = []
  for (let i = 0; i < coords.length / 3; i++) colors.push(1, 0.61, 0.13)
  for (let i = 0; i < (low ? 56 : 178); i++) {
    const x = (rnd() - 0.5) * 21
    coords.push(x, rnd() * 1.32, (Math.abs(x) > 6 ? -9 : -10.7) + rnd() * 1.48)
    colors.push(0.28, 0.75, 0.91)
  }
  points.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  points.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const material = new T.PointsMaterial({
    vertexColors: true,
    size: 0.38,
    map: texture ?? null,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const clock = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      if(color.b>.5){
        float life=fract(position.y*3.1+clock*.64);
        transformed.y=.15+position.y*4.*life*(1.-life);
        transformed.z+=1.55*life;
      }else transformed.y+=.76*sin(clock*1.53+position.x);
      transformed.x+=.51*cos(clock*.82+position.z);
    `,
        )
        .replace(
          '#include <logdepthbuf_vertex>',
          '#include <logdepthbuf_vertex>\nif(color.b>.5) gl_PointSize*=2.8;',
        )
  }
  const mesh = new T.Points(points, material)
  mesh.name = 'Sunfall · motes'
  return { mesh, clock }
}

export function sunfall(site, low, texture, glow) {
  const model = cutStone(site, low)
  const group = new T.Group()
  group.name = 'Sunfall Terraces'
  group.position.set(site.x, site.y, site.z)
  function batch(name, parts, material, uv = false) {
    const mesh = new T.Mesh(assembleStatic(parts, uv), material)
    mesh.name = 'Sunfall · ' + name
    group.add(mesh)
    return mesh
  }
  const rock = batch('basalt', model.rock, cliffFinish(texture))
  const gild = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.39, metalness: 0.34 })
  const detail = batch('filigree', model.detail, gild)
  const lamps = batch('lamps', model.glass, new T.MeshBasicMaterial({ vertexColors: true }))
  const wheel = batch(
    'wheel',
    model.wheel,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.43,
      emissive: 0xff8526,
    }),
  )
  const core = batch('seal', model.sun, new T.MeshBasicMaterial({ vertexColors: true }))
  const clock = { value: 0 },
    dusk = { value: 0 },
    charge = { value: 0 }
  const pools = batch('springs', model.pools, water(texture, clock, dusk, charge, false), true)
  const falls = batch('cascades', model.falls, water(texture, clock, dusk, charge, true), true)
  const mist = spray(low, glow)
  group.add(mist.mesh)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow ?? null,
      color: 0xffb34c,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  )
  halo.name = 'Sunfall · disc light'
  halo.scale.set(8, 8, 1)
  group.add(halo)
  const motion = !(
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  let litSince, previous
  function update(time, eye, night, lit) {
    const distance = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = distance < (group.visible ? 376 : 354) ** 2
    // Restored journeys show a fully awakened dial. Only a new visit
    // starts the lift. Record it even when the player turns away.
    if (lit && previous === false) litSince = time
    previous = lit
    if (!group.visible) return
    const near = distance < (low ? 92 : 142) ** 2
    detail.visible = near
    core.visible = near
    pools.visible = near
    lamps.visible = distance < 210 ** 2
    falls.visible = distance < 240 ** 2
    wheel.visible = distance < 218 ** 2
    halo.visible = mist.mesh.visible = near
    const t = motion ? time : 0
    const level = lit
      ? motion && litSince !== undefined
        ? T.MathUtils.smoothstep(time - litSince, 0, 1.72)
        : 1
      : 0
    charge.value = level
    clock.value = t
    mist.clock.value = t
    dusk.value = night
    // The disc clears the player's head when wading under the lower ray.
    const lift =
      1 - T.MathUtils.smoothstep((eye.x - site.x) ** 2 + (eye.z - site.z + 7.78) ** 2, 6, 39)
    wheel.position.set(
      0,
      5.49 + 1.49 * level + 0.115 * sin(t * 1.63) + (2.24 - 1.49 * level) * lift,
      -7.78,
    )
    wheel.rotation.z = 0.25 * sin(t * 0.31) + level * (PI / 2 + 0.13 * sin(t * 0.68))
    wheel.material.emissiveIntensity = 0.012 + 0.029 * night + 0.037 * level
    halo.position.copy(wheel.position)
    halo.position.z += 0.85
    halo.material.opacity = 0.18 + 0.08 * night + 0.43 * level
    mist.mesh.material.opacity = 0.49 + 0.48 * level
    core.material.color.setScalar(1.3 + 1.8 * level)
    lamps.material.color.setScalar(1.8 + 1.66 * night + 1.21 * level)
  }
  update(0, site, 0, undefined)
  return { group, solids: model.solids, lintels: model.lintels, update }
}
