import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { assembleStatic } from './static-batch.js'
import { courtFinishes } from './court-mosaics.js'

const { PI, cos, sin } = Math
const bronze = 0x90562b,
  brass = 0xf6b955,
  ivory = 0xf5dfb3,
  nightBlue = 0x182f5d,
  velvet = 0x572547,
  oak = 0x452236
export const bed = { id: 'bed', en: 'Moonlit bed', zh: '月光臥榻', x: 7.94, z: 14.58, radius: 1.32 }
export function bedBlocked(x, z, r = 0) {
  const side = Math.abs(z - bed.z)
  return (
    (x + r > 6.55 && x - r < 9.33 && side < 1.11 + r) ||
    (x + r > 8.3 && x - r < 9.34 && side < 1.81 + r)
  )
}

function decorateStone(group, vein) {
  const stone = group.getObjectByName('Court · trim')
  if (!vein || !stone) return
  // A single tiled marble sample dresses both the turned pillars and mouldings.
  // Use object space so the texture joins over the bevel, with no extra UV buffer.
  stone.material.onBeforeCompile = (shader) => {
    shader.uniforms.veins = { value: vein }
    shader.vertexShader =
      'varying vec2 cut;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    cut=vec2(.68*position.x+.59*position.z,position.y*.47+position.z*.21);
  `,
      )
    shader.fragmentShader =
      'varying vec2 cut;uniform sampler2D veins;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    diffuseColor.rgb *= .25+.89*texture2D(veins,cut).rgb;
  `,
      )
  }
}

// A short reflected streak follows the viewer across curved gold mouldings.
// Interpolate from the existing vertices, leaving the fragment cost unchanged.
function burnish(group) {
  const brass = group.getObjectByName('Court · brass')
  if (!brass) return
  brass.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <color_vertex>',
      `
      #include <color_vertex>
      vec3 shineDir=normalize(cameraPosition-position);
      float gleam=abs(dot(reflect(-shineDir,normal),vec3(.754,.225,.616)));
      float rim=1.-abs(dot(normal,shineDir));
      vColor.rgb *= .87+.37*rim*rim;
      vColor.rgb += vec3(1.1,.76,.32)*pow(min(gleam,1.),21.);
    `,
    )
  }
}

