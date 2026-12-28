import * as T from 'three'
import { assembleStatic } from './static-batch.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const beams = 0x532a2c,
  rafters = 0x91503c,
  cedar = 0xa36040,
  dark = 0x273444,
  cream = 0xefd29a,
  tile = 0x3d394e,
  linen = 0xffde9f,
  scarlet = 0xa53227,
  trim = 0x246761,
  gold = 0xe6ad4c,
  copper = 0xac6033,
  bright = 0xffcc76

// Crooked rooflines, eaves and barge boards follow the same curved ridge.
// Project the boards beyond the render on both ends to silhouette the gable.
function gable(k) {
  const { put, shell, detail, lights, cube, gem, wall, pole } = k
  const z = -10.38,
    depth = 12.5
  const pitch = (t) => 5.39 + 7.76 * (1 - t) ** 1.49 + 0.71 * t ** 9
  for (const side of sides) {
    const n = 8,
      step = 6.57 / n
    for (let i = 0; i < n; i++) {
      const l = i * step,
        h = (i + 1) * step
      const y = pitch(i / n),
        drop = pitch((i + 1) / n) - y,
        tilt = side * Math.atan2(drop, step)
      const length = Math.hypot(step, drop)
      const x = side * (l + h) * 0.5
      const piece = (batch, c, offset, z, thick, w) =>
        put(batch, cube, c, x, y + drop * 0.5 + offset, z, length + 0.091, thick, w, tilt)
      piece(shell, i % 2 ? 0x4e4758 : tile, 0, z, 0.33, depth)
      if (i < 6) {
        const geometry = new T.BoxGeometry(step, 1, 10.12)
        const p = geometry.attributes.position
        for (let j = 0; j < p.count; j++) {
          const u = (p.getX(j) * side) / step + 0.5
          p.setY(j, p.getY(j) < 0 ? 5.23 : y + drop * u)
        }
        geometry.computeVertexNormals()
        put(shell, geometry, cream, x, 0, z, 1)
      }
      for (const end of sides) {
        const face = z + end * depth * 0.5
        piece(shell, beams, -0.044, face, 0.52, 0.32)
        piece(detail, copper, 0.08, face + 0.19 * end, 0.085, 0.081)
        piece(detail, gold, -0.18, face + 0.19 * end, 0.064, 0.074)
      }
      if (i < 6) {
        const height = y + drop * 0.5 - 5.15
        for (const s of sides)
          put(shell, cube, beams, x, 5.15 + height * 0.5, z + s * 5.13, 0.18, height, 0.17)
      }
      for (let j = 0; j < 8; j++) piece(detail, 0x332f42, 0.182, z - 5.41 + j * 1.55, 0.049, 0.102)
    }
    for (const end of sides) {
      const face = z + end * 5.16
      for (const v of [5.58, 8.36, 10.54]) {
        const length = v > 9 ? 1.43 : v > 6 ? 2.78 : 4.89
        put(shell, cube, beams, side * length * 0.5, v, face, length, 0.21, 0.226)
      }
      pole(shell, rafters, [side * 1.32, 5.66, face], [side * 3.35, 7.69, face], 0.17, cube)
      pole(detail, rafters, [side * 0.12, 8.42, face], [side * 1.49, 10.44, face], 0.142, cube)
    }
    wall(side * 3.38, z, 3.41, 10.16, 5.22, 8.84)
    put(shell, cube, beams, side * 4.83, 5.39, z, 0.47, 0.36, 12.26)
  }
  wall(0, z, 3.45, 11.71, 5.3, 13.11)
  put(shell, cube, copper, 0, 13.18, z, 0.42, 0.48, depth + 0.43)
  for (const end of sides) {
    const p = z + end * depth * 0.5
    pole(shell, gold, [0, 12.54, p], [0, 14.57, p], 0.068)
    put(shell, gem, gold, 0, 13.53, p, 0.279, 0.61, 0.279)
    put(lights, gem, bright, 0, 14.42, p, 0.178, 0.47, 0.177)
  }
  // A small openwork weather vane bearing a curved bough.
  const front = z + depth * 0.5
  pole(detail, gold, [-0.86, 13.99, front], [0.88, 14.24, front], 0.047)
  put(detail, gem, gold, 0.87, 14.24, front, 0.48, 0.17, 0.063, 0.143)
  for (let j = 0; j < 3; j++)
    put(detail, gem, trim, -0.59 - 0.14 * j, 13.987 - 0.02 * j, front, 0.122, 0.36, 0.069, 0.79)
}

