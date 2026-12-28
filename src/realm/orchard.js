import * as T from 'three'
import { assembleStatic } from './static-batch.js'
import { geometry } from './forest-shapes.js'
import { prng } from './valley.js'
import { plantOrchard, windfalls } from './orchard-trees.js'
import { ciderMill, waterWheel } from './orchard-mill.js'

const timber = 0x643630,
  cedar = 0xa55c3a,
  gold = 0xf4b955,
  copper = 0xba6a32
const trim = 0x265250,
  green = 0x337c65,
  stone = 0x787581
const warm = 0xffb349
const { sin, cos, PI } = Math

// The walls, tools and fruit share one set of primitives. Bake them by
// material and visibility range once rather than traversing an orchard
// full of individual objects every frame.
function workshop(site, low) {
  const shell = [],
    detail = [],
    lights = [],
    ripe = [],
    basket = [],
    jug = [],
    mash = []
  const glows = [],
    solids = [],
    lintels = []
  const post = (x, z, r, top) => solids.push({ x: x + site.x, z: z + site.z, r, top: top + site.y })
  const wall = (x, z, w, d, bottom, top) =>
    lintels.push({ x: x + site.x, z: z + site.z, w, d, bottom: bottom + site.y, top: top + site.y })
  const cube = new T.BoxGeometry()
  const gem = new T.OctahedronGeometry()
  const pebble = new T.IcosahedronGeometry(1)
  const tube = new T.CylinderGeometry(1, 1, 1, low ? 8 : 12)
  const spike = new T.ConeGeometry(1, 1, low ? 6 : 9)
  const rim = new T.CylinderGeometry(1, 1, 1, low ? 16 : 24).rotateX(PI / 2)
  const ring = new T.TorusGeometry(1, 0.045, 4, low ? 20 : 30)
  const sphere = new T.SphereGeometry(1, low ? 6 : 9, low ? 4 : 6)
  const wire = new T.CylinderGeometry(1, 1, 1, low ? 4 : 6, 1, true)
  const fruit = new T.LatheGeometry(
    [
      [0.001, -0.76],
      [0.55, -0.86],
      [0.91, -0.47],
      [1, 0.31],
      [0.82, 0.79],
      [0.41, 0.91],
      [0.001, 0.68],
    ].map((p) => new T.Vector2(...p)),
    low ? 6 : 9,
  )
  const piece = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    v = new T.Vector3()
  const add = (batch, g, c) => {
    piece.updateMatrix()
    batch.push({ g, color: new T.Color(c), matrix: piece.matrix.clone() })
  }
  function put(batch, g, c, x, y, z, w, h = w, d = w, roll = 0, yaw = 0, pitch = 0) {
    piece.position.set(x, y, z)
    piece.scale.set(w, h, d)
    piece.rotation.set(pitch, yaw, roll, 'YXZ')
    add(batch, g, c)
  }
  function pole(batch, c, a, b, r, shape = wire) {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    piece.position.set(...a).addScaledVector(v, 0.5)
    piece.scale.set(r, v.length() + r * 0.18, r)
    piece.quaternion.setFromUnitVectors(up, v.normalize())
    add(batch, shape, c)
  }
  function branch(batch, c, path, widths, sides = 5) {
    const wood = geometry()
    wood.trunk(
      path.map((p) => new T.Vector3(...p)),
      widths,
      sides,
    )
    batch.push({ g: wood.finish(), color: new T.Color(c) })
  }
  function lamp(x, y, z, r) {
    put(lights, sphere, warm, x, y, z, r, 1.4 * r, r)
    put(shell, spike, copper, x, y + 1.52 * r, z, 1.23 * r, 1.31 * r, 1.23 * r)
    put(detail, tube, gold, x, y + 0.94 * r, z, r, 0.17 * r, r)
    put(detail, tube, trim, x, y - 1.21 * r, z, 0.79 * r, 0.43 * r, 0.79 * r)
    put(lights, gem, 0xff7438, x, y - 1.88 * r, z, 0.3 * r, 0.61 * r, 0.3 * r)
    for (const s of [-1, 1])
      put(detail, wire, timber, x + 0.86 * s * r, y, z + 0.41 * r, 0.082 * r, 2.17 * r, 0.082 * r)
    glows.push([x, y, z, r])
  }
  function apple(batch, x, y, z, r, c, leaf = true) {
    put(batch, fruit, c, x, y, z, r, r, r, -0.12)
    if (leaf) {
      put(batch, wire, timber, x + 0.12 * r, y + r, z, 0.088 * r, 0.85 * r, 0.088 * r, -0.32)
      put(batch, gem, 0x7ba53d, x + 0.56 * r, y + 1.22 * r, z, 0.22 * r, 0.57 * r, 0.43 * r, -1.02)
    }
  }
  return {
    low,
    shell,
    detail,
    lights,
    ripe,
    basket,
    jug,
    mash,
    glows,
    solids,
    lintels,
    post,
    wall,
    put,
    pole,
    branch,
    lamp,
    apple,
    cube,
    gem,
    pebble,
    tube,
    spike,
    rim,
    ring,
    sphere,
    wire,
  }
}

