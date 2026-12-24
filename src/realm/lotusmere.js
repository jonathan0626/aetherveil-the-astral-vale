import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { prng, surface } from './valley.js'

const { sin, cos, PI } = Math
const tau = 2 * PI,
  both = [-1, 1]
const cedar = 0x983c2a,
  red = 0xca4726,
  ink = 0x242333,
  pine = 0x164555,
  brass = 0xe7a04a,
  gilt = 0xffda7c,
  stone = 0x575967,
  lacquer = 0x49222a,
  jade = 0x3a8d8d
const center = -5
const waterY = 0.046

// Parametric hip roof. Four panels meet along upturned spines. Keep
// roof UVs in metres so that the small eaves have the same tile pitch.
function eaves(low, rise, radius, base) {
  const parts = [],
    n = low ? 10 : 18,
    rows = low ? 5 : 8
  const sample = (side, u, t) => {
    const span = radius * (1 - 0.94 * t)
    const edge = rise * (0.24 * (1 - t) ** 4) * u ** 4
    const y = base + rise * (0.34 * t + 0.66 * t * t) + edge
    return new T.Vector3(span * u, y, span).applyAxisAngle(new T.Vector3(0, 1, 0), (side * PI) / 2)
  }
  for (let side = 0; side < 4; side++) {
    const panel = new T.PlaneGeometry(1, 1, n, rows)
    const { position, uv } = panel.attributes
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i
        const u = (i / n) * 2 - 1,
          t = j / rows
        const v = sample(side, u, t)
        position.setXYZ(k, v.x, v.y, v.z + center)
        uv.setXY(k, u * radius, t * radius)
      }
    // PlaneGeometry's first row is the bottom edge of the eave.
    const index = panel.index.array
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i]
      index[i] = index[i + 1]
      index[i + 1] = a
    }
    panel.computeVertexNormals()
    parts.push({ g: panel, color: new T.Color(side % 2 ? 0x275266 : 0x275b70) })
  }
  return { parts, sample }
}