function millFace(k) {
  const { put, pole, shell, detail, lights, cube, gem, rim, ring, wall, post, lamp } = k
  const mid = -10.38
  put(shell, cube, 0x755862, 0, 0.59, mid, 10.34, 1.33, 10.58)
  put(shell, cube, cream, 0, 3.26, mid, 9.87, 4.21, 10.12)
  wall(0, mid, 10.22, 10.54, 0, 5.32)
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 1.09 + (j % 2 ? 0.144 : -0.144)
      put(
        detail,
        cube,
        [0xb59d8e, 0x95828a, 0x957978][(i + j) % 3],
        x,
        j * 0.308 + 0.164,
        -5.044,
        1.063,
        0.29,
        0.187,
      )
    }
  }
  for (const end of sides) {
    const z = mid + 5.136 * end
    for (const y of [1.21, 4.8, 5.26]) put(shell, cube, beams, 0, y, z, 10.48, 0.21, 0.26)
    for (let i = -2; i <= 2; i++) {
      put(shell, cube, beams, i * 2.39, 2.84, z, 0.256, 5.52, 0.27)
      if (!i) continue
      const x = Math.sign(i) * (Math.abs(i) - 0.5) * 2.39
      put(detail, cube, trim, x, 3.09, z + end * 0.08, 1.77, 2.54, 0.25)
      put(lights, cube, 0xe68d3c, x, 3.11, z + 0.25 * end, 1.34, 2.13, 0.06)
      put(detail, cube, beams, x, 3.11, z + 0.291 * end, 0.112, 2.28, 0.062)
      for (let j = -1; j <= 1; j++)
        put(detail, cube, beams, x, 3.11 + 0.558 * j, z + 0.29 * end, 1.37, 0.08, 0.075)
      put(detail, cube, rafters, x, 1.88, z + 0.211 * end, 1.96, 0.21, 0.47)
    }
    const x = end
    for (const y of [1.19, 3.07, 5.21])
      put(shell, cube, beams, x * 4.917, y, mid, 0.23, 0.24, 10.28)
    for (let i = -2; i <= 2; i++)
      put(shell, cube, beams, x * 4.917, 3.24, mid + 2.42 * i, 0.232, 4.1, 0.234)
    for (const side of sides) {
      const u = x * 5
      put(lights, cube, bright, u, 3.11, mid + side * 2.41, 0.12, 2.34, 1.77)
      put(detail, cube, beams, u, 3.11, mid + side * 2.41, 0.22, 2.63, 0.14)
    }
  }
  // A tapered masonry chimney against the ridge.
  for (let j = 0; j < 10; j++) {
    put(
      shell,
      cube,
      j % 2 ? 0x956768 : 0xaa7460,
      3.83,
      7.62 + j * 0.57,
      -12.7,
      1.61 - j * 0.049,
      0.563,
      1.64 - j * 0.054,
    )
  }
  for (const y of [9.47, 12.31, 13.11]) put(detail, cube, beams, 3.83, y, -12.7, 1.59, 0.21, 1.57)
  put(shell, cube, dark, 3.83, 13.34, -12.7, 1.76, 0.28, 1.74)
  wall(3.83, -12.7, 1.5, 1.5, 8, 13.48)
  // Fruit and leaves in stained glass, with a brass sunburst surround.
  const cy = 8.295
  put(shell, rim, beams, 0, cy, -5.06, 2.04, 2.04, 0.59)
  put(shell, rim, trim, 0, cy, -4.71, 1.86, 1.86, 0.222)
  put(detail, ring, gold, 0, cy, -4.51, 1.923)
  put(detail, ring, copper, 0, cy, -4.51, 1.547)
  for (let j = 0; j < 24; j++) {
    const a = (PI * j) / 12
    put(
      lights,
      gem,
      j % 3 ? bright : 0xef8b28,
      1.718 * cos(a),
      cy + 1.718 * sin(a),
      -4.477,
      0.12,
      0.057,
      0.032,
      a,
    )
  }
  for (const d of sides) {
    put(
      lights,
      k.sphere,
      d === 1 ? 0xe64a11 : 0xef721b,
      d * 0.384,
      cy - 0.305,
      -4.514,
      0.692,
      0.773,
      0.279,
      d * -0.439,
    )
    put(
      lights,
      gem,
      d === 1 ? 0x9adc8e : 0x8ecdb1,
      d * 0.563,
      cy + 0.726,
      -4.49,
      0.284,
      0.581,
      0.076,
      d * -0.941,
    )
  }
  pole(detail, copper, [0, cy + 0.15, -4.328], [0.1, cy + 1.243, -4.321], 0.069)
  put(detail, gem, linen, -0.57, cy + 0.04, -4.251, 0.093, 0.189, 0.047, -0.58)
  // Open shop canopy. The player can walk behind the press.
  for (const side of sides) {
    const x = side * 4.9
    post(x, -0.27, 0.27, 4.26)
    put(shell, cube, beams, x, 2.036, -0.27, 0.42, 4.36, 0.42)
    put(detail, cube, copper, x, 0.36, -0.27, 0.56, 0.79, 0.56)
    for (const y of [0.79, 2.87, 3.31]) put(detail, cube, trim, x, y, -0.27, 0.49, 0.186, 0.49)
    pole(shell, rafters, [x, 2.2, -0.27], [x - side * 1.58, 4.08, -0.27], 0.211, cube)
    pole(shell, rafters, [x, 2.56, -0.27], [x, 4.88, -3.91], 0.218, cube)
    lamp(side * 2.31, 2.71, -0.34, 0.34)
    pole(detail, copper, [side * 2.31, 3.34, -0.34], [side * 2.31, 4.06, -0.34], 0.042)
  }
  put(shell, cube, beams, 0, 4.06, -0.27, 10.48, 0.33, 0.37)
  const flap = new T.CylinderGeometry(1, 1, 1, 8, 1, false, PI / 2, PI).rotateX(PI / 2)
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.76,
      c = i % 2 ? linen : scarlet
    put(shell, cube, c, x, 4.98, -2.441, 0.758, 0.156, 6.49, 0, 0, 0.277)
    put(detail, cube, c, x, 3.974, 0.659, 0.758, 0.306, 0.073)
    put(detail, flap, c, x, 3.821, 0.661, 0.379, 0.318, 0.075)
    put(detail, gem, gold, x, 3.541, 0.703, 0.037, 0.1, 0.033)
  }
  wall(0, -2.46, 11.39, 6.54, 3.58, 5.69)
}