function pressingRoom(kit) {
  const {
    shell,
    detail,
    lights,
    basket,
    jug,
    mash,
    post,
    wall,
    put,
    pole,
    apple,
    cube,
    tube,
    wire,
    sphere,
    gem,
    ring,
  } = kit
  const z = -1.4
  // An old screw press, with a beech basket, hoops and a copper spout.
  wall(0, z, 2.52, 1.82, 0, 2.9)
  put(shell, cube, timber, 0, 0.51, z, 2.64, 0.27, 1.62)
  for (const s of [-1, 1]) {
    put(shell, cube, cedar, 1.09 * s, 1.26, z, 0.23, 2.61, 0.33)
    put(shell, cube, timber, 0.91 * s, 0.2, z, 0.45, 0.44, 1.68)
    for (const y of [0.21, 0.67, 2.4]) put(detail, cube, copper, 1.09 * s, y, z, 0.29, 0.135, 0.39)
    put(detail, gem, gold, 1.09 * s, 2.37, z + 0.21, 0.059, 0.12, 0.036)
  }
  put(shell, cube, timber, 0, 2.37, z, 2.83, 0.31, 0.42)
  put(detail, cube, copper, 0, 2.37, z + 0.21, 1.85, 0.072, 0.063)
  put(detail, tube, trim, 0, 2.08, z, 0.24, 0.29, 0.24)
  put(shell, tube, gold, 0, 2.27, z, 0.1, 1.14, 0.1)
  for (let i = 0; i < 10; i++)
    put(detail, tube, copper, 0, 1.75 + i * 0.109, z, 0.14, 0.058, 0.14, 0.17)
  pole(detail, trim, [-0.81, 2.79, z - 0.29], [0.81, 2.79, z + 0.29], 0.06)
  for (const s of [-1, 1]) put(detail, sphere, copper, 0.81 * s, 2.79, z + 0.29 * s, 0.113)
  put(shell, tube, timber, 0, 1.76, z, 0.639, 0.18, 0.639)
  put(detail, tube, trim, 0, 0.66, z, 0.857, 0.08, 0.857)
  put(shell, tube, 0x412735, 0, 0.98, z, 0.64, 0.63, 0.64)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    put(
      detail,
      cube,
      i % 2 ? 0xe79a54 : 0xbb6d3e,
      0.65 * sin(a),
      1.023,
      z + 0.65 * cos(a),
      0.215,
      0.69,
      0.11,
      0,
      a,
    )
  }
  for (const y of [0.8, 1.24]) put(detail, tube, trim, 0, y, z, 0.738, 0.086, 0.738)
  put(detail, tube, gold, 0, 1.04, z, 0.768, 0.043, 0.768)
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * PI) / 7
    apple(
      basket,
      0.446 * sin(a),
      1.389,
      z + 0.446 * cos(a),
      0.157,
      i % 2 ? 0xff6640 : 0xffae3c,
      false,
    )
  }
  pole(detail, copper, [0, 0.77, z + 0.675], [0, 0.77, z + 1.088], 0.077, tube)
  put(detail, tube, copper, 0, 0.7, z + 1.085, 0.078, 0.15, 0.078)
  put(detail, sphere, 0x236463, 0, 0.24, z + 1.09, 0.32, 0.28, 0.32)
  put(detail, tube, green, 0, 0.46, z + 1.09, 0.211, 0.13, 0.211)
  put(detail, tube, gold, 0, 0.539, z + 1.09, 0.245, 0.049, 0.245)
  put(detail, tube, timber, 0, 0.569, z + 1.09, 0.211, 0.012, 0.211)
  put(detail, ring, copper, 0.273, 0.317, z + 1.14, 0.169)
  put(jug, tube, warm, 0, 0.585, z + 1.09, 0.207, 0.024, 0.207)
  put(jug, wire, warm, 0, 0.612, z + 1.089, 0.026, 0.075, 0.026)
  put(jug, gem, warm, 0, 0.23, z + 1.42, 0.071, 0.133, 0.036)
  // Keep the trough flat across the pen side so the two animals can
  // reach either end without leaving their lanes.
  const x = -12
  wall(x, 0, 1.25, 3.12, 0, 0.81)
  put(shell, cube, 0x555062, x, 0.34, 0, 1.14, 0.56, 2.93)
  put(detail, cube, 0x2c282b, x, 0.62, 0, 1.14, 0.02, 2.93)
  for (const s of [-1, 1]) {
    put(shell, cube, stone, x + 0.56 * s, 0.52, 0, 0.142, 0.5, 3.06)
    put(shell, cube, stone, x, 0.52, 1.46 * s, 1.19, 0.5, 0.17)
    put(detail, cube, copper, x + 0.56 * s, 0.76, 0, 0.162, 0.062, 3.07)
    put(detail, cube, gold, x, 0.755, 1.46 * s, 1.26, 0.069, 0.18)
    put(detail, cube, 0x524e5a, x, 0.13, s * 0.98, 1.31, 0.28, 0.47)
    put(lights, gem, warm, x, 0.473, 1.575 * s, 0.133, 0.206, 0.08)
  }
  put(mash, cube, 0xdf9242, x, 0.648, 0, 0.947, 0.052, 2.74)
  const random = prng(7293)
  for (let i = 0; i < 20; i++)
    put(
      mash,
      kit.pebble,
      i % 2 ? 0xffb242 : 0xb43a32,
      x + 0.6 * random() - 0.3,
      0.69,
      2.46 * random() - 1.23,
      0.12,
      0.09,
      0.13,
    )
  // Two small portions beside the trough meet the grazing animation.
  // These share the trough batch and disappear along with the meal.
  for (const side of [-1, 1]) {
    const u = -14.48,
      v = 2.18 * side
    put(mash, kit.pebble, 0xcf8238, u, 0.049, v, 0.57, 0.089, 0.45)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      put(
        mash,
        gem,
        i % 2 ? 0xf4bc4f : 0xce892e,
        u + 0.39 * sin(a),
        0.093,
        v + 0.32 * cos(a),
        0.28,
        0.052,
        0.064,
        0.079,
        a,
      )
    }
    apple(mash, u - 0.12, 0.147, v + 0.093, 0.121, 0xffb82a, false)
    apple(mash, u + 0.29, 0.145, v - 0.112, 0.108, 0xc83420, false)
  }
  for (const side of [-1, 1]) {
    const u = side * 3.96
    post(u, z - 0.4, 0.52, 1.55)
    for (let i = 0; i < 3; i++) {
      const y = 0.306 + i * 0.5
      put(detail, cube, 0x623723, u, y, z - 0.4, 1.15, 0.46, 0.87)
      for (const offset of [-0.125, 0.04, 0.19])
        put(detail, cube, cedar, u, y + offset, z + 0.041, 1.16, 0.119, 0.073)
      for (const s of [-1, 1])
        put(detail, cube, 0xdb9257, u + 0.518 * s, y, z + 0.07, 0.142, 0.516, 0.142)
      if (i === 2)
        for (let j = -2; j <= 2; j++)
          apple(detail, u + 0.21 * j, 1.55, z - 0.25, 0.129, j % 2 ? 0xb62f33 : 0xe99425, j === 1)
    }
  }
}