function build(site, low) {
  const masonry = [],
    joinery = [],
    tiles = [],
    lanterns = [],
    garden = [],
    solids = [],
    lintels = []
  const cube = new T.BoxGeometry(),
    spike = new T.OctahedronGeometry()
  const shaft = new T.CylinderGeometry(1, 1, 1, low ? 7 : 12)
  const pad = new T.CylinderGeometry(1, 1, 1, low ? 6 : 9)
  const disc = new T.CylinderGeometry(1, 1, 1, low ? 24 : 42)
  const pebble = new T.IcosahedronGeometry(1, 0)
  const light = new T.SphereGeometry(1, low ? 7 : 12, low ? 4 : 7)
  const frame = new T.Object3D()
  function put(list, g, color, x, y, z, w, h = w, d = w, yaw = 0, tilt = 0, pitch = 0) {
    frame.position.set(x, y, z)
    frame.scale.set(w, h, d)
    frame.rotation.set(pitch, yaw, tilt, 'YXZ')
    frame.updateMatrix()
    list.push({ g, color: new T.Color(color), matrix: frame.matrix.clone() })
  }
  function solid(x, z, r, top) {
    solids.push({ x: x + site.x, z: z + site.z, r, top: top + site.y })
  }
  function lintel(x, z, w, d, bottom, top) {
    lintels.push({ x: x + site.x, z: z + site.z, w, d, bottom: site.y + bottom, top: site.y + top })
  }
  function batten(a, b, w, color) {
    const dir = b.clone().sub(a)
    frame.position.copy(a).lerp(b, 0.5)
    frame.position.z += center
    frame.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())
    frame.scale.set(w, dir.length() + 0.043, w)
    frame.updateMatrix()
    joinery.push({ g: cube, color: new T.Color(color), matrix: frame.matrix.clone() })
  }
  function lamp(x, y, z, size) {
    put(lanterns, light, 0xff8734, x, y, z, size * 0.79, size, size * 0.79)
    for (const sign of both)
      put(joinery, pad, brass, x, y + 0.94 * sign * size, z, size * 0.47, size * 0.19, size * 0.47)
    put(joinery, cube, red, x, y - size * 1.45, z, 0.075, size * 0.87, 0.075)
    put(joinery, spike, gilt, x, y - size * 1.96, z, 0.094, 0.15, 0.094)
  }
  // Keep the corner ridge and the thin copper trim on the curved panels.
  function tier(r, y, h) {
    const { parts, sample } = eaves(low, h, r, y)
    tiles.push(...parts)
    for (let side = 0; side < 4; side++) {
      const n = low ? 8 : 14
      for (let i = 0; i < n; i++) {
        const a = sample(side, (2 * i) / n - 1, 0),
          b = sample(side, (2 * (i + 1)) / n - 1, 0)
        batten(a, b, 0.19, brass)
        a.y -= 0.2
        b.y -= 0.2
        batten(a, b, 0.235, lacquer)
        if (!low && i % 2 === 1)
          for (let k = 0; k < 5; k++) {
            const u = (2 * i) / n - 1
            batten(sample(side, u, k / 5), sample(side, u, (k + 1) / 5), 0.054, 0x347479)
          }
      }
      for (let i = 0; i < 7; i++)
        batten(sample(side, 1, i / 7), sample(side, 1, (i + 1) / 7), 0.146, gilt)
      const tip = sample(side, 1, 0)
      const up = tip.clone().multiplyScalar(1.084)
      up.y = tip.y + 0.86
      batten(tip, up, 0.156, brass)
      put(joinery, spike, gilt, up.x, up.y + 0.12, up.z + center, 0.15, 0.39, 0.15)
      lamp(tip.x, tip.y - 1.01, tip.z + center, 0.38)
      put(joinery, cube, lacquer, tip.x, tip.y - 0.47, tip.z + center, 0.042, 0.78, 0.042)
    }
  }
  const timber = [0x875643, 0x985e46, 0x966149, 0x744337, 0x875444]
  // Raised planks are shallow enough to walk off in any direction.
  for (let i = 0; i < 85; i++) {
    const z = (i - 42) * 0.8
    if (z > center - 7 && z < center + 7) continue
    put(masonry, cube, timber[i % 5], 0, 0.036, z, 4.2, 0.159, 0.785)
    for (const s of both) {
      put(joinery, cube, brass, s * 1.78, 0.12, z, 0.048, 0.014, 0.794)
      if (!low) put(joinery, pad, ink, s * 1.937, 0.12, z, 0.036, 0.017, 0.036)
    }
  }
  put(masonry, cube, ink, 0, -0.16, center, 13.4, 0.48, 14.7)
  for (let i = 0; i < 35; i++)
    put(masonry, cube, timber[(i * 3) % 5], 0, 0.08, center + (i - 17) * 0.416, 13.24, 0.128, 0.399)
  for (const s of both) {
    for (const z of [-32, -27, -22, -17, 5, 10, 15, 20, 25, 30]) {
      const x = s * 2.15
      put(masonry, cube, lacquer, x, 0.54, z, 0.29, 1.43, 0.29)
      put(joinery, cube, brass, x, 1.26, z, 0.34, 0.14, 0.34)
      put(lanterns, cube, 0xffa34c, x, 1.59, z, 0.295, 0.54, 0.295)
      if (!low)
        for (const side of both)
          for (const corner of both) {
            put(
              joinery,
              cube,
              brass,
              x + 0.136 * side,
              1.59,
              z + 0.136 * corner,
              0.037,
              0.54,
              0.037,
            )
          }
      put(joinery, pad, ink, x, 1.89, z, 0.417, 0.13, 0.417)
      put(joinery, spike, brass, x, 2.04, z, 0.12, 0.26, 0.12)
      solid(x, z, 0.2, 2.05)
    }
    for (const x of [-4.48, 4.48]) {
      const z = center + s * 4.48
      put(masonry, shaft, cedar, x, 2.83, z, 0.39, 5.76, 0.39)
      for (const [y, r, h, color] of [
        [0.29, 0.74, 0.34, stone],
        [0.59, 0.62, 0.27, ink],
        [0.79, 0.56, 0.18, brass],
        [1, 0.44, 0.061, gilt],
        [4.34, 0.45, 0.09, gilt],
        [4.51, 0.53, 0.21, brass],
        [4.79, 0.64, 0.34, lacquer],
        [5.06, 0.8, 0.22, jade],
      ])
        put(joinery, shaft, color, x, y, z, r, h, r)
      for (const dir of both) {
        put(joinery, cube, cedar, x + 0.68 * dir, 4.89, z, 0.27, 1.73, 0.3, 0, -0.94 * dir)
        put(joinery, cube, cedar, x, 4.89, z + 0.68 * dir, 0.3, 1.73, 0.27, 0, 0, 0.94 * dir)
      }
      solid(x, z, 0.54, 5.5)
    }
    for (const [y, w, h, c] of [
      [5.1, 0.42, 0.32, lacquer],
      [5.29, 0.57, 0.105, brass],
      [5.55, 0.69, 0.44, pine],
      [5.8, 0.71, 0.11, gilt],
    ]) {
      put(masonry, cube, c, 0, y, center + s * 4.48, 12.21, h, w)
      put(masonry, cube, c, s * 4.48, y, center, w, h, 12.21)
    }
    for (let j = -7; j <= 7; j++) {
      put(joinery, cube, j % 2 ? brass : jade, j * 0.73, 5.55, center + s * 4.84, 0.12, 0.44, 0.09)
      put(joinery, cube, j % 2 ? brass : jade, s * 4.84, 5.55, center + j * 0.73, 0.09, 0.44, 0.12)
    }
    for (const z of [center + 4.48, center - 4.48]) lamp(s * 3.02, 4.07, z, 0.52)
    // Low balcony rails leave the entry and exit open.
    for (let j = -2; j <= 2; j++) {
      const x = s * 6.34,
        z = center + j * 3.42
      put(masonry, cube, cedar, x, 0.8, z, 0.31, 1.56, 0.31)
      put(joinery, spike, gilt, x, 1.61, z, 0.22, 0.33, 0.22)
      if (j < 2)
        for (const y of [0.53, 1.24]) put(joinery, cube, red, x, y, z + 1.71, 0.18, 0.18, 3.42)
    }
    lintel(6.34 * s, center, 0.29, 13.86, 0, 1.49)
  }
  // Gilded ceiling around the hanging lamp and inlaid lotus on the pier.
  put(masonry, cube, lacquer, 0, 5.91, center, 10.1, 0.24, 10.1)
  for (let i = 0; i < 4; i++) {
    const ring = new T.TorusGeometry(2.59 - i * 0.44, 0.055, 4, low ? 28 : 48)
    put(joinery, ring, i % 2 ? brass : jade, 0, 5.76, center, 1, 1, 1, 0, 0, PI / 2)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    put(
      joinery,
      spike,
      i % 2 ? brass : jade,
      1.9 * sin(a),
      5.74,
      center + 1.9 * cos(a),
      i % 2 ? 0.084 : 0.19,
      0.07,
      i % 2 ? 0.57 : 0.78,
      a,
    )
    if (!(i % 2))
      put(
        lanterns,
        spike,
        0xffbc64,
        2.31 * sin(a),
        5.67,
        center + 2.31 * cos(a),
        0.072,
        0.083,
        0.13,
        a,
      )
  }
  lamp(0, 4.18, center, 0.73)
  put(joinery, shaft, brass, 0, 5.28, center, 0.052, 1.22, 0.052)
  put(masonry, disc, pine, 0, 0.147, 0, 1.91, 0.039, 1.91)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    put(
      joinery,
      spike,
      i % 2 ? jade : gilt,
      0.99 * sin(a),
      0.174,
      0.99 * cos(a),
      i % 2 ? 0.083 : 0.21,
      0.014,
      i % 2 ? 0.56 : 0.81,
      a,
    )
  }
  put(lanterns, disc, 0xfcad58, 0, 0.172, 0, 0.37, 0.023, 0.37)
  tier(7.9, 5.95, 4.33)
  // Upper lantern room, with screens that show the frame at night.
  put(masonry, cube, cedar, 0, 9.22, center, 6, 3.04, 6)
  for (const s of both) {
    put(lanterns, cube, 0xffa649, 0, 9.61, center + s * 3.02, 5.67, 1.37, 0.061)
    put(lanterns, cube, 0xffa649, 3.02 * s, 9.61, center, 0.061, 1.37, 5.67)
    for (let i = -7; i <= 7; i++) {
      const w = i % 3 ? 0.062 : 0.154
      put(joinery, cube, lacquer, i * 0.4, 9.62, center + s * 3.08, w, 1.75, 0.102)
      put(joinery, cube, lacquer, s * 3.08, 9.62, center + i * 0.4, 0.102, 1.75, w)
    }
    for (const y of [9.02, 9.29, 9.99, 10.16]) {
      put(joinery, cube, ink, 0, y, center + s * 3.09, 5.84, 0.076, 0.084)
      put(joinery, cube, ink, s * 3.09, y, center, 0.084, 0.076, 5.84)
    }
  }
  tier(5.28, 10.67, 3.93)
  for (const [y, r, h, c] of [
    [14.6, 0.77, 0.35, brass],
    [14.95, 0.56, 0.5, pine],
    [15.28, 0.39, 0.21, gilt],
    [15.84, 0.097, 1.3, brass],
  ])
    put(masonry, shaft, c, 0, y, center, r, h, r)
  put(lanterns, spike, 0xffbc51, 0, 16.37, center, 0.39, 0.94, 0.39)
  // Contour the collision roof in steps, leaving the whole hall open.
  for (const [span, top] of [
    [15.6, 6.99],
    [11.3, 8.5],
    [6.4, 13.5],
    [2.8, 14.65],
  ])
    lintel(0, center, span, span, 5.22, top)

  // Build the flower rafts and reeds once. Reject elevated hummocks and
  // leave the centreline free so the plank walk stays readable in flight.
  const rand = prng(71890)
  const petals = new T.IcosahedronGeometry()
  const leaf = new T.CircleGeometry(1, low ? 7 : 10).rotateX(-PI / 2)
  for (let i = 0; i < (low ? 54 : 94); i++) {
    const sign = i % 2 ? 1 : -1
    const x = sign * (2.96 + rand() * 22),
      z = rand() * 48 - 24
    if (Math.abs(z - center) < 9 && Math.abs(x) < 7.9) continue
    if (surface(x + site.x, z + site.z) > site.y + waterY) continue
    for (let j = 0; j < 4; j++) {
      const r = 0.24 + rand() * 0.54
      put(
        garden,
        leaf,
        j % 2 ? 0x397960 : 0x74a559,
        x + 0.91 * cos(2 * j),
        waterY + 0.012 + j * 0.005,
        z + 0.77 * sin(2 * j),
        r,
        0.018,
        r * 0.83,
        j,
      )
    }
    if (i % 3) continue
    const size = 0.6 + 0.6 * rand()
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10
      const r = (j % 2 ? 0.23 : 0.11) * size
      put(
        garden,
        low ? spike : petals,
        j % 2 ? 0xe85987 : 0xffb1b9,
        x + r * sin(a),
        0.235,
        z + r * cos(a),
        0.117 * size,
        0.272 * size,
        0.065 * size,
        a,
        0,
        j % 2 ? 0.98 : 0.41,
      )
    }
    put(lanterns, spike, 0xffce7f, x, 0.38, z, 0.069, 0.19, 0.069)
  }
  for (const s of both)
    for (let j = 0; j < 15; j++) {
      const x = s * (12 + 12 * rand()),
        z = rand() * 54 - 27
      const r = 0.51 + rand()
      put(masonry, pebble, 0x334451, x, -0.15, z, r * 1.8, r * 0.88, r, rand(), 0.1)
      put(garden, pebble, 0x546e38, x, 0.32 * r, z, r * 1.58, r * 0.46, r * 0.87, rand(), -0.138)
      solid(x, z, r, r * 0.72)
      for (let k = 0; k < (low ? 5 : 10); k++) {
        const a = rand() * tau,
          h = 0.36 + 0.74 * rand()
        put(
          garden,
          spike,
          k % 3 ? 0x678644 : 0xbfb363,
          x + 1.18 * r * sin(a),
          h * 0.51,
          z + 1.1 * r * cos(a),
          0.091,
          h * 0.57,
          0.042,
          a,
          0,
          0.23,
        )
      }
    }
  // Painted gates mark the forks far from the pavilion. They follow the
  // same terrain samples as the paths and have clear headroom on foot.
  for (const [x, z, a] of [
    [42, 916, -0.42],
    [-148, 969, 0.46],
    [267, 978, -0.4],
  ]) {
    const dx = x - site.x,
      dz = z - site.z,
      y = surface(x, z) - site.y
    for (const s of both) {
      const u = dx + s * 3.17 * cos(a),
        v = dz - s * 3.17 * sin(a)
      put(masonry, shaft, cedar, u, y + 2.12, v, 0.24, 5.96, 0.24)
      put(joinery, shaft, brass, u, y + 4.64, v, 0.29, 0.19, 0.29)
      solid(u, v, 0.24, y + 5.26)
      lamp(dx + 2.25 * s * cos(a), y + 3.14, dz - 2.25 * s * sin(a), 0.45)
    }
    put(masonry, cube, red, dx, y + 3.79, dz, 8.32, 0.33, 0.41, a)
    put(masonry, cube, ink, dx, y + 5.06, dz, 10.28, 0.5, 0.83, a)
    put(masonry, cube, brass, dx, y + 4.76, dz, 10.12, 0.1, 0.85, a)
    for (let i = -4; i <= 4; i++)
      lintel(dx + i * cos(a), dz - i * sin(a), 1.17, 1.07, y + 3.6, y + 5.3)
  }
  return { masonry, joinery, tiles, lanterns, garden, solids, lintels }
}