// Reflect the nearest lantern directly in the marble. This shader decorates
// the existing rose projection rather than rendering the room a second time.
function reflectLamps(group, vein) {
  const floor = group.getObjectByName('Court · floor')
  if (!floor || !vein) return
  const material = floor.material
  const polish = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    polish.call(material, shader, renderer)
    shader.uniforms.floorStone = { value: vein }
    shader.vertexShader =
      'varying vec2 marblePoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        'marblePoint = position.xz;\n#include <project_vertex>',
      )
    shader.fragmentShader =
      'varying vec2 marblePoint; uniform sampler2D floorStone;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec2 delta=marblePoint-cameraPosition.xz;
     vec2 spot=abs(marblePoint+delta*(3.42/max(.16,cameraPosition.y)));
     vec2 gap=vec2(spot.x-5.64,abs(spot.y-8.)-4.);
     float falloff=1./(1.+dot(gap,gap)*1.86);
     float grain=texture2D(floorStone,mat2(.43,-.19,.19,.43)*marblePoint).r;
     float tile=smoothstep(2.31,2.92,min(abs(marblePoint.x),abs(marblePoint.y)));
     float glint=smoothstep(.05,.3,outgoingLight.r-outgoingLight.b);
     outgoingLight*=1.+(grain-.854)*mix(.28,.82,tile);
     outgoingLight+=vec3(.48,.205,.061)*(falloff*falloff+.26*falloff)*grain*(.14+.86*tile+glint);
     #include <opaque_fragment>
   `,
      )
  }
}

// The two bedside candles warm the pillow edges and curtains. Bake the
// indirect colour in local space once, without point lights or shadow maps.
function candleBounce(alcove) {
  const { position, color } = alcove.getObjectByName('Velvet and walnut').geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i)),
      y = position.getY(i),
      z = position.getZ(i)
    const d2 = (x - 1.453) ** 2 + (y - 1.407) ** 2 + (z + 0.747) ** 2
    const glow = 0.108 / (0.196 + d2)
    const shade = 0.64 + 0.36 * T.MathUtils.smoothstep(y, 0, 0.83)
    color.setXYZ(
      i,
      Math.min(1, color.getX(i) * shade + glow),
      Math.min(1, color.getY(i) * shade + glow * 0.32),
      Math.min(1, color.getZ(i) * shade + glow * 0.094),
    )
  }
}

// Drapery ties in at the golden braid, then fans out into a scalloped hem.
function curtain(low) {
  const rows = low ? 9 : 16,
    cols = low ? 11 : 20
  const position = [],
    index = []
  for (let i = 0; i <= rows; i++) {
    const v = i / rows,
      waist = Math.exp(-((v - 0.38) ** 2) * 50)
    for (let j = 0; j <= cols; j++) {
      const u = j / cols - 0.5,
        fold = cos(u * PI * 9)
      position.push(
        u * (0.47 + v * 0.23 - 0.36 * waist),
        0.19 + 2.52 * v + 0.035 * fold * (1 - v),
        0.045 * fold * (1 - 0.7 * waist),
      )
      const k = i * (cols + 1) + j
      if (i && j) index.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function studio(group, low, cloth) {
  const frame = [],
    carved = [],
    glints = [],
    linen = []
  const temp = new T.Object3D()
  const cube = new T.BoxGeometry()
  const jewel = new T.OctahedronGeometry()
  const sphere = new T.SphereGeometry(1, low ? 7 : 10, low ? 4 : 6)
  const rod = new T.CylinderGeometry(1, 1, 1, low ? 6 : 9, 1, true)
  const plane = new T.PlaneGeometry(1, 1)
  const shape = (profile) =>
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      low ? 7 : 11,
    )
  function add(list, g, tint, x, y, z, w = 1, h = w, d = w, yaw = 0, pitch = 0, roll = 0) {
    temp.position.set(x, y, z)
    temp.rotation.set(pitch, yaw, roll, 'YXZ')
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    list.push({ g, color: new T.Color(tint), matrix: temp.matrix.clone() })
  }
  function line(list, c, points, r) {
    const arc = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    add(list, new T.TubeGeometry(arc, low ? 9 : 17, r, low ? 4 : 6), c, 0, 0, 0)
  }
  function build(list, material, name, withUV = false) {
    if (!list.length) return
    const mesh = new T.Mesh(assembleStatic(list, withUV), material)
    mesh.name = name
    group.add(mesh)
    return mesh
  }
  function finish() {
    build(
      frame,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      'Velvet and walnut',
    )
    build(
      carved,
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.39,
        roughness: 0.39,
        side: T.DoubleSide,
      }),
      'Gilded tracery',
    )
    build(
      linen,
      new T.MeshBasicMaterial({ vertexColors: true, map: cloth, side: T.DoubleSide }),
      'Astral embroidery',
      true,
    )
    return build(
      glints,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      'Candlelight',
    )
  }
  return { frame, carved, glints, linen, add, shape, line, finish, cube, jewel, sphere, rod, plane }
}

function bedchamber(group, low, cloth, tex) {
  const alcove = new T.Group()
  alcove.position.set(bed.x, 0, bed.z)
  alcove.rotation.y = -PI / 2
  alcove.name = 'Moonlit alcove'
  group.add(alcove)
  const {
    frame,
    carved,
    glints,
    linen,
    add,
    shape,
    line,
    finish,
    cube,
    jewel,
    sphere,
    rod,
    plane,
  } = studio(alcove, low, cloth)
  const upholstery = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, low ? 1 : 2, r)
  const post = shape([
    [0.11, 0],
    [0.11, 0.15],
    [0.075, 0.22],
    [0.083, 0.82],
    [0.057, 0.91],
    [0.044, 2.45],
    [0.086, 2.52],
    [0.085, 2.78],
    [0, 2.78],
  ])
  const sconce = shape([
    [0.11, 0],
    [0.11, 0.055],
    [0.05, 0.102],
    [0.035, 0.26],
    [0.103, 0.283],
    [0.11, 0.34],
    [0, 0.34],
  ])
  const drape = curtain(low)
  const cushion = upholstery(0.79, 0.236, 0.49, 0.113)
  const trim = new T.TorusGeometry(1, 0.036, 4, low ? 19 : 32)
  // Recessed base and gilded quilt border. The folded cover stops short of
  // the footboard to leave the lighter linen piping visible from the aisle.
  add(linen, plane, 0xffd8b6, 0, 0.009, 0.86, 3.24, 4.92, 1, 0, -PI / 2)
  add(frame, cube, oak, 0, 0.345, 0, 1.99, 0.32, 2.53)
  add(carved, cube, bronze, 0, 0.45, 0, 2.04, 0.041, 2.56)
  add(frame, upholstery(1.94, 0.24, 2.39, 0.108), ivory, 0, 0.608, 0)
  add(frame, upholstery(1.99, 0.232, 1.67, 0.088), nightBlue, 0, 0.741, 0.346)
  add(linen, plane, 0xfff6e5, 0, 0.86, 0.346, 1.83, 1.46, 1, 0, -PI / 2)
  add(frame, upholstery(1.99, 0.088, 0.21, 0.043), 0xb6a3c7, 0, 0.87, -0.421)
  add(frame, cube, oak, 0, 0.541, 1.24, 2.09, 0.645, 0.12)
  add(carved, cube, brass, 0, 0.867, 1.24, 2.14, 0.044, 0.146)
  add(frame, cube, velvet, 0, 0.569, 1.31, 1.74, 0.414, 0.05)
  for (let i = -3; i <= 3; i++) {
    add(carved, jewel, brass, i * 0.218, 0.559, 1.346, i ? 0.034 : 0.089, i ? 0.102 : 0.177, 0.041)
  }
  add(frame, cube, oak, 0, 0.95, -1.212, 2.04, 1.5, 0.135)
  add(frame, upholstery(1.77, 1.02, 0.15, 0.074), velvet, 0, 1.15, -1.103)
  const crest = [
    [-1, 0.83, -1.019],
    [-0.82, 1.74, -1.019],
    [0, 2.021, -1.019],
    [0.82, 1.74, -1.019],
    [1, 0.83, -1.019],
  ]
  line(frame, oak, crest, 0.087)
  line(
    carved,
    brass,
    crest.map(([x, y, z]) => [x, y, z + 0.081]),
    0.027,
  )
  add(carved, trim, brass, 0, 1.43, -1, 0.196)
  add(glints, jewel, 0xffcf73, 0, 1.43, -0.982, 0.072, 0.255, 0.042)
  add(frame, cube, nightBlue, 0, 2.723, 0, 2.28, 0.132, 2.772)
  add(frame, cube, nightBlue, 0, 2.586, 0, 1.974, 0.241, 2.633)
  for (const s of [-1, 1]) {
    add(frame, cushion, 0xf9e2bd, s * 0.437, 0.842, -0.777, 1, 1, 1, 0.079 * s, 0.37)
    add(frame, sphere, 0x6084a3, s * 0.392, 0.97, -0.677, 0.276, 0.172, 0.171, 0.16 * s)
    add(carved, jewel, brass, s * 0.392, 1.01, -0.506, 0.06, 0.077, 0.017)
    for (const end of [-1, 1]) {
      const x = s * 1.005,
        z = end * 1.238
      add(frame, post, oak, x, 0, z)
      for (const y of [0.158, 0.842, 2.49, 2.77])
        add(carved, rod, brass, x, y, z, 0.098, 0.057, 0.098)
      add(carved, sphere, brass, x, 2.872, z, 0.094)
      add(carved, jewel, brass, x, 3.006, z, 0.052, 0.11, 0.052)
      add(frame, drape, velvet, x + s * 0.1, 0, end * 0.911, 1, 1, 1, PI * 0.5)
      add(carved, cube, brass, x + s * 0.1, 1.149, end * 0.911, 0.15, 0.053, 0.352)
      add(carved, cube, brass, x + s * 0.097, 2.666, 0, 0.062, 0.089, 2.736)
    }
    add(carved, cube, brass, 0, 2.665, s * 1.367, 2.26, 0.084, 0.06)
    const swag = [
      [-1.08, 2.69, s * 1.334],
      [-0.55, 2.448, s * 1.334],
      [0, 2.337, s * 1.334],
      [0.55, 2.448, s * 1.334],
      [1.08, 2.69, s * 1.334],
    ]
    line(frame, nightBlue, swag, 0.158)
    line(
      carved,
      brass,
      swag.map(([x, y, z]) => [x, y - 0.101, z + s * 0.126]),
      0.018,
    )
    add(carved, jewel, brass, 0, 2.211, s * 1.38, 0.057, 0.13, 0.052)
    const x = s * 1.453
    add(frame, cube, oak, x, 0.35, -0.813, 0.59, 0.7, 0.72)
    add(carved, cube, bronze, x, 0.7, -0.813, 0.664, 0.072, 0.781)
    for (let j = 0; j < 2; j++) {
      add(frame, cube, 0x833e2a, x, 0.21 + j * 0.285, -0.431, 0.496, 0.235, 0.065)
      add(carved, sphere, brass, x, 0.21 + j * 0.285, -0.371, 0.04)
    }
    add(carved, sconce, brass, x, 0.745, -0.821)
    add(glints, rod, 0xffe7ac, x, 1.201, -0.821, 0.063, 0.246, 0.063)
    add(glints, jewel, 0xffae34, x, 1.399, -0.821, 0.051, 0.119, 0.05)
  }
  for (let i = 0; i < 3; i++) {
    add(
      frame,
      cube,
      [0x205753, velvet, 0x245287][i],
      1.44,
      0.787 + 0.099 * i,
      -0.602,
      0.39,
      0.093,
      0.191,
      0.06 * i,
    )
    add(carved, cube, ivory, 1.44, 0.784 + 0.099 * i, -0.597, 0.393, 0.051, 0.208, 0.06 * i)
  }
  add(carved, trim, brass, 0, 1.41, -1, 0.139)
  // A single sprite batch gives the candle wax a warm halo without adding
  // a new light or a second render of the furniture.
  if (tex) {
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1.453, 1.407, -0.747, 1.453, 1.407, -0.747], 3),
    )
    const flame = new T.Points(
      g,
      new T.PointsMaterial({
        map: tex,
        color: 0xffac4c,
        transparent: true,
        depthWrite: false,
        size: 1.68,
        opacity: 0.82,
        blending: T.AdditiveBlending,
      }),
    )
    flame.name = 'Bedside glow'
    alcove.add(flame)
  }

  return finish()
}

function nave(group, low, fabric) {
  const { carved, glints, linen, add, finish, jewel, sphere, rod, plane } = studio(
    group,
    low,
    fabric,
  )
  // Inset star-cut keystones and a finely beaded brass bezel around the
  // rose clock. The dial and both hands stay clear of the rim.
  for (const r of [5.47, 5.74]) {
    const circle = new T.TorusGeometry(r, 0.038, 4, low ? 52 : 92)
    add(carved, circle, brass, 0, 9.05, -16.38)
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24
    const x = 5.595 * cos(a),
      y = 9.05 + 5.595 * sin(a)
    add(carved, jewel, brass, x, y, -16.29, 0.097, i % 4 ? 0.14 : 0.299, 0.096, 0, 0, a - PI / 2)
    if (i % 4 === 0)
      add(glints, sphere, 0x8acafa, x, y, -16.195, 0.049, 0.082, 0.044, 0, 0, a - PI / 2)
  }
  // Slender brass fillets follow the profile of the pillars. Leave the aisle
  // free for the two rows of windows and the moving clock shadow.
  for (const x of [-6.6, 6.6])
    for (const z of [-12, -4, 4, 12]) {
      for (const face of [-1, 1]) {
        add(
          linen,
          plane,
          0xffeacc,
          x - Math.sign(x) * 0.96,
          7.253,
          z + face * 1.021,
          0.962,
          2.641,
          1,
          face > 0 ? 0 : PI,
        )
      }
      const n = low ? 8 : 12
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * PI) / n
        const col = x + 0.505 * cos(a),
          d = z + 0.505 * sin(a)
        add(carved, rod, bronze, col, 3.024, d, 0.021, 2.993, 0.021)
        add(carved, jewel, brass, col, 1.706, d, 0.069, 0.185, 0.073, a)
        add(carved, jewel, brass, col, 4.352, d, 0.075, 0.217, 0.073, a)
      }
      // Rails, copper leaf and prism on the inward face of the lantern.
      const toward = -Math.sign(x)
      for (const y of [3.13, 3.71]) {
        add(carved, rod, brass, x + toward * 0.96, y, z, 0.331, 0.057, 0.331)
      }
      add(carved, jewel, brass, x + toward * 1.24, 3.419, z, 0.056, 0.21, 0.118)
      add(glints, jewel, 0xffdda3, x + toward * 1.292, 3.419, z, 0.024, 0.119, 0.061)
      add(carved, jewel, bronze, x + toward * 0.933, 2.799, z, 0.112, 0.279, 0.095)
    }
  finish()
}
export function decorateCourt(hall, tex, low) {
  const { vein, fabric } = courtFinishes(low)
  decorateStone(hall.group, vein)
  if (!low) {
    reflectLamps(hall.group, vein)
    burnish(hall.group)
  }
  nave(hall.group, low, fabric)
  const candles = bedchamber(hall.group, low, fabric, tex)
  candleBounce(candles.parent)
  const halo = candles.parent.getObjectByName('Bedside glow')
  return (time, p, night) => {
    // Frustum culling is per batch, so an approaching player never sees the bed pop in.
    if (halo) halo.material.opacity = (night ? 0.91 : 0.72) + 0.07 * sin(time * 8.4)
    candles.material.color.setScalar(
      (night ? 2.45 : 1.71) + 0.19 * sin(7.51 * time) + 0.081 * cos(16.8 * time),
    )
  }
}