function lane(kit) {
  const { low, shell, detail, put, post, cube, pebble, gem, branch, lamp } = kit
  const rand = prng(8366)
  // Weathered sandstone with alternating brick courses and an inlaid
  // center, laid very close to the terrain so walking remains continuous.
  for (let i = 0; i < 27; i++) {
    const z = -3.2 + i * 0.908
    for (let j = -2; j <= 2; j++) {
      put(
        detail,
        cube,
        [0xb89074, 0xcc9c71, 0xbd9273, 0xab8069][Math.floor(rand() * 4)],
        j * 1.594 + 0.032 * (i % 2),
        -0.019,
        z,
        1.572,
        0.121 + 0.014 * rand(),
        0.883,
      )
    }
    if (i % 2) put(detail, gem, 0xddad73, 0, 0.058, z, 0.382, 0.018, 0.404, PI * 0.02)
  }
  for (const s of [-1, 1]) {
    put(detail, cube, trim, s * 3.59, 0.043, 8.6, 0.2, 0.032, 24.36)
    put(detail, cube, copper, s * 3.74, 0.047, 8.6, 0.08, 0.036, 24.36)
    for (const z of [6.91, 13.5, 19.9]) {
      const x = s * 5.35
      post(x, z, 0.227, 2.69)
      branch(
        shell,
        timber,
        [
          [x, 0, z],
          [x, 1.9, z],
          [x - 0.1 * s, 2.53, z],
          [x - 0.75 * s, 2.82, z],
          [x - 1 * s, 2.55, z],
        ],
        [0.16, 0.13, 0.128, 0.1, 0.034],
      )
      put(detail, kit.tube, copper, x, 0.264, z, 0.242, 0.56, 0.242)
      put(detail, kit.tube, trim, x, 1.8, z, 0.16, 0.24, 0.16)
      put(detail, kit.wire, copper, x - s, 2.49, z, 0.03, 0.17, 0.03)
      lamp(x - s, 1.946, z, 0.248)
    }
    for (let i = 0; i < 30; i++) {
      const x = s * (4.37 + rand() * 0.69),
        z = 11.65 + i * 0.34
      put(detail, pebble, i % 2 ? green : 0x819043, x, 0.042, z, 0.43, 0.23 + 0.19 * rand(), 0.48)
      if (low && i % 2 === 1) continue
      for (let j = 0; j < 3; j++) {
        const y = 0.23 + rand() * 0.247
        put(
          detail,
          gem,
          j % 2 ? 0xe49b23 : 0xd86229,
          x + 0.34 * sin(i + j),
          y,
          z,
          0.104,
          0.153,
          0.118,
          0.55 * sin(i),
        )
      }
    }
  }
}