// A shallow sheet meets the actual height field at the marsh's edge.
// Project the pier's highlights onto the wave field rather than rendering
// another copy of the whole valley for each frame.
function shallows(texture, clock, dusk, charge) {
  const material = new T.MeshBasicMaterial()
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, dusk, charge, grain: { value: texture } })
    s.vertexShader =
      'varying vec3 pond;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npond=position;')
    s.fragmentShader =
      'varying vec3 pond;uniform sampler2D grain; uniform float clock,dusk,charge;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=pond.xz;
      vec2 q=texture2D(grain,p*vec2(.024,.081)+clock*vec2(.012,.03)).rg;
      vec2 swash=texture2D(grain,p.yx*vec2(.19,.037)-clock*.016).rb;
      float r=dot(q+swash-1.,vec2(.73,.58));
      float crest=smoothstep(.17,.49,r);
      vec3 V=normalize(cameraPosition-vec3(58.,46.,1110.)-pond);
      float fresnel=pow(1.-clamp(V.y,0.,1.),3.);
      float ring=length(p+vec2(0.,5.));
      float wave=sin(3.1*ring+q.x*3.-clock*2.1);
      float edge=1.-smoothstep(15.,63.,ring);
      vec3 color=mix(vec3(.008,.119,.138),vec3(.14,.4,.46),fresnel);
      color*=mix(vec3(1.),vec3(.21,.23,.42),dusk)*(.89+r*.67+.16*wave);
      color+=vec3(.36,.88,.93)*crest*(.56-.28*dusk);
      float shade=1.-smoothstep(5.,10.,max(abs(p.x),abs(p.y+5.)));
      float bridge=1.-smoothstep(2.01,3.55,abs(p.x));
      color*=1.-.73*max(shade,bridge*edge);
      float sky=1.-smoothstep(0.,2.,abs(abs(p.x)-14.));
      color*=1.-.37*sky*(1.-smoothstep(0.,7.,abs(abs(p.y)-11.)));
      vec2 view=p-V.xz*(1.55/max(V.y,.033))+r*vec2(.69,1.4);
      vec2 lamp=vec2(abs(view.x)-2.15,mod(view.y+2.5,5.)-2.5);
      float glimmer=1.-smoothstep(.01,1.32,length(lamp*vec2(1.65,.41)));
      float veil=1.-smoothstep(0.,2.5,abs(abs(view.x)-6.3));
      float scatter=max(.0,.42+1.82*r+.18*wave);
      color+=vec3(1.,.37,.084)*edge*(glimmer+.21*veil)*(.21+.64*dusk+.38*charge)*scatter;
      color*=1.-edge*.6*(1.-smoothstep(.01,.42,length(lamp)));
      diffuseColor.rgb=color+edge*charge*vec3(.021,.086,.12)*(.67+.31*wave);
    `,
      )
  }
  const g = new T.CircleGeometry(1, 72)
  g.rotateX(-PI / 2)
  g.scale(190 * 1.13, 1, 126 * 1.13)
  g.translate(0, waterY, -80)
  return new T.Mesh(g, material)
}

function wood(texture, dusk) {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grain: { value: texture }, dusk })
    s.vertexShader =
      'varying vec3 plank;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplank=position;')
    s.fragmentShader =
      'varying vec3 plank;uniform sampler2D grain; uniform float dusk;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      // Grain crosses the walkway, follows the uprights and breaks
      // slightly at each join. Suppress fine lines at grazing angles.
      vec3 p=plank;
      float deck=1.-step(.19,p.y);
      vec2 uv=mix(vec2(p.y,p.x+.54*p.z),p.xz,deck);
      float drift=texture2D(grain,uv*.039).r;
      vec2 fibre=uv*vec2(.027,.31)+vec2(0.,.034*drift);
      vec2 wood=texture2D(grain,fibre).rg;
      float annual=uv.y*101.+drift*12.+wood.r*3.;
      float hair=sin(annual)*(1.-smoothstep(.49,3.12,fwidth(annual)));
      float worn=smoothstep(.12,.45,drift-.14*wood.r);
      float cover=1.-smoothstep(3.5,8.,max(abs(p.x),abs(p.z+5.)));
      vec2 post=vec2(abs(p.x)-2.15,mod(p.z+2.5,5.)-2.5);
      float lit=(1.-smoothstep(.02,2.19,length(post)))*step(2.,abs(p.z+5.));
      float shade=1.-smoothstep(.03,1.38,length(vec2(abs(p.x)-4.48,abs(abs(p.z+5.)-4.48))));
      vec3 tint=diffuseColor.rgb;
      tint*=.33+.81*wood.r+.51*wood.g+.14*hair;
      tint=mix(tint,tint*vec3(1.02,1.18,1.29),worn);
      tint*=1.-deck*(cover*.33+shade*.44);
      diffuseColor.rgb=tint;
      #ifdef USE_COLOR
        totalEmissiveRadiance += tint*vec3(1.,.63,.24)*dusk*deck*(.26+lit*1.78+cover*.46);
      #endif
    `,
      )
  }
  return m
}