export function ciderMill(kit) {
  gable(kit)
  millFace(kit)
}

export function waterWheel(k, clock, dusk, texture) {
  const { put, pole, shell, detail, lights, cube, gem, rim, wall, ring } = k
  const x = -8.31,
    y = 3.57,
    z = -6.31
  const parts = []
  for (const s of sides) {
    // Each oak bucket spans two polygonal rims. Brass rivets stay
    // attached to the rotating batch at every level of detail.
    for (let j = 0; j < 20; j++) {
      const a = (PI * j) / 10
      put(
        parts,
        cube,
        beams,
        2.83 * cos(a),
        2.83 * sin(a),
        s * 0.71,
        0.895,
        0.231,
        0.173,
        a + PI / 2,
      )
      put(
        parts,
        cube,
        copper,
        2.85 * cos(a),
        2.85 * sin(a),
        s * 0.817,
        0.913,
        0.062,
        0.053,
        a + PI / 2,
      )
      put(parts, gem, gold, 2.85 * cos(a), 2.85 * sin(a), s * 0.875, 0.071, 0.071, 0.046)
      if (s === 1)
        put(parts, cube, cedar, 2.97 * cos(a), 2.97 * sin(a), 0, 0.59, 0.111, 1.73, a - 0.33)
      if (j % 2) continue
      pole(
        parts,
        rafters,
        [0.37 * cos(a), 0.37 * sin(a), s * 0.535],
        [2.83 * cos(a), 2.83 * sin(a), s * 0.677],
        0.232,
        cube,
      )
      pole(
        parts,
        copper,
        [0.42 * cos(a), 0.42 * sin(a), s * 0.68],
        [2.81 * cos(a), 2.81 * sin(a), s * 0.81],
        0.054,
        cube,
      )
    }
  }
  put(parts, rim, trim, 0, 0, 0, 0.734, 0.734, 1.678)
  put(parts, ring, gold, 0, 0, 0.846, 0.632)
  put(parts, rim, cedar, 0, 0, 0.89, 0.378, 0.378, 0.097)
  put(parts, gem, gold, 0, 0, 1, 0.294, 0.294, 0.18)
  const wheel = new T.Mesh(
    assembleStatic(parts),
    new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x271617 }),
  )
  wheel.name = 'Amberwind · wheel'
  wheel.position.set(x, y, z)
  wall(x, z, 6.55, 2.13, 0, 6.81)
  // Discharge from the high channel over the left-hand buckets.
  const lip = x - 2.82
  for (const s of sides) {
    const lx = lip + 0.62 * s
    put(shell, cube, rafters, lx, 7.183, -11.352, 0.125, 0.52, 9.377)
    put(shell, cube, beams, lx, 3.5, -10.22, 0.26, 7.26, 0.3)
    put(shell, cube, beams, lx, 3.5, -15.23, 0.26, 7.26, 0.3)
    pole(detail, cedar, [lx, 4.61, -10.22], [lx, 7.04, -7.42], 0.195, cube)
    put(detail, cube, copper, lx, 6.89, -10.22, 0.34, 0.26, 0.41)
    put(detail, cube, copper, lx, 6.89, -15.23, 0.34, 0.26, 0.41)
    put(shell, cube, 0x65757a, x, 0.39, z + 1.64 * s, 8.44, 0.91, 0.2)
    put(detail, cube, trim, x, 0.84, z + 1.64 * s, 8.48, 0.16, 0.31)
    put(shell, cube, 0x817e7f, x + 4.12 * s, 0.39, z, 0.2, 0.91, 3.26)
  }
  for (const h of [-10.22, -15.23]) wall(lip, h, 1.66, 0.37, 0, 6.89)
  wall(lip, -11.352, 1.52, 9.4, 6.83, 7.63)
  wall(x, z, 8.44, 3.42, 0, 0.96)
  put(shell, cube, beams, lip, 6.994, -11.352, 1.42, 0.18, 9.372)
  put(detail, cube, trim, x, 1.89, z - 1.32, 0.567, 3.72, 0.396)
  put(shell, cube, beams, x, 3.53, z - 1.12, 0.53, 0.58, 2.25)
  for (const s of sides) {
    pole(detail, rafters, [x + 1.77 * s, 0.372, z - 1.32], [x, 3.29, z - 1.32], 0.279, cube)
    put(lights, gem, bright, x + 3.34 * s, 0.92, z + 1.61, 0.061, 0.138, 0.083)
  }
  const stream = []
  put(stream, cube, 0x6fd3d1, x, 0.695, z, 8.311, 0.22, 3.062)
  put(stream, cube, 0xbce4dc, lip, 7.11, -11.35, 1.11, 0.112, 9.456)
  for (let i = -3; i <= 3; i++) {
    const u = lip + 0.169 * i
    const land = x - 3.47 + 0.071 * i
    pole(stream, i % 2 ? 0x82cece : 0x6ec2c0, [u, 7.16, -6.66], [u, 6.92, -6.08], 0.171, cube)
    pole(stream, i % 2 ? 0x82ced2 : 0xa9e4dc, [u, 6.92, -6.08], [u, 4.94, -5.81], 0.17, cube)
    pole(stream, i % 2 ? 0x89cfd4 : 0xbfe6dc, [u, 4.94, -5.81], [land, 3.71, -5.8], 0.12, cube)
    pole(stream, i % 2 ? 0x91ccd1 : 0x63b5bc, [land, 3.71, -5.8], [land, 0.79, -5.61], 0.084, cube)
    put(stream, k.pebble, 0xbbe8d8, land, 0.81, -5.61 + 0.217 * cos(i), 0.274, 0.22, 0.297)
  }
  const flow = new T.MeshBasicMaterial({ vertexColors: true })
  flow.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock, dusk, grain: { value: texture } })
    shader.vertexShader =
      'varying vec3 channel;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nchannel=position;',
      )
    shader.fragmentShader =
      'uniform float clock,dusk; uniform sampler2D grain; varying vec3 channel;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=channel;
      float pool=step(p.y,1.12);
      vec2 delta=mix(vec2(p.x*1.2,p.y*.21+clock*.59),vec2(p.x*.18,p.z*.5-clock*.12),pool);
      float foam=texture2D(grain,delta).g;
      float rings=length(p.xz-vec2(-11.78,-5.61));
      float crest=.65*pow(.5+.5*sin(12.*rings-6.*clock),8.)*exp(-.8*rings)*pool;
      outgoingLight*=mix(.9,.31,dusk)*(.48+.92*foam);
      outgoingLight+=vec3(.86,1.,1.)*(crest+.41*smoothstep(.67,.76,foam));
      #include <opaque_fragment>
   `,
      )
  }
  const water = new T.Mesh(assembleStatic(stream), flow)
  water.name = 'Amberwind · millrace'
  return { wheel, water }
}