function grain(texture, dusk) {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { surfaceNoise: { value: texture }, dusk })
    shader.vertexShader =
      'varying vec3 timber;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntimber=position;',
      )
    shader.fragmentShader =
      'varying vec3 timber;uniform sampler2D surfaceNoise;uniform float dusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   vec3 p=timber;
   vec2 noise=texture2D(surfaceNoise,p.xz*vec2(.12,.73)+p.y*vec2(.25,.04)).rg;
   float fibre=sin(83.*(p.x+p.z)+11.*noise.x+5.*noise.y);
   vec3 nearLight=vec3(abs(p.x)-4.35,p.y-1.94,p.z-6.91);
   nearLight.z-=clamp(floor(nearLight.z/6.5+.5),0.,2.)*6.5;
   vec3 press=vec3(abs(p.x)-2.31,p.y-2.82,p.z+.34);
   float light=1.05/(.68+dot(nearLight,nearLight))+1.12/(.84+dot(press,press));
   light+=.42/(1.88+dot(p-vec3(0.,1.45,-1.4),p-vec3(0.,1.45,-1.4)));
   float porch=smoothstep(0.,1.,-p.z)*smoothstep(0.,4.,5.-abs(p.x));
   float floorShade=1.-smoothstep(.06,.3,p.y);
   float dapple=sin(2.4*p.x+1.95*p.z)*sin(.58*p.x-2.15*p.z+noise.r);
   float bounce=.17+.085*floorShade*dapple;
   vec3 feet=p-vec3(0.,.17,-1.4);
   float occlusion=1.-.79*exp(-.36*dot(feet,feet))*floorShade;
   vec3 wood=outgoingLight*(1.-.34*porch)+diffuseColor.rgb*(bounce+(.48+1.04*dusk)*light*vec3(1.,.53,.21));
   outgoingLight=wood*(.34+.77*noise.x+.46*noise.y+.047*fibre)*occlusion;
   #include <opaque_fragment>
   `,
      )
  }
  return m
}

export function orchard(site, low, texture, glow) {
  const kit = workshop(site, low)
  const dusk = { value: 0 },
    clock = { value: 0 }
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const group = new T.Group()
  group.name = 'Amberwind Orchard'
  group.position.set(site.x, site.y, site.z)
  lane(kit)
  pressingRoom(kit)
  ciderMill(kit)
  const leaves = plantOrchard(kit, clock, dusk)
  const { wheel, water } = waterWheel(kit, clock, dusk, texture)
  const motes = windfalls(kit, glow, clock, dusk)
  group.add(leaves, wheel, water, motes)
  function batch(name, parts, material) {
    const m = new T.Mesh(assembleStatic(parts), material)
    m.name = 'Amberwind · ' + name
    group.add(m)
    return m
  }
  const timber = grain(texture, dusk)
  batch('mill', kit.shell, timber)
  const detail = batch('handwork', kit.detail, timber)
  const fire = new T.MeshBasicMaterial({ vertexColors: true })
  batch('lanterns', kit.lights, fire)
  const pick = batch('windfall', kit.ripe, timber)
  const basket = batch('press', kit.basket, timber)
  const juice = batch('cider', kit.jug, fire)
  const mash = batch('trough', kit.mash, timber)
  function update(time, eye, twilight = 0, stage = 0) {
    const d2 = (eye.x - site.x) ** 2 + (eye.z - site.z) ** 2
    group.visible = d2 < (group.visible ? 480 : 466) ** 2
    if (!group.visible) return
    const near = d2 < (low ? 122 : 166) ** 2
    detail.visible = water.visible = near
    motes.visible = d2 < (low ? 54 : 76) ** 2
    pick.visible = near && stage === 0
    basket.visible = near && stage === 1
    juice.visible = near && stage === 2
    mash.visible = near && stage >= 3
    clock.value = motion && near ? time : 0
    dusk.value = twilight
    wheel.rotation.z = clock.value * 0.19
    fire.color.setScalar(1.3 + twilight * 0.78)
  }
  update(0, site)
  return { group, solids: kit.solids, lintels: kit.lintels, update }
}