function silk(dusk, charge) {
  const m = new T.MeshBasicMaterial({ vertexColors: true })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { dusk, charge })
    s.vertexShader =
      'varying vec2 paper;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npaper=uv;')
    s.fragmentShader =
      'varying vec2 paper; uniform float dusk,charge;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 pos=paper-.5;
      float hot=1.-smoothstep(.01,.59,abs(pos.y));
      float bands=1.-smoothstep(.37,.46,abs(pos.y));
      float rib=1.-smoothstep(.02,.062,abs(fract(paper.x*6.)-.5));
      float paperLight=.58+.52*hot+.18*charge+.42*dusk;
      diffuseColor.rgb=mix(vec3(.146,.059,.015),diffuseColor.rgb*paperLight*(1.-.28*rib),bands);
    `,
      )
  }
  return m
}

function roofTiles(texture) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.mineral = { value: texture }
    s.vertexShader =
      'varying vec2 roof;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroof=uv;')
    s.fragmentShader =
      'varying vec2 roof; uniform sampler2D mineral;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 tile=roof*vec2(2.46,3.1);
      float visibility=1.-smoothstep(.25,1.,length(fwidth(tile)));
      float ribs=cos(tile.x*6.283);
      float row=fract(tile.y+.066*ribs);
      float grain=texture2D(mineral,roof*.28).r;
      diffuseColor.rgb*=.64+.79*grain+visibility*(.34*ribs-.45*smoothstep(.78,.99,row));
      diffuseColor.rgb+=.07*visibility*vec3(.34,.64,.7)*smoothstep(.92,1.,ribs);
    `,
      )
  }
  return m
}

// Each instance stores its own launch point, size and flight phase. The
// release is one draw, and only the clock uniform changes while it runs.
function wishes(low, clock, charge) {
  const count = low ? 28 : 62,
    rand = prng(9142)
  const g = new T.CylinderGeometry(0.338, 0.234, 0.82, low ? 6 : 8, 1)
  const seeds = new Float32Array(count * 2)
  const m = new T.MeshBasicMaterial({ side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock, charge })
    s.vertexShader =
      'uniform float clock,charge; attribute vec2 wind; varying vec2 silk;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=fract(wind.x+clock*.033);
      float size=wind.y*min(smoothstep(0.,.104,phase),1.-smoothstep(.8,1.,phase));
      transformed*=size;
      transformed.x+=charge*(sin(clock*.57+wind.x*17.)*.66-4.*phase);
      transformed.y+=charge*(phase*phase*23.+2.*phase)+.17*sin(clock*.53+wind.y);
      transformed.z-=charge*phase*8.;
      silk=uv;
    `,
      )
    s.fragmentShader =
      'varying vec2 silk;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float lip=smoothstep(.40,.46,abs(silk.y-.5));
      float glow=1.-smoothstep(.05,.54,abs(silk.y-.27));
      diffuseColor.rgb=mix(vec3(1.52,.18,.04)+glow*vec3(.9,.81,.28),vec3(.29,.077,.014),lip);
    `,
      )
  }
  g.setAttribute('wind', new T.InstancedBufferAttribute(seeds, 2))
  const mesh = new T.InstancedMesh(g, m, count)
  for (let i = 0; i < count; i++) {
    // Reserve a lane through the north opening. The release is visible
    // even from the touch prompt under the eaves, clear of the roof.
    const north = i < (low ? 10 : 18)
    const x = (i % 2 ? -1 : 1) * (north ? 2.94 + rand() * 4.22 : 10 + rand() * 24)
    const z = north ? -17 - 29 * rand() : -6 - rand() * 43
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 1 + rand() * 1.4, z))
    seeds[i * 2] = north ? (0.28 * i + 0.18) % 1 : rand()
    seeds[i * 2 + 1] = 0.64 + rand() * 0.96
  }
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 12, -29), 58)
  return mesh
}
function fireflies(low, glow, clock) {
  const g = new T.BufferGeometry(),
    pos = [],
    rand = prng(5273)
  for (let i = 0; i < (low ? 86 : 215); i++)
    pos.push((rand() - 0.5) * 60, 0.59 + rand() ** 2 * 5, rand() * 51 - 25)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const m = new T.PointsMaterial({
    size: 0.39,
    color: 0xffcc77,
    map: glow ?? null,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed+=vec3(.57*cos(clock+position.z),.46*sin(clock*1.52+position.x),0.);',
      )
  }
  return new T.Points(g, m)
}

export function lotusmere(site, low, texture, glow) {
  const model = build(site, low)
  const group = new T.Group()
  group.position.set(site.x, site.y, site.z)
  group.name = 'Lotusmere Pavilion'
  const clock = { value: 0 },
    dusk = { value: 0 },
    charge = { value: 0 }
  function add(name, obj) {
    obj.name = 'Lotusmere · ' + name
    group.add(obj)
    return obj
  }
  const matte = new T.MeshLambertMaterial({ vertexColors: true })
  const gild = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.44, metalness: 0.28 })
  const glass = silk(dusk, charge)
  const block = add('timber', new T.Mesh(assembleStatic(model.masonry), wood(texture, dusk)))
  const roof = add('eaves', new T.Mesh(assembleStatic(model.tiles, true), roofTiles(texture)))
  const detail = add('inlay', new T.Mesh(assembleStatic(model.joinery), gild))
  const pads = add('lilies', new T.Mesh(assembleStatic(model.garden), matte))
  const lights = add('lamps', new T.Mesh(assembleStatic(model.lanterns, true), glass))
  add('shallows', shallows(texture, clock, dusk, charge))
  const sky = add('lanterns', wishes(low, clock, charge))
  const sparks = add('fireflies', fireflies(low, glow, clock))
  const motion = !(
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  let litAt, prior
  function update(time, eye, night, lit) {
    if (lit && prior === false) litAt = time
    prior = lit
    const d = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d < (group.visible ? 580 : 553) ** 2
    if (!group.visible) return
    const near = d < (low ? 114 : 172) ** 2
    roof.visible = block.visible = d < 392 ** 2
    lights.visible = block.visible
    pads.visible = detail.visible = near
    sky.visible = !!lit && d < 209 ** 2
    sparks.visible = near
    charge.value = lit
      ? litAt === undefined || !motion
        ? 1
        : T.MathUtils.smoothstep(time - litAt, 0, 3.5)
      : 0
    clock.value = motion ? time : 0
    dusk.value = night
    glass.color.setScalar(1.21 + 0.53 * night + 0.27 * charge.value)
    sparks.material.opacity = 0.16 + 0.66 * night + 0.16 * charge.value
  }
  update(0, site, 0, undefined)
  return { group, update, solids: model.solids, lintels: model.lintels }
}
